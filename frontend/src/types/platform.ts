export type QuestionType = 'mcq' | 'very_short' | 'long';
export type ShuffleMode = 'original' | 'mix_questions' | 'mix_options' | 'mix_both';
export type LearningMode = 'standard' | 'incorrect_only' | 'interactive_2m' | 'match_following';

export interface QuestionOption {
  key: string;
  text: string;
  display_key?: string;
}

export interface InteractiveBlankSegment {
  type: 'text' | 'blank';
  content?: string;
  blank_index?: number;
}

export interface InteractiveChipOption {
  id: string;
  text: string;
}

export interface InteractiveSpec {
  segments: InteractiveBlankSegment[];
  blank_count: number;
  options: InteractiveChipOption[];
  expected_answers: string[];
  hint_summary: string;
}

export interface ChapterSummary {
  id: string;
  chapter_number: number;
  tamil_title: string;
  display_order: number;
  total_questions: number;
  completed_questions: number;
  remaining_questions: number;
  progress_percent: number;
  breakdown: {
    mcq: number;
    very_short: number;
    long: number;
  };
}

export interface PlatformQuestion {
  id: string;
  chapter_id: string;
  chapter_number: number;
  chapter_title: string;
  question_number: string;
  question_type: QuestionType;
  marks: number;
  question_text: string;
  options: QuestionOption[] | null;
  correct_answer: string | null;
  answer_text: string;
  answer_points: string[];
  is_important: boolean;
  sort_order: number;
  interactive_2m?: InteractiveSpec | null;
}

export interface ActiveLearningSessionSummary {
  id: string;
  chapter_title: string;
  question_types: QuestionType[];
  mode: LearningMode;
  shuffle_mode: ShuffleMode;
  learning_flow: 'batch_5' | 'mcq_rounds';
  total_questions: number;
  total_batches: number;
  current_batch: number;
  round_number: number;
  round_total_questions: number;
  round_answered_count: number;
  completed_count: number;
  progress_percent: number;
  updated_at: string;
}

export interface LearningBatchMatchQuestion {
  question_id: string;
  order_in_batch: number;
  chapter_number: number;
  question_number: string;
  question_type: QuestionType;
  marks: number;
  question_text: string;
  is_matched: boolean;
  matched_answer_key: string | null;
  hint: { summary: string; clues: string[] } | null;
}

export interface LearningBatchMatchAnswer {
  answer_key: string;
  label: string;
  answer_text: string;
  is_matched: boolean;
}

export interface LearningPendingBatchMatch {
  batch_number: number;
  round_number: number;
  total_pairs: number;
  matched_qids: string[];
  matched_answer_keys: string[];
  wrong_qids: string[];
  wrong_attempts_count: number;
  total_match_attempts: number;
  questions: LearningBatchMatchQuestion[];
  shuffled_answers: LearningBatchMatchAnswer[];
}

export interface LearningSession {
  id: string;
  chapter_ids: string[];
  chapter_title: string;
  question_types: QuestionType[];
  mode: LearningMode;
  shuffle_mode: ShuffleMode;
  learning_flow: 'batch_5' | 'mcq_rounds';
  status: 'in_progress' | 'completed';
  question_ids: string[];
  option_orders: Record<string, string[]>;
  total_questions: number;
  batch_size: number;
  total_batches: number;
  current_batch: number;
  batch_question_ids: string[];
  batch_completed_ids: string[];
  batch_first_try_results: Record<string, boolean>;
  batch_queue: string[];
  retry_queue: string[];
  completed_questions: string[];
  round_number: number;
  round_queue: string[];
  round_answered_ids: string[];
  round_correct_ids: string[];
  round_wrong_ids: string[];
  first_attempt_correct_count: number;
  required_retry_count: number;
  total_attempts: number;
  pending_batch_match: LearningPendingBatchMatch | null;
  created_at: string;
  updated_at: string;
}

export interface ExamQuestionItem {
  question_id: string;
  question_order: number;
  chapter_id: string;
  chapter_number: number;
  chapter_title: string;
  question_number: string;
  question_type: QuestionType;
  marks: number;
  question_text: string;
  options: QuestionOption[] | null;
  correct_answer: string | null;
  answer_text: string;
  selected_answer: string | null;
  is_visited: boolean;
  is_answered: boolean;
  is_marked_for_review: boolean;
}

export interface ExamSession {
  id: string;
  exam_title: string;
  exam_mode: 'mcq_only' | 'mixed';
  include_descriptive: boolean;
  total_questions: number;
  current_question_index: number;
  duration_seconds: number;
  start_time: string;
  end_time: string;
  submitted_at: string | null;
  exam_status: 'in_progress' | 'submitted' | 'expired';
  questions: ExamQuestionItem[];
}

export interface ExamResultDetail {
  exam_id: string;
  exam_title: string;
  exam_mode: string;
  exam_status: string;
  total_questions: number;
  total_marks: number;
  obtained_marks: number;
  pending_manual_marks: number;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
  manual_review_count: number;
  percentage: number;
  submitted_at: string;
  chapter_breakdown: Array<{
    chapter_id: string;
    chapter_number: number;
    tamil_title: string;
    total_questions: number;
    total_marks: number;
    obtained_marks: number;
    correct: number;
    wrong: number;
    unanswered: number;
    manual_review: number;
  }>;
  questions_review: Array<{
    question_id: string;
    question_order: number;
    chapter_number: number;
    chapter_title: string;
    question_number: string;
    question_type: QuestionType;
    marks: number;
    question_text: string;
    options: QuestionOption[] | null;
    selected_answer: string | null;
    correct_answer: string | null;
    answer_text: string;
    marks_awarded: number | null;
    evaluation_status: 'correct' | 'wrong' | 'unanswered' | 'manual_review';
  }>;
}

export interface DashboardProgress {
  total_chapters: number;
  total_questions: number;
  completed_unique_questions: number;
  remaining_questions: number;
  total_answered_attempts: number;
  correct_answers: number;
  wrong_answers: number;
  overall_learning_percentage: number;
  total_exams_taken: number;
  average_exam_percentage: number;
  has_active_exam: boolean;
  active_exam_id: string | null;
  active_exam_title: string | null;
  has_active_learning: boolean;
  active_learning_id: string | null;
  active_learning_summary: ActiveLearningSessionSummary | null;
  chapter_progress: ChapterSummary[];
  recent_activity: Array<{
    type: 'learning' | 'exam';
    id: string;
    title: string;
    status: string;
    completed?: number;
    total?: number;
    score?: number | null;
    total_marks?: number | null;
    percentage?: number | null;
    timestamp: string;
  }>;
}
