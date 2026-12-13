-- Cho phép học sinh xem và nộp bài mọi đề đang mở (kể cả đề đăng các ngày trước).
-- Mỗi tài khoản vẫn chỉ được nộp 1 lần cho mỗi đề (ràng buộc unique index submissions_one_per_student trên (exam_id, user_id)).
ALTER POLICY exams_read ON public.exams
  USING (is_open OR public.is_admin());

ALTER POLICY subs_insert ON public.submissions
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.exams
      WHERE exams.id = submissions.exam_id
        AND exams.is_open
    )
  );

CREATE INDEX IF NOT EXISTS exams_open_grade_created_idx
  ON public.exams (grade, created_at DESC)
  WHERE is_open;
