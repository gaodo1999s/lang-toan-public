-- Nhà riêng cho mỗi tài khoản học sinh (đặt ngay dưới hàng xe).
-- Mỗi tài khoản có màu mái ngói, kiểu tường và lời chào trước cửa lưu riêng trong bảng houses.
create table if not exists public.houses (
  user_id uuid primary key references auth.users on delete cascade,
  roof text not null default 'do' check (roof in ('do', 'xanh', 'tim', 'ngoc', 'hong', 'vang')),
  wall text not null default 'go' check (wall in ('go', 'kem', 'da', 'trang')),
  sign text not null default '' check (char_length(sign) <= 60),
  updated_at timestamptz not null default now()
);

alter table public.houses enable row level security;

create policy houses_read on public.houses for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create or replace function public.house_save(p_roof text, p_wall text, p_sign text)
returns public.houses language plpgsql security definer set search_path = '' as $$
declare r public.houses; clean_sign text;
begin
  if p_roof not in ('do', 'xanh', 'tim', 'ngoc', 'hong', 'vang') then raise exception 'Màu mái không hợp lệ'; end if;
  if p_wall not in ('go', 'kem', 'da', 'trang') then raise exception 'Kiểu tường không hợp lệ'; end if;
  clean_sign := left(trim(regexp_replace(coalesce(p_sign, ''), '\s+', ' ', 'g')), 60);
  insert into public.houses (user_id, roof, wall, sign, updated_at)
  values (auth.uid(), p_roof, p_wall, clean_sign, now())
  on conflict (user_id) do update
    set roof = excluded.roof, wall = excluded.wall, sign = excluded.sign, updated_at = now()
  returning * into r;
  return r;
end $$;

revoke execute on function public.house_save(text, text, text) from public, anon;
grant execute on function public.house_save(text, text, text) to authenticated;
