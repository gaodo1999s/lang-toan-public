-- Chấm điểm + lên cấp + điểm kỹ năng (đã chạy trên Supabase, migration cham_diem_len_cap).
-- Đáp án đúng nằm ở exam_keys (chỉ admin đọc được). Học sinh nộp bài thì trigger tự chấm, em không gửi điểm lên được.
-- Thang điểm THPT: Phần I 0,25/câu; Phần II đúng 1/2/3/4 ý được 0,1/0,25/0,5/1; Phần III 0,5/câu; quy về thang 10 theo số câu của đề.
alter table public.exams add column min_score numeric not null default 7 check (min_score between 0 and 10);

create table public.exam_keys (
  exam_id uuid primary key references public.exams on delete cascade,
  mc jsonb not null default '{}',   -- {"1":"A",...}
  tf jsonb not null default '{}',   -- {"1":"ĐSĐS",...}
  sa jsonb not null default '{}'    -- {"1":"-1,5",...}; nhiều đáp án chấp nhận thì ngăn bằng |
);
alter table public.exam_keys enable row level security;
create policy keys_admin on public.exam_keys for all to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.submissions add column score numeric, add column passed boolean not null default false;

create function public.grade_submission() returns trigger language plpgsql security definer set search_path = '' as $$
declare e public.exams; k public.exam_keys; raw numeric := 0; mx numeric; i int; j int; c int; a text; tfa text; tfk text;
begin
  new.score := null; new.passed := false;
  select * into e from public.exams where id = new.exam_id;
  select * into k from public.exam_keys where exam_id = new.exam_id;
  if not found then return new; end if;               -- đề chưa có đáp án: không chấm
  mx := e.n_mc * 0.25 + e.n_tf * 1 + e.n_sa * 0.5;
  if mx = 0 then return new; end if;
  for i in 1..e.n_mc loop
    if upper(coalesce(new.answers->'mc'->>(i::text), '')) = upper(coalesce(k.mc->>(i::text), '#')) then raw := raw + 0.25; end if;
  end loop;
  for i in 1..e.n_tf loop
    tfa := coalesce(new.answers->'tf'->>(i::text), ''); tfk := coalesce(k.tf->>(i::text), ''); c := 0;
    if length(tfk) = 4 then for j in 1..4 loop if substr(tfa, j, 1) = substr(tfk, j, 1) then c := c + 1; end if; end loop; end if;
    raw := raw + (array[0, 0.1, 0.25, 0.5, 1])[c + 1];
  end loop;
  for i in 1..e.n_sa loop
    a := translate(regexp_replace(coalesce(new.answers->'sa'->>(i::text), ''), '\s', '', 'g'), ',', '.');
    if a <> '' and exists (select 1 from unnest(string_to_array(translate(coalesce(k.sa->>(i::text), ''), ',', '.'), '|')) x where trim(x) = a) then raw := raw + 0.5; end if;
  end loop;
  new.score := round(raw / mx * 10, 2);
  new.passed := new.score >= e.min_score;
  return new;
end $$;
create trigger submissions_grade before insert on public.submissions for each row execute function public.grade_submission();

create table public.progress (
  user_id uuid primary key references auth.users on delete cascade,
  level int not null default 1,
  points int not null default 0,                 -- điểm kỹ năng chưa dùng
  skills text[] not null default '{}'
);
alter table public.progress enable row level security;
create policy progress_read on public.progress for select to authenticated using (user_id = auth.uid() or public.is_admin());

create function public.level_up() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.passed and new.user_id is not null then
    insert into public.progress (user_id, level, points) values (new.user_id, 2, 1)
    on conflict (user_id) do update set level = public.progress.level + 1, points = public.progress.points + 1;
  end if;
  return new;
end $$;
create trigger submissions_levelup after insert on public.submissions for each row execute function public.level_up();

-- Chọn kỹ năng: tốn 1 điểm, kiểm tra cấp, không chọn trùng. Cấp yêu cầu: cấp 1 cho 4 kỹ năng đầu, cấp 4 cho máy cày và nâng nhà.
create function public.choose_skill(p_skill text) returns public.progress language plpgsql security definer set search_path = '' as $$
declare r public.progress; need int;
begin
  need := case p_skill when 'cau-ca' then 1 when 'bat-buom' then 1 when 'trong-cay' then 1 when 'trong-hoa' then 1 when 'may-cay' then 4 when 'nang-nha' then 4 end;
  if need is null then raise exception 'Kỹ năng này không có'; end if;
  select * into r from public.progress where user_id = auth.uid() for update;
  if not found or r.points < 1 then raise exception 'Em chưa có điểm kỹ năng'; end if;
  if r.level < need then raise exception 'Chưa đủ cấp để chọn kỹ năng này'; end if;
  if p_skill = any (r.skills) then raise exception 'Em đã có kỹ năng này rồi'; end if;
  update public.progress set points = points - 1, skills = skills || p_skill where user_id = auth.uid() returning * into r;
  return r;
end $$;
revoke execute on function public.choose_skill(text) from public, anon;
grant execute on function public.choose_skill(text) to authenticated;
