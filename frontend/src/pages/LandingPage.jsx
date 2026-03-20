import { Scale, MessageSquare, Upload, Mic, FileText, Shield, Users, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const handleLogin = () => {
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="px-4 md:px-8 lg:px-12 py-6 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Scale className="w-8 h-8 text-secondary" />
            <span className="text-2xl font-display font-black text-primary">NyayaGPT</span>
          </div>
          <Button
            onClick={handleLogin}
            className="bg-primary text-primary-foreground hover:bg-slate-800 shadow-lg hover:shadow-xl font-semibold px-6 py-3 rounded-md"
            data-testid="login-button"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-4 md:px-8 lg:px-12 py-16 md:py-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-6 space-y-6">
            <div className="inline-block px-4 py-2 bg-secondary/10 rounded-full">
              <span className="text-sm text-secondary font-semibold uppercase tracking-widest">AI-Powered Legal Assistant</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black font-display tracking-tight leading-tight text-primary">
              Your Personal
              <span className="block shimmer-text">Legal AI Expert</span>
            </h1>
            <p className="text-lg leading-relaxed text-slate-600">
              Get expert legal guidance powered by AI. Ask questions, upload documents, and receive personalized advice from AI judges, lawyers, and professors - in English, Hindi, or Gujarati.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleLogin}
                className="bg-primary text-primary-foreground hover:bg-slate-800 shadow-lg hover:shadow-xl font-semibold px-8 py-6 rounded-md text-lg"
                data-testid="hero-get-started-button"
              >
                Get Started Free
              </Button>
              <Button
                variant="outline"
                className="bg-white text-primary border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm font-medium px-8 py-6 rounded-md text-lg"
              >
                Learn More
              </Button>
            </div>
            <div className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-2">
                <div className="w-10 h-10 rounded-full bg-slate-300 border-2 border-white"></div>
                <div className="w-10 h-10 rounded-full bg-slate-400 border-2 border-white"></div>
                <div className="w-10 h-10 rounded-full bg-slate-500 border-2 border-white"></div>
              </div>
              <p className="text-sm text-slate-500"><span className="font-bold text-primary">500+</span> Legal professionals trust NyayaGPT</p>
            </div>
          </div>
          <div className="md:col-span-6">
            <img
              src="https://images.pexels.com/photos/6077797/pexels-photo-6077797.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
              alt="Legal Professional"
              className="rounded-lg shadow-[0_10px_40px_rgba(15,23,42,0.08)] w-full"
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-4 md:px-8 lg:px-12 py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-sm text-secondary font-semibold uppercase tracking-widest">Features</span>
            <h2 className="text-3xl md:text-4xl font-bold font-display tracking-tight mt-4 text-primary">Everything You Need for Legal Guidance</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-chat">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <MessageSquare className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">AI Chat Assistant</h3>
              <p className="text-base leading-relaxed text-slate-600">Chat with AI legal experts - judges, lawyers, and professors. Get instant answers to your legal questions.</p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-persona">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <Users className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">Multiple Personas</h3>
              <p className="text-base leading-relaxed text-slate-600">Choose between Judge, Lawyer, or Professor personas for specialized legal perspectives.</p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-multilingual">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <Zap className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">Multilingual Support</h3>
              <p className="text-base leading-relaxed text-slate-600">Ask questions in English, Hindi, or Gujarati. Get responses in your preferred language.</p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-upload">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <Upload className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">Document Upload</h3>
              <p className="text-base leading-relaxed text-slate-600">Upload legal documents (PDF, Word, Excel) for AI analysis and insights.</p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-voice">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <Mic className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">Voice Input</h3>
              <p className="text-base leading-relaxed text-slate-600">Ask questions using your voice. Our AI transcribes and responds instantly.</p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-100 shadow-sm hover:shadow-md group" data-testid="feature-card-pdf">
              <div className="w-12 h-12 bg-secondary/10 rounded-md flex items-center justify-center mb-4 group-hover:bg-secondary/20">
                <FileText className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold font-display text-primary mb-3">PDF Export</h3>
              <p className="text-base leading-relaxed text-slate-600">Generate and download PDF reports of your conversations for future reference.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="px-4 md:px-8 lg:px-12 py-16 md:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-sm text-secondary font-semibold uppercase tracking-widest">Pricing</span>
            <h2 className="text-3xl md:text-4xl font-bold font-display tracking-tight mt-4 text-primary">Simple, Transparent Pricing</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-lg relative overflow-hidden" data-testid="pricing-card-free">
              <div className="mb-6">
                <h3 className="text-2xl font-bold font-display text-primary mb-2">Free Plan</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-primary">₹0</span>
                  <span className="text-slate-500">/month</span>
                </div>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-slate-600">5 questions per month</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-slate-600">All personas available</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-slate-600">Multilingual support</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-slate-600">Basic document upload</span>
                </li>
              </ul>
              <Button
                onClick={handleLogin}
                className="w-full bg-white text-primary border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm font-medium px-6 py-3 rounded-md"
              >
                Get Started Free
              </Button>
            </div>
            <div className="bg-gradient-to-br from-primary to-slate-800 p-8 rounded-xl shadow-lg relative overflow-hidden" data-testid="pricing-card-paid">
              <div className="absolute top-4 right-4 bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-xs font-bold uppercase">
                Popular
              </div>
              <div className="mb-6">
                <h3 className="text-2xl font-bold font-display text-white mb-2">Pro Plan</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-white">₹199</span>
                  <span className="text-slate-300">/month</span>
                </div>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white font-semibold">Unlimited questions</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">All personas available</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">Multilingual support</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">Unlimited document uploads</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">Voice input & output</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">Unlimited PDF generation</span>
                </li>
                <li className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-secondary flex-shrink-0" />
                  <span className="text-white">Priority support</span>
                </li>
              </ul>
              <Button
                onClick={handleLogin}
                className="w-full bg-secondary text-secondary-foreground hover:bg-yellow-500 shadow-md hover:shadow-lg font-bold px-6 py-3 rounded-md uppercase tracking-wide text-sm"
              >
                Upgrade to Pro
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 md:px-8 lg:px-12 py-12 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Scale className="w-6 h-6 text-secondary" />
            <span className="text-xl font-display font-black">NyayaGPT</span>
          </div>
          <p className="text-sm text-slate-400">© 2025 NyayaGPT. All rights reserved. Democratizing legal knowledge in India.</p>
        </div>
      </footer>
    </div>
  );
}