#!/bin/bash

# Legal Chat Page
cat > /app/frontend/src/pages/LegalChat.jsx << 'EOF'
import { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Send, Mic, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function LegalChat() {
  const { user } = useOutletContext();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [persona, setPersona] = useState('lawyer');
  const [language, setLanguage] = useState('english');
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Create initial session
    setSessionId(`session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  }, []);

  const sendMessage = async () => {
    if (!inputMessage.trim() || !sessionId) return;

    if (user.subscription_type === 'free' && user.questions_count >= user.questions_limit) {
      toast.error('Free limit reached. Please upgrade to continue.');
      return;
    }

    const userMsg = {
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
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          conversation_id: sessionId,
          message: inputMessage,
          persona: persona,
          language: language
        })
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      const assistantMsg = {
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
              }
              if (data.error) {
                toast.error(data.error);
              }
            } catch (e) {
              // Ignore JSON parse errors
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

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="border-b border-slate-200 p-6">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-bold text-slate-900 mb-4">NyayaGPT Dashboard</h1>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">Lawyer AI</p>
                <p className="text-sm text-teal-600">Active Session • English</p>
              </div>
            </div>
            
            <div className="flex-1"></div>
            
            <Select value={persona} onValueChange={setPersona}>
              <SelectTrigger className="w-40" data-testid="persona-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="advocate">Advocate</SelectItem>
                <SelectItem value="judge">Judge</SelectItem>
                <SelectItem value="lawyer">Lawyer</SelectItem>
                <SelectItem value="professor">Professor</SelectItem>
              </SelectContent>
            </Select>

            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-32" data-testid="language-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="english">English</SelectItem>
                <SelectItem value="hindi">Hindi</SelectItem>
                <SelectItem value="gujarati">Gujarati</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <Briefcase className="w-16 h-16 text-slate-300 mb-4" />
              <h2 className="text-xl font-semibold text-slate-900 mb-2">
                Ask a legal question, seek case law clarifications, or request a summary in English.
              </h2>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl rounded-2xl px-6 py-4 ${
                      msg.role === 'user'
                        ? 'bg-teal-500 text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 p-6 bg-white">
        <div className="max-w-5xl mx-auto flex items-end gap-3">
          <Textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask a legal question..."
            className="flex-1 min-h-[60px] max-h-[200px] resize-none bg-slate-50 border-slate-200"
            disabled={isStreaming}
            data-testid="message-input"
          />
          <Button
            size="icon"
            variant="outline"
            className="h-[60px] w-[60px]"
            disabled={isStreaming}
          >
            <Mic className="w-5 h-5" />
          </Button>
          <Button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || isStreaming}
            className="h-[60px] w-[60px] bg-teal-500 hover:bg-teal-600"
            data-testid="send-message-button"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
EOF

# Document Analysis Page
cat > /app/frontend/src/pages/DocumentAnalysis.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Upload, FileText, Book, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function DocumentAnalysis() {
  const { user } = useOutletContext();
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [question, setQuestion] = useState('');

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await axiosInstance.get('/documents');
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleUpload = async (e) => {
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
      loadDocuments();
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed', { id: 'upload' });
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white">
      <div className="p-8 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900 mb-8">NyayaGPT Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Upload Document */}
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4">
              <Upload className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">Upload Document</h2>
            </div>
            <p className="text-sm text-slate-600 mb-6">PDF, DOCX, or Images up to 10MB.</p>

            <label className="block">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center cursor-pointer hover:border-teal-500 hover:bg-teal-50/50 transition-colors">
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-sm font-medium text-slate-700 mb-1">Click to upload</p>
                <p className="text-xs text-slate-500">or drag and drop</p>
              </div>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                onChange={handleUpload}
                className="hidden"
                data-testid="document-upload-input"
              />
            </label>
          </div>

          {/* RAG Analysis */}
          <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-6 rounded-xl border border-pink-200">
            <div className="flex items-center gap-3 mb-4">
              <Sparkles className="w-5 h-5 text-pink-600" />
              <h2 className="text-lg font-bold text-slate-900">RAG Document Analysis</h2>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Ask specific questions about the uploaded legal text.
            </p>

            <div className="space-y-3">
              <p className="text-sm text-slate-500 italic">Upload a file first to ask questions</p>
              <Button className="w-full bg-teal-500 hover:bg-teal-600">
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze
              </Button>
            </div>
          </div>
        </div>

        {/* Knowledge Base */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Book className="w-5 h-5 text-slate-600" />
              <h2 className="text-lg font-bold text-slate-900">Knowledge Base</h2>
            </div>
            <p className="text-sm text-slate-600 mb-4">Recently analyzed documents.</p>

            {documents.length === 0 ? (
              <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 text-center">
                <p className="text-sm text-slate-500">No documents yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.doc_id}
                    className="bg-white p-4 rounded-lg border border-slate-200 hover:border-teal-500 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-slate-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-900 truncate">{doc.filename}</p>
                        <p className="text-xs text-slate-500">{(doc.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-xl border border-blue-200">
            <Book className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 text-center mb-2">Ready for Analysis</h3>
            <p className="text-sm text-slate-600 text-center">
              Upload a legal document and ask questions to extract deep insights, identify clauses, and get summaries.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
EOF

echo "Pages created successfully"
