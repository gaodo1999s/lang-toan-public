-- Bảng vinh danh tuần (migration bang_vinh_danh): 5 bạn TIẾN BỘ nhiều nhất = điểm trung bình tuần này (từ thứ Hai, giờ VN) trừ điểm trung bình các bài trước đó.
-- Chỉ tính bạn đã có bài trước tuần này và có bài tuần này; chỉ hiện bạn tiến bộ (> 0). Trả họ tên, lớp, khối, không có điểm của từng bài.
create function public.weekly_board() returns table (name text, class text, grade int, gain numeric, now_avg numeric)
language sql stable security definer set search_path = '' as $$
  with s as (
    select user_id, score, (submitted_at at time zone 'Asia/Ho_Chi_Minh')::date >= public.week_vn() as cur
    from public.submissions where user_id is not null and score is not null),
  a as (select user_id, avg(score) filter (where cur) as n, avg(score) filter (where not cur) as o from s group by user_id)
  select p.full_name, p.class, p.grade, round(a.n - a.o, 1), round(a.n, 1)
  from a join public.profiles p using (user_id)
  where a.n is not null and a.o is not null and a.n - a.o > 0
  order by a.n - a.o desc, a.n desc limit 5
$$;
revoke execute on function public.weekly_board() from public, anon;
grant execute on function public.weekly_board() to authenticated;


-- Top 3 BXH theo ngày làm bài (e.exam_date, fallback e.created_at giờ VN) cho từng khối Toán 10, 11, 12 (migration fix_grade_daily_board_use_exam_date)
-- Đồng bộ với cột "Ngày làm bài" trong admin.js và Danh sách đề trong lobby.js; mỗi (exam_id, user_id) chỉ tính 1 lần nộp đầu tiên.
CREATE OR REPLACE FUNCTION public.grade_daily_board(p_grade int)
RETURNS TABLE (
  day date,
  rk int,
  user_id uuid,
  username text,
  full_name text,
  class text,
  avatar text,
  total_score numeric,
  exam_count int
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH first_subs AS (
    SELECT DISTINCT ON (s.exam_id, s.user_id)
      COALESCE(e.exam_date, (e.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) AS day,
      s.user_id,
      s.score,
      s.submitted_at
    FROM public.submissions s
    JOIN public.exams e ON e.id = s.exam_id
    WHERE e.grade = p_grade
      AND s.user_id IS NOT NULL
      AND s.score IS NOT NULL
    ORDER BY s.exam_id, s.user_id, s.submitted_at ASC
  ),
  daily AS (
    SELECT
      f.day,
      f.user_id,
      ROUND(SUM(f.score), 2) AS total_score,
      COUNT(*)::int AS exam_count,
      MAX(f.submitted_at) AS last_at
    FROM first_subs f
    GROUP BY 1, 2
  ),
  recent_days AS (
    SELECT DISTINCT d.day FROM daily d ORDER BY d.day DESC LIMIT 14
  ),
  ranked AS (
    SELECT d.day, ROW_NUMBER() OVER (PARTITION BY d.day ORDER BY d.total_score DESC, d.last_at ASC)::int AS rk,
           d.user_id, d.total_score, d.exam_count
    FROM daily d JOIN recent_days rd ON rd.day = d.day
  )
  SELECT r.day, r.rk, r.user_id, p.username, p.full_name, p.class, coalesce(p.avatar, 'nane'), r.total_score, r.exam_count
  FROM ranked r JOIN public.profiles p ON p.user_id = r.user_id
  WHERE r.rk <= 3
  ORDER BY r.day DESC, r.rk ASC;
$$;
REVOKE EXECUTE ON FUNCTION public.grade_daily_board(int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.grade_daily_board(int) TO authenticated;
