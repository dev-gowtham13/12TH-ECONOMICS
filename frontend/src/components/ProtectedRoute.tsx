import { Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EFF6FF] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4 bg-white px-8 py-7 rounded-2xl border border-[#DBEAFE] shadow-lg"
        >
          <div className="w-12 h-12 rounded-xl bg-[#0C1B48] flex items-center justify-center text-[#F7EA1E] shadow-md">
            <GraduationCap className="w-6 h-6 animate-pulse" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-[#0C1B48]">உங்கள் கணக்கு சரிபார்க்கப்படுகிறது...</p>
            <p className="text-xs text-[#64748B] mt-1">பொருளியல் கற்றல் தளம்</p>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
