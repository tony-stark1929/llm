import { useOutletContext, useNavigate } from 'react-router-dom';
import { Plus, TrendingUp, FileText, FileCheck, Crown, Shield, Zap, FileSearch, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MainDashboard() {
  const { user } = useOutletContext();
  const navigate = useNavigate();

  return (
    <div className="h-full overflow-y-auto bg-slate-50">
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              Pranam, {user.name.split(' ')[0]}
            </h1>
            <p className="text-slate-600">Your AI-powered legal command center is ready.</p>
          </div>
          <Button 
            onClick={() => navigate('/dashboard/chat')}
            className="bg-teal-500 hover:bg-teal-600 text-white" 
            data-testid="new-consultation-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Consultation
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Total Consultations</p>
              <TrendingUp className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-1">0</p>
            <p className="text-xs text-slate-500 uppercase">Real-Time</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Analyses Performed</p>
              <FileSearch className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-1">0</p>
            <p className="text-xs text-slate-500 uppercase">Active</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Drafts Generated</p>
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-1">0</p>
            <p className="text-xs text-slate-500 uppercase">Persistent</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600 font-medium">Plan Status</p>
              <Crown className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-4xl font-bold text-slate-900 mb-1">
              {user.subscription_type === 'paid' ? 'Premium' : 'Free'}
            </p>
            <p className="text-xs text-teal-500 uppercase font-semibold">Active</p>
          </div>
        </div>

        {/* Quick Launch */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Quick Launch</h2>
          <p className="text-slate-600 mb-6">Access specialized legal tools instantly.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div 
              onClick={() => navigate('/dashboard/chat')}
              className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200 cursor-pointer hover:shadow-md transition-shadow"
              data-testid="quick-launch-legal-research"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">Legal Research</h3>
                  <p className="text-sm text-slate-600">Find acts under law provisions</p>
                </div>
                <FileCheck className="w-6 h-6 text-blue-600" />
              </div>
            </div>

            <div 
              onClick={() => navigate('/dashboard/analysis')}
              className="bg-gradient-to-br from-teal-50 to-teal-100 p-6 rounded-xl border border-teal-200 cursor-pointer hover:shadow-md transition-shadow"
              data-testid="quick-launch-rag-analysis"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">RAG Analysis</h3>
                  <p className="text-sm text-slate-600">Deep-dive into PDF case files</p>
                </div>
                <Zap className="w-6 h-6 text-teal-600" />
              </div>
            </div>

            <div 
              onClick={() => navigate('/dashboard/generator')}
              className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200 cursor-pointer hover:shadow-md transition-shadow"
              data-testid="quick-launch-agreement-drafts"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">Agreement Drafts</h3>
                  <p className="text-sm text-slate-600">Generate NDA, Leases & more</p>
                </div>
                <FileText className="w-6 h-6 text-purple-600" />
              </div>
            </div>

            <div 
              onClick={() => navigate('/dashboard/subscription')}
              className="bg-gradient-to-br from-amber-50 to-amber-100 p-6 rounded-xl border border-amber-200 cursor-pointer hover:shadow-md transition-shadow"
              data-testid="quick-launch-pro-settings"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">Pro Settings</h3>
                  <p className="text-sm text-slate-600">Manage billing & membership</p>
                </div>
                <Settings className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Membership Status */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Membership Status</h2>
          <p className="text-slate-600 mb-6">Monitoring your usage limits.</p>

          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">Usage Efficiency</span>
                <span className="text-sm font-bold text-teal-600">
                  {user.subscription_type === 'paid' ? '100% Unlimited' : `${user.questions_count}/${user.questions_limit} used`}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full ${user.subscription_type === 'paid' ? 'bg-teal-500' : 'bg-blue-500'}`}
                  style={{ width: user.subscription_type === 'paid' ? '100%' : `${(user.questions_count / user.questions_limit) * 100}%` }}
                ></div>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                You are currently on the <span className="font-semibold">{user.subscription_type === 'paid' ? 'Professional Tier' : 'Free Tier'}</span>. 
                {user.subscription_type === 'free' && ' All advanced personas and multilingual capabilities are unlocked.'}
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-slate-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1">SECURITY PROTOCOL</h3>
                  <p className="text-xs text-slate-600">
                    All interactions are private. We utilize dedicated GPU for AI inference to ensure your client data remains strictly within your network.
                  </p>
                </div>
              </div>
            </div>

            {user.subscription_type === 'free' && (
              <Button className="w-full bg-slate-900 hover:bg-slate-800 text-white">
                Upgrade to Enterprise
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
