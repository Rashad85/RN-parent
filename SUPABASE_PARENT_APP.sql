-- RN Valideyn Mobil v1
-- Supabase SQL Editor-də işlədin.

create extension if not exists pgcrypto;

create table if not exists public.rn_parent_students (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  student_code text not null unique,
  student_name text not null,
  group_name text,
  parent_pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.rn_student_readiness (
  id uuid primary key default gen_random_uuid(),
  student_code text not null references public.rn_parent_students(student_code) on delete cascade,
  readiness_score integer not null default 0 check (readiness_score between 0 and 100),
  vocabulary integer not null default 0 check (vocabulary between 0 and 100),
  grammar integer not null default 0 check (grammar between 0 and 100),
  homework integer not null default 0 check (homework between 0 and 100),
  participation integer not null default 0 check (participation between 0 and 100),
  attendance_percent integer not null default 0 check (attendance_percent between 0 and 100),
  teacher_note text,
  updated_at timestamptz not null default now(),
  unique(student_code)
);

create table if not exists public.rn_parent_exam_results (
  id uuid primary key default gen_random_uuid(),
  student_code text not null references public.rn_parent_students(student_code) on delete cascade,
  exam_name text not null,
  exam_date date not null default current_date,
  percent numeric(5,2) not null default 0,
  correct_count integer not null default 0,
  total integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.rn_parent_students enable row level security;
alter table public.rn_student_readiness enable row level security;
alter table public.rn_parent_exam_results enable row level security;

-- Cədvəllərin birbaşa oxunmasına icazə verilmir.
revoke all on public.rn_parent_students from anon, authenticated;
revoke all on public.rn_student_readiness from anon, authenticated;
revoke all on public.rn_parent_exam_results from anon, authenticated;

create or replace function public.rn_set_parent_pin(
  p_student_code text,
  p_parent_pin text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if length(trim(p_parent_pin)) < 4 then
    raise exception 'PIN ən azı 4 simvol olmalıdır';
  end if;
  update public.rn_parent_students
  set parent_pin_hash = crypt(trim(p_parent_pin), gen_salt('bf'))
  where upper(student_code)=upper(trim(p_student_code));
end;
$$;

create or replace function public.rn_parent_dashboard(
  p_student_code text,
  p_parent_pin text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.rn_parent_students%rowtype;
  r public.rn_student_readiness%rowtype;
  avg_score numeric;
  latest_score numeric;
  exams jsonb;
begin
  select * into s
  from public.rn_parent_students
  where upper(student_code)=upper(trim(p_student_code))
    and active=true
    and parent_pin_hash = crypt(trim(p_parent_pin), parent_pin_hash)
  limit 1;

  if s.id is null then
    return jsonb_build_object('error','Şagird kodu və ya valideyn PIN yanlışdır.');
  end if;

  select * into r from public.rn_student_readiness where student_code=s.student_code;

  select coalesce(avg(percent),0),coalesce((array_agg(percent order by exam_date desc,created_at desc))[1],0)
  into avg_score,latest_score
  from public.rn_parent_exam_results
  where student_code=s.student_code;

  select coalesce(jsonb_agg(jsonb_build_object(
    'exam_name',exam_name,
    'exam_date',exam_date,
    'percent',percent,
    'correct_count',correct_count,
    'total',total
  ) order by exam_date desc,created_at desc),'[]'::jsonb)
  into exams
  from (
    select * from public.rn_parent_exam_results
    where student_code=s.student_code
    order by exam_date desc,created_at desc
    limit 10
  ) x;

  return jsonb_build_object(
    'student_name',s.student_name,
    'group_name',coalesce(s.group_name,''),
    'readiness_score',coalesce(r.readiness_score,0),
    'readiness_label',case
      when coalesce(r.readiness_score,0)>=85 then 'Əla'
      when coalesce(r.readiness_score,0)>=70 then 'Yaxşı'
      when coalesce(r.readiness_score,0)>=50 then 'Orta'
      else 'Diqqət tələb edir'
    end,
    'latest_exam_score',round(latest_score),
    'average_score',round(avg_score),
    'attendance_percent',coalesce(r.attendance_percent,0),
    'homework_percent',coalesce(r.homework,0),
    'teacher_note',coalesce(r.teacher_note,''),
    'updated_at',coalesce(r.updated_at,s.created_at),
    'readiness_items',jsonb_build_array(
      jsonb_build_object('title','Lüğət ehtiyatı','value',coalesce(r.vocabulary,0)),
      jsonb_build_object('title','Qrammatika','value',coalesce(r.grammar,0)),
      jsonb_build_object('title','Ev tapşırıqları','value',coalesce(r.homework,0)),
      jsonb_build_object('title','Dərsdə fəallıq','value',coalesce(r.participation,0))
    ),
    'recent_exams',exams
  );
end;
$$;

grant execute on function public.rn_parent_dashboard(text,text) to anon, authenticated;
grant execute on function public.rn_set_parent_pin(text,text) to authenticated;

-- NÜMUNƏ ŞAGİRD:
-- insert into public.rn_parent_students(owner_id,student_code,student_name,group_name,parent_pin_hash)
-- values ('rn-rashad','RN001','Nümunə Şagird','9A',crypt('1234',gen_salt('bf')));
