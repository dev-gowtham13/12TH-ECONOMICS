import type {
  FillBlankAttempt,
  OneMarkSmartState,
  ReadingStages,
  SmartLearningState,
  StudentProfile,
  StudyStreaks,
  TwoMarkSmartState,
} from '../types';
import {
  loadBookmarks,
  loadPrefs,
  loadProgress,
  saveBookmarks,
  savePrefs,
  saveProgress,
  type ProgressMap,
} from './progress';
import { isSupabaseConfigured, supabase } from './supabase';

const STUDENTS_LIST_KEY = 'tn12_econ_students_v1';
const ACTIVE_STUDENT_KEY = 'tn12_econ_active_student_v1';
const SMART_PREFIX = 'tn12_econ_smart_v1_';
const PROGRESS_PREFIX = 'tn12_econ_progress_student_v1_';
const BOOKMARKS_PREFIX = 'tn12_econ_bookmarks_student_v1_';
const AUTH_TOKEN_KEY = 'tn12_econ_auth_token_v1';

const DEFAULT_PROD_API_URL = 'https://12-th-economics-2567.vercel.app';
const apiBaseUrl = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.PROD ? DEFAULT_PROD_API_URL : 'http://127.0.0.1:4000')
).replace(/\/+$/, '');

export function getAuthApiBaseUrl(): string {
  return apiBaseUrl;
}

export function getAuthToken(): string | null {
  try {
    return (
      window.localStorage.getItem(AUTH_TOKEN_KEY) ||
      window.sessionStorage.getItem(AUTH_TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export function setAuthToken(token: string, rememberMe = true): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    if (rememberMe) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  } catch {
    // ignore
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

function defaultStreaks(): StudyStreaks {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastStudyDate: '',
    dailyCounts: {},
  };
}

function bumpTodayStreak(prev?: StudyStreaks): StudyStreaks {
  const base = prev ? { ...prev, dailyCounts: { ...(prev.dailyCounts || {}) } } : defaultStreaks();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(
    yesterdayDate.getMonth() + 1
  ).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  base.dailyCounts[today] = (base.dailyCounts[today] || 0) + 1;
  if (base.lastStudyDate === today) {
    base.currentStreak = Math.max(1, base.currentStreak);
  } else if (base.lastStudyDate === yesterday) {
    base.currentStreak = base.currentStreak + 1;
  } else {
    base.currentStreak = 1;
  }
  base.longestStreak = Math.max(base.longestStreak, base.currentStreak);
  base.lastStudyDate = today;
  return base;
}

function defaultOneMark(): OneMarkSmartState {
  return {
    selectedUnits: [],
    currentBatchIndex: 0,
    masteredIds: [],
    retryQueue: [],
    unlockedBatchIndex: 0,
    completedBatches: [],
    draftAnswers: {},
    attemptHistory: [],
  };
}

function defaultTwoMark(): TwoMarkSmartState {
  return {
    selectedUnits: [],
    currentBatchIndex: 0,
    readingStages: {},
    testHistory: [],
  };
}

export function getActiveStudentId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_STUDENT_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export function listStudentProfiles(): StudentProfile[] {
  try {
    const raw = window.localStorage.getItem(STUDENTS_LIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudentProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const prefs = loadPrefs();
  const initial: StudentProfile[] = [
    {
      id: 'default',
      name: prefs.studentName.trim() || 'மாணவர் 1',
      createdAt: new Date().toISOString(),
    },
  ];
  try {
    window.localStorage.setItem(STUDENTS_LIST_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function saveStudentProfiles(list: StudentProfile[]): void {
  try {
    window.localStorage.setItem(STUDENTS_LIST_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function createStudentProfile(name: string): StudentProfile {
  const cleanName = name.trim() || 'புதிய மாணவர்';
  const id = `stu-${Date.now().toString(36)}`;
  const profile: StudentProfile = {
    id,
    name: cleanName,
    createdAt: new Date().toISOString(),
  };
  const list = [...listStudentProfiles(), profile];
  saveStudentProfiles(list);
  switchStudentProfile(id);
  return profile;
}

export function switchStudentProfile(studentId: string): void {
  const currentId = getActiveStudentId();
  // Snapshot current student's progressMap & bookmarks before switching
  try {
    window.localStorage.setItem(
      `${PROGRESS_PREFIX}${currentId}`,
      JSON.stringify(loadProgress())
    );
    window.localStorage.setItem(
      `${BOOKMARKS_PREFIX}${currentId}`,
      JSON.stringify(loadBookmarks())
    );
  } catch {
    // ignore
  }

  try {
    window.localStorage.setItem(ACTIVE_STUDENT_KEY, studentId);
  } catch {
    // ignore
  }

  // Restore target student's progressMap & bookmarks into active keys
  try {
    const rawProg = window.localStorage.getItem(`${PROGRESS_PREFIX}${studentId}`);
    saveProgress(rawProg ? (JSON.parse(rawProg) as ProgressMap) : {});
    const rawBm = window.localStorage.getItem(`${BOOKMARKS_PREFIX}${studentId}`);
    saveBookmarks(rawBm ? (JSON.parse(rawBm) as string[]) : []);
  } catch {
    saveProgress({});
    saveBookmarks([]);
  }

  const profiles = listStudentProfiles();
  const target = profiles.find((p) => p.id === studentId);
  const prefs = loadPrefs();
  savePrefs({ ...prefs, studentName: target?.name ?? '' });

  window.dispatchEvent(new Event('tn12-prefs-updated'));
  window.dispatchEvent(new Event('tn12-bookmarks-updated'));
  window.dispatchEvent(new Event('tn12-student-switched'));
}

export function bindAuthenticatedStudent(userId: string, fullName: string): void {
  const cleanName = fullName.trim() || 'மாணவர்';
  const profiles = listStudentProfiles();
  const existing = profiles.find((p) => p.id === userId);
  if (!existing) {
    saveStudentProfiles([
      ...profiles,
      { id: userId, name: cleanName, createdAt: new Date().toISOString() },
    ]);
  } else if (existing.name !== cleanName) {
    saveStudentProfiles(
      profiles.map((p) => (p.id === userId ? { ...p, name: cleanName } : p))
    );
  }
  if (getActiveStudentId() !== userId) {
    switchStudentProfile(userId);
  } else {
    const prefs = loadPrefs();
    if (prefs.studentName !== cleanName) {
      savePrefs({ ...prefs, studentName: cleanName });
      window.dispatchEvent(new Event('tn12-prefs-updated'));
    }
  }
}

export function loadSmartLearningState(studentId = getActiveStudentId()): SmartLearningState {
  const profiles = listStudentProfiles();
  const profile = profiles.find((p) => p.id === studentId);
  const fallback: SmartLearningState = {
    studentId,
    studentName: profile?.name || loadPrefs().studentName || 'மாணவர் 1',
    oneMark: defaultOneMark(),
    twoMark: defaultTwoMark(),
    streaks: defaultStreaks(),
    updatedAt: new Date().toISOString(),
  };

  try {
    const raw = window.localStorage.getItem(`${SMART_PREFIX}${studentId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SmartLearningState>;
    return {
      studentId,
      studentName: parsed.studentName || fallback.studentName,
      oneMark: {
        ...defaultOneMark(),
        ...(parsed.oneMark ?? {}),
      },
      twoMark: {
        ...defaultTwoMark(),
        ...(parsed.twoMark ?? {}),
      },
      streaks: parsed.streaks ?? fallback.streaks,
      updatedAt: parsed.updatedAt || fallback.updatedAt,
    };
  } catch {
    return fallback;
  }
}

export function saveSmartLearningState(state: SmartLearningState): void {
  const next: SmartLearningState = {
    ...state,
    streaks: bumpTodayStreak(state.streaks),
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(
      `${SMART_PREFIX}${next.studentId}`,
      JSON.stringify(next)
    );
    window.localStorage.setItem(
      `${PROGRESS_PREFIX}${next.studentId}`,
      JSON.stringify(loadProgress())
    );
    window.localStorage.setItem(
      `${BOOKMARKS_PREFIX}${next.studentId}`,
      JSON.stringify(loadBookmarks())
    );
  } catch {
    // ignore
  }

  // Sync to Supabase if configured
  if (isSupabaseConfigured && supabase) {
    void supabase
      .from('student_learning_progress')
      .upsert(
        {
          user_id: next.studentId,
          student_name: next.studentName,
          progress_map: loadProgress(),
          bookmarks: loadBookmarks(),
          one_mark: next.oneMark,
          two_mark: next.twoMark,
          streaks: next.streaks,
          updated_at: next.updatedAt,
        },
        { onConflict: 'user_id' }
      )
      .then(() => undefined, () => undefined);
    return;
  }

  // Best-effort background sync to authenticated Express backend
  const token = getAuthToken();
  if (apiBaseUrl && token) {
    void fetch(
      `${apiBaseUrl}/api/student/${encodeURIComponent(next.studentId)}/learning`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentName: next.studentName,
          progressMap: loadProgress(),
          bookmarks: loadBookmarks(),
          oneMark: next.oneMark,
          twoMark: next.twoMark,
          streaks: next.streaks,
        }),
      }
    ).catch(() => {
      // Offline / localStorage remains source of truth
    });
  }
}

export async function hydrateSmartLearningFromServer(
  studentId = getActiveStudentId()
): Promise<SmartLearningState> {
  const local = loadSmartLearningState(studentId);

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('student_learning_progress')
        .select('*')
        .eq('user_id', studentId)
        .maybeSingle();
      if (!error && data) {
        const remoteUpdated = Date.parse((data.updated_at as string) || '');
        const localUpdated = Date.parse(local.updatedAt || '');
        if (
          Number.isFinite(remoteUpdated) &&
          (!Number.isFinite(localUpdated) || remoteUpdated > localUpdated)
        ) {
          const merged: SmartLearningState = {
            studentId,
            studentName: (data.student_name as string) || local.studentName,
            oneMark: { ...defaultOneMark(), ...((data.one_mark as OneMarkSmartState) ?? {}) },
            twoMark: { ...defaultTwoMark(), ...((data.two_mark as TwoMarkSmartState) ?? {}) },
            streaks: (data.streaks as StudyStreaks) ?? local.streaks,
            updatedAt: (data.updated_at as string) || local.updatedAt,
          };
          if (data.progress_map) saveProgress(data.progress_map as ProgressMap);
          if (Array.isArray(data.bookmarks)) saveBookmarks(data.bookmarks as string[]);
          window.localStorage.setItem(`${SMART_PREFIX}${studentId}`, JSON.stringify(merged));
          return merged;
        }
      }
    } catch {
      // Ignore network error
    }
    return local;
  }

  const token = getAuthToken();
  if (!apiBaseUrl || !token) return local;

  try {
    const res = await fetch(
      `${apiBaseUrl}/api/student/${encodeURIComponent(studentId)}/learning`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) return local;
    const payload = (await res.json()) as {
      state:
        | (SmartLearningState & {
            progressMap?: ProgressMap;
            bookmarks?: string[];
            streaks?: StudyStreaks;
          })
        | null;
    };
    if (!payload.state) return local;

    const remoteUpdated = Date.parse(payload.state.updatedAt || '');
    const localUpdated = Date.parse(local.updatedAt || '');
    if (
      Number.isFinite(remoteUpdated) &&
      (!Number.isFinite(localUpdated) || remoteUpdated > localUpdated)
    ) {
      const merged: SmartLearningState = {
        studentId,
        studentName: payload.state.studentName || local.studentName,
        oneMark: { ...defaultOneMark(), ...(payload.state.oneMark ?? {}) },
        twoMark: { ...defaultTwoMark(), ...(payload.state.twoMark ?? {}) },
        streaks: payload.state.streaks ?? local.streaks,
        updatedAt: payload.state.updatedAt,
      };
      if (payload.state.progressMap) {
        saveProgress(payload.state.progressMap);
      }
      if (Array.isArray(payload.state.bookmarks)) {
        saveBookmarks(payload.state.bookmarks);
      }
      window.localStorage.setItem(
        `${SMART_PREFIX}${studentId}`,
        JSON.stringify(merged)
      );
      return merged;
    }
  } catch {
    // Ignore network error, return local
  }
  return local;
}

export function getQuestionReadingStages(
  state: SmartLearningState,
  questionId: string
): ReadingStages {
  return state.twoMark.readingStages[questionId] ?? [false, false, false];
}

export function toggleReadingStage(
  state: SmartLearningState,
  questionId: string,
  stageIndex: 0 | 1 | 2
): SmartLearningState {
  const prev = getQuestionReadingStages(state, questionId);
  if (prev[stageIndex]) {
    // Already completed — prevent accidental duplicate counting / unmarking
    return state;
  }
  const updatedStages: ReadingStages = [...prev] as ReadingStages;
  updatedStages[stageIndex] = true;
  const next: SmartLearningState = {
    ...state,
    twoMark: {
      ...state.twoMark,
      readingStages: {
        ...state.twoMark.readingStages,
        [questionId]: updatedStages,
      },
    },
  };
  saveSmartLearningState(next);
  return next;
}

export function appendTwoMarkTestAttempt(
  state: SmartLearningState,
  attempt: FillBlankAttempt
): SmartLearningState {
  const next: SmartLearningState = {
    ...state,
    twoMark: {
      ...state.twoMark,
      testHistory: [attempt, ...state.twoMark.testHistory].slice(0, 30),
    },
  };
  saveSmartLearningState(next);
  return next;
}
