import type { LearningMode, QuestionType, ShuffleMode } from '../types/platform';

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const SHUFFLE_MODE_LABELS: Record<ShuffleMode, { title: string; sub: string }> = {
  original: {
    title: 'Original Order (Default)',
    sub: 'Textbook chapter order & original option order',
  },
  mix_questions: {
    title: 'Mix Questions',
    sub: 'Randomize question order; keep original option order',
  },
  mix_options: {
    title: 'Mix Answer Options',
    sub: 'Keep textbook question order; randomize answer options',
  },
  mix_both: {
    title: 'Mix Both',
    sub: 'Randomize both question order and answer options',
  },
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, { label: string; short: string; marks: number }> = {
  mcq: { label: 'Multiple Choice (MCQ)', short: '1M MCQ', marks: 1 },
  very_short: { label: 'Very Short Answer', short: '2 Marks', marks: 2 },
  long: { label: 'Long Answer', short: '5 Marks', marks: 5 },
};

export const LEARNING_MODE_LABELS: Record<LearningMode, string> = {
  standard: 'Standard Retry Mode',
  incorrect_only: 'Incorrect Questions Only',
  interactive_2m: 'Interactive Fill-in-Blanks',
  match_following: 'Match the Following',
};

export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
