-- Xu: thưởng khi nộp bài + ví (đã chạy trên Supabase, migration xu_vi).
-- Mỗi đề nộp: điểm x 10 xu (0..100), đạt mức điểm thầy/cô đặt thì thưởng thêm 20 xu. Đề chưa có đáp án (chưa chấm) thì 0 xu.
-- Ví nằm ở bảng wallet: học sinh chỉ đọc được ví của mình; mọi thay đổi (cộng xu, mua đồ, đeo đồ) đi qua trigger / hàm máy chủ.
alter table public.submissions add column coins int not null default 0;

create table public.wallet (
  user_id uuid primary key references auth.users on delete cascade,
  coins int not null default 0 check (coins >= 0),
  owned text[] not null default '{}',     -- đồ đã mua (shop.sql)
  worn jsonb not null default '{}'        -- đồ đang đeo: {"hat":"mu-len","glasses":"kinh-tron","cape":"ao-do"}
);
alter table public.wallet enable row level security;
create policy wallet_read on public.wallet for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- tên trigger xếp sau submissions_grade (theo thứ tự chữ cái) để đã có score và passed
create function public.set_coins() returns trigger language plpgsql set search_path = '' as $$
begin
  new.coins := case when new.score is null then 0 else round(new.score * 10)::int + (case when new.passed then 20 else 0 end) end;
  return new;
end $$;
create trigger submissions_zcoins before insert on public.submissions for each row execute function public.set_coins();

create function public.credit_coins() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and new.coins > 0 then
    insert into public.wallet (user_id, coins) values (new.user_id, new.coins)
    on conflict (user_id) do update set coins = public.wallet.coins + excluded.coins;
  end if;
  return new;
end $$;
create trigger submissions_credit after insert on public.submissions for each row execute function public.credit_coins();

-- Bài đã nộp từ trước cũng được thưởng (làm một lần khi chạy migration)
update public.submissions set coins = round(score * 10)::int + (case when passed then 20 else 0 end) where score is not null;
insert into public.wallet (user_id, coins)
  select user_id, sum(coins) from public.submissions where user_id is not null and coins > 0 group by user_id
  on conflict (user_id) do update set coins = excluded.coins;

-- Tài khoản admin (dùng để thử) có sẵn nhiều xu
insert into public.wallet (user_id, coins) select user_id, 99999 from public.profiles where username = 'admin'
  on conflict (user_id) do update set coins = 99999;
