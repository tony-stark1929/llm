import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  LayoutDashboard, MessageSquare, FileSearch, FileText, 
  CreditCard, Settings, Shield, LogOut, Plus, User
} from 'lucide-react';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialUser = (location.state && location.state.user) ? location.state.user : null;
  const [user, setUser] = useState(initialUser);
  const [isLoading, setIsLoading] = useState(!initialUser);
  const [recentConversations, setRecentConversations] = useState([]);

  useEffect(() => {
    if (!user) {
      checkAuth();
    } else {
      loadRecentConversations();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadRecentConversations = async () => {
    try {
      const response = await axiosInstance.get('/chat/conversations');
      setRecentConversations(response.data.slice(0, 5)); // Show last 5
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const checkAuth = async () => {
    try {
      const response = await axiosInstance.get('/auth/me');
      setUser(response.data);
      setIsLoading(false);
    } catch (error) {
      console.error('Auth check failed:', error);
      navigate('/');
    }
  };

  const handleLogout = async () => {
    try {
      await axiosInstance.post('/auth/logout');
      document.cookie = 'session_token=; path=/; max-age=0';
      toast.success('Logged out successfully');
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
      toast.error('Logout failed');
    }
  };

  const isActive = (path) => {
    if (path === '/dashboard' && location.pathname === '/dashboard') return true;
    if (path !== '/dashboard' && location.pathname.startsWith(path)) return true;
    return false;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50" data-testid="dashboard-layout">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1E293B] text-white flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center">
              <span className="text-xl font-bold">N</span>
            </div>
            <span className="text-xl font-bold">NyayaGPT</span>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <p className="text-xs text-slate-400 uppercase tracking-wider mb-3">Navigation</p>
            <nav className="space-y-1">
              <Link
                to="/dashboard"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive('/dashboard') && location.pathname === '/dashboard'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                data-testid="nav-dashboard"
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/dashboard/chat"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive('/dashboard/chat')
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                data-testid="nav-legal-chat"
              >
                <MessageSquare className="w-5 h-5" />
                <span>Legal Chat</span>
              </Link>
              <Link
                to="/dashboard/analysis"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive('/dashboard/analysis')
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                data-testid="nav-document-analysis"
              >
                <FileSearch className="w-5 h-5" />
                <span>Document Analysis</span>
              </Link>
              <Link
                to="/dashboard/generator"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive('/dashboard/generator')
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
                data-testid="nav-document-generator"
              >
                <FileText className="w-5 h-5" />
                <span>Document Generator</span>
              </Link>
            </nav>
          </div>

          {/* Recent History */}
          <div className="p-4 border-t border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Recent History</p>
              <button 
                onClick={() => navigate('/dashboard/chat')}
                className="w-5 h-5 rounded bg-slate-700 flex items-center justify-center hover:bg-slate-600"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            {recentConversations.length > 0 ? (
              <div className="space-y-1">
                {recentConversations.map((conv) => (
                  <div
                    key={conv.conversation_id}
                    onClick={() => navigate('/dashboard/chat', { state: { conversation: conv } })}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer truncate p-2 hover:bg-slate-700/50 rounded"
                  >
                    {conv.title}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Your recent chats will appear here</p>
            )}
          </div>

          {/* Account */}
          <div className="p-4 border-t border-slate-700">
            <p className="text-xs text-slate-400 uppercase tracking-wider mb-3">Account</p>
            <nav className="space-y-1">
              <Link
                to="/dashboard/subscription"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
              >
                <CreditCard className="w-5 h-5" />
                <span>Subscription</span>
              </Link>
              <Link
                to="/dashboard/settings"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
              >
                <Settings className="w-5 h-5" />
                <span>Profile Settings</span>
              </Link>
              <Link
                to="/dashboard/admin"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
              >
                <Shield className="w-5 h-5" />
                <span>Admin Panel</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400 hover:bg-slate-700/50 hover:text-red-300 transition-colors w-full"
                data-testid="logout-button"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-600 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{user.name}</p>
              <p className="text-xs text-teal-400 uppercase font-semibold">
                {user.subscription_type === 'paid' ? 'PRO MEMBER' : 'FREE MEMBER'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <Outlet context={{ user }} />
      </main>
    </div>
  );
}
