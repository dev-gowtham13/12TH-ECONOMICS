export type MarkType = '1m' | '2m' | '5m';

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

export interface BugReport {
  id: string;
  title: string;
  description: string;
  category?: string;
  page_url?: string;
  reporter_name?: string;
  reporter_email?: string;
  created_at: string;
}

export interface Database {
  chapters: Chapter[];
  questions: Question[];
  reports: BugReport[];
}
