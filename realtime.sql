-- Làng online (online.js): kênh Realtime riêng "lang-toan", chỉ tài khoản học sinh (có hồ sơ trong profiles) được vào, nghe và gửi.
-- Không có policy thì kênh riêng từ chối tất cả; khách chưa đăng nhập và tài khoản không phải học sinh không vào được.
create policy lang_toan_nghe on realtime.messages for select to authenticated
  using (realtime.topic() = 'lang-toan' and exists (select 1 from public.profiles p where p.user_id = auth.uid()));
create policy lang_toan_gui on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'lang-toan' and exists (select 1 from public.profiles p where p.user_id = auth.uid()));
