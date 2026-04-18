# NyayaGPT - AI Legal Assistant Platform

NyayaGPT is a comprehensive AI-powered legal assistance platform built specifically for Indian legal professionals, lawyers, judges, and law students. It provides intelligent legal guidance through AI chat, document analysis, and multilingual support.

## 🌟 Key Features

### Core Functionality
- **AI Chat Assistant**: Chat with specialized AI personas (Judge, Lawyer, Professor)
- **Multilingual Support**: English, Hindi, and Gujarati language support
- **Document Management**: Upload and analyze legal documents (PDF, Word, Excel, Images)
- **Voice Features**: Speech-to-text input using OpenAI Whisper
- **PDF Export**: Generate and download conversation PDFs
- **Smart Personas**: Get tailored responses based on selected legal persona
- **Context Memory**: AI maintains conversation context for coherent discussions

### Authentication & Security
- **Google OAuth**: Seamless social login via Emergent Auth
- **JWT Sessions**: Secure 7-day session management
- **Role-Based Access**: User and Admin roles
- **Session Encryption**: Secure cookie-based authentication

### Subscription Model
- **Free Plan**: 5 questions per month, basic features
- **Pro Plan**: ₹199/month, unlimited questions, all features
- **Razorpay Integration**: Secure payment processing

### Technical Features
- **Streaming Responses**: Real-time AI response streaming
- **RAG System**: Document-based Q&A using MongoDB Vector Search
- **Object Storage**: Secure document storage via Emergent Storage
- **Admin Dashboard**: User statistics and analytics

## 🚀 Tech Stack

### Frontend
- **React 19**: Modern UI framework
- **Tailwind CSS**: Utility-first styling with custom design system
- **Shadcn/UI**: High-quality, accessible components
- **Lucide Icons**: Beautiful icon system
- **Axios**: HTTP client with credential support
- **Sonner**: Toast notifications

### Backend
- **FastAPI**: High-performance Python web framework
- **Motor**: Async MongoDB driver
- **Pydantic**: Data validation
- **Python-JOSE**: JWT handling
- **Razorpay**: Payment integration
- **Emergentintegrations**: AI service integration

### AI & ML
- **Gemini 3 Flash**: Primary AI model (cost-effective)
- **OpenAI Whisper**: Speech-to-text transcription
- **OpenAI TTS**: Text-to-speech (voice output)
- **MongoDB Atlas Vector**: Vector database for RAG

### Infrastructure
- **MongoDB**: Primary database
- **Emergent Storage**: Document storage
- **Kubernetes**: Container orchestration
- **Docker**: Containerization

## 📦 Project Structure

```
/app
├── backend/
│   ├── server.py              # Main FastAPI application
│   ├── .env                   # Environment variables
│   ├── requirements.txt       # Python dependencies
│   └── auth_testing.md        # Auth testing guide
├── frontend/
│   ├── src/
│   │   ├── App.js            # Main React component
│   │   ├── pages/            # Page components
│   │   │   ├── LandingPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── AuthCallback.jsx
│   │   ├── components/       # UI components
│   │   │   └── ui/          # Shadcn UI components
│   │   └── lib/             # Utilities
│   ├── public/
│   ├── package.json
│   └── .env
├── design_guidelines.json     # UI/UX design system
└── README.md                 # This file
```

## 🔧 Setup & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB 5.0+
- Yarn package manager

### Environment Variables

#### Backend (.env)
```bash
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY=sk-emergent-xxxxx
JWT_SECRET_KEY=your_jwt_secret_key
JWT_ALGORITHM=HS256
JWT_EXPIRATION_DAYS=30
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_secret
```

#### Frontend (.env)
```bash
REACT_APP_BACKEND_URL=https://your-domain.com
REACT_APP_RAZORPAY_KEY_ID=rzp_test_xxxxx
```

### Installation Steps

1. **Install Backend Dependencies**
```bash
cd /app/backend
pip install -r requirements.txt
```

2. **Install Frontend Dependencies**
```bash
cd /app/frontend
yarn install
```

3. **Configure API Keys**
   - Get Emergent LLM Key from [Emergent Dashboard](https://app.emergent.sh)
   - Get Razorpay keys from [Razorpay Dashboard](https://dashboard.razorpay.com)
   - Update .env files with your keys

4. **Start Services**
```bash
# Backend
sudo supervisorctl restart backend

# Frontend
sudo supervisorctl restart frontend
```

## 🔑 API Keys Required

1. **EMERGENT_LLM_KEY** (Already provided)
   - Universal key for AI services
   - Works with Gemini, OpenAI Whisper, and OpenAI TTS
   - Get from: Emergent Dashboard → Profile → Universal Key

2. **RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET** (User to provide)
   - For subscription payments
   - Get from: Razorpay Dashboard → API Keys
   - Use Test mode for development

## 📚 API Documentation

### Authentication Endpoints

#### POST /api/auth/session
Exchange OAuth session_id for session_token
```json
{
  "session_id": "xxx"
}
```

#### GET /api/auth/me
Get current user details (requires authentication)

#### POST /api/auth/logout
Logout and destroy session

### Chat Endpoints

#### GET /api/chat/conversations
Get all conversations for current user

#### POST /api/chat/conversations?persona=lawyer&language=english
Create new conversation

#### GET /api/chat/conversations/{id}/messages
Get all messages in a conversation

#### POST /api/chat/stream
Send message and stream AI response
```json
{
  "conversation_id": "conv_xxx",
  "message": "Your question",
  "persona": "lawyer",
  "language": "english"
}
```

### Document Endpoints

#### POST /api/documents/upload
Upload document (multipart/form-data)

#### GET /api/documents
Get all user documents

#### DELETE /api/documents/{doc_id}
Delete document (soft delete)

### Subscription Endpoints

#### POST /api/subscription/create-order
Create Razorpay payment order

#### POST /api/subscription/verify
Verify payment and activate subscription

### Other Endpoints

#### POST /api/voice/transcribe
Transcribe audio to text

#### POST /api/pdf/generate?conversation_id=xxx
Generate PDF from conversation

#### GET /api/admin/stats
Get platform statistics

## 🧪 Testing

### Manual Testing

1. **Create Test User**
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test@example.com',
  name: 'Test User',
  subscription_type: 'paid',
  questions_limit: 999999,
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Token: ' + sessionToken);
"
```

2. **Test API Endpoints**
```bash
# Replace with your session token
curl -X GET "https://your-domain.com/api/auth/me" \
  --cookie "session_token=YOUR_TOKEN"
```

### Automated Testing
Refer to `/app/backend/auth_testing.md` for comprehensive testing guide.

## 🎨 Design System

NyayaGPT uses a professional legal-themed design system:

- **Primary Color**: Supreme Navy (#0F172A) - Authority and trust
- **Secondary Color**: Justice Gold (#D4AF37) - Premium features
- **Accent Color**: Action Blue (#3B82F6) - Interactive elements
- **Typography**: Merriweather (headings) + Manrope (body)
- **Icons**: Lucide React icon library

See `/app/design_guidelines.json` for complete design specifications.

## 🚀 Deployment

### Current Setup
- Running on Kubernetes cluster
- Backend: FastAPI on port 8001
- Frontend: React on port 3000
- MongoDB: Local instance on port 27017

### Production Deployment (GoDaddy VPS)

The user mentioned deploying to GoDaddy VPS with Docker/Kubernetes. Steps:

1. **Docker Setup**
   - Create Dockerfile for backend and frontend
   - Build images
   - Push to container registry

2. **VPS Configuration**
   - Install Docker and Kubernetes
   - Configure domain (nyayagpt.com)
   - Set up SSL certificates (Let's Encrypt)
   - Configure MongoDB

3. **Environment Configuration**
   - Update .env files with production values
   - Add production Razorpay keys
   - Configure production database

4. **Deployment**
   - Deploy using Kubernetes manifests
   - Set up ingress for routing
   - Configure monitoring and logging

## 📝 Usage Guide

### For Users

1. **Sign In**: Click "Sign In" and authenticate with Google
2. **Create Conversation**: Click "New Conversation"
3. **Select Persona**: Choose Judge, Lawyer, or Professor
4. **Choose Language**: Select English, Hindi, or Gujarati
5. **Ask Questions**: Type your legal question and press Send
6. **Upload Documents**: Click "Documents" to upload legal files
7. **Generate PDF**: Click "PDF" to download conversation
8. **Upgrade**: Click "Upgrade" for unlimited access

### For Developers

#### Adding New Features
1. Backend: Add routes in `server.py`
2. Frontend: Create components in `src/pages/` or `src/components/`
3. Update API endpoints in frontend
4. Test thoroughly before deploying

#### Modifying AI Behavior
- Update system prompts in `/api/chat/stream` endpoint
- Adjust persona descriptions for different responses
- Modify language instructions for better translations

## 🐛 Known Issues & Limitations

1. **Razorpay Keys**: User needs to provide production keys
2. **Voice Output**: TTS not yet implemented (Whisper STT working)
3. **RAG Implementation**: Basic document parsing implemented, vector search to be enhanced
4. **Rate Limiting**: Not implemented yet (recommended for production)
5. **Email Notifications**: Not implemented

## 🔒 Security Considerations

1. **Environment Variables**: Never commit .env files
2. **API Keys**: Keep all keys secure and rotate regularly
3. **Session Management**: 7-day expiry, secure cookies
4. **CORS**: Configure properly for production
5. **Input Validation**: All inputs validated with Pydantic
6. **MongoDB Injection**: Parameterized queries prevent injection
7. **File Upload**: Validate file types and sizes

## 📊 Database Schema

### Users Collection
```javascript
{
  user_id: "user_xxx",
  email: "user@example.com",
  name: "User Name",
  picture: "url",
  subscription_type: "free/paid",
  subscription_status: "active/cancelled",
  questions_count: 0,
  questions_limit: 5,
  razorpay_subscription_id: "sub_xxx",
  created_at: "ISO date"
}
```

### Conversations Collection
```javascript
{
  conversation_id: "conv_xxx",
  user_id: "user_xxx",
  title: "Conversation title",
  persona: "judge/lawyer/professor",
  language: "english/hindi/gujarati",
  created_at: "ISO date",
  updated_at: "ISO date"
}
```

### Messages Collection
```javascript
{
  message_id: "msg_xxx",
  conversation_id: "conv_xxx",
  role: "user/assistant",
  content: "Message text",
  created_at: "ISO date"
}
```

## 🤝 Contributing

This is a private project. For feature requests or bug reports, contact the development team.

## 📄 License

Proprietary - All rights reserved © 2025 NyayaGPT

## 📞 Support

For technical support or questions:
- Email: support@nyayagpt.com
- Website: https://www.nyayagpt.com

## 🎯 Roadmap

### Phase 1 (Current - COMPLETED)
- ✅ Core chat functionality
- ✅ Google OAuth authentication
- ✅ Subscription management
- ✅ Document upload
- ✅ Basic PDF generation
- ✅ Voice input (STT)

### Phase 2 (Next)
- [ ] Enhanced RAG with vector search
- [ ] Voice output (TTS implementation)
- [ ] Email notifications
- [ ] Advanced admin dashboard
- [ ] User analytics
- [ ] Rate limiting & throttling

### Phase 3 (Future)
- [ ] Mobile app (React Native)
- [ ] Advanced document analysis
- [ ] Legal precedent search
- [ ] Case law database integration
- [ ] Multi-tenant architecture
- [ ] WhatsApp integration

## 🏆 Acknowledgments

- Built with [Emergent.sh](https://emergent.sh) platform
- Powered by Gemini 3 Flash AI
- UI components from [Shadcn/UI](https://ui.shadcn.com)
- Icons from [Lucide](https://lucide.dev)

---

**Made with ❤️ for Indian Legal Professionals**
# llm
# llm
