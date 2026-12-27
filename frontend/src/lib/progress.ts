import type { ProgressStatus } from '../types';

const STORAGE_KEY = 'tn12_econ_progress_v1';
const BOOKMARKS_KEY = 'tn12_econ_bookmarks_v1';
const RECENT_KEY = 'tn12_econ_recent_chapters_v1';
const ACTIVITY_KEY = 'tn12_econ_activity_v1';
const PREFS_KEY = 'tn12_econ_prefs_v1';

export type ProgressMap = Record<string, ProgressStatus>;
export type FontSizePref = 'sm' | 'md' | 'lg';

export interface UserPrefs {
  studentName: string;
  fontSize: FontSizePref;
}

export function loadProgress(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as ProgressMap;
  } catch {
    return {};
  }
}

export function saveProgress(map: ProgressMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function setQuestionStatus(
  current: ProgressMap,
  questionId: string,
  status: ProgressStatus
): ProgressMap {
  const next: ProgressMap = { ...current, [questionId]: status };
  saveProgress(next);
  recordTodayActivity(1);
  return next;
}

export function clearAllProgress(): ProgressMap {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    // ignore
  }
  return {};
}

export function countGotIt(map: ProgressMap, ids: string[]): number {
  let total = 0;
  for (const id of ids) {
    if (map[id] === 'got_it') total += 1;
  }
  return total;
}

export function countPractice(map: ProgressMap, ids: string[]): number {
  let total = 0;
  for (const id of ids) {
    if (map[id] === 'practice') total += 1;
  }
  return total;
}

// ---------- Bookmarks (localStorage) ----------
export function loadBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(ids: string[]): void {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function toggleBookmark(current: string[], questionId: string): string[] {
  const exists = current.includes(questionId);
  const next = exists
    ? current.filter((id) => id !== questionId)
    : [questionId, ...current];
  saveBookmarks(next);
  return next;
}

export function clearAllBookmarks(): string[] {
  try {
    window.localStorage.removeItem(BOOKMARKS_KEY);
  } catch {
    // ignore
  }
  return [];
}

// ---------- Recently Visited Chapters ----------
export function loadRecentChapters(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function recordRecentChapter(chapterId: string): string[] {
  const current = loadRecentChapters();
  const next = [chapterId, ...current.filter((id) => id !== chapterId)].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// ---------- Daily Study Activity (honest real tracking only) ----------
function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadActivity(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, number>;
  } catch {
    return {};
  }
}

export function recordTodayActivity(increment = 1): void {
  const key = todayKey();
  const map = loadActivity();
  map[key] = (Number(map[key]) || 0) + increment;
  try {
    window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

const TAMIL_DAYS = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

export interface DayActivity {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
}

export function getLast7DaysActivity(): DayActivity[] {
  const map = loadActivity();
  const days: DayActivity[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = todayKey(d);
    days.push({
      key,
      label: TAMIL_DAYS[d.getDay()],
      count: Number(map[key]) || 0,
      isToday: i === 0,
    });
  }
  return days;
}

// ---------- Student Display Preferences ----------
export function loadPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { studentName: '', fontSize: 'md' };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    const fontSize: FontSizePref =
      parsed.fontSize === 'sm' || parsed.fontSize === 'lg' ? parsed.fontSize : 'md';
    return {
      studentName: typeof parsed.studentName === 'string' ? parsed.studentName : '',
      fontSize,
    };
  } catch {
    return { studentName: '', fontSize: 'md' };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
  applyFontSize(prefs.fontSize);
}

export function applyFontSize(size: FontSizePref): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.fontSize = size;
  }
}
