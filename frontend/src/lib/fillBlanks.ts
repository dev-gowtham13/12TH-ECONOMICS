import type { Question } from '../types';

export interface FillBlankItem {
  questionId: string;
  originalQuestion: string;
  promptWithBlank: string;
  correctKeyword: string;
  options: string[];
  flaggedForReview: boolean;
  flagReason?: string;
}

function stripBold(text: string): string {
  return text.replace(/\*\*/g, '');
}

function cleanKeyword(raw: string): string {
  return raw
    .replace(/\*\*/g, '')
    .replace(/^[\s"'“‘(]+|[\s"'”’.,:;!?)]+$/g, '')
    .trim();
}

function extractBoldCandidates(answerTa: string): string[] {
  const matches = answerTa.match(/\*\*([^*]+)\*\*/g) ?? [];
  return matches
    .map((m) => cleanKeyword(m))
    .filter((kw) => kw.length >= 3 && kw.length <= 42 && !/^[=+\-*/0-9\s.()]+$/.test(kw));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates Fill-in-the-Blank items strictly from the provided 5 batch questions
 * and their existing `answer_ta` text. Never invents facts or unrelated questions.
 * Distractors are drawn exclusively from real keywords in the existing 2M syllabus bank.
 */
export function buildFillBlanksForBatch(
  batchQuestions: Question[],
  allTwoMarkQuestions: Question[]
): FillBlankItem[] {
  // Collect real keyword pool from existing 2M answers for distractors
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

  return batchQuestions.map((q) => {
    const candidates = extractBoldCandidates(q.answer_ta);
    const plainAnswer = stripBold(q.answer_ta).replace(/\n+/g, ' ').trim();

    // Pick a keyword that appears cleanly inside the plain answer and leaves surrounding context
    const chosen = candidates.find((kw) => {
      const idx = plainAnswer.indexOf(kw);
      return idx !== -1 && plainAnswer.length > kw.length + 8;
    });

    if (!chosen) {
      return {
        questionId: q.id,
        originalQuestion: q.question_ta,
        promptWithBlank: plainAnswer,
        correctKeyword: '',
        options: [],
        flaggedForReview: true,
        flagReason:
          'இந்த விடையிலிருந்து பொருத்தமான கோடிட்ட இடத்திற்கான சொல்லைப் பிரித்தெடுக்க முடியவில்லை.',
      };
    }

    const promptWithBlank = plainAnswer.replace(chosen, '______');

    // Pick 3 real distractors from the existing 2M keyword pool
    const distractors = shuffle(
      keywordPool.filter(
        (kw) => kw !== chosen && !plainAnswer.includes(kw) && kw.length >= 3
      )
    ).slice(0, 3);

    const options = shuffle([chosen, ...distractors]);

    return {
      questionId: q.id,
      originalQuestion: q.question_ta,
      promptWithBlank,
      correctKeyword: chosen,
      options,
      flaggedForReview: false,
    };
  });
}
