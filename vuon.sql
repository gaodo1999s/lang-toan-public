-- Vườn riêng của mỗi em (đã chạy trên Supabase, migration vuon_rieng).
-- Mỗi em có một vườn 4 x 2 ô (ô 0..7). Trồng cần kỹ năng Trồng cây (c0..c6) hoặc Trồng hoa (h0..h5); lớn dần theo giờ của máy chủ.
-- Kỹ năng Trưng bày (cấp 6): đưa vườn ra sân giữa cho cả lớp xem, kèm tên chủ vườn; tối đa 5 vườn cùng lúc.
create table public.gardens (
  user_id uuid primary key references auth.users on delete cascade,
  cells jsonb not null default '{}',            -- {"0":{"i":"c2","t":<ms>},...}
  harvested int not null default 0,
  display_at timestamptz
);
alter table public.gardens enable row level security;
create policy gardens_read on public.gardens for select to authenticated using (user_id = auth.uid() or public.is_admin());

create function public.garden_plant(p_cell int, p_item text) returns public.gardens language plpgsql security definer set search_path = '' as $$
declare sk text[]; r public.gardens;
begin
  if p_cell not between 0 and 17 then raise exception 'Ô này không có'; end if;
  if p_item !~ '^(c[0-6]|h[0-5])$' then raise exception 'Loại cây này không có'; end if;
  select skills into sk from public.progress where user_id = auth.uid();
  if sk is null or not ((left(p_item, 1) = 'c' and 'trong-cay' = any (sk)) or (left(p_item, 1) = 'h' and 'trong-hoa' = any (sk))) then
    raise exception 'Em chưa mở kỹ năng này'; end if;
  insert into public.gardens (user_id) values (auth.uid()) on conflict do nothing;
  select * into r from public.gardens where user_id = auth.uid() for update;
  if r.cells ? p_cell::text then raise exception 'Ô này đã có cây rồi'; end if;
  update public.gardens set cells = cells || jsonb_build_object(p_cell::text, jsonb_build_object('i', p_item, 't', (extract(epoch from now()) * 1000)::bigint))
    where user_id = auth.uid() returning * into r;
  return r;
end $$;

-- Thu hoạch (chỉ khi đã chín: cây rau 2 giờ, hoa 20 phút) hoặc nhổ bỏ
create function public.garden_clear(p_cell int, p_harvest boolean) returns public.gardens language plpgsql security definer set search_path = '' as $$
declare r public.gardens; c jsonb; ripe bigint;
begin
  select * into r from public.gardens where user_id = auth.uid() for update;
  c := r.cells -> p_cell::text;
  if c is null then raise exception 'Ô này đang trống'; end if;
  ripe := case when left(c ->> 'i', 1) = 'c' then 7200000 else 1200000 end;
  if p_harvest and (extract(epoch from now()) * 1000)::bigint - (c ->> 't')::bigint < ripe then raise exception 'Chưa chín, chờ thêm nhé'; end if;
  update public.gardens set cells = cells - p_cell::text, harvested = harvested + (case when p_harvest then 1 else 0 end)
    where user_id = auth.uid() returning * into r;
  return r;
end $$;

create function public.garden_display(p_on boolean) returns public.gardens language plpgsql security definer set search_path = '' as $$
declare sk text[]; r public.gardens;
begin
  select skills into sk from public.progress where user_id = auth.uid();
  if sk is null or not ('trung-bay' = any (sk)) then raise exception 'Em chưa mở kỹ năng Trưng bày'; end if;
  insert into public.gardens (user_id) values (auth.uid()) on conflict do nothing;
  if p_on and (select count(*) from public.gardens where display_at is not null and user_id <> auth.uid()) >= 5 then
    raise exception 'Sân trưng bày đã đủ 5 vườn, chờ bạn khác gỡ xuống nhé'; end if;
  update public.gardens set display_at = case when p_on then coalesce(display_at, now()) else null end where user_id = auth.uid() returning * into r;
  return r;
end $$;

-- Các vườn đang trưng bày giữa sân (kèm tên + cấp chủ vườn, vì học sinh không đọc được hồ sơ người khác)
create function public.displayed_gardens() returns table (user_id uuid, name text, level int, cells jsonb) language sql stable security definer set search_path = '' as $$
  select g.user_id, p.full_name, coalesce(pr.level, 1), g.cells
  from public.gardens g join public.profiles p on p.user_id = g.user_id left join public.progress pr on pr.user_id = g.user_id
  where g.display_at is not null order by g.display_at limit 5
$$;

revoke execute on function public.garden_plant(int, text), public.garden_clear(int, boolean), public.garden_display(boolean), public.displayed_gardens() from public, anon;
grant execute on function public.garden_plant(int, text), public.garden_clear(int, boolean), public.garden_display(boolean), public.displayed_gardens() to authenticated;

-- Kỹ năng Trưng bày mở từ cấp 6
create or replace function public.choose_skill(p_skill text) returns public.progress language plpgsql security definer set search_path = '' as $$
declare r public.progress; need int;
begin
  need := case p_skill when 'cau-ca' then 1 when 'bat-buom' then 1 when 'trong-cay' then 1 when 'trong-hoa' then 1 when 'may-cay' then 4 when 'nang-nha' then 4 when 'trung-bay' then 6 end;
  if need is null then raise exception 'Kỹ năng này không có'; end if;
  select * into r from public.progress where user_id = auth.uid() for update;
  if not found or r.points < 1 then raise exception 'Em chưa có điểm kỹ năng'; end if;
  if r.level < need then raise exception 'Chưa đủ cấp để chọn kỹ năng này'; end if;
  if p_skill = any (r.skills) then raise exception 'Em đã có kỹ năng này rồi'; end if;
  update public.progress set points = points - 1, skills = skills || p_skill where user_id = auth.uid() returning * into r;
  return r;
end $$;

-- Tài khoản admin mẫu luôn có mọi kỹ năng
update public.progress set skills = array['cau-ca','bat-buom','trong-cay','trong-hoa','may-cay','nang-nha','trung-bay']
  where user_id = (select user_id from public.profiles where username = 'admin');

-- Giờ của máy chủ (ms): để máy học sinh tính cây lớn đến đâu mà không phụ thuộc đồng hồ máy em
create function public.server_ms() returns bigint language sql stable set search_path = '' as $$ select (extract(epoch from now()) * 1000)::bigint $$;
revoke execute on function public.server_ms() from public, anon;
grant execute on function public.server_ms() to authenticated;
