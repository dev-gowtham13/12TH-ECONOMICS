export type MarkType = '1m' | '2m' | '5m';

export interface Chapter {
  id: string;
  chapter_no: number;
  title_ta: string;
  created_at?: string;
}

export interface Question {
  id: string;
  chapter_id: string;
  mark_type: MarkType;
  question_ta: string;
  options_ta: string[] | null;
  correct_option: number | null;
  answer_ta: string;
  is_important: boolean;
  sort_order: number;
  created_at?: string;
}

export interface BugReport {
  id: string;
  title: string;
  description: string;
  category?: string;
  page_url?: string;
  reporter_name?: string;
  reporter_email?: string;
  created_at: string;
}

export interface StudentUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash?: string;
  provider: 'email' | 'google';
  googleId?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface PasswordResetToken {
  tokenHash: string;
  userId: string;
  email: string;
  expiresAt: number;
}

export interface FillBlankAttempt {
  id: string;
  batchIndex: number;
  score: number;
  total: number;
  wrongQuestionIds: string[];
  createdAt: string;
}

export interface StudyStreaks {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null;
  dailyCounts: Record<string, number>;
}

export interface StudentLearningState {
  studentId: string;
  studentName: string;
  progressMap: Record<string, 'got_it' | 'practice'>;
  bookmarks: string[];
  oneMark: {
    selectedUnits: string[];
    currentBatchIndex: number;
    masteredIds: string[];
    retryQueue: string[];
  };
  twoMark: {
    selectedUnits: string[];
    currentBatchIndex: number;
    readingStages: Record<string, [boolean, boolean, boolean]>;
    testHistory: FillBlankAttempt[];
  };
  streaks?: StudyStreaks;
  updatedAt: string;
}

export interface Database {
  chapters: Chapter[];
  questions: Question[];
  reports: BugReport[];
  users: StudentUser[];
  resetTokens: PasswordResetToken[];
  studentProgress: Record<string, StudentLearningState>;
}
