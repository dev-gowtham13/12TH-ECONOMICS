import { supabase, isSupabaseConfigured } from './supabase';
import { PDF_CHAPTERS, PDF_QUESTIONS } from '../data';
import type { Chapter, ChapterWithCounts, Question } from '../types';

const DEFAULT_PROD_API_URL = 'https://12-th-economics-2567.vercel.app';
const apiBaseUrl = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.PROD ? DEFAULT_PROD_API_URL : '')
).replace(/\/+$/, '');

export const isApiConfigured = Boolean(apiBaseUrl);

export interface HomeData {
  chapters: ChapterWithCounts[];
  allQuestionIds: string[];
  importantQuestionIds: string[];
  isDemoMode: boolean;
}

function buildChapterSummaries(
  chapters: Chapter[],
  questions: Pick<Question, 'id' | 'chapter_id' | 'mark_type' | 'is_important'>[],
  isDemoMode: boolean
): HomeData {
  const byChapter = new Map<string, ChapterWithCounts>();

  for (const ch of chapters) {
    byChapter.set(ch.id, {
      ...ch,
      counts: { '1m': 0, '2m': 0, '5m': 0, total: 0, important: 0 },
      questionIds: [],
    });
  }

  const allQuestionIds: string[] = [];
  const importantQuestionIds: string[] = [];

  for (const q of questions) {
    allQuestionIds.push(q.id);
    if (q.is_important) importantQuestionIds.push(q.id);

    const entry = byChapter.get(q.chapter_id);
    if (!entry) continue;
    entry.counts[q.mark_type] += 1;
    entry.counts.total += 1;
    if (q.is_important) entry.counts.important += 1;
    entry.questionIds.push(q.id);
  }

  return {
    chapters: Array.from(byChapter.values()).sort(
      (a, b) => a.chapter_no - b.chapter_no
    ),
    allQuestionIds,
    importantQuestionIds,
    isDemoMode,
  };
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`);
  if (!res.ok) {
    throw new Error(`API error (${res.status}) while loading ${path}`);
  }
  return (await res.json()) as T;
}

export async function fetchHomeData(): Promise<HomeData> {
  // 1) Separate Express backend API (VITE_API_URL)
  if (isApiConfigured) {
    try {
      const payload = await fetchJson<{
        chapters: Chapter[];
        questions: Pick<Question, 'id' | 'chapter_id' | 'mark_type' | 'is_important'>[];
      }>('/api/home');
      return buildChapterSummaries(payload.chapters, payload.questions, false);
    } catch {
      // Graceful fallback so students never see a blank screen if backend sleeps
    }
  }

  // 2) Direct Supabase connection (if configured)
  if (supabase) {
    const [chaptersRes, questionsRes] = await Promise.all([
      supabase
        .from('chapters')
        .select('id, chapter_no, title_ta, created_at')
        .order('chapter_no', { ascending: true }),
      supabase
        .from('questions')
        .select('id, chapter_id, mark_type, is_important'),
    ]);

    if (chaptersRes.error) throw new Error(chaptersRes.error.message);
    if (questionsRes.error) throw new Error(questionsRes.error.message);

    if (chaptersRes.data && chaptersRes.data.length > 0) {
      return buildChapterSummaries(
        chaptersRes.data as Chapter[],
        (questionsRes.data ?? []) as Pick<
          Question,
          'id' | 'chapter_id' | 'mark_type' | 'is_important'
        >[],
        false
      );
    }
  }

  // 3) Bundled 12-chapter study material fallback
  return buildChapterSummaries(PDF_CHAPTERS, PDF_QUESTIONS, !isSupabaseConfigured);
}

export async function fetchChapterStudyData(chapterId: string): Promise<{
  chapter: Chapter | null;
  questions: Question[];
  isDemoMode: boolean;
}> {
  if (isApiConfigured) {
    try {
      const payload = await fetchJson<{
        chapter: Chapter | null;
        questions: Question[];
      }>(`/api/chapters/${encodeURIComponent(chapterId)}`);
      return {
        chapter: payload.chapter,
        questions: payload.questions,
        isDemoMode: false,
      };
    } catch {
      // Fall through to Supabase / bundled dataset
    }
  }

  if (!supabase || chapterId.startsWith('ch-')) {
    const chapter = PDF_CHAPTERS.find((c) => c.id === chapterId) ?? null;
    const questions = PDF_QUESTIONS.filter(
      (q) => q.chapter_id === chapterId
    ).sort((a, b) => a.sort_order - b.sort_order);
    return { chapter, questions, isDemoMode: !isSupabaseConfigured };
  }

  const [chapterRes, questionsRes] = await Promise.all([
    supabase
      .from('chapters')
      .select('id, chapter_no, title_ta, created_at')
      .eq('id', chapterId)
      .maybeSingle(),
    supabase
      .from('questions')
      .select('*')
      .eq('chapter_id', chapterId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (chapterRes.error) throw new Error(chapterRes.error.message);
  if (questionsRes.error) throw new Error(questionsRes.error.message);

  return {
    chapter: (chapterRes.data as Chapter | null) ?? null,
    questions: (questionsRes.data ?? []) as Question[],
    isDemoMode: false,
  };
}

export async function fetchAllStudyData(): Promise<{
  chapters: Chapter[];
  questions: Question[];
  isDemoMode: boolean;
}> {
  if (isApiConfigured) {
    try {
      const payload = await fetchJson<{
        chapters: Chapter[];
        questions: Question[];
      }>('/api/all');
      return {
        chapters: payload.chapters,
        questions: payload.questions,
        isDemoMode: false,
      };
    } catch {
      // Fall through to Supabase / bundled dataset
    }
  }

  if (!supabase) {
    return {
      chapters: PDF_CHAPTERS,
      questions: PDF_QUESTIONS,
      isDemoMode: true,
    };
  }

  const [chaptersRes, questionsRes] = await Promise.all([
    supabase
      .from('chapters')
      .select('id, chapter_no, title_ta, created_at')
      .order('chapter_no', { ascending: true }),
    supabase
      .from('questions')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (chaptersRes.error) throw new Error(chaptersRes.error.message);
  if (questionsRes.error) throw new Error(questionsRes.error.message);

  if (!chaptersRes.data || chaptersRes.data.length === 0) {
    return {
      chapters: PDF_CHAPTERS,
      questions: PDF_QUESTIONS,
      isDemoMode: true,
    };
  }

  return {
    chapters: (chaptersRes.data ?? []) as Chapter[],
    questions: (questionsRes.data ?? []) as Question[],
    isDemoMode: false,
  };
}
