import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { BugDrop } from '@bugdrop-js/react';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import { DashboardPage } from './pages/DashboardPage';
import { ChaptersPage } from './pages/ChaptersPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { LearningSetupPage } from './pages/LearningSetupPage';
import { LearningSessionPage } from './pages/LearningSessionPage';
import { LearningResultsPage } from './pages/LearningResultsPage';
import { RealExamSetupPage } from './pages/RealExamSetupPage';
import { RealExamInstructionsPage } from './pages/RealExamInstructionsPage';
import { RealExamTakePage } from './pages/RealExamTakePage';
import { RealExamResultsPage } from './pages/RealExamResultsPage';
import { ExamHistoryPage } from './pages/ExamHistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

const bugdropEndpoint = import.meta.env.VITE_BUGDROP_ENDPOINT?.trim() ?? '';
const bugdropProjectKey =
  import.meta.env.VITE_BUGDROP_PROJECT_KEY?.trim() || '12th-economics-tamil';
const isBugDropConfigured =
  Boolean(bugdropEndpoint) &&
  !bugdropEndpoint.includes('your-bugdrop-server.vercel.app');

const withLayout = (node: ReactNode) => (
  <ProtectedRoute>
    <AppLayout>{node}</AppLayout>
  </ProtectedRoute>
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route path="/dashboard" element={withLayout(<DashboardPage />)} />
          <Route path="/chapters" element={withLayout(<ChaptersPage />)} />
          <Route path="/questions" element={withLayout(<QuestionsPage />)} />
          <Route path="/learning/setup" element={withLayout(<LearningSetupPage />)} />
          <Route path="/learning/session/:sessionId" element={withLayout(<LearningSessionPage />)} />
          <Route path="/learning/results/:sessionId" element={withLayout(<LearningResultsPage />)} />
          <Route path="/exam/setup" element={withLayout(<RealExamSetupPage />)} />
          <Route path="/exam/instructions" element={withLayout(<RealExamInstructionsPage />)} />
          {/* Full-screen isolated Real Exam portal (no sidebar) */}
          <Route
            path="/exam/take/:examId"
            element={
              <ProtectedRoute>
                <RealExamTakePage />
              </ProtectedRoute>
            }
          />
          <Route path="/exam/results/:examId" element={withLayout(<RealExamResultsPage />)} />
          <Route path="/history" element={withLayout(<ExamHistoryPage />)} />
          <Route path="/profile" element={withLayout(<ProfilePage />)} />
          <Route path="/admin" element={withLayout(<AdminPage />)} />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        {isBugDropConfigured && (
          <BugDrop
            endpoint={bugdropEndpoint}
            projectKey={bugdropProjectKey}
            position="bottom-right"
            theme="light"
            accentColor="#B79E7E"
            buttonLabel="Report Issue"
            dialogTitle="Report an Issue or Feedback"
            dialogSubtitle="Share any bug or suggestion to help us improve."
            successTitle="Thank you! Feedback received"
            successMessage="We have received your message and will review it shortly."
            showBranding={false}
          />
        )}
      </AuthProvider>
    </MotionConfig>
  );
}
