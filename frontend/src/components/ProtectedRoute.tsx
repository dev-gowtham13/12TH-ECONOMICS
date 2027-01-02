import { Navigate, useLocation } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F0EADA] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 bg-cream px-8 py-7 rounded-2xl border border-sand-border shadow-editorial-lg">
          <div className="w-12 h-12 rounded-xl bg-espresso flex items-center justify-center text-champagne shadow-sm">
            <GraduationCap className="w-6 h-6 animate-pulse" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-espresso">Verifying your session...</p>
            <p className="text-xs text-espresso-secondary mt-1">Class 12 Economics Platform</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
