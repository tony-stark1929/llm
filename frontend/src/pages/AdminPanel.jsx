import { useState, useEffect } from 'react';
import { Users, MessageSquare, FileText, TrendingUp } from 'lucide-react';
import axiosInstance from '@/lib/axios';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await axiosInstance.get('/admin/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  if (!stats) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="h-full overflow-y-auto bg-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Admin Panel</h1>
        <p className="text-slate-600 mb-8">Platform analytics and statistics.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Total Users</p>
              <Users className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900">{stats.total_users}</p>
            <p className="text-xs text-slate-500 mt-2">
              Free: {stats.free_users} • Paid: {stats.paid_users}
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Conversations</p>
              <MessageSquare className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900">{stats.total_conversations}</p>
            <p className="text-xs text-slate-500 mt-2">
              Messages: {stats.total_messages}
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Documents</p>
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900">{stats.total_documents}</p>
            <p className="text-xs text-slate-500 mt-2">Uploaded by users</p>
          </div>
        </div>
      </div>
    </div>
  );
}
