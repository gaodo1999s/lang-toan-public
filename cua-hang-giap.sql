-- Cửa hàng thêm 3 áo choàng, 3 áo giáp, 3 kiếm cho các nhân vật dáng người (migration cua_hang_giap_kiem).
-- Giá phải khớp bảng ITEMS trong shop.js. Chỗ đeo mới: armor (áo giáp), weapon (kiếm).
create or replace function public.shop_price(p_item text) returns int language sql immutable set search_path = '' as $$
  select case p_item
    when 'mu-len' then 120 when 'mu-luoitrai' then 160 when 'mu-phuthuy' then 200 when 'mu-taimeo' then 220
    when 'mu-caoboi' then 280 when 'mu-haitac' then 350 when 'mu-vuong' then 400 when 'mu-samurai' then 450
    when 'mu-haoquang' then 550 when 'mu-sungquy' then 600
    when 'kinh-tron' then 100 when 'kinh-ram' then 150
    when 'ao-hiepkhach' then 300 when 'ao-huyetnguyet' then 550 when 'ao-nganha' then 800 when 'ao-phuong' then 1200 when 'ao-loithan' then 2500
    when 'giap-bac' then 800 when 'giap-den' then 800 when 'giap-rung' then 800
    when 'kiem-bac' then 500 when 'kiem-ngoc' then 500 when 'kiem-doi' then 700
    when 'rao' then 80 when 'den' then 100 when 'bunhin' then 200 when 'ao-nho' then 300 end
$$;
create or replace function public.shop_slot(p_item text) returns text language sql immutable set search_path = '' as $$
  select case when p_item in ('rao', 'den', 'bunhin', 'ao-nho') then 'decor'
    else case left(p_item, 3) when 'mu-' then 'hat' when 'kin' then 'glasses' when 'ao-' then 'cape' when 'gia' then 'armor' when 'kie' then 'weapon' end end
$$;
create or replace function public.shop_wear(p_slot text, p_item text) returns public.wallet language plpgsql security definer set search_path = '' as $$
declare w public.wallet;
begin
  if p_slot not in ('hat', 'glasses', 'cape', 'armor', 'weapon') then raise exception 'Chỗ đeo này không có'; end if;
  select * into w from public.wallet where user_id = auth.uid() for update;
  if not found then raise exception 'Em chưa có món nào'; end if;
  if p_item is not null and (public.shop_slot(p_item) is distinct from p_slot or not (p_item = any (w.owned))) then raise exception 'Em chưa có món này'; end if;
  update public.wallet set worn = case when p_item is null then worn - p_slot else worn || jsonb_build_object(p_slot, p_item) end where user_id = auth.uid() returning * into w;
  return w;
end $$;
