import { Navigate, Route, Routes } from 'react-router-dom';
import { BugDrop } from '@bugdrop-js/react';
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

const bugdropEndpoint = import.meta.env.VITE_BUGDROP_ENDPOINT?.trim() ?? '';
const bugdropProjectKey =
  import.meta.env.VITE_BUGDROP_PROJECT_KEY?.trim() || '12th-economics-tamil';
const isBugDropConfigured =
  Boolean(bugdropEndpoint) &&
  !bugdropEndpoint.includes('your-bugdrop-server.vercel.app');

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/chapters" element={<ChaptersPage />} />
        <Route path="/materials" element={<MaterialsPage />} />
        <Route path="/practice/:mark" element={<MarkPracticePage />} />
        <Route path="/tests" element={<PracticeTestPage />} />
        <Route path="/bookmarks" element={<BookmarksPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/chapter/:id" element={<StudyPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {isBugDropConfigured && (
        <BugDrop
          endpoint={bugdropEndpoint}
          projectKey={bugdropProjectKey}
          position="bottom-right"
          theme="light"
          accentColor="#6366f1"
          buttonLabel="பிழை தெரிவி"
          dialogTitle="பிழை அல்லது கருத்து தெரிவி"
          dialogSubtitle="ஏதேனும் பிழை அல்லது யோசனை இருந்தால் இங்கே பகிரவும்."
          successTitle="நன்றி! தகவல் கிடைத்தது"
          successMessage="உங்கள் கருத்தைப் பெற்றோம்; விரைவில் சரிசெய்வோம்."
          showBranding={false}
        />
      )}
    </>
  );
}
