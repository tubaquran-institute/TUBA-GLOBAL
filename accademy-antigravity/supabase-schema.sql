-- ============================================================
-- TUBA Global Quranic Institute — Supabase Database Schema
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Admissions (Students & Enrollments)
create table if not exists public.admissions (
  id uuid primary key default gen_random_uuid(),
  student_code text unique not null,
  student_name text not null,
  age_group text,
  course text not null,
  plan text,
  country text,
  phone text not null,
  notes text,
  status text not null default 'Pending',
  assigned_tutor text,
  assigned_tutor_code text,
  meet_link text,
  meet_updated_at timestamptz,
  tutor_note text,
  password_hash text,
  password_salt text,
  password_set_at timestamptz,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_admissions_student_code on public.admissions (student_code);
create index if not exists idx_admissions_tutor_code on public.admissions (assigned_tutor_code);

-- 2. External Usthadhs (Tutors)
create table if not exists public.tutors (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  phone text,
  specialization text,
  languages text,
  password_hash text,
  password_salt text,
  password_set_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. Attendance (Hajar)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  student_name text,
  tutor_code text,
  tutor_name text,
  date date not null,
  status text not null check (status in ('Present', 'Absent', 'Leave')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_code, date)
);

create index if not exists idx_attendance_student_date on public.attendance (student_code, date desc);

-- 4. Daily Hifz / Lesson Logs
create table if not exists public.hifz_logs (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  student_name text,
  course text,
  tutor_code text,
  tutor_name text,
  date date not null,
  surah text,
  sabaq text,
  thakrar text,
  murajaah text,
  grade text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_code, date)
);

create index if not exists idx_hifz_student_date on public.hifz_logs (student_code, date desc);

-- 5. Master Syllabus Progress (30 Juz / 604 Pages, 29 Key Surahs, Lessons)
create table if not exists public.master_progress (
  student_code text primary key,
  lesson_status jsonb not null default '{}'::jsonb,
  juz_pages jsonb not null default '{}'::jsonb,
  key_surah_ayahs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 6. Daily Quizzes (Draft -> Give to Student)
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  student_name text,
  tutor_code text,
  date date not null,
  questions jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (student_code, date)
);

-- 7. Quiz Results
create table if not exists public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  date date not null,
  answers jsonb not null default '[]'::jsonb,
  score integer not null default 0,
  total integer not null default 0,
  submitted_at timestamptz not null default now(),
  unique (student_code, date)
);

-- 8. Monthly Parent Progress Reports
create table if not exists public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  student_name text,
  month text not null, -- YYYY-MM
  accuracy text not null default 'Good',
  next_goal text,
  remark text,
  updated_by text,
  updated_at timestamptz not null default now(),
  unique (student_code, month)
);

-- 9. Daily Dua Logs
create table if not exists public.dua_logs (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  date date not null,
  checked_at timestamptz not null default now(),
  unique (student_code, date)
);

-- 10. Site & Syllabus Configuration
create table if not exists public.site_config (
  id text primary key default 'main',
  phone1 text,
  phone2 text,
  email text,
  availability text,
  hero_subtitle text,
  courses jsonb not null default '[]'::jsonb,
  syllabus jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security (RLS)
-- Note: For production, tighten policies using Supabase Auth.
-- These starter policies allow your static frontend (anon key)
-- to read/write while keeping RLS enabled on all tables.
-- ============================================================
alter table public.admissions enable row level security;
alter table public.tutors enable row level security;
alter table public.attendance enable row level security;
alter table public.hifz_logs enable row level security;
alter table public.master_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_results enable row level security;
alter table public.monthly_reports enable row level security;
alter table public.dua_logs enable row level security;
alter table public.site_config enable row level security;

create policy "anon_all_admissions" on public.admissions for all to anon using (true) with check (true);
create policy "anon_all_tutors" on public.tutors for all to anon using (true) with check (true);
create policy "anon_all_attendance" on public.attendance for all to anon using (true) with check (true);
create policy "anon_all_hifz_logs" on public.hifz_logs for all to anon using (true) with check (true);
create policy "anon_all_master_progress" on public.master_progress for all to anon using (true) with check (true);
create policy "anon_all_quizzes" on public.quizzes for all to anon using (true) with check (true);
create policy "anon_all_quiz_results" on public.quiz_results for all to anon using (true) with check (true);
create policy "anon_all_monthly_reports" on public.monthly_reports for all to anon using (true) with check (true);
create policy "anon_all_dua_logs" on public.dua_logs for all to anon using (true) with check (true);
create policy "anon_all_site_config" on public.site_config for all to anon using (true) with check (true);
