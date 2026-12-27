import { supabase, isSupabaseConfigured } from './supabase';
import { PDF_CHAPTERS, PDF_QUESTIONS } from '../data';
import type { Chapter, ChapterWithCounts, Question } from '../types';

export interface HomeData {
  chapters: ChapterWithCounts[];
  allQuestionIds: string[];
  importantQuestionIds: string[];
  isDemoMode: boolean;
}

function buildChapterSummaries(
  chapters: Chapter[],
  questions: Pick<Question, 'id' | 'chapter_id' | 'mark_type' | 'is_important'>[]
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
    isDemoMode: !isSupabaseConfigured,
  };
}

export async function fetchHomeData(): Promise<HomeData> {
  if (!supabase) {
    return buildChapterSummaries(PDF_CHAPTERS, PDF_QUESTIONS);
  }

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

  // If Supabase is connected but empty, gracefully fall back to the bundled PDF study material
  if (!chaptersRes.data || chaptersRes.data.length === 0) {
    return buildChapterSummaries(PDF_CHAPTERS, PDF_QUESTIONS);
  }

  return buildChapterSummaries(
    (chaptersRes.data ?? []) as Chapter[],
    (questionsRes.data ?? []) as Pick<
      Question,
      'id' | 'chapter_id' | 'mark_type' | 'is_important'
    >[]
  );
}

export async function fetchChapterStudyData(chapterId: string): Promise<{
  chapter: Chapter | null;
  questions: Question[];
  isDemoMode: boolean;
}> {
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

