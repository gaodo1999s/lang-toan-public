-- Bộ 9 nhân vật học sinh cơ bản (không dính bản quyền bên thứ ba).
alter table public.profiles alter column avatar set default 'nane';
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar in ('nane', 'ichika', 'shiho', 'honami', 'nene', 'kai', 'kaito', 'riku', 'nova'));

create or replace function public.avatar_level_check() returns trigger language plpgsql security definer set search_path = '' as $$
declare need int; lv int;
begin
  if tg_op = 'UPDATE' and new.avatar = old.avatar then return new; end if;
  need := case new.avatar
    when 'ichika' then 2 when 'kaito' then 2
    when 'shiho' then 3 when 'riku' then 3
    when 'honami' then 4
    when 'nene' then 5 when 'nova' then 5
    else 1 end;
  if need > 1 and new.username is distinct from 'admin' then
    select level into lv from public.progress where user_id = new.user_id;
    if coalesce(lv, 1) < need then raise exception 'Nhân vật này cần cấp %', need; end if;
  end if;
  return new;
end $$;
