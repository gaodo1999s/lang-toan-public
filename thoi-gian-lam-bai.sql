-- Thời gian làm bài cho mỗi đề & lưu tiến độ tạm dừng khi học sinh thoát ra (migration add_exam_timer_and_progress)
ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS duration_minutes integer NOT NULL DEFAULT 0
  CHECK (duration_minutes >= 0 AND duration_minutes <= 600);

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS time_spent_sec integer NOT NULL DEFAULT 0
  CHECK (time_spent_sec >= 0);

CREATE TABLE IF NOT EXISTS public.exam_progress (
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  elapsed_sec integer NOT NULL DEFAULT 0 CHECK (elapsed_sec >= 0),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (exam_id, user_id)
);

CREATE INDEX IF NOT EXISTS exam_progress_user_id_idx ON public.exam_progress (user_id);

ALTER TABLE public.exam_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS exam_progress_own_all ON public.exam_progress;
CREATE POLICY exam_progress_own_all ON public.exam_progress
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS exam_progress_admin_read ON public.exam_progress;
CREATE POLICY exam_progress_admin_read ON public.exam_progress
  FOR SELECT TO authenticated
  USING (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_progress TO authenticated;
