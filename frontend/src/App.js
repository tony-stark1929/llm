import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import LandingPage from "@/pages/LandingPage";
import AuthCallback from "@/pages/AuthCallback";
import DashboardLayout from "@/components/DashboardLayout";
import MainDashboard from "@/pages/MainDashboard";
import LegalChat from "@/pages/LegalChat";
import DocumentAnalysis from "@/pages/DocumentAnalysis";
import DocumentGenerator from "@/pages/DocumentGenerator";
import Subscription from "@/pages/Subscription";
import ProfileSettings from "@/pages/ProfileSettings";
import AdminPanel from "@/pages/AdminPanel";
import "@/App.css";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
function AppRouter() {
  const location = useLocation();
  
  // Check URL fragment for session_id SYNCHRONOUSLY to prevent race conditions
  const hasSessionId = location.hash && location.hash.includes('session_id=');
  if (hasSessionId) {
    return <AuthCallback />;
  }
  
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<MainDashboard />} />
        <Route path="chat" element={<LegalChat />} />
        <Route path="analysis" element={<DocumentAnalysis />} />
        <Route path="generator" element={<DocumentGenerator />} />
        <Route path="subscription" element={<Subscription />} />
        <Route path="settings" element={<ProfileSettings />} />
        <Route path="admin" element={<AdminPanel />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
      <Toaster />
    </div>
  );
}