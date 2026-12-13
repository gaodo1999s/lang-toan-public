-- Cửa hàng: mua phụ kiện nhân vật và đồ trang trí vườn bằng xu (đã chạy trên Supabase, migrations cua_hang_phu_kien + do_trang_tri_vuon).
-- Giá nằm ở shop_price (máy chủ quyết định); phải khớp bảng ITEMS trong shop.js. Ví (bảng wallet) ở xu.sql.
alter table public.gardens add column decor text[] not null default '{}';   -- đồ trang trí đang đặt trong vườn

create function public.shop_price(p_item text) returns int language sql immutable set search_path = '' as $$
  select case p_item when 'mu-len' then 120 when 'mu-phuthuy' then 200 when 'mu-vuong' then 400
    when 'kinh-tron' then 100 when 'kinh-ram' then 150 when 'ao-do' then 250 when 'ao-xanh' then 250
    when 'rao' then 80 when 'den' then 100 when 'bunhin' then 200 when 'ao-nho' then 300 end
$$;
create function public.shop_slot(p_item text) returns text language sql immutable set search_path = '' as $$
  select case when p_item in ('rao', 'den', 'bunhin', 'ao-nho') then 'decor' else case left(p_item, 3) when 'mu-' then 'hat' when 'kin' then 'glasses' when 'ao-' then 'cape' end end
$$;

create function public.shop_buy(p_item text) returns public.wallet language plpgsql security definer set search_path = '' as $$
declare w public.wallet; pr int := public.shop_price(p_item);
begin
  if pr is null then raise exception 'Món này không có'; end if;
  insert into public.wallet (user_id) values (auth.uid()) on conflict do nothing;
  select * into w from public.wallet where user_id = auth.uid() for update;
  if p_item = any (w.owned) then raise exception 'Em đã mua món này rồi'; end if;
  if w.coins < pr then raise exception 'Em chưa đủ xu'; end if;
  update public.wallet set coins = coins - pr, owned = owned || p_item where user_id = auth.uid() returning * into w;
  return w;
end $$;

-- Đeo / tháo (p_item null) mũ, kính, áo choàng: phải đã mua và đúng chỗ đeo
create function public.shop_wear(p_slot text, p_item text) returns public.wallet language plpgsql security definer set search_path = '' as $$
declare w public.wallet;
begin
  if p_slot not in ('hat', 'glasses', 'cape') then raise exception 'Chỗ đeo này không có'; end if;
  select * into w from public.wallet where user_id = auth.uid() for update;
  if not found then raise exception 'Em chưa có món nào'; end if;
  if p_item is not null and (public.shop_slot(p_item) is distinct from p_slot or not (p_item = any (w.owned))) then raise exception 'Em chưa có món này'; end if;
  update public.wallet set worn = case when p_item is null then worn - p_slot else worn || jsonb_build_object(p_slot, p_item) end where user_id = auth.uid() returning * into w;
  return w;
end $$;

-- Đặt / cất đồ trang trí trong vườn của mình
create function public.shop_place(p_item text, p_on boolean) returns public.gardens language plpgsql security definer set search_path = '' as $$
declare r public.gardens; own text[];
begin
  if public.shop_slot(p_item) is distinct from 'decor' then raise exception 'Món này không đặt trong vườn được'; end if;
  select owned into own from public.wallet where user_id = auth.uid();
  if own is null or not (p_item = any (own)) then raise exception 'Em chưa mua món này'; end if;
  insert into public.gardens (user_id) values (auth.uid()) on conflict do nothing;
  update public.gardens set decor = case when p_on then (case when p_item = any (decor) then decor else decor || p_item end) else array_remove(decor, p_item) end
    where user_id = auth.uid() returning * into r;
  return r;
end $$;
revoke execute on function public.shop_buy(text), public.shop_wear(text, text), public.shop_place(text, boolean) from public, anon;
grant execute on function public.shop_buy(text), public.shop_wear(text, text), public.shop_place(text, boolean) to authenticated;

-- Vườn trưng bày giữa sân giờ kèm đồ trang trí
drop function public.displayed_gardens();
create function public.displayed_gardens() returns table (user_id uuid, name text, level int, cells jsonb, decor text[]) language sql stable security definer set search_path = '' as $$
  select g.user_id, p.full_name, coalesce(pr.level, 1), g.cells, g.decor
  from public.gardens g join public.profiles p on p.user_id = g.user_id left join public.progress pr on pr.user_id = g.user_id
  where g.display_at is not null order by g.display_at limit 5
$$;
revoke execute on function public.displayed_gardens() from public, anon;
grant execute on function public.displayed_gardens() to authenticated;
