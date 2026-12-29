export type MarkType = '1m' | '2m' | '5m';

export type ProgressStatus = 'got_it' | 'practice';

export type StudyFilter = 'all' | 'important' | 'practice';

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

export interface ChapterWithCounts extends Chapter {
  counts: {
    '1m': number;
    '2m': number;
    '5m': number;
    total: number;
    important: number;
  };
  questionIds: string[];
}

export interface BulkQuestionInput {
  mark_type: MarkType;
  question_ta: string;
  options_ta?: string[] | null;
  correct_option?: number | null;
  answer_ta: string;
  is_important?: boolean;
  sort_order?: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  createdAt: string;
}

export type ReadingStages = [boolean, boolean, boolean];

export interface FillBlankAttempt {
  id: string;
  batchIndex: number;
  score: number;
  total: number;
  wrongQuestionIds: string[];
  createdAt: string;
}

export interface OneMarkBatchAttempt {
  id: string;
  batchIndex: number;
  score: number;
  total: number;
  correctIds: string[];
  wrongIds: string[];
  answers: Record<string, number>;
  createdAt: string;
}

export interface OneMarkSmartState {
  selectedUnits: string[];
  currentBatchIndex: number;
  masteredIds: string[];
  retryQueue: string[];
  unlockedBatchIndex?: number;
  completedBatches?: number[];
  draftAnswers?: Record<string, Record<string, number>>;
  attemptHistory?: OneMarkBatchAttempt[];
}

export interface TwoMarkSmartState {
  selectedUnits: string[];
  currentBatchIndex: number;
  readingStages: Record<string, ReadingStages>;
  testHistory: FillBlankAttempt[];
}

export interface StudyStreaks {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string;
  dailyCounts: Record<string, number>;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  provider: 'email' | 'google' | 'supabase';
  avatarUrl?: string;
  createdAt: string;
}

export interface SmartLearningState {
  studentId: string;
  studentName: string;
  oneMark: OneMarkSmartState;
  twoMark: TwoMarkSmartState;
  streaks?: StudyStreaks;
  updatedAt: string;
}
