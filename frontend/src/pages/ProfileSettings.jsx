import { useOutletContext } from 'react-router-dom';
import { User, Mail, Calendar } from 'lucide-react';

export default function ProfileSettings() {
  const { user } = useOutletContext();

  return (
    <div className="h-full overflow-y-auto bg-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Profile Settings</h1>
        <p className="text-slate-600 mb-8">Manage your account settings and preferences.</p>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center">
              <User className="w-10 h-10 text-slate-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
              <p className="text-sm text-slate-600">{user.email}</p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Email</p>
                <p className="text-sm text-slate-600">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Member Since</p>
                <p className="text-sm text-slate-600">{new Date(user.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
