-- Chạy toàn bộ file này trong Supabase → SQL Editor. Sau đó làm tiếp theo README.md.

create table exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  pdf_path text not null,
  n_mc int not null default 0 check (n_mc between 0 and 100),   -- Phần I: chọn A–D
  n_tf int not null default 0 check (n_tf between 0 and 100),   -- Phần II: đúng/sai 4 ý
  n_sa int not null default 0 check (n_sa between 0 and 100),   -- Phần III: trả lời ngắn
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams on delete cascade,
  student_name text not null check (length(student_name) between 1 and 100),
  student_class text not null default '' check (length(student_class) <= 50),
  answers jsonb not null check (pg_column_size(answers) < 20000),
  submitted_at timestamptz not null default now()
);

create table admins (email text primary key);

alter table exams enable row level security;
alter table submissions enable row level security;
alter table admins enable row level security; -- không có policy: chỉ is_admin() đọc được

create function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where email = auth.jwt() ->> 'email') $$;

-- Học sinh (chưa đăng nhập) chỉ xem được đề đang mở và chỉ được nộp bài vào đề đang mở.
create policy exams_read on exams for select to anon, authenticated using (is_open or is_admin());
create policy exams_admin on exams for all to authenticated using (is_admin()) with check (is_admin());

create policy subs_insert on submissions for insert to anon, authenticated
  with check (exists (select 1 from exams where id = exam_id and is_open));
create policy subs_admin_read on submissions for select to authenticated using (is_admin());
create policy subs_admin_delete on submissions for delete to authenticated using (is_admin());

-- Kho file PDF: ai có link thì xem được, chỉ admin được tải lên/xóa.
insert into storage.buckets (id, name, public) values ('exams', 'exams', true) on conflict do nothing;
create policy pdf_admin_write on storage.objects for insert to authenticated
  with check (bucket_id = 'exams' and is_admin());
create policy pdf_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'exams' and is_admin());

-- ===== Phần 2: tài khoản học sinh + làng NPC (đã chạy ngày 01/12/2026) =====
create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,30}$'),
  full_name text not null check (length(full_name) between 1 and 100),
  class text not null check (length(class) between 1 and 20),
  grade int not null check (grade between 10 and 12),
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;
create policy profiles_read on profiles for select to authenticated using (user_id = auth.uid() or is_admin());

create function today_vn() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date $$;

alter table exams
  add column grade int not null default 12 check (grade between 10 and 12),
  add column exam_date date not null default ((now() at time zone 'Asia/Ho_Chi_Minh')::date);

drop policy exams_read on exams;
create policy exams_read on exams for select to authenticated using ((is_open and exam_date = today_vn()) or is_admin());

alter table submissions add column user_id uuid references auth.users on delete set null default auth.uid();
create unique index submissions_one_per_student on submissions (exam_id, user_id);

drop policy subs_insert on submissions;
create policy subs_insert on submissions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from exams where id = exam_id and is_open and exam_date = today_vn()));
create policy subs_own_read on submissions for select to authenticated using (user_id = auth.uid());

create function fill_submission() returns trigger language plpgsql set search_path = public as $$
begin
  new.user_id := auth.uid();
  select full_name, class into new.student_name, new.student_class from profiles where user_id = new.user_id;
  if not found then raise exception 'Tài khoản này chưa có hồ sơ học sinh'; end if;
  return new;
end $$;
create trigger submissions_fill before insert on submissions for each row execute function fill_submission();
-- Hàm đăng ký học sinh: supabase/functions/dang-ky/index.ts (deploy với verify_jwt = false)

-- ===== Phần 3 (migration profile_avatar): học sinh chọn nhân vật, chỉ tự đổi được cột này =====
alter table public.profiles add column avatar text not null default 'lu-khach' check (avatar in ('lu-khach', 'toto'));
revoke update on public.profiles from anon, authenticated;
grant update (avatar) on public.profiles to authenticated;
create policy profiles_avatar on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- (migration profile_avatar_noten) thêm nhân vật Noten
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar in ('lu-khach', 'toto', 'noten'));
-- (migration profile_avatar_huka) thêm nhân vật Huka
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar in ('lu-khach', 'toto', 'noten', 'huka'));
-- (migration profile_avatar_capy) thêm nhân vật Capybara
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar in ('lu-khach', 'toto', 'noten', 'huka', 'capy'));
