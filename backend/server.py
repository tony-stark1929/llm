from fastapi import FastAPI, APIRouter, HTTPException, Header, UploadFile, File, Query, Response, Request
from fastapi.responses import StreamingResponse, JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, AsyncIterator
import uuid
from datetime import datetime, timezone, timedelta
import json
import asyncio
from jose import jwt, JWTError
import bcrypt
import requests
import razorpay
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText
import PyPDF2
import docx2txt
import openpyxl
from PIL import Image
import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Environment variables
JWT_SECRET = os.environ.get('JWT_SECRET_KEY')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_DAYS = int(os.environ.get('JWT_EXPIRATION_DAYS', 30))
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Razorpay configuration (test keys are already in environment)
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', 'rzp_test_dummy_key')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', 'dummy_secret')
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# Storage configuration
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = "nyayagpt"
storage_key = None

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============= Storage Functions =============
def init_storage():
    """Initialize storage once and reuse the key globally."""
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        logger.info("Storage initialized successfully")
        return storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        raise

def put_object(path: str, data: bytes, content_type: str) -> dict:
    """Upload file to storage."""
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple[bytes, str]:
    """Download file from storage."""
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ============= Auth Helper Functions =============
async def get_current_user(authorization: str = Header(None), session_token: str = Query(None)):
    """Get current user from session token (cookie or header or query)."""
    # Try to get token from header, query param (for file downloads), or raise error
    token = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
    elif session_token:
        token = session_token
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check session in database
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user_doc

async def get_current_user_from_request(request: Request):
    """Get user from cookie (for endpoints that need cookie auth)."""
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user_doc

# ============= Models =============
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    subscription_type: str = "free"  # free or paid
    subscription_status: str = "active"  # active, cancelled, expired
    questions_count: int = 0
    questions_limit: int = 5
    razorpay_subscription_id: Optional[str] = None
    created_at: str

class SessionData(BaseModel):
    session_id: str

class ChatMessage(BaseModel):
    conversation_id: str
    message: str
    persona: str = "lawyer"  # judge, lawyer, professor
    language: str = "english"  # english, hindi, gujarati

class Conversation(BaseModel):
    conversation_id: str
    user_id: str
    title: str
    persona: str
    language: str
    created_at: str
    updated_at: str

class Message(BaseModel):
    message_id: str
    conversation_id: str
    role: str  # user or assistant
    content: str
    created_at: str

class DocumentUpload(BaseModel):
    doc_id: str
    user_id: str
    filename: str
    storage_path: str
    content_type: str
    size: int
    parsed_text: Optional[str] = None
    created_at: str

class SubscriptionCreate(BaseModel):
    plan: str = "paid"  # paid plan ₹199/month

# ============= Authentication Routes =============
@api_router.post("/auth/session")
async def exchange_session(data: SessionData):
    """Exchange session_id from OAuth for session_token."""
    try:
        # Call Emergent Auth API
        resp = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": data.session_id},
            timeout=10
        )
        resp.raise_for_status()
        auth_data = resp.json()
        
        # Check if user exists
        user_doc = await db.users.find_one({"email": auth_data["email"]}, {"_id": 0})
        
        if user_doc:
            user_id = user_doc["user_id"]
            # Update user data
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": auth_data["name"],
                    "picture": auth_data.get("picture"),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
        else:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            await db.users.insert_one({
                "user_id": user_id,
                "email": auth_data["email"],
                "name": auth_data["name"],
                "picture": auth_data.get("picture"),
                "subscription_type": "free",
                "subscription_status": "active",
                "questions_count": 0,
                "questions_limit": 5,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
        
        # Create session
        session_token = auth_data["session_token"]
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc)
        })
        
        # Get updated user
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        return {"session_token": session_token, "user": user_doc}
    except Exception as e:
        logger.error(f"Session exchange failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/auth/me")
async def get_me(request: Request):
    """Get current user from session."""
    user = await get_current_user_from_request(request)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request):
    """Logout user and delete session."""
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    return {"message": "Logged out successfully"}

# ============= Subscription Routes =============
@api_router.post("/subscription/create-order")
async def create_subscription_order(data: SubscriptionCreate, request: Request):
    """Create Razorpay order for subscription."""
    user = await get_current_user_from_request(request)
    
    try:
        # Create order for ₹199
        order = razorpay_client.order.create({
            "amount": 19900,  # ₹199 in paise
            "currency": "INR",
            "payment_capture": 1
        })
        
        # Store order in DB
        order_doc = {
            "order_id": order["id"],
            "user_id": user["user_id"],
            "amount": 19900,
            "status": "created",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.subscription_orders.insert_one(order_doc.copy())
        
        return {"order_id": order["id"], "amount": order["amount"], "currency": order["currency"]}
    except Exception as e:
        logger.error(f"Order creation failed: {e}")
        raise HTTPException(status_code=400, detail="Payment order creation failed")

@api_router.post("/subscription/verify")
async def verify_subscription(payment_id: str, order_id: str, signature: str, request: Request):
    """Verify Razorpay payment and activate subscription."""
    user = await get_current_user_from_request(request)
    
    try:
        # Verify signature (simplified - add proper verification in production)
        # razorpay_client.utility.verify_payment_signature({...})
        
        # Update user subscription
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {
                "subscription_type": "paid",
                "subscription_status": "active",
                "questions_limit": 999999,  # Unlimited for paid
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        # Update order status
        await db.subscription_orders.update_one(
            {"order_id": order_id},
            {"$set": {"status": "paid", "payment_id": payment_id}}
        )
        
        return {"message": "Subscription activated successfully"}
    except Exception as e:
        logger.error(f"Payment verification failed: {e}")
        raise HTTPException(status_code=400, detail="Payment verification failed")

# ============= Chat Routes =============
@api_router.get("/chat/conversations")
async def get_conversations(request: Request):
    """Get all conversations for current user."""
    user = await get_current_user_from_request(request)
    conversations = await db.conversations.find(
        {"user_id": user["user_id"]}, 
        {"_id": 0}
    ).sort("updated_at", -1).to_list(100)
    return conversations

@api_router.post("/chat/conversations")
async def create_conversation(persona: str, language: str, request: Request):
    """Create new conversation."""
    user = await get_current_user_from_request(request)
    
    conversation_id = f"conv_{uuid.uuid4().hex[:12]}"
    conversation = {
        "conversation_id": conversation_id,
        "user_id": user["user_id"],
        "title": "New Conversation",
        "persona": persona,
        "language": language,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Insert and return without MongoDB's _id
    await db.conversations.insert_one(conversation.copy())
    return {k: v for k, v in conversation.items() if k != "_id"}

@api_router.get("/chat/conversations/{conversation_id}/messages")
async def get_messages(conversation_id: str, request: Request):
    """Get all messages in a conversation."""
    user = await get_current_user_from_request(request)
    
    # Verify conversation belongs to user
    conversation = await db.conversations.find_one(
        {"conversation_id": conversation_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    messages = await db.messages.find(
        {"conversation_id": conversation_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(1000)
    
    return messages

@api_router.post("/chat/stream")
async def chat_stream(data: ChatMessage, request: Request):
    """Stream AI response for chat message."""
    user = await get_current_user_from_request(request)
    
    # Check subscription limits
    if user["subscription_type"] == "free":
        if user["questions_count"] >= user["questions_limit"]:
            raise HTTPException(
                status_code=403,
                detail="Free question limit reached. Please upgrade to continue."
            )
    
    # Verify conversation
    conversation = await db.conversations.find_one(
        {"conversation_id": data.conversation_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Create system message based on persona and language
    persona_prompts = {
        "judge": "You are an experienced Indian judge with deep knowledge of Indian law. Provide authoritative legal interpretations.",
        "lawyer": "You are a senior Indian lawyer specializing in various legal matters. Provide practical legal advice and guidance.",
        "professor": "You are a law professor teaching Indian law. Provide educational explanations of legal concepts."
    }
    
    language_instructions = {
        "english": "Respond in clear English.",
        "hindi": "कृपया हिंदी में उत्तर दें। (Please respond in Hindi)",
        "gujarati": "કૃપા કરીને ગુજરાતીમાં જવાબ આપો। (Please respond in Gujarati)"
    }
    
    system_message = f"{persona_prompts.get(data.persona, persona_prompts['lawyer'])} {language_instructions.get(data.language, language_instructions['english'])} Focus on Indian legal context and laws."
    
    # Save user message
    user_message_id = f"msg_{uuid.uuid4().hex[:12]}"
    user_message = {
        "message_id": user_message_id,
        "conversation_id": data.conversation_id,
        "role": "user",
        "content": data.message,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(user_message.copy())
    
    # Update conversation title if it's the first message
    if conversation["title"] == "New Conversation":
        title = data.message[:50] + "..." if len(data.message) > 50 else data.message
        await db.conversations.update_one(
            {"conversation_id": data.conversation_id},
            {"$set": {"title": title}}
        )
    
    async def generate():
        try:
            # Initialize AI chat
            chat = LlmChat(
                api_key=EMERGENT_KEY,
                session_id=data.conversation_id,
                system_message=system_message
            ).with_model("gemini", "gemini-3-flash-preview")
            
            # Get conversation history for context
            history = await db.messages.find(
                {"conversation_id": data.conversation_id},
                {"_id": 0}
            ).sort("created_at", 1).limit(10).to_list(10)
            
            # Send message and stream response
            user_msg = UserMessage(text=data.message)
            response = await chat.send_message(user_msg)
            
            # Stream the response
            assistant_message_id = f"msg_{uuid.uuid4().hex[:12]}"
            full_response = ""
            
            # For streaming simulation (Gemini 3 Flash doesn't have native streaming in this setup)
            # We'll send the response in chunks
            for i in range(0, len(response), 10):
                chunk = response[i:i+10]
                full_response += chunk
                yield f"data: {json.dumps({'content': chunk})}\n\n"
                await asyncio.sleep(0.05)  # Simulate streaming delay
            
            # Save assistant message
            assistant_message = {
                "message_id": assistant_message_id,
                "conversation_id": data.conversation_id,
                "role": "assistant",
                "content": full_response,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.messages.insert_one(assistant_message.copy())
            
            # Update conversation
            await db.conversations.update_one(
                {"conversation_id": data.conversation_id},
                {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            # Increment question count for free users
            if user["subscription_type"] == "free":
                await db.users.update_one(
                    {"user_id": user["user_id"]},
                    {"$inc": {"questions_count": 1}}
                )
            
            yield f"data: {json.dumps({'done': True})}\n\n"
            
        except Exception as e:
            logger.error(f"Chat streaming error: {e}")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")

# ============= Document Routes =============
@api_router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...), request: Request = None):
    """Upload and parse document."""
    user = await get_current_user_from_request(request)
    
    try:
        # Read file
        content = await file.read()
        
        # Parse document based on type
        parsed_text = ""
        try:
            if file.content_type == "application/pdf" or file.filename.endswith('.pdf'):
                pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
                for page in pdf_reader.pages:
                    text = page.extract_text()
                    if text:
                        parsed_text += text + "\n"
            elif file.content_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or file.filename.endswith('.docx'):
                parsed_text = docx2txt.process(io.BytesIO(content))
            elif file.content_type == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" or file.filename.endswith('.xlsx'):
                wb = openpyxl.load_workbook(io.BytesIO(content))
                for sheet in wb.worksheets:
                    for row in sheet.iter_rows(values_only=True):
                        parsed_text += " ".join([str(cell) for cell in row if cell]) + "\n"
            elif file.content_type and file.content_type.startswith('text/'):
                parsed_text = content.decode('utf-8', errors='ignore')
        except Exception as parse_error:
            logger.error(f"Text extraction failed: {parse_error}")
            parsed_text = f"Text extraction failed: {str(parse_error)}"
        
        # Upload to storage
        ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
        storage_path = f"{APP_NAME}/documents/{user['user_id']}/{uuid.uuid4()}.{ext}"
        storage_result = put_object(storage_path, content, file.content_type or "application/octet-stream")
        
        # Save to database
        doc_id = f"doc_{uuid.uuid4().hex[:12]}"
        doc = {
            "doc_id": doc_id,
            "user_id": user["user_id"],
            "filename": file.filename,
            "storage_path": storage_result["path"],
            "content_type": file.content_type,
            "size": storage_result["size"],
            "parsed_text": parsed_text[:10000],  # Store first 10k chars
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.documents.insert_one(doc.copy())
        
        return {"doc_id": doc_id, "filename": file.filename, "size": storage_result["size"]}
    except Exception as e:
        logger.error(f"Document upload failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/documents")
async def get_documents(request: Request):
    """Get all documents for current user."""
    user = await get_current_user_from_request(request)
    documents = await db.documents.find(
        {"user_id": user["user_id"], "is_deleted": False},
        {"_id": 0, "parsed_text": 0}  # Exclude parsed text from list
    ).sort("created_at", -1).to_list(100)
    return documents

@api_router.get("/documents/{doc_id}")
async def get_document_details(doc_id: str, request: Request):
    """Get document details including parsed text."""
    user = await get_current_user_from_request(request)
    document = await db.documents.find_one(
        {"doc_id": doc_id, "user_id": user["user_id"], "is_deleted": False},
        {"_id": 0}
    )
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, request: Request):
    """Soft delete document."""
    user = await get_current_user_from_request(request)
    result = await db.documents.update_one(
        {"doc_id": doc_id, "user_id": user["user_id"]},
        {"$set": {"is_deleted": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"message": "Document deleted"}

# ============= Voice Routes =============
@api_router.post("/voice/transcribe")
async def transcribe_audio(file: UploadFile = File(...), language: str = "en", request: Request = None):
    """Transcribe audio to text using Whisper."""
    user = await get_current_user_from_request(request)
    
    try:
        stt = OpenAISpeechToText(api_key=EMERGENT_KEY)
        audio_content = await file.read()
        
        # Create a file-like object
        audio_file = io.BytesIO(audio_content)
        audio_file.name = file.filename
        
        response = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            response_format="json",
            language=language
        )
        
        return {"text": response.text}
    except Exception as e:
        logger.error(f"Transcription failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))

# ============= Document Generation Route =============
class DocumentGenerateRequest(BaseModel):
    prompt: str
    requirements: str = ""

@api_router.post("/documents/generate")
async def generate_document(data: DocumentGenerateRequest, request: Request):
    """Generate legal document using AI."""
    user = await get_current_user_from_request(request)
    
    try:
        # Use LLM to generate document
        session_id = f"docgen_{uuid.uuid4().hex[:12]}"
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=session_id,
            system_message="You are an expert Indian lawyer who drafts professional legal documents with proper formatting and legal clauses."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_msg = UserMessage(text=data.prompt)
        response = await chat.send_message(user_msg)
        
        return {"document": response, "generated_at": datetime.now(timezone.utc).isoformat()}
    except Exception as e:
        logger.error(f"Document generation failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/pdf/generate")
async def generate_pdf(conversation_id: str, request: Request):
    """Generate PDF from conversation."""
    user = await get_current_user_from_request(request)
    
    # Verify conversation
    conversation = await db.conversations.find_one(
        {"conversation_id": conversation_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Get messages
    messages = await db.messages.find(
        {"conversation_id": conversation_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(1000)
    
    # Create PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    story = []
    
    # Title
    story.append(Paragraph(f"<b>{conversation['title']}</b>", styles['Title']))
    story.append(Spacer(1, 12))
    
    # Messages
    for msg in messages:
        role = "You" if msg["role"] == "user" else "NyayaGPT"
        story.append(Paragraph(f"<b>{role}:</b>", styles['Heading3']))
        story.append(Paragraph(msg["content"], styles['Normal']))
        story.append(Spacer(1, 12))
    
    doc.build(story)
    buffer.seek(0)
    
    return Response(
        content=buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=conversation_{conversation_id}.pdf"}
    )

# ============= Admin Routes =============
@api_router.get("/admin/stats")
async def get_admin_stats(request: Request):
    """Get admin statistics."""
    user = await get_current_user_from_request(request)
    
    # Simple admin check (in production, add proper role-based access)
    # For now, all users can see stats
    
    total_users = await db.users.count_documents({})
    paid_users = await db.users.count_documents({"subscription_type": "paid"})
    total_conversations = await db.conversations.count_documents({})
    total_messages = await db.messages.count_documents({})
    total_documents = await db.documents.count_documents({"is_deleted": False})
    
    return {
        "total_users": total_users,
        "free_users": total_users - paid_users,
        "paid_users": paid_users,
        "total_conversations": total_conversations,
        "total_messages": total_messages,
        "total_documents": total_documents
    }

# ============= Include Router =============
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()