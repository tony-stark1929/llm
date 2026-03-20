import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Scale, MessageSquare, Upload, FileText, Settings, LogOut,
  Send, Mic, Download, User, CreditCard, Plus, Trash2, Menu, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);
  const [isLoading, setIsLoading] = useState(!location.state?.user);
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [persona, setPersona] = useState('lawyer');
  const [language, setLanguage] = useState('english');
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user) {
      checkAuth();
    } else {
      loadData();
    }
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axiosInstance.get('/auth/me');
      setUser(response.data);
      setIsLoading(false);
      loadData();
    } catch (error) {
      console.error('Auth check failed:', error);
      navigate('/');
    }
  };

  const loadData = async () => {
    try {
      const [convsRes, docsRes, statsRes] = await Promise.all([
        axiosInstance.get('/chat/conversations'),
        axiosInstance.get('/documents'),
        axiosInstance.get('/admin/stats')
      ]);
      setConversations(convsRes.data);
      setDocuments(docsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await axiosInstance.post('/auth/logout');
      document.cookie = 'session_token=; path=/; max-age=0';
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const createNewConversation = async () => {
    try {
      const response = await axiosInstance.post(
        `/chat/conversations?persona=${persona}&language=${language}`
      );
      setConversations([response.data, ...conversations]);
      setCurrentConversation(response.data);
      setMessages([]);
      toast.success('New conversation created');
    } catch (error) {
      console.error('Failed to create conversation:', error);
      toast.error('Failed to create conversation');
    }
  };

  const loadConversation = async (conv) => {
    setCurrentConversation(conv);
    setPersona(conv.persona);
    setLanguage(conv.language);
    try {
      const response = await axiosInstance.get(`/chat/conversations/${conv.conversation_id}/messages`);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to load messages:', error);
      toast.error('Failed to load conversation');
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentConversation) return;

    if (user.subscription_type === 'free' && user.questions_count >= user.questions_limit) {
      setShowUpgrade(true);
      toast.error('Free limit reached. Please upgrade to continue.');
      return;
    }

    const userMsg = {
      message_id: 'temp_' + Date.now(),
      conversation_id: currentConversation.conversation_id,
      role: 'user',
      content: inputMessage,
      created_at: new Date().toISOString()
    };

    setMessages([...messages, userMsg]);
    setInputMessage('');
    setIsStreaming(true);

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          conversation_id: currentConversation.conversation_id,
          message: inputMessage,
          persona: persona,
          language: language
        })
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      const assistantMsg = {
        message_id: 'streaming_' + Date.now(),
        conversation_id: currentConversation.conversation_id,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMsg]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                assistantContent += data.content;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1].content = assistantContent;
                  return updated;
                });
              }
              if (data.done) {
                setIsStreaming(false);
                // Reload user data to update question count
                const userRes = await axiosInstance.get('/auth/me');
                setUser(userRes.data);
              }
              if (data.error) {
                toast.error(data.error);
              }
            } catch (e) {
              // Ignore JSON parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
      setIsStreaming(false);
    }

    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleUploadDocument = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      toast.loading('Uploading document...', { id: 'upload' });
      await axiosInstance.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Document uploaded successfully', { id: 'upload' });
      loadData();
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed', { id: 'upload' });
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      await axiosInstance.delete(`/documents/${docId}`);
      toast.success('Document deleted');
      setDocuments(documents.filter(d => d.doc_id !== docId));
    } catch (error) {
      console.error('Delete failed:', error);
      toast.error('Delete failed');
    }
  };

  const handleDownloadPDF = async () => {
    if (!currentConversation) return;
    try {
      const response = await axiosInstance.post(
        `/pdf/generate?conversation_id=${currentConversation.conversation_id}`,
        {},
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `conversation_${currentConversation.conversation_id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF downloaded');
    } catch (error) {
      console.error('PDF generation failed:', error);
      toast.error('PDF generation failed');
    }
  };

  const handleVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');
        formData.append('language', language === 'hindi' ? 'hi' : language === 'gujarati' ? 'gu' : 'en');

        try {
          toast.loading('Transcribing...', { id: 'voice' });
          const response = await axiosInstance.post('/voice/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          setInputMessage(response.data.text);
          toast.success('Transcribed successfully', { id: 'voice' });
        } catch (error) {
          console.error('Transcription failed:', error);
          toast.error('Transcription failed', { id: 'voice' });
        }

        stream.getTracks().forEach(track => track.stop());
      };

      toast.success('Recording... Click again to stop');
      mediaRecorder.start();

      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      }, 5000);
    } catch (error) {
      console.error('Voice input failed:', error);
      toast.error('Microphone access denied');
    }
  };

  const handleUpgrade = async () => {
    try {
      const response = await axiosInstance.post('/subscription/create-order', { plan: 'paid' });
      
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_dummy_key',
        amount: response.data.amount,
        currency: response.data.currency,
        order_id: response.data.order_id,
        name: 'NyayaGPT',
        description: 'Pro Plan Subscription',
        handler: async (razorpayResponse) => {
          try {
            await axiosInstance.post('/subscription/verify', {
              payment_id: razorpayResponse.razorpay_payment_id,
              order_id: razorpayResponse.razorpay_order_id,
              signature: razorpayResponse.razorpay_signature
            });
            toast.success('Subscription activated!');
            const userRes = await axiosInstance.get('/auth/me');
            setUser(userRes.data);
            setShowUpgrade(false);
          } catch (error) {
            console.error('Payment verification failed:', error);
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user.name,
          email: user.email
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment initiation failed:', error);
      toast.error('Payment initiation failed');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50" data-testid="dashboard">
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-40 w-80 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300`}>
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Scale className="w-6 h-6 text-secondary" />
            <span className="text-xl font-display font-black text-primary">NyayaGPT</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4">
          <Button
            onClick={createNewConversation}
            className="w-full bg-secondary text-secondary-foreground hover:bg-yellow-500 font-bold"
            data-testid="new-conversation-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Conversation
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {conversations.map((conv) => (
            <div
              key={conv.conversation_id}
              onClick={() => loadConversation(conv)}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                currentConversation?.conversation_id === conv.conversation_id
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-slate-100'
              }`}
              data-testid={`conversation-${conv.conversation_id}`}
            >
              <p className="font-medium truncate">{conv.title}</p>
              <p className="text-xs opacity-75 capitalize">{conv.persona} • {conv.language}</p>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <User className="w-5 h-5 text-slate-600" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{user.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user.subscription_type} Plan</p>
            </div>
          </div>
          {user.subscription_type === 'free' && (
            <div className="p-3 bg-secondary/10 rounded-lg">
              <p className="text-xs font-medium text-secondary">
                {user.questions_count}/{user.questions_limit} questions used
              </p>
            </div>
          )}
          <Button
            variant="outline"
            className="w-full"
            onClick={handleLogout}
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold text-primary">
              {currentConversation ? currentConversation.title : 'Select or create a conversation'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {currentConversation && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPDF}
                data-testid="download-pdf-button"
              >
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
            )}
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Upload className="w-4 h-4 mr-2" />
                  Documents
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Document Management</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                      onChange={handleUploadDocument}
                      data-testid="document-upload-input"
                    />
                  </div>
                  <div className="max-h-96 overflow-y-auto space-y-2">
                    {documents.map((doc) => (
                      <div
                        key={doc.doc_id}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileText className="w-5 h-5 text-slate-600 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{doc.filename}</p>
                            <p className="text-xs text-slate-500">{(doc.size / 1024).toFixed(2)} KB</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteDocument(doc.doc_id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            {user.subscription_type === 'free' && (
              <Button
                onClick={() => setShowUpgrade(true)}
                className="bg-secondary text-secondary-foreground hover:bg-yellow-500"
                data-testid="upgrade-button"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Upgrade
              </Button>
            )}
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="chat-messages">
          {!currentConversation ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-4">
                <Scale className="w-16 h-16 text-secondary mx-auto" />
                <h2 className="text-2xl font-bold text-primary">Welcome to NyayaGPT</h2>
                <p className="text-slate-600">Create a new conversation to get started</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-4">
                <MessageSquare className="w-16 h-16 text-secondary mx-auto" />
                <h2 className="text-2xl font-bold text-primary">Start the conversation</h2>
                <p className="text-slate-600">Ask your legal question below</p>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, idx) => (
                <div
                  key={msg.message_id || idx}
                  className={`chat-message flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-lg p-4 ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-white border border-slate-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              {isStreaming && (
                <div className="flex gap-2 items-center text-slate-500 typing-indicator">
                  <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
                  <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
                  <span className="w-2 h-2 bg-slate-400 rounded-full"></span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        {currentConversation && (
          <div className="bg-white border-t border-slate-200 p-4 space-y-4">
            <div className="flex gap-2">
              <Select value={persona} onValueChange={setPersona}>
                <SelectTrigger className="w-40" data-testid="persona-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="judge">Judge</SelectItem>
                  <SelectItem value="lawyer">Lawyer</SelectItem>
                  <SelectItem value="professor">Professor</SelectItem>
                </SelectContent>
              </Select>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-40" data-testid="language-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="hindi">Hindi</SelectItem>
                  <SelectItem value="gujarati">Gujarati</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask your legal question..."
                className="flex-1 min-h-[50px] max-h-[200px] resize-none"
                disabled={isStreaming}
                data-testid="message-input"
              />
              <div className="flex flex-col gap-2">
                <Button
                  onClick={handleVoiceInput}
                  variant="outline"
                  size="icon"
                  disabled={isStreaming}
                  data-testid="voice-input-button"
                >
                  <Mic className="w-5 h-5" />
                </Button>
                <Button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || isStreaming}
                  className="bg-accent text-accent-foreground hover:bg-blue-600"
                  data-testid="send-message-button"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Upgrade Dialog */}
      <Dialog open={showUpgrade} onOpenChange={setShowUpgrade}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upgrade to Pro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-600">
              You've reached your free question limit. Upgrade to Pro for unlimited questions and more features!
            </p>
            <div className="bg-gradient-to-br from-primary to-slate-800 p-6 rounded-lg text-white">
              <h3 className="text-2xl font-bold mb-2">Pro Plan</h3>
              <p className="text-3xl font-black mb-4">₹199<span className="text-sm font-normal">/month</span></p>
              <ul className="space-y-2 text-sm">
                <li>✓ Unlimited questions</li>
                <li>✓ All personas & languages</li>
                <li>✓ Unlimited documents</li>
                <li>✓ Voice features</li>
                <li>✓ PDF generation</li>
              </ul>
            </div>
            <Button
              onClick={handleUpgrade}
              className="w-full bg-secondary text-secondary-foreground hover:bg-yellow-500"
            >
              Upgrade Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Razorpay Script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </div>
  );
}
