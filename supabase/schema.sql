-- ============================================================================
-- 12th Economics (Tamil Medium) — Supabase Database Schema
-- Run this once in your Supabase project: SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Chapters table
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  chapter_no int not null unique,
  title_ta text not null,
  created_at timestamptz not null default now()
);

-- 2. Questions table (1M, 2M, 5M in one clean table)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  mark_type text not null check (mark_type in ('1m', '2m', '5m')),
  question_ta text not null,
  -- For 1M MCQs: JSON array of 4 Tamil option strings
  options_ta jsonb,
  -- For 1M MCQs: 0..3 index of correct option
  correct_option int check (correct_option between 0 and 3),
  -- For 1M Flashcard short answer OR 2M/5M bullet points (newline-separated, **bold** keywords)
  answer_ta text not null,
  is_important boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Helpful index for fast chapter + mark_type fetches
create index if not exists idx_questions_chapter_mark
  on public.questions (chapter_id, mark_type, sort_order);

-- 3. Enable Row Level Security (RLS)
alter table public.chapters enable row level security;
alter table public.questions enable row level security;

-- Public read access (students need NO login)
drop policy if exists "Public read chapters" on public.chapters;
create policy "Public read chapters"
  on public.chapters for select
  using (true);

drop policy if exists "Public read questions" on public.questions;
create policy "Public read questions"
  on public.questions for select
  using (true);

-- Write access only for authenticated admin
drop policy if exists "Admin insert chapters" on public.chapters;
create policy "Admin insert chapters"
  on public.chapters for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update chapters" on public.chapters;
create policy "Admin update chapters"
  on public.chapters for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete chapters" on public.chapters;
create policy "Admin delete chapters"
  on public.chapters for delete
  using (auth.role() = 'authenticated');

drop policy if exists "Admin insert questions" on public.questions;
create policy "Admin insert questions"
  on public.questions for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin update questions" on public.questions;
create policy "Admin update questions"
  on public.questions for update
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admin delete questions" on public.questions;
create policy "Admin delete questions"
  on public.questions for delete
  using (auth.role() = 'authenticated');

-- ============================================================================
-- 4. Student-Isolated Learning Progress (when using Supabase Auth)
-- ============================================================================
create table if not exists public.student_learning_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  student_name text not null default '',
  progress_map jsonb not null default '{}'::jsonb,
  bookmarks jsonb not null default '[]'::jsonb,
  one_mark jsonb not null default '{}'::jsonb,
  two_mark jsonb not null default '{}'::jsonb,
  streaks jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_learning_progress enable row level security;

drop policy if exists "Students read own progress" on public.student_learning_progress;
create policy "Students read own progress"
  on public.student_learning_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Students insert own progress" on public.student_learning_progress;
create policy "Students insert own progress"
  on public.student_learning_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Students update own progress" on public.student_learning_progress;
create policy "Students update own progress"
  on public.student_learning_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- Admin Setup Note:
-- 1. In Supabase Dashboard -> Authentication -> Users -> Add User
-- 2. Create ONE admin email + password (disable public signups in Auth settings).
-- 3. Visit /admin in the web app and sign in with that email + password.
-- ============================================================================
