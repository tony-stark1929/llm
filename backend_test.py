#!/usr/bin/env python3
"""
NyayaGPT Backend API Testing Script
Tests all backend endpoints with proper authentication
"""

import requests
import json
import sys
import uuid
import time
from datetime import datetime, timezone, timedelta
from pymongo import MongoClient

class NyayaGPTAPITester:
    def __init__(self, base_url="https://nyaya-saas-hub.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.conversation_id = None
        self.doc_id = None
        
        # MongoDB connection for creating test users
        self.mongo_client = MongoClient("mongodb://localhost:27017")
        self.db = self.mongo_client["test_database"]

    def log_test(self, name, status, details=""):
        """Log test results."""
        symbol = "✅" if status else "❌"
        print(f"{symbol} {name}: {details}")
        self.tests_run += 1
        if status:
            self.tests_passed += 1

    def create_test_user_session(self):
        """Create test user and session in MongoDB for testing."""
        try:
            # Create test user
            self.user_id = f'test-user-{int(time.time())}'
            user_email = f'test.user.{int(time.time())}@example.com'
            self.session_token = f'test_session_{int(time.time())}'
            
            # Insert user
            user_doc = {
                "user_id": self.user_id,
                "email": user_email,
                "name": "Test User",
                "picture": "https://via.placeholder.com/150",
                "subscription_type": "free",
                "subscription_status": "active",
                "questions_count": 0,
                "questions_limit": 5,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            self.db.users.insert_one(user_doc)
            
            # Insert session
            session_doc = {
                "user_id": self.user_id,
                "session_token": self.session_token,
                "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
                "created_at": datetime.now(timezone.utc)
            }
            self.db.user_sessions.insert_one(session_doc)
            
            self.log_test("Create Test User & Session", True, f"User ID: {self.user_id}")
            return True
        except Exception as e:
            self.log_test("Create Test User & Session", False, f"Error: {e}")
            return False

    def cleanup_test_data(self):
        """Clean up test data from MongoDB."""
        try:
            self.db.users.delete_many({"email": {"$regex": "test\.user\."}})
            self.db.user_sessions.delete_many({"session_token": {"$regex": "test_session"}})
            self.db.conversations.delete_many({"user_id": self.user_id})
            self.db.messages.delete_many({"conversation_id": self.conversation_id})
            if self.doc_id:
                self.db.documents.delete_many({"doc_id": self.doc_id})
            print("🧹 Cleaned up test data")
        except Exception as e:
            print(f"❌ Cleanup failed: {e}")

    def make_request(self, method, endpoint, data=None, files=None, headers=None):
        """Make authenticated API request."""
        url = f"{self.base_url}{endpoint}"
        default_headers = {}
        cookies = {}
        
        # Use cookie-based auth as expected by the backend
        if self.session_token:
            cookies["session_token"] = self.session_token
        
        if headers:
            default_headers.update(headers)
            
        if files is None and data is not None:
            default_headers["Content-Type"] = "application/json"
        
        try:
            if method == "GET":
                response = requests.get(url, headers=default_headers, cookies=cookies, timeout=30)
            elif method == "POST":
                if files:
                    response = requests.post(url, headers=default_headers, cookies=cookies, files=files, data=data, timeout=30)
                else:
                    response = requests.post(url, headers=default_headers, cookies=cookies, json=data, timeout=30)
            elif method == "DELETE":
                response = requests.delete(url, headers=default_headers, cookies=cookies, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            # Debug info
            if response.status_code >= 400:
                try:
                    error_detail = response.json().get('detail', 'Unknown error')
                    print(f"  └─ {response.status_code} Error: {error_detail}")
                except:
                    print(f"  └─ {response.status_code} Error: {response.text}")
                    
            return response
        except requests.exceptions.RequestException as e:
            print(f"❌ Request failed: {e}")
            return None
        except Exception as e:
            print(f"❌ Unexpected error: {e}")
            return None

    def test_auth_endpoints(self):
        """Test authentication endpoints."""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test /auth/me with valid session
        response = self.make_request("GET", "/auth/me")
        if response and response.status_code == 200:
            user_data = response.json()
            self.log_test("GET /auth/me", True, f"User: {user_data.get('name')}")
        else:
            self.log_test("GET /auth/me", False, f"Status: {response.status_code if response else 'No response'}")
    
    def test_logout_endpoint(self):
        """Test logout endpoint (called at the end)."""
        print("\n🚪 Testing Logout Endpoint...")
        
        # Test /auth/logout
        response = self.make_request("POST", "/auth/logout")
        if response and response.status_code == 200:
            self.log_test("POST /auth/logout", True, "Logout successful")
        else:
            self.log_test("POST /auth/logout", False, f"Status: {response.status_code if response else 'No response'}")

    def test_chat_endpoints(self):
        """Test chat-related endpoints."""
        print("\n💬 Testing Chat Endpoints...")
        
        # Test create conversation
        response = self.make_request("POST", "/chat/conversations?persona=lawyer&language=english")
        if response and response.status_code == 200:
            conv_data = response.json()
            self.conversation_id = conv_data.get("conversation_id")
            self.log_test("POST /chat/conversations", True, f"Conv ID: {self.conversation_id}")
        else:
            self.log_test("POST /chat/conversations", False, f"Status: {response.status_code if response else 'No response'}")
            return
        
        # Test get conversations
        response = self.make_request("GET", "/chat/conversations")
        if response and response.status_code == 200:
            conversations = response.json()
            self.log_test("GET /chat/conversations", True, f"Count: {len(conversations)}")
        else:
            self.log_test("GET /chat/conversations", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test get messages (should be empty initially)
        if self.conversation_id:
            response = self.make_request("GET", f"/chat/conversations/{self.conversation_id}/messages")
            if response and response.status_code == 200:
                messages = response.json()
                self.log_test("GET /chat/messages", True, f"Count: {len(messages)}")
            else:
                self.log_test("GET /chat/messages", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test chat streaming (simplified check)
        if self.conversation_id:
            chat_data = {
                "conversation_id": self.conversation_id,
                "message": "What is Indian Contract Act?",
                "persona": "lawyer",
                "language": "english"
            }
            
            # Note: We can't easily test streaming in this script, so we'll check if endpoint accepts the request
            try:
                session = requests.Session()
                session.cookies.set("session_token", self.session_token)
                
                response = session.post(
                    f"{self.base_url}/chat/stream",
                    headers={"Content-Type": "application/json"},
                    json=chat_data,
                    timeout=10,
                    stream=True
                )
                if response.status_code == 200:
                    self.log_test("POST /chat/stream", True, "Streaming started")
                    # Read a bit of the stream to verify
                    try:
                        chunk = next(response.iter_lines(decode_unicode=True))
                        if chunk and chunk.startswith('data:'):
                            self.log_test("Stream Content", True, "Received streaming data")
                    except:
                        self.log_test("Stream Content", False, "No streaming data received")
                else:
                    self.log_test("POST /chat/stream", False, f"Status: {response.status_code}")
            except Exception as e:
                self.log_test("POST /chat/stream", False, f"Error: {e}")

    def test_document_endpoints(self):
        """Test document upload and management."""
        print("\n📄 Testing Document Endpoints...")
        
        # Create a test PDF file
        test_pdf_content = b"%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<</Size 4/Root 1 0 R>>\nstartxref\n174\n%%EOF"
        
        # Test document upload
        files = {"file": ("test.pdf", test_pdf_content, "application/pdf")}
        response = self.make_request("POST", "/documents/upload", files=files)
        if response and response.status_code == 200:
            doc_data = response.json()
            self.doc_id = doc_data.get("doc_id")
            self.log_test("POST /documents/upload", True, f"Doc ID: {self.doc_id}")
        else:
            self.log_test("POST /documents/upload", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test get documents
        response = self.make_request("GET", "/documents")
        if response and response.status_code == 200:
            documents = response.json()
            self.log_test("GET /documents", True, f"Count: {len(documents)}")
        else:
            self.log_test("GET /documents", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Test document deletion
        if self.doc_id:
            response = self.make_request("DELETE", f"/documents/{self.doc_id}")
            if response and response.status_code == 200:
                self.log_test("DELETE /documents/{doc_id}", True, "Document deleted")
            else:
                self.log_test("DELETE /documents/{doc_id}", False, f"Status: {response.status_code if response else 'No response'}")

    def test_subscription_endpoints(self):
        """Test subscription and payment endpoints."""
        print("\n💳 Testing Subscription Endpoints...")
        
        # Test create subscription order
        response = self.make_request("POST", "/subscription/create-order", {"plan": "paid"})
        if response and response.status_code == 200:
            order_data = response.json()
            self.log_test("POST /subscription/create-order", True, f"Order ID: {order_data.get('order_id')}")
        else:
            self.log_test("POST /subscription/create-order", False, f"Status: {response.status_code if response else 'No response'}")

    def test_voice_endpoints(self):
        """Test voice transcription endpoint."""
        print("\n🎤 Testing Voice Endpoints...")
        
        # Create a dummy audio file (WebM header)
        dummy_audio = b'\x1a\x45\xdf\xa3'  # Basic WebM header
        
        # Test voice transcription
        files = {"file": ("test.webm", dummy_audio, "audio/webm")}
        data = {"language": "en"}
        response = self.make_request("POST", "/voice/transcribe", files=files, data=data)
        
        # This might fail due to invalid audio, but we check if endpoint is reachable
        if response:
            if response.status_code == 200:
                self.log_test("POST /voice/transcribe", True, "Transcription endpoint working")
            elif response.status_code == 400:
                self.log_test("POST /voice/transcribe", True, "Endpoint reachable (expected 400 for dummy audio)")
            else:
                self.log_test("POST /voice/transcribe", False, f"Status: {response.status_code}")
        else:
            self.log_test("POST /voice/transcribe", False, "No response")

    def test_pdf_generation(self):
        """Test PDF generation from conversation."""
        print("\n📊 Testing PDF Generation...")
        
        if self.conversation_id:
            response = self.make_request("POST", f"/pdf/generate?conversation_id={self.conversation_id}")
            if response and response.status_code == 200:
                self.log_test("POST /pdf/generate", True, f"PDF size: {len(response.content)} bytes")
            else:
                self.log_test("POST /pdf/generate", False, f"Status: {response.status_code if response else 'No response'}")
        else:
            self.log_test("POST /pdf/generate", False, "No conversation ID available")

    def test_admin_endpoints(self):
        """Test admin statistics endpoint."""
        print("\n📈 Testing Admin Endpoints...")
        
        response = self.make_request("GET", "/admin/stats")
        if response and response.status_code == 200:
            stats_data = response.json()
            self.log_test("GET /admin/stats", True, f"Total users: {stats_data.get('total_users', 0)}")
        else:
            self.log_test("GET /admin/stats", False, f"Status: {response.status_code if response else 'No response'}")

    def run_all_tests(self):
        """Run all backend tests."""
        print("🚀 Starting NyayaGPT Backend API Tests")
        print(f"🌐 Base URL: {self.base_url}")
        
        # Create test user and session
        if not self.create_test_user_session():
            print("❌ Failed to create test user. Aborting tests.")
            return False
        
        success = True
        try:
            # Run all test suites (logout last to avoid invalidating session)
            self.test_auth_endpoints()
            self.test_chat_endpoints()
            self.test_document_endpoints() 
            self.test_subscription_endpoints()
            self.test_voice_endpoints()
            self.test_pdf_generation()
            self.test_admin_endpoints()
            self.test_logout_endpoint()  # Last test to avoid session invalidation
            
        except Exception as e:
            print(f"❌ Test execution error: {e}")
            success = False
        finally:
            # Cleanup - but don't cleanup until all tests are done
            self.cleanup_test_data()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed >= (self.tests_run * 0.7)  # 70% success rate threshold

if __name__ == "__main__":
    tester = NyayaGPTAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)