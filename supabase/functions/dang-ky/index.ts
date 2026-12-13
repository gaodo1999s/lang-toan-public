// Học sinh tự đăng ký: tạo tài khoản (email ẩn <tên đăng nhập>@hs.local) + hồ sơ.
// Chạy trên máy chủ bằng khóa service_role, nên trang Supabase vẫn TẮT "Allow new users to sign up" được.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const TAKEN = "Tên đăng nhập này đã có người dùng, em chọn tên khác nhé.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Chỉ nhận POST" });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply(400, { error: "Dữ liệu không hợp lệ" }); }

  const username = String(b.username ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const full_name = String(b.full_name ?? "").trim().replace(/\s+/g, " ");
  const cls = String(b.class ?? "").trim().toUpperCase();
  const grade = Number(b.grade);
  const avatar = ["nane", "kai"].includes(b.avatar as string) ? b.avatar as string : "nane";
  if (!/^[a-z0-9_.]{3,30}$/.test(username)) return reply(400, { error: "Tên đăng nhập 3–30 ký tự, chỉ gồm chữ không dấu, số, dấu _ hoặc dấu chấm." });
  if (password.length < 6 || password.length > 72) return reply(400, { error: "Mật khẩu từ 6 đến 72 ký tự." });
  if (!full_name || full_name.length > 100) return reply(400, { error: "Nhập họ và tên (tối đa 100 ký tự)." });
  if (!cls || cls.length > 20) return reply(400, { error: "Nhập lớp (tối đa 20 ký tự)." });
  if (![10, 11, 12].includes(grade)) return reply(400, { error: "Khối phải là 10, 11 hoặc 12." });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.auth.admin.createUser({ email: `${username}@hs.local`, password, email_confirm: true });
  if (error) return reply(/already|exists/i.test(error.message) ? 409 : 400, { error: /already|exists/i.test(error.message) ? TAKEN : error.message });

  const { error: e2 } = await sb.from("profiles").insert({ user_id: data.user.id, username, full_name, class: cls, grade, avatar });
  if (e2) {
    await sb.auth.admin.deleteUser(data.user.id); // không để lại tài khoản thiếu hồ sơ
    return reply(e2.code === "23505" ? 409 : 400, { error: e2.code === "23505" ? TAKEN : "Không tạo được hồ sơ: " + e2.message });
  }
  return reply(200, { ok: true });
});
