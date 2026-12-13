-- Dùng thử mọi nhân vật 48 giờ (không cần đủ cấp), hết hạn thì mỗi bạn tự quay về nhân vật trước đó.
-- Chạy trong Supabase SQL editor (migration "dung_thu_nhan_vat").
-- Muốn kéo dài hoặc dừng sớm: update public.app_flags set ts = ... where key = 'trial_end';  (đặt ts trong quá khứ là dừng ngay)

create table if not exists public.app_flags (key text primary key, ts timestamptz not null);
alter table public.app_flags enable row level security;   -- không có policy: chỉ hàm security definer bên dưới đọc được
insert into public.app_flags (key, ts) values ('trial_end', now() + interval '48 hours')
  on conflict (key) do update set ts = excluded.ts;

alter table public.profiles add column if not exists trial_prev text;   -- nhân vật trước khi đổi sang nhân vật dùng thử

-- cấp cần của từng nhân vật (khớp AV_LV trong lobby.js)
create or replace function public.avatar_need(a text) returns int language sql immutable set search_path to '' as $$
  select case a
    when 'ichika' then 2 when 'kaito' then 2
    when 'shiho' then 3 when 'riku' then 3
    when 'honami' then 4
    when 'nene' then 5 when 'nova' then 5
    else 1 end
$$;

create or replace function public.avatar_level_check() returns trigger language plpgsql security definer set search_path to '' as $$
declare need int; lv int; locked boolean := false;
begin
  if tg_op = 'UPDATE' and new.avatar = old.avatar then return new; end if;
  need := public.avatar_need(new.avatar);
  if need > 1 and new.username is distinct from 'admin' then
    select level into lv from public.progress where user_id = new.user_id;
    locked := coalesce(lv, 1) < need;
  end if;
  if locked then
    if now() < coalesce((select ts from public.app_flags where key = 'trial_end'), '-infinity'::timestamptz) then
      if tg_op = 'UPDATE' and new.trial_prev is null then new.trial_prev := old.avatar; end if;   -- đang dùng thử: nhớ nhân vật cũ
    else
      raise exception 'Nhân vật này cần cấp %', need;
    end if;
  else
    new.trial_prev := null;   -- chọn nhân vật hợp lệ thì hết phải quay về
  end if;
  return new;
end $$;

-- app hỏi: có đang dùng thử không và hết lúc nào
create or replace function public.trial_state() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('end', ts, 'active', now() < ts) from public.app_flags where key = 'trial_end'
$$;

-- hết hạn: trả nhân vật về như cũ cho chính người gọi (nếu đang dùng nhân vật chưa đủ cấp). Trả về nhân vật mới, hoặc null nếu không đổi gì.
create or replace function public.trial_revert() returns text language plpgsql security definer set search_path to '' as $$
declare p record; lv int; target text;
begin
  if now() < coalesce((select ts from public.app_flags where key = 'trial_end'), '-infinity'::timestamptz) then return null; end if;
  select * into p from public.profiles where user_id = auth.uid();
  if not found or p.username = 'admin' then return null; end if;
  select level into lv from public.progress where user_id = p.user_id;
  if public.avatar_need(p.avatar) <= coalesce(lv, 1) then return null; end if;
  target := case when p.trial_prev is not null and public.avatar_need(p.trial_prev) <= coalesce(lv, 1) then p.trial_prev else 'nane' end;
  update public.profiles set avatar = target, trial_prev = null where user_id = p.user_id;
  return target;
end $$;

revoke all on function public.trial_state(), public.trial_revert() from public, anon;
grant execute on function public.trial_state(), public.trial_revert() to authenticated;
