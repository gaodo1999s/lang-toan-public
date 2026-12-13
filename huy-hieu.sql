-- Khoá nhân vật theo cấp, chuỗi ngày làm bài và huy hiệu (migration khoa_nhan_vat_huy_hieu).
-- 1) Nhân vật cần cấp: học sinh tự đổi được cột avatar nên chặn bằng trigger. Nhân vật đang dùng thì giữ nguyên;
--    tài khoản admin chọn được tất cả. Bảng cấp này phải khớp AV_LV trong lobby.js.
create function public.avatar_level_check() returns trigger language plpgsql security definer set search_path = '' as $$
declare need int; lv int;
begin
  if tg_op = 'UPDATE' and new.avatar = old.avatar then return new; end if;
  need := case new.avatar when 'ichika' then 2 when 'kaito' then 2 when 'shiho' then 3 when 'riku' then 3 when 'honami' then 4 when 'nene' then 5 when 'nova' then 5 else 1 end;
  if need > 1 and new.username is distinct from 'admin' then
    select level into lv from public.progress where user_id = new.user_id;
    if coalesce(lv, 1) < need then raise exception 'Nhân vật này cần cấp %', need; end if;
  end if;
  return new;
end $$;
create trigger avatar_level before insert or update of avatar on public.profiles for each row execute function public.avatar_level_check();

-- 2) Chuỗi + huy hiệu của chính mình. Chuỗi = số đề liên tiếp (cùng khối, từ ngày em lập tài khoản) đã nộp, đếm tới đề mới nhất;
--    đề hôm nay chưa nộp thì chưa tính là bỏ. Ngày không có đề thì không làm đứt chuỗi.
create function public.my_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles; r record; cur int := 0; best int := 0; d date := public.today_vn(); b text[] := '{}';
begin
  select * into p from public.profiles where user_id = auth.uid();
  if not found then return jsonb_build_object('streak', 0, 'best', 0, 'badges', '[]'::jsonb); end if;
  for r in
    select e.exam_date, exists (select 1 from public.submissions s where s.exam_id = e.id and s.user_id = p.user_id) as done
    from public.exams e
    where e.grade = p.grade and e.exam_date <= d and e.exam_date >= (p.created_at at time zone 'Asia/Ho_Chi_Minh')::date
    order by e.exam_date, e.created_at
  loop
    if r.done then cur := cur + 1; best := greatest(best, cur);
    elsif r.exam_date < d then cur := 0; end if;
  end loop;
  if exists (select 1 from public.submissions where user_id = p.user_id and score >= 10) then b := b || 'diem-tuyet-doi'; end if;
  if exists (select 1 from (select score - lag(score) over (order by submitted_at) as up from public.submissions where user_id = p.user_id and score is not null) t where t.up >= 2) then b := b || 'tro-lai'; end if;
  if exists (select 1 from public.submissions where user_id = p.user_id and extract(hour from submitted_at at time zone 'Asia/Ho_Chi_Minh') >= 21) then b := b || 'cu-dem'; end if;
  if best >= 5 then b := b || 'cham-chi'; end if;
  return jsonb_build_object('streak', cur, 'best', best, 'badges', to_jsonb(b));
end $$;
revoke execute on function public.my_stats() from public, anon;
grant execute on function public.my_stats() to authenticated;
