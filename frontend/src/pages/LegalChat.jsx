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
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Create a new conversation when component mounts or persona/language changes
    createNewConversation();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const createNewConversation = async () => {
    try {
      const response = await axiosInstance.post(
        `/chat/conversations?persona=${persona}&language=${language}`
      );
      setConversationId(response.data.conversation_id);
      setMessages([]);
    } catch (error) {
      console.error('Failed to create conversation:', error);
      toast.error('Failed to start conversation');
    }
  };

  const getPlaceholderText = () => {
    const placeholders = {
      english: `Ask a legal question, seek case law clarifications, or request a summary in English.`,
      hindi: `कानूनी प्रश्न पूछें, केस लॉ स्पष्टीकरण मांगें, या हिंदी में सारांश का अनुरोध करें।`,
      gujarati: `કાનૂની પ્રશ્ન પૂછો, કેસ કાયદાની સ્પષ્ટતા માંગો, અથવા ગુજરાતીમાં સારાંશની વિનંતી કરો।`
    };
    return placeholders[language] || placeholders.english;
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !conversationId) return;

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
          conversation_id: conversationId,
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
                <p className="font-semibold text-slate-900 capitalize">{persona} AI</p>
                <p className="text-sm text-teal-600">Active Session • {language === 'english' ? 'English' : language === 'hindi' ? 'Hindi' : 'Gujarati'}</p>
              </div>
            </div>
            
            <div className="flex-1"></div>
            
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
                {getPlaceholderText()}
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
            placeholder={language === 'english' ? 'Ask a legal question...' : language === 'hindi' ? 'कानूनी प्रश्न पूछें...' : 'કાનૂની પ્રશ્ન પૂછો...'}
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
