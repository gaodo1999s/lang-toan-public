-- Hệ thống Kết bạn Làng Toán (friendships + friend_list / friend_request / friend_respond)
create table if not exists public.friendships (
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  requester uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

create index if not exists friendships_user_b_idx on public.friendships(user_b);
create index if not exists friendships_requester_idx on public.friendships(requester);

alter table public.friendships enable row level security;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own" on public.friendships
  for select to authenticated
  using ((select auth.uid()) = user_a or (select auth.uid()) = user_b);

grant select on public.friendships to authenticated;

create or replace function public.friend_list()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  res jsonb;
begin
  if me is null then
    raise exception 'Chưa đăng nhập';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'uid', p.user_id,
    'name', p.full_name,
    'class', p.class,
    'avatar', p.avatar,
    'status', f.status,
    'incoming', (f.status = 'pending' and f.requester <> me)
  ) order by (f.status = 'pending' and f.requester <> me) desc, f.created_at desc), '[]'::jsonb)
  into res
  from public.friendships f
  join public.profiles p on p.user_id = (case when f.user_a = me then f.user_b else f.user_a end)
  where f.user_a = me or f.user_b = me;
  return res;
end;
$$;

create or replace function public.friend_request(p_target uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  ua uuid;
  ub uuid;
  cur record;
begin
  if me is null then
    raise exception 'Chưa đăng nhập';
  end if;
  if p_target is null or p_target = me then
    raise exception 'Đối tượng kết bạn không hợp lệ';
  end if;
  if not exists (select 1 from public.profiles where user_id = p_target) then
    raise exception 'Không tìm thấy học sinh này';
  end if;
  ua := least(me, p_target);
  ub := greatest(me, p_target);
  select * into cur from public.friendships where user_a = ua and user_b = ub;
  if found then
    if cur.status = 'accepted' then
      return jsonb_build_object('state', 'accepted');
    end if;
    if cur.requester <> me then
      update public.friendships set status = 'accepted' where user_a = ua and user_b = ub;
      return jsonb_build_object('state', 'accepted');
    end if;
    return jsonb_build_object('state', 'pending');
  end if;
  insert into public.friendships(user_a, user_b, requester, status)
  values (ua, ub, me, 'pending');
  return jsonb_build_object('state', 'pending');
end;
$$;

create or replace function public.friend_respond(p_target uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  ua uuid;
  ub uuid;
begin
  if me is null then
    raise exception 'Chưa đăng nhập';
  end if;
  if p_target is null or p_target = me then
    raise exception 'Đối tượng không hợp lệ';
  end if;
  ua := least(me, p_target);
  ub := greatest(me, p_target);
  if p_accept then
    update public.friendships
    set status = 'accepted'
    where user_a = ua and user_b = ub and (requester <> me or status = 'accepted');
    return jsonb_build_object('state', 'accepted');
  else
    delete from public.friendships where user_a = ua and user_b = ub;
    return jsonb_build_object('state', 'removed');
  end if;
end;
$$;

revoke all on function public.friend_list() from public, anon;
revoke all on function public.friend_request(uuid) from public, anon;
revoke all on function public.friend_respond(uuid, boolean) from public, anon;
grant execute on function public.friend_list() to authenticated;
grant execute on function public.friend_request(uuid) to authenticated;
grant execute on function public.friend_respond(uuid, boolean) to authenticated;
