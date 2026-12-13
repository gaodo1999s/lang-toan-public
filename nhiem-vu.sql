-- Hệ thống Nhiệm vụ (5 nhiệm vụ ngày reset 00:00 giờ VN + 10 nhiệm vụ tuần reset 00:00 thứ Hai giờ VN).
-- Đã chạy trên Supabase qua migration expand_daily_weekly_quests.
create table if not exists public.quest_claims (
  user_id uuid not null references auth.users on delete cascade,
  week date not null,
  quest text not null,
  primary key (user_id, week, quest)
);
create table if not exists public.quest_daily_claims (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  quest text not null,
  primary key (user_id, day, quest)
);
create table if not exists public.quest_activity (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  logged_in boolean not null default true,
  visited boolean not null default false,
  chat_n int not null default 0,
  last_chat_at timestamptz,
  primary key (user_id, day)
);
create table if not exists public.quest_fish (
  user_id uuid not null references auth.users on delete cascade,
  week date not null,
  n int not null default 0,
  last_at timestamptz,
  primary key (user_id, week)
);
alter table public.quest_claims enable row level security;
alter table public.quest_daily_claims enable row level security;
alter table public.quest_activity enable row level security;
alter table public.quest_fish enable row level security;

create or replace function public.week_vn() returns date language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;
create or replace function public.day_vn() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date
$$;
