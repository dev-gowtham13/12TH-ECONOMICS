import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { BugDrop } from '@bugdrop-js/react';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { ChaptersPage } from './pages/ChaptersPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { MarkPracticePage } from './pages/MarkPracticePage';
import { PracticeTestPage } from './pages/PracticeTestPage';
import { BookmarksPage } from './pages/BookmarksPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyPage } from './pages/StudyPage';
import { AdminPage } from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AuthCallbackPage from './pages/AuthCallbackPage';

const bugdropEndpoint = import.meta.env.VITE_BUGDROP_ENDPOINT?.trim() ?? '';
const bugdropProjectKey =
  import.meta.env.VITE_BUGDROP_PROJECT_KEY?.trim() || '12th-economics-tamil';
const isBugDropConfigured =
  Boolean(bugdropEndpoint) &&
  !bugdropEndpoint.includes('your-bugdrop-server.vercel.app');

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

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chapters"
            element={
              <ProtectedRoute>
                <ChaptersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/materials"
            element={
              <ProtectedRoute>
                <MaterialsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/practice/:mark"
            element={
              <ProtectedRoute>
                <MarkPracticePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tests"
            element={
              <ProtectedRoute>
                <PracticeTestPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookmarks"
            element={
              <ProtectedRoute>
                <BookmarksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/progress"
            element={
              <ProtectedRoute>
                <ProgressPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chapter/:id"
            element={
              <ProtectedRoute>
                <StudyPage />
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {isBugDropConfigured && (
          <BugDrop
            endpoint={bugdropEndpoint}
            projectKey={bugdropProjectKey}
            position="bottom-right"
            theme="light"
            accentColor="#62A7EA"
            buttonLabel="பிழை தெரிவி"
            dialogTitle="பிழை அல்லது கருத்து தெரிவி"
            dialogSubtitle="ஏதேனும் பிழை அல்லது யோசனை இருந்தால் இங்கே பகிரவும்."
            successTitle="நன்றி! தகவல் கிடைத்தது"
            successMessage="உங்கள் கருத்தைப் பெற்றோம்; விரைவில் சரிசெய்வோம்."
            showBranding={false}
          />
        )}
      </AuthProvider>
    </MotionConfig>
  );
}
