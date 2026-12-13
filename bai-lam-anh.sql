-- Nộp bài bằng hình ảnh / file & đề có phần Tự luận + Chấm điểm thủ công (migrations submissions_attachments_essay & submissions_grade_manual_rewards).
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS has_essay boolean NOT NULL DEFAULT false;

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS teacher_note text NOT NULL DEFAULT '';

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_attachments_valid
  CHECK (
    jsonb_typeof(attachments) = 'array'
    AND jsonb_array_length(attachments) <= 10
    AND pg_column_size(attachments) < 10000
  );

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_teacher_note_len
  CHECK (char_length(teacher_note) <= 500);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submissions', 'submissions', false, 15728640,
  ARRAY['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY subfiles_student_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'submissions' AND (storage.foldername(name))[2] = (SELECT auth.uid())::text);

CREATE POLICY subfiles_read ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'submissions' AND ((storage.foldername(name))[2] = (SELECT auth.uid())::text OR public.is_admin()));

CREATE POLICY subfiles_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'submissions' AND ((storage.foldername(name))[2] = (SELECT auth.uid())::text OR public.is_admin()));

CREATE OR REPLACE FUNCTION public.grade_manual_submission(p_sub_id uuid, p_score numeric, p_note text DEFAULT '')
RETURNS public.submissions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  s public.submissions; e public.exams;
  v_old_passed boolean; v_old_coins int; v_score numeric; v_passed boolean; v_coins int; v_coin_diff int;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Chỉ quản trị viên mới được chấm điểm' USING errcode = '42501'; END IF;
  IF p_score IS NULL OR p_score < 0 OR p_score > 10 THEN RAISE EXCEPTION 'Điểm phải nằm trong khoảng từ 0 đến 10'; END IF;
  SELECT * INTO s FROM public.submissions WHERE id = p_sub_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy bài nộp'; END IF;
  SELECT * INTO e FROM public.exams WHERE id = s.exam_id;
  v_old_passed := coalesce(s.passed, false); v_old_coins := coalesce(s.coins, 0);
  v_score := round(p_score, 2); v_passed := v_score >= coalesce(e.min_score, 7);
  v_coins := round(v_score * 10)::int + (CASE WHEN v_passed THEN 20 ELSE 0 END);
  v_coin_diff := GREATEST(0, v_coins - v_old_coins);
  UPDATE public.submissions
  SET score = v_score, passed = (v_old_passed OR v_passed), coins = GREATEST(v_old_coins, v_coins),
      teacher_note = left(trim(coalesce(p_note, '')), 500)
  WHERE id = p_sub_id RETURNING * INTO s;
  IF NOT v_old_passed AND v_passed AND s.user_id IS NOT NULL THEN
    INSERT INTO public.progress (user_id, level, points) VALUES (s.user_id, 2, 1)
    ON CONFLICT (user_id) DO UPDATE SET level = public.progress.level + 1, points = public.progress.points + 1;
  END IF;
  IF v_coin_diff > 0 AND s.user_id IS NOT NULL THEN
    INSERT INTO public.wallet (user_id, coins) VALUES (s.user_id, v_coin_diff)
    ON CONFLICT (user_id) DO UPDATE SET coins = public.wallet.coins + EXCLUDED.coins;
  END IF;
  RETURN s;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.grade_manual_submission(uuid, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.grade_manual_submission(uuid, numeric, text) TO authenticated;

-- Hỗ trợ đánh dấu câu lỗi / bỏ qua (migration exams_skip_questions)
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS skip_qs jsonb NOT NULL DEFAULT '{"mc":[],"tf":[],"sa":[]}'::jsonb;


-- Cho phép học sinh xem lại câu đúng/sai, nhận xét và ảnh giáo viên chấm/chỉnh sửa (migration submissions_review_and_teacher_attachments)
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS teacher_attachments jsonb NOT NULL DEFAULT '[]'::jsonb;


-- Quy tắc lên cấp theo mốc điểm cho mọi đề (migration score_tiered_level_up): >=5 (+1), >=7 (+2), >=8 (+3), >=10 (+5) + backfill học sinh đã nộp
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS level_gain int NOT NULL DEFAULT 0;
