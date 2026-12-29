import type { Question } from '../types';

export interface BlankSlot {
  index: number;
  correctKeyword: string;
}

export interface FillBlankItem {
  questionId: string;
  originalQuestion: string;
  /** Text segments surrounding each blank; segments.length === blanks.length + 1 */
  segments: string[];
  blanks: BlankSlot[];
  options: string[];
}

const STOP_WORDS = new Set([
  'என்பது',
  'ஆகும்',
  'உள்ள',
  'மற்றும்',
  'அல்லது',
  'எனப்படும்',
  'குறிக்கும்',
  'உள்ளது',
  'கொண்ட',
  'மூலம்',
  'என்று',
  'அதன்',
  'இந்த',
  'அந்த',
  'ஒரு',
  'இரு',
  'பல',
  'சில',
  'மிக',
  'என',
  'இது',
  'அது',
  'பற்றி',
  'உடைய',
  'கொள்ளும்',
  'செய்யும்',
  'பெறும்',
  'தரும்',
]);

const FLAGGED_ADMIN_KEY = 'tn12_econ_flagged_2m_v1';

function stripBold(text: string): string {
  return text.replace(/\*\*/g, '');
}

function cleanKeyword(raw: string): string {
  return raw
    .replace(/\*\*/g, '')
    .replace(/^[\s"'“‘(•\-–—\d.)]+|[\s"'”’.,:;!?)]+$/g, '')
    .trim();
}

function isValidKeyword(kw: string): boolean {
  if (kw.length < 3 || kw.length > 44) return false;
  if (/^[=+\-*/0-9\s.()%]+$/.test(kw)) return false;
  if (STOP_WORDS.has(kw)) return false;
  return true;
}

function extractBoldCandidates(answerTa: string): string[] {
  const matches = answerTa.match(/\*\*([^*]+)\*\*/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const kw = cleanKeyword(m);
    if (isValidKeyword(kw) && !seen.has(kw)) {
      seen.add(kw);
      out.push(kw);
    }
  }
  return out;
}

function extractFallbackCandidates(plainAnswer: string, existing: string[]): string[] {
  const seen = new Set(existing);
  const tokens = plainAnswer
    .split(/[\s,.;:()/\n]+/)
    .map((t) => cleanKeyword(t))
    .filter((t) => t.length >= 4 && isValidKeyword(t) && !seen.has(t));

  // Prefer longer, more meaningful domain words
  const sorted = [...tokens].sort((a, b) => b.length - a.length);
  const out: string[] = [];
  for (const t of sorted) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function flagQuestionForAdmin(questionId: string): void {
  try {
    const raw = window.localStorage.getItem(FLAGGED_ADMIN_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(questionId)) {
      list.push(questionId);
      window.localStorage.setItem(FLAGGED_ADMIN_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }
}

function countMeaningfulLines(answerTa: string): number {
  const lines = answerTa
    .split(/\r?\n/)
    .map((l) => cleanKeyword(l))
    .filter((l) => l.length > 0);
  if (lines.length >= 2) return lines.length;
  const plain = stripBold(answerTa).trim();
  // A long single paragraph (> 130 chars) behaves like 2+ lines
  return plain.length > 130 ? 2 : 1;
}

function buildSingleItem(
  q: Question,
  keywordPool: string[]
): FillBlankItem | null {
  const lineCount = countMeaningfulLines(q.answer_ta);
  const targetBlanks = lineCount >= 2 ? 4 : 2;

  const plainAnswer = stripBold(q.answer_ta)
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const boldCandidates = extractBoldCandidates(q.answer_ta);
  const fallbackCandidates = extractFallbackCandidates(plainAnswer, boldCandidates);
  const allCandidates = [...boldCandidates, ...fallbackCandidates];

  // Pick non-overlapping matches inside plainAnswer
  const chosenMatches: { start: number; end: number; kw: string }[] = [];

  for (const kw of allCandidates) {
    if (chosenMatches.length >= targetBlanks) break;
    let searchFrom = 0;
    while (searchFrom < plainAnswer.length) {
      const idx = plainAnswer.indexOf(kw, searchFrom);
      if (idx === -1) break;
      const end = idx + kw.length;
      const overlaps = chosenMatches.some(
        (m) => !(end <= m.start || idx >= m.end)
      );
      if (!overlaps) {
        chosenMatches.push({ start: idx, end, kw });
        break;
      }
      searchFrom = idx + 1;
    }
  }

  if (chosenMatches.length < targetBlanks) {
    return null;
  }

  // Sort left-to-right so segments align cleanly
  chosenMatches.sort((a, b) => a.start - b.start);

  const segments: string[] = [];
  const blanks: BlankSlot[] = [];
  let cursor = 0;

  chosenMatches.forEach((m, idx) => {
    segments.push(plainAnswer.slice(cursor, m.start));
    blanks.push({ index: idx, correctKeyword: m.kw });
    cursor = m.end;
  });
  segments.push(plainAnswer.slice(cursor));

  const correctWords = blanks.map((b) => b.correctKeyword);
  const correctSet = new Set(correctWords);

  const distractors = shuffle(
    keywordPool.filter(
      (kw) => !correctSet.has(kw) && !plainAnswer.includes(kw) && kw.length >= 3
    )
  ).slice(0, 3);

  const options = shuffle([...correctWords, ...distractors]);

  return {
    questionId: q.id,
    originalQuestion: q.question_ta,
    segments,
    blanks,
    options,
  };
}

/**
 * Generates Fill-in-the-Blank items strictly from existing 2M questions and their
 * `answer_ta` text:
 * - ~1 meaningful line -> exactly 2 blanks
 * - ~2+ meaningful lines -> exactly 4 blanks
 * If any question in the primary batch cannot produce the required blanks, it is
 * silently flagged for admin review and replaced with another valid question from
 * the available pool so students never see broken exercises or technical warnings.
 */
export function buildFillBlanksForBatch(
  batchQuestions: Question[],
  allTwoMarkQuestions: Question[]
): FillBlankItem[] {
  const keywordPool: string[] = [];
  const seenPool = new Set<string>();

  for (const q of allTwoMarkQuestions) {
    for (const kw of extractBoldCandidates(q.answer_ta)) {
      if (!seenPool.has(kw)) {
        seenPool.add(kw);
        keywordPool.push(kw);
      }
    }
  }

  const targetCount = batchQuestions.length;
  const result: FillBlankItem[] = [];
  const usedIds = new Set<string>();

  for (const q of batchQuestions) {
    const item = buildSingleItem(q, keywordPool);
    if (item) {
      result.push(item);
      usedIds.add(q.id);
    } else {
      flagQuestionForAdmin(q.id);
    }
  }

  // Backfill from remaining 2M pool if any batch question could not yield valid blanks
  if (result.length < targetCount) {
    for (const candidate of allTwoMarkQuestions) {
      if (result.length >= targetCount) break;
      if (usedIds.has(candidate.id)) continue;
      const item = buildSingleItem(candidate, keywordPool);
      if (item) {
        result.push(item);
        usedIds.add(candidate.id);
      }
    }
  }

  return result;
}
