import { useOutletContext } from 'react-router-dom';
import { Crown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axiosInstance from '@/lib/axios';

export default function Subscription() {
  const { user } = useOutletContext();

  const handleUpgrade = async () => {
    try {
      toast.loading('Initiating payment...', { id: 'payment' });
      
      const response = await axiosInstance.post('/subscription/create-order', { plan: 'paid' });
      
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID,
        amount: response.data.amount,
        currency: response.data.currency,
        order_id: response.data.order_id,
        name: 'NyayaGPT',
        description: 'Pro Plan Subscription - ₹199/month',
        image: 'https://nyayagpt.com/logo.png',
        handler: async (razorpayResponse) => {
          try {
            toast.loading('Verifying payment...', { id: 'payment' });
            await axiosInstance.post('/subscription/verify', {
              payment_id: razorpayResponse.razorpay_payment_id,
              order_id: razorpayResponse.razorpay_order_id,
              signature: razorpayResponse.razorpay_signature
            });
            toast.success('Subscription activated! Refresh the page.', { id: 'payment' });
            setTimeout(() => window.location.reload(), 2000);
          } catch (error) {
            console.error('Payment verification failed:', error);
            toast.error('Payment verification failed', { id: 'payment' });
          }
        },
        prefill: {
          name: user.name,
          email: user.email
        },
        theme: {
          color: '#14b8a6'
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
      toast.dismiss('payment');
      
      razorpay.on('payment.failed', function (response) {
        toast.error('Payment failed: ' + response.error.description);
      });
      
    } catch (error) {
      console.error('Payment initiation failed:', error);
      toast.error('Failed to initiate payment', { id: 'payment' });
    }
  };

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
              <Button 
                onClick={handleUpgrade}
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold"
                data-testid="upgrade-now-button"
              >
                Upgrade Now
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
