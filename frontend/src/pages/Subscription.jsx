import { useOutletContext } from 'react-router-dom';
import { Crown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Subscription() {
  const { user } = useOutletContext();

  return (
    <div className="h-full overflow-y-auto bg-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Subscription</h1>
        <p className="text-slate-600 mb-8">Manage your subscription and billing.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Free Plan</h3>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-5xl font-black text-slate-900">₹0</span>
              <span className="text-slate-500">/month</span>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-teal-600" />
                <span className="text-slate-600">5 questions per month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-teal-600" />
                <span className="text-slate-600">All personas available</span>
              </li>
            </ul>
            {user.subscription_type === 'free' && (
              <div className="bg-teal-50 text-teal-700 px-4 py-2 rounded-lg text-center font-semibold">
                Current Plan
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-8 rounded-xl text-white shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Crown className="w-6 h-6 text-amber-400" />
              <h3 className="text-2xl font-bold">Pro Plan</h3>
            </div>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-5xl font-black">₹199</span>
              <span className="text-slate-300">/month</span>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-amber-400" />
                <span>Unlimited questions</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-amber-400" />
                <span>All features unlocked</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-amber-400" />
                <span>Priority support</span>
              </li>
            </ul>
            {user.subscription_type === 'paid' ? (
              <div className="bg-amber-500 text-slate-900 px-4 py-2 rounded-lg text-center font-semibold">
                Current Plan
              </div>
            ) : (
              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold">
                Upgrade Now
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
