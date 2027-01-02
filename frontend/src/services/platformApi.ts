import { PDF_CHAPTERS, PDF_QUESTIONS } from '../data';
import type { MarkType, Question } from '../types';
import type {
  ActiveLearningSessionSummary,
  ChapterSummary,
  DashboardProgress,
  ExamQuestionItem,
  ExamResultDetail,
  ExamSession,
  InteractiveSpec,
  LearningMode,
  LearningPendingBatchMatch,
  LearningSession,
  PlatformQuestion,
  QuestionOption,
  QuestionType,
  ShuffleMode,
} from '../types/platform';
import { OPTION_KEYS, shuffleArray } from '../utils/format';

const STORAGE_PREFIX = 'tn_econ_platform_v1_';

function mapMarkTypeToQuestionType(mark: MarkType): QuestionType {
  if (mark === '1m') return 'mcq';
  if (mark === '2m') return 'very_short';
  return 'long';
}

function getMarks(qt: QuestionType): number {
  if (qt === 'mcq') return 1;
  if (qt === 'very_short') return 2;
  return 5;
}

function extractAnswerPoints(answer: string): string[] {
  const lines = answer
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [answer.trim()].filter(Boolean);
  return lines.map((l) => l.replace(/^([•\-*–]|\d+\.)\s*/, '').trim()).filter(Boolean);
}

function buildInteractiveSpec(q: Question): InteractiveSpec | null {
  if (q.mark_type !== '2m') return null;
  const text = q.answer_ta.replace(/\s+/g, ' ').trim();
  const words = text.split(' ').filter(Boolean);
  if (words.length < 5) return null;

  // Pick 2-3 meaningful Tamil/English keyword tokens (not too short, not punctuation-only)
  const candidates: Array<{ idx: number; word: string }> = [];
  for (let i = 0; i < words.length; i++) {
    const clean = words[i].replace(/[.,;:!?()"'“”‘’]/g, '');
    if (clean.length >= 4 && !/^\d+$/.test(clean)) {
      candidates.push({ idx: i, word: clean });
    }
  }
  if (candidates.length < 2) return null;

  const targetCount = Math.min(3, Math.max(2, Math.floor(candidates.length / 4)));
  const step = Math.max(1, Math.floor(candidates.length / targetCount));
  const chosen: Array<{ idx: number; word: string }> = [];
  const usedWords = new Set<string>();
  for (let c = 0; c < candidates.length && chosen.length < targetCount; c += step) {
    const cand = candidates[c];
    if (!usedWords.has(cand.word.toLowerCase())) {
      chosen.push(cand);
      usedWords.add(cand.word.toLowerCase());
    }
  }
  if (chosen.length < 2) return null;

  chosen.sort((a, b) => a.idx - b.idx);
  const blankMap = new Map<number, number>();
  chosen.forEach((item, bi) => blankMap.set(item.idx, bi));

  const segments: InteractiveSpec['segments'] = [];
  let buf: string[] = [];
  for (let i = 0; i < words.length; i++) {
    if (blankMap.has(i)) {
      if (buf.length > 0) {
        segments.push({ type: 'text', content: buf.join(' ') + ' ' });
        buf = [];
      }
      segments.push({ type: 'blank', blank_index: blankMap.get(i)! });
      buf.push(' ');
    } else {
      buf.push(words[i]);
    }
  }
  if (buf.length > 0) {
    segments.push({ type: 'text', content: buf.join(' ') });
  }

  const expected = chosen.map((c) => c.word);
  // Add up to 2 distractors from same chapter 2m answers
  const distractorPool = PDF_QUESTIONS.filter(
    (other) => other.chapter_id === q.chapter_id && other.id !== q.id && other.mark_type === '2m'
  )
    .flatMap((o) =>
      o.answer_ta
        .replace(/\s+/g, ' ')
        .split(' ')
        .map((w) => w.replace(/[.,;:!?()"'“”‘’]/g, ''))
        .filter((w) => w.length >= 4 && !usedWords.has(w.toLowerCase()))
    );
  const distractors: string[] = [];
  for (const d of shuffleArray(distractorPool)) {
    if (distractors.length >= 2) break;
    if (!usedWords.has(d.toLowerCase())) {
      usedWords.add(d.toLowerCase());
      distractors.push(d);
    }
  }

  const allOptions = shuffleArray([...expected, ...distractors]).map((txt, idx) => ({
    id: `opt-${idx}`,
    text: txt,
  }));

  return {
    segments,
    blank_count: expected.length,
    options: allOptions,
    expected_answers: expected,
    hint_summary: expected.map((w) => `${w.slice(0, 2)}...`).join(' • '),
  };
}

// Build normalized Economics question catalog once
const CHAPTER_MAP = new Map(PDF_CHAPTERS.map((c) => [c.id, c]));

export const ALL_PLATFORM_QUESTIONS: PlatformQuestion[] = (() => {
  const counters = new Map<string, number>();
  return PDF_QUESTIONS.map((q) => {
    const ch = CHAPTER_MAP.get(q.chapter_id);
    const qt = mapMarkTypeToQuestionType(q.mark_type);
    const key = `${q.chapter_id}_${qt}`;
    const num = (counters.get(key) ?? 0) + 1;
    counters.set(key, num);

    let options: QuestionOption[] | null = null;
    let correctAnswer: string | null = null;
    if (q.options_ta && q.options_ta.length > 0) {
      options = q.options_ta.map((text, idx) => ({
        key: OPTION_KEYS[idx] || String(idx + 1),
        text,
      }));
      if (q.correct_option !== null && q.correct_option !== undefined) {
        correctAnswer = OPTION_KEYS[q.correct_option] || null;
      }
    }

    return {
      id: q.id,
      chapter_id: q.chapter_id,
      chapter_number: ch?.chapter_no ?? 0,
      chapter_title: ch?.title_ta ?? 'Unknown Chapter',
      question_number: String(num),
      question_type: qt,
      marks: getMarks(qt),
      question_text: q.question_ta,
      options,
      correct_answer: correctAnswer,
      answer_text: q.answer_ta,
      answer_points: extractAnswerPoints(q.answer_ta),
      is_important: q.is_important,
      sort_order: q.sort_order,
      interactive_2m: qt === 'very_short' ? buildInteractiveSpec(q) : null,
    };
  });
})();

const QUESTION_MAP = new Map(ALL_PLATFORM_QUESTIONS.map((q) => [q.id, q]));

export interface LocalStore {
  completedQuestionIds: string[];
  wrongQuestionIds: string[];
  bookmarkedQuestionIds: string[];
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  learningSessions: LearningSession[];
  examSessions: ExamSession[];
}

function getStorageKey(userId?: string): string {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

function readStore(userId?: string): LocalStore {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      return {
        completedQuestionIds: [],
        wrongQuestionIds: [],
        bookmarkedQuestionIds: [],
        totalAttempts: 0,
        correctAttempts: 0,
        wrongAttempts: 0,
        learningSessions: [],
        examSessions: [],
      };
    }
    return JSON.parse(raw) as LocalStore;
  } catch {
    return {
      completedQuestionIds: [],
      wrongQuestionIds: [],
      bookmarkedQuestionIds: [],
      totalAttempts: 0,
      correctAttempts: 0,
      wrongAttempts: 0,
      learningSessions: [],
      examSessions: [],
    };
  }
}

function writeStore(store: LocalStore, userId?: string): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function getQuestionById(id: string): PlatformQuestion | undefined {
  return QUESTION_MAP.get(id);
}

export function getChaptersWithProgress(userId?: string): ChapterSummary[] {
  const store = readStore(userId);
  const completed = new Set(store.completedQuestionIds);

  return PDF_CHAPTERS.map((ch) => {
    const qs = ALL_PLATFORM_QUESTIONS.filter((q) => q.chapter_id === ch.id);
    const done = qs.filter((q) => completed.has(q.id)).length;
    return {
      id: ch.id,
      chapter_number: ch.chapter_no,
      tamil_title: ch.title_ta,
      display_order: ch.chapter_no,
      total_questions: qs.length,
      completed_questions: done,
      remaining_questions: Math.max(0, qs.length - done),
      progress_percent: qs.length > 0 ? Math.round((done / qs.length) * 100) : 0,
      breakdown: {
        mcq: qs.filter((q) => q.question_type === 'mcq').length,
        very_short: qs.filter((q) => q.question_type === 'very_short').length,
        long: qs.filter((q) => q.question_type === 'long').length,
      },
    };
  });
}

export function getQuestionBank(params: {
  questionType?: QuestionType | 'all';
  chapterId?: string;
  search?: string;
  importantOnly?: boolean;
  bookmarkedOnly?: boolean;
  userId?: string;
}): PlatformQuestion[] {
  const store = readStore(params.userId);
  const bookmarked = new Set(store.bookmarkedQuestionIds);
  const qLower = (params.search || '').trim().toLowerCase();

  return ALL_PLATFORM_QUESTIONS.filter((q) => {
    if (params.questionType && params.questionType !== 'all' && q.question_type !== params.questionType) {
      return false;
    }
    if (params.chapterId && q.chapter_id !== params.chapterId) {
      return false;
    }
    if (params.importantOnly && !q.is_important) {
      return false;
    }
    if (params.bookmarkedOnly && !bookmarked.has(q.id)) {
      return false;
    }
    if (qLower) {
      const hay = `${q.question_text} ${q.answer_text} ${q.chapter_title} ${q.question_number}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
}

export function getBookmarkedIds(userId?: string): string[] {
  return readStore(userId).bookmarkedQuestionIds;
}

export function toggleBookmark(questionId: string, userId?: string): boolean {
  const store = readStore(userId);
  const exists = store.bookmarkedQuestionIds.includes(questionId);
  store.bookmarkedQuestionIds = exists
    ? store.bookmarkedQuestionIds.filter((id) => id !== questionId)
    : [...store.bookmarkedQuestionIds, questionId];
  writeStore(store, userId);
  return !exists;
}

function buildPendingMatch(batchQids: string[], batchNumber: number, roundNumber = 1): LearningPendingBatchMatch {
  const qs = batchQids
    .map((id) => QUESTION_MAP.get(id))
    .filter((q): q is PlatformQuestion => Boolean(q));
  const matchQuestions = qs.map((q, idx) => ({
    question_id: q.id,
    order_in_batch: idx + 1,
    chapter_number: q.chapter_number,
    question_number: q.question_number,
    question_type: q.question_type,
    marks: q.marks,
    question_text: q.question_text,
    is_matched: false,
    matched_answer_key: null,
    hint: {
      summary: `Chapter ${q.chapter_number} • ${q.marks} Mark${q.marks > 1 ? 's' : ''}`,
      clues: q.answer_points.slice(0, 1).map((p) => (p.length > 70 ? `${p.slice(0, 70)}...` : p)),
    },
  }));
  const shuffledAnswers = shuffleArray(qs).map((q, idx) => ({
    answer_key: q.id,
    label: OPTION_KEYS[idx] || String(idx + 1),
    answer_text: q.answer_text,
    is_matched: false,
  }));
  return {
    batch_number: batchNumber,
    round_number: roundNumber,
    total_pairs: qs.length,
    matched_qids: [],
    matched_answer_keys: [],
    wrong_qids: [],
    wrong_attempts_count: 0,
    total_match_attempts: 0,
    questions: matchQuestions,
    shuffled_answers: shuffledAnswers,
  };
}

function buildChapterLabel(chapterIds: string[]): string {
  if (chapterIds.length === 0 || chapterIds.length === PDF_CHAPTERS.length) {
    return 'All 12 Chapters (Full Syllabus)';
  }
  if (chapterIds.length === 1) {
    const ch = CHAPTER_MAP.get(chapterIds[0]);
    return ch ? `Ch ${ch.chapter_no}: ${ch.title_ta}` : 'Selected Chapter';
  }
  const nums = chapterIds
    .map((id) => CHAPTER_MAP.get(id)?.chapter_no)
    .filter((n): n is number => Boolean(n))
    .sort((a, b) => a - b);
  return `${chapterIds.length} Chapters (Ch ${nums.join(', ')})`;
}

export function createLearningSession(
  opts: {
    chapterIds: string[];
    questionTypes: QuestionType[];
    mode: LearningMode;
    shuffleMode: ShuffleMode;
  },
  userId?: string
): LearningSession {
  const store = readStore(userId);
  const wrongSet = new Set(store.wrongQuestionIds);
  const chapterFilter = opts.chapterIds.length > 0 ? new Set(opts.chapterIds) : null;
  const typeFilter = new Set(opts.questionTypes);

  let pool = ALL_PLATFORM_QUESTIONS.filter((q) => {
    if (chapterFilter && !chapterFilter.has(q.chapter_id)) return false;
    if (!typeFilter.has(q.question_type)) return false;
    if (opts.mode === 'incorrect_only' && !wrongSet.has(q.id)) return false;
    if (opts.mode === 'interactive_2m' && !q.interactive_2m) return false;
    return true;
  });

  if (opts.mode === 'incorrect_only' && pool.length === 0) {
    throw new Error('No incorrect questions found yet for the selected chapters. Complete a practice session first!');
  }
  if (pool.length === 0) {
    throw new Error('No questions match your selected chapters, types, and learning mode.');
  }

  if (opts.shuffleMode === 'mix_questions' || opts.shuffleMode === 'mix_both') {
    pool = shuffleArray(pool);
  }

  const optionOrders: Record<string, string[]> = {};
  if (opts.shuffleMode === 'mix_options' || opts.shuffleMode === 'mix_both') {
    for (const q of pool) {
      if (q.options && q.options.length > 0) {
        optionOrders[q.id] = shuffleArray(q.options.map((o) => o.key));
      }
    }
  }

  const isMcqRounds =
    opts.mode !== 'match_following' &&
    opts.mode !== 'interactive_2m' &&
    opts.questionTypes.length === 1 &&
    opts.questionTypes[0] === 'mcq';

  const batchSize = isMcqRounds ? Math.min(20, pool.length) : 5;
  const questionIds = pool.map((q) => q.id);
  const totalBatches = Math.ceil(questionIds.length / batchSize);
  const firstBatch = questionIds.slice(0, batchSize);
  const now = new Date().toISOString();

  const session: LearningSession = {
    id: `ls-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    chapter_ids: opts.chapterIds,
    chapter_title: buildChapterLabel(opts.chapterIds),
    question_types: opts.questionTypes,
    mode: opts.mode,
    shuffle_mode: opts.shuffleMode,
    learning_flow: isMcqRounds ? 'mcq_rounds' : 'batch_5',
    status: 'in_progress',
    question_ids: questionIds,
    option_orders: optionOrders,
    total_questions: questionIds.length,
    batch_size: batchSize,
    total_batches: totalBatches,
    current_batch: 1,
    batch_question_ids: firstBatch,
    batch_completed_ids: [],
    batch_first_try_results: {},
    batch_queue: isMcqRounds ? [] : [...firstBatch],
    retry_queue: [],
    completed_questions: [],
    round_number: 1,
    round_queue: isMcqRounds ? [...questionIds] : [],
    round_answered_ids: [],
    round_correct_ids: [],
    round_wrong_ids: [],
    first_attempt_correct_count: 0,
    required_retry_count: 0,
    total_attempts: 0,
    pending_batch_match:
      opts.mode === 'match_following' ? buildPendingMatch(firstBatch, 1, 1) : null,
    created_at: now,
    updated_at: now,
  };

  store.learningSessions = [session, ...store.learningSessions.slice(0, 29)];
  writeStore(store, userId);
  return session;
}

export function getLearningSession(sessionId: string, userId?: string): LearningSession | null {
  return readStore(userId).learningSessions.find((s) => s.id === sessionId) || null;
}

export function deleteLearningSession(sessionId: string, userId?: string): void {
  const store = readStore(userId);
  store.learningSessions = store.learningSessions.filter((s) => s.id !== sessionId);
  writeStore(store, userId);
}

export function saveLearningSession(session: LearningSession, userId?: string): void {
  const store = readStore(userId);
  const idx = store.learningSessions.findIndex((s) => s.id === session.id);
  const updated = { ...session, updated_at: new Date().toISOString() };
  if (idx >= 0) {
    store.learningSessions[idx] = updated;
  } else {
    store.learningSessions.unshift(updated);
  }
  writeStore(store, userId);
}

export function recordQuestionAttempt(
  questionId: string,
  isCorrect: boolean,
  userId?: string
): void {
  const store = readStore(userId);
  store.totalAttempts += 1;
  if (isCorrect) {
    store.correctAttempts += 1;
    if (!store.completedQuestionIds.includes(questionId)) {
      store.completedQuestionIds.push(questionId);
    }
    store.wrongQuestionIds = store.wrongQuestionIds.filter((id) => id !== questionId);
  } else {
    store.wrongAttempts += 1;
    if (!store.wrongQuestionIds.includes(questionId)) {
      store.wrongQuestionIds.push(questionId);
    }
  }
  writeStore(store, userId);
}

export function buildMatchBatchForSession(batchQids: string[], batchNumber: number, roundNumber = 1) {
  return buildPendingMatch(batchQids, batchNumber, roundNumber);
}

// ============================================================================
// Real Exam Engine
// ============================================================================

export function getExamAvailability() {
  const mcq = ALL_PLATFORM_QUESTIONS.filter((q) => q.question_type === 'mcq').length;
  const twoM = ALL_PLATFORM_QUESTIONS.filter((q) => q.question_type === 'very_short').length;
  const fiveM = ALL_PLATFORM_QUESTIONS.filter((q) => q.question_type === 'long').length;
  return {
    mcq_only_count: mcq,
    descriptive_count: twoM + fiveM,
    total_mixed_count: mcq + twoM + fiveM,
    by_type: { mcq, very_short: twoM, long: fiveM },
  };
}

export function createExamSession(
  opts: {
    title?: string;
    examMode: 'mcq_only' | 'mixed';
    questionCount: number;
    durationMinutes: number;
    chapterIds: string[];
  },
  userId?: string
): ExamSession {
  const store = readStore(userId);
  const chFilter = opts.chapterIds.length > 0 ? new Set(opts.chapterIds) : null;

  let pool = ALL_PLATFORM_QUESTIONS.filter((q) => {
    if (chFilter && !chFilter.has(q.chapter_id)) return false;
    if (opts.examMode === 'mcq_only' && q.question_type !== 'mcq') return false;
    return true;
  });

  if (pool.length === 0) {
    throw new Error('No questions available for the selected chapters and exam mode.');
  }

  pool = shuffleArray(pool).slice(0, Math.min(opts.questionCount, pool.length));
  const now = new Date();
  const durationSeconds = Math.max(60, opts.durationMinutes * 60);
  const endTime = new Date(now.getTime() + durationSeconds * 1000);

  const questions: ExamQuestionItem[] = pool.map((q, idx) => ({
    question_id: q.id,
    question_order: idx + 1,
    chapter_id: q.chapter_id,
    chapter_number: q.chapter_number,
    chapter_title: q.chapter_title,
    question_number: q.question_number,
    question_type: q.question_type,
    marks: q.marks,
    question_text: q.question_text,
    options: q.options,
    correct_answer: q.correct_answer,
    answer_text: q.answer_text,
    selected_answer: null,
    is_visited: idx === 0,
    is_answered: false,
    is_marked_for_review: false,
  }));

  const exam: ExamSession = {
    id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    exam_title:
      opts.title?.trim() ||
      `Class 12 Economics ${opts.examMode === 'mcq_only' ? 'MCQ' : 'Mixed'} Mock Exam (${questions.length} Qs)`,
    exam_mode: opts.examMode,
    include_descriptive: opts.examMode === 'mixed',
    total_questions: questions.length,
    current_question_index: 0,
    duration_seconds: durationSeconds,
    start_time: now.toISOString(),
    end_time: endTime.toISOString(),
    submitted_at: null,
    exam_status: 'in_progress',
    questions,
  };

  store.examSessions = [exam, ...store.examSessions.slice(0, 29)];
  writeStore(store, userId);
  return exam;
}

export function getExamSession(examId: string, userId?: string): ExamSession | null {
  return readStore(userId).examSessions.find((e) => e.id === examId) || null;
}

export function saveExamSession(exam: ExamSession, userId?: string): void {
  const store = readStore(userId);
  const idx = store.examSessions.findIndex((e) => e.id === exam.id);
  if (idx >= 0) {
    store.examSessions[idx] = exam;
  } else {
    store.examSessions.unshift(exam);
  }
  writeStore(store, userId);
}

export function submitExamSession(examId: string, userId?: string, expired = false): ExamSession | null {
  const exam = getExamSession(examId, userId);
  if (!exam) return null;
  if (exam.exam_status !== 'in_progress') return exam;
  const updated: ExamSession = {
    ...exam,
    exam_status: expired ? 'expired' : 'submitted',
    submitted_at: new Date().toISOString(),
  };
  saveExamSession(updated, userId);
  return updated;
}

export function deleteExamSession(examId: string, userId?: string): void {
  const store = readStore(userId);
  store.examSessions = store.examSessions.filter((e) => e.id !== examId);
  writeStore(store, userId);
}

export function computeExamResult(exam: ExamSession): ExamResultDetail {
  let totalMarks = 0;
  let obtainedMarks = 0;
  let pendingManualMarks = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let manualReviewCount = 0;

  const chMap = new Map<
    string,
    ExamResultDetail['chapter_breakdown'][number]
  >();

  const questionsReview: ExamResultDetail['questions_review'] = exam.questions.map((q) => {
    totalMarks += q.marks;
    if (!chMap.has(q.chapter_id)) {
      chMap.set(q.chapter_id, {
        chapter_id: q.chapter_id,
        chapter_number: q.chapter_number,
        tamil_title: q.chapter_title,
        total_questions: 0,
        total_marks: 0,
        obtained_marks: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
        manual_review: 0,
      });
    }
    const chRow = chMap.get(q.chapter_id)!;
    chRow.total_questions += 1;
    chRow.total_marks += q.marks;

    let evaluation_status: 'correct' | 'wrong' | 'unanswered' | 'manual_review' = 'unanswered';
    let marks_awarded: number | null = 0;

    if (!q.selected_answer || !q.selected_answer.trim()) {
      unansweredCount += 1;
      chRow.unanswered += 1;
      evaluation_status = 'unanswered';
      marks_awarded = 0;
    } else if (q.question_type === 'mcq') {
      if (q.selected_answer === q.correct_answer) {
        correctCount += 1;
        obtainedMarks += q.marks;
        chRow.correct += 1;
        chRow.obtained_marks += q.marks;
        evaluation_status = 'correct';
        marks_awarded = q.marks;
      } else {
        wrongCount += 1;
        chRow.wrong += 1;
        evaluation_status = 'wrong';
        marks_awarded = 0;
      }
    } else {
      manualReviewCount += 1;
      pendingManualMarks += q.marks;
      chRow.manual_review += 1;
      evaluation_status = 'manual_review';
      marks_awarded = null;
    }

    return {
      question_id: q.question_id,
      question_order: q.question_order,
      chapter_number: q.chapter_number,
      chapter_title: q.chapter_title,
      question_number: q.question_number,
      question_type: q.question_type,
      marks: q.marks,
      question_text: q.question_text,
      options: q.options,
      selected_answer: q.selected_answer,
      correct_answer: q.correct_answer,
      answer_text: q.answer_text,
      marks_awarded,
      evaluation_status,
    };
  });

  const gradedMarks = Math.max(0, totalMarks - pendingManualMarks);
  const percentage = gradedMarks > 0 ? Math.round((obtainedMarks / gradedMarks) * 100) : 0;

  return {
    exam_id: exam.id,
    exam_title: exam.exam_title,
    exam_mode: exam.exam_mode,
    exam_status: exam.exam_status,
    total_questions: exam.total_questions,
    total_marks: totalMarks,
    obtained_marks: obtainedMarks,
    pending_manual_marks: pendingManualMarks,
    correct_count: correctCount,
    wrong_count: wrongCount,
    unanswered_count: unansweredCount,
    manual_review_count: manualReviewCount,
    percentage,
    submitted_at: exam.submitted_at || exam.end_time,
    chapter_breakdown: Array.from(chMap.values()).sort((a, b) => a.chapter_number - b.chapter_number),
    questions_review: questionsReview,
  };
}

export function getDashboardProgress(userId?: string): DashboardProgress {
  const store = readStore(userId);
  const chapters = getChaptersWithProgress(userId);
  const totalQuestions = ALL_PLATFORM_QUESTIONS.length;
  const completedUnique = store.completedQuestionIds.length;
  const remaining = Math.max(0, totalQuestions - completedUnique);

  const submittedExams = store.examSessions.filter((e) => e.exam_status !== 'in_progress');
  const activeExam = store.examSessions.find((e) => e.exam_status === 'in_progress') || null;
  const activeLearning = store.learningSessions.find((s) => s.status === 'in_progress') || null;

  const avgExamPct =
    submittedExams.length > 0
      ? Math.round(
          submittedExams.reduce((sum, e) => sum + computeExamResult(e).percentage, 0) /
            submittedExams.length
        )
      : 0;

  const activeLearningSummary: ActiveLearningSessionSummary | null = activeLearning
    ? {
        id: activeLearning.id,
        chapter_title: activeLearning.chapter_title,
        question_types: activeLearning.question_types,
        mode: activeLearning.mode,
        shuffle_mode: activeLearning.shuffle_mode,
        learning_flow: activeLearning.learning_flow,
        total_questions: activeLearning.total_questions,
        total_batches: activeLearning.total_batches,
        current_batch: activeLearning.current_batch,
        round_number: activeLearning.round_number,
        round_total_questions: activeLearning.round_queue.length || activeLearning.total_questions,
        round_answered_count: activeLearning.round_answered_ids.length,
        completed_count: activeLearning.completed_questions.length,
        progress_percent: Math.round(
          (activeLearning.completed_questions.length / Math.max(1, activeLearning.total_questions)) * 100
        ),
        updated_at: activeLearning.updated_at,
      }
    : null;

  const recentActivity: DashboardProgress['recent_activity'] = [
    ...store.learningSessions.slice(0, 5).map((s) => ({
      type: 'learning' as const,
      id: s.id,
      title: s.chapter_title,
      status: s.status,
      completed: s.completed_questions.length,
      total: s.total_questions,
      percentage: Math.round((s.completed_questions.length / Math.max(1, s.total_questions)) * 100),
      timestamp: s.updated_at,
    })),
    ...store.examSessions.slice(0, 5).map((e) => {
      const res = computeExamResult(e);
      return {
        type: 'exam' as const,
        id: e.id,
        title: e.exam_title,
        status: e.exam_status,
        score: res.obtained_marks,
        total_marks: res.total_marks,
        percentage: res.percentage,
        timestamp: e.submitted_at || e.start_time,
      };
    }),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);

  return {
    total_chapters: PDF_CHAPTERS.length,
    total_questions: totalQuestions,
    completed_unique_questions: completedUnique,
    remaining_questions: remaining,
    total_answered_attempts: store.totalAttempts,
    correct_answers: store.correctAttempts,
    wrong_answers: store.wrongAttempts,
    overall_learning_percentage:
      totalQuestions > 0 ? Math.round((completedUnique / totalQuestions) * 100) : 0,
    total_exams_taken: submittedExams.length,
    average_exam_percentage: avgExamPct,
    has_active_exam: Boolean(activeExam),
    active_exam_id: activeExam?.id || null,
    active_exam_title: activeExam?.exam_title || null,
    has_active_learning: Boolean(activeLearning),
    active_learning_id: activeLearning?.id || null,
    active_learning_summary: activeLearningSummary,
    chapter_progress: chapters,
    recent_activity: recentActivity,
  };
}

export function getHistory(userId?: string) {
  const store = readStore(userId);
  return {
    learningSessions: store.learningSessions,
    examSessions: store.examSessions.map((e) => ({
      exam: e,
      result: computeExamResult(e),
    })),
  };
}

export function resetAllProgress(userId?: string): void {
  writeStore(
    {
      completedQuestionIds: [],
      wrongQuestionIds: [],
      bookmarkedQuestionIds: [],
      totalAttempts: 0,
      correctAttempts: 0,
      wrongAttempts: 0,
      learningSessions: [],
      examSessions: [],
    },
    userId
  );
}
