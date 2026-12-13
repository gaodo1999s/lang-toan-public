// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
const $ = i => document.getElementById(i);
const sb = supabase.createClient(CFG.url, CFG.key);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Link gửi học sinh luôn trỏ về trang học sinh (mở admin ở adminupdelangtoan.vercel.app thì link vẫn là lang-toan.vercel.app,
// để học sinh khỏi phải đăng nhập lại trên một địa chỉ khác). Thư mục lam-bai/: một số máy chủ làm mất ?exam= của "x.html?..."
const STUDENT_SITE = location.hostname === "adminupdelangtoan.vercel.app" ? "https://lang-toan.vercel.app/" : location.href;
const link = id => new URL("./lam-bai/?exam=" + id, STUDENT_SITE).href;
const todayVN = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }); // dạng 2026-12-01
const fmtDate = d => d.split("-").reverse().join("/");
const fmtUploaded = iso => {
  if (!iso) return "";
  const d = new Date(iso);
  const time = d.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
  const date = d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
  return `${time} ${date}`;
};
const dayKey = iso => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }) : "");
const examDay = e => (e?.exam_date && /^\d{4}-\d{2}-\d{2}$/.test(e.exam_date) ? e.exam_date : dayKey(e?.created_at));
const examYear = e => examDay(e).slice(0, 4);
const examMonth = e => examDay(e).slice(5, 7);
const examGrade = e => String(e?.grade ?? "");
const dayLabel = k => {
  if (!k) return "Không rõ ngày";
  const thisYear = todayVN().slice(0, 4);
  const [y, m, d] = k.split("-");
  return `Ngày ${d} tháng ${m}` + (y !== thisYear ? ` năm ${y}` : "");
};
const normSkip = s => ({
  mc: Array.isArray(s?.mc) ? s.mc.map(Number).filter(Boolean) : [],
  tf: Array.isArray(s?.tf) ? s.tf.map(Number).filter(Boolean) : [],
  sa: Array.isArray(s?.sa) ? s.sa.map(Number).filter(Boolean) : [],
});
const countSkip = s => { const sk = normSkip(s); return sk.mc.length + sk.tf.length + sk.sa.length; };
let exams = [], students = [], delTarget = null, curTab = "create", curYear = null, curMonth = null, curGrade = null, table = [], tableName = "", curExam = null, curSubs = [], curKey = null;

function switchAdminTab(tab) {
  curTab = tab;
  const map = { create: "tabCreate", exams: "tabExams", students: "tabStudents" };
  Object.entries(map).forEach(([k, id]) => {
    const p = $(id);
    if (p) p.hidden = k !== tab;
  });
  $("adminTabs")?.querySelectorAll("[data-tab]").forEach(btn => {
    btn.setAttribute("aria-selected", String(btn.dataset.tab === tab));
  });
}
$("adminTabs")?.addEventListener("click", ev => {
  const b = ev.target.closest("[data-tab]");
  if (!b) return;
  switchAdminTab(b.dataset.tab);
});

// ===== Bảng đáp án: Phần I bấm A–D, Phần II mỗi câu 1 cột dọc a/b/c/d, Phần III gõ; mỗi câu đều có ô tích "Bỏ qua" khi lỗi/sai đề =====
function keyGrid(el, n, v = {}, skip = null) {
  const mc = v.mc || {}, tf = v.tf || {}, sa = v.sa || {}, rows = k => Array.from({ length: k }, (_, i) => i + 1);
  const sk = normSkip(skip);
  const skMc = new Set(sk.mc), skTf = new Set(sk.tf), skSa = new Set(sk.sa);
  const radio = (name, val, checked, dis) =>
    `<label class="kr"><input type="radio" name="${name}" value="${val}"${checked ? " checked" : ""}${dis ? " disabled" : ""}><span>${val}</span></label>`;
  const skipChk = (part, i, on) =>
    `<label class="kskip" title="Đánh dấu câu lỗi / sai đề để học sinh bỏ qua"><input type="checkbox" data-skip="${part}:${i}"${on ? " checked" : ""}><span>Bỏ qua</span></label>`;

  el.innerHTML =
    (n.mc ? `<h4>Phần I (Trắc nghiệm A–D)</h4><div class="kmc">${rows(n.mc).map(i => {
      const off = skMc.has(i);
      return `<div class="kq${off ? " skipped" : ""}" data-qbox="mc:${i}"><b>Câu ${i}</b><div class="kopts">${[..."ABCD"].map(c => radio(`mc${i}`, c, mc[i] === c, off)).join("")}</div>${skipChk("mc", i, off)}</div>`;
    }).join("")}</div>` : "")
    + (n.tf ? `<h4>Phần II (Đúng / Sai — mỗi câu 1 cột dọc)</h4><div class="ktf">${rows(n.tf).map(i => {
      const off = skTf.has(i);
      return `<div class="ktfq${off ? " skipped" : ""}" data-qbox="tf:${i}"><div class="ktf-hd"><b>Câu ${i}</b>${skipChk("tf", i, off)}</div>${[0, 1, 2, 3].map(j => `<div class="ktf-row"><span class="ky-lbl">${"abcd"[j]})</span>${["Đ", "S"].map(c => radio(`tf${i}${j}`, c, tf[i]?.[j] === c, off)).join("")}</div>`).join("")}</div>`;
    }).join("")}</div>` : "")
    + (n.sa ? `<h4>Phần III (Trả lời ngắn)</h4><div class="ksa">${rows(n.sa).map(i => {
      const off = skSa.has(i);
      return `<div class="kq ksaq${off ? " skipped" : ""}" data-qbox="sa:${i}"><b>Câu ${i}</b><input data-sa="${i}" maxlength="30" placeholder="${off ? "Bỏ qua (lỗi đề)" : "vd: -1,5"}" value="${esc(sa[i] || "")}"${off ? " disabled" : ""}>${skipChk("sa", i, off)}</div>`;
    }).join("")}</div>` : "");
}

// Bắt sự kiện tích/bỏ tích "Bỏ qua" trực tiếp trên bảng đáp án (cả tạo mới lẫn sửa đáp án)
function wireSkipToggle(el) {
  el.addEventListener("change", ev => {
    const chk = ev.target.closest("[data-skip]");
    if (!chk) return;
    const box = chk.closest("[data-qbox]");
    if (!box) return;
    const off = chk.checked;
    box.classList.toggle("skipped", off);
    box.querySelectorAll("input:not([data-skip])").forEach(inp => {
      inp.disabled = off;
      if (inp.hasAttribute("data-sa")) inp.placeholder = off ? "Bỏ qua (lỗi đề)" : "vd: -1,5";
    });
  });
}
wireSkipToggle($("keyGrid"));
wireSkipToggle($("kGrid"));

// đọc bảng: { key: {mc, tf, sa}, skip: {mc, tf, sa}, any: có nhập đáp án nào không, missing: còn thiếu bao nhiêu câu hợp lệ }
function readKey(el, n) {
  const key = { mc: {}, tf: {}, sa: {} };
  const skip = { mc: [], tf: [], sa: [] };
  let any = false, missing = 0;
  for (let i = 1; i <= n.mc; i++) {
    if (el.querySelector(`[data-skip="mc:${i}"]`)?.checked) { skip.mc.push(i); continue; }
    const c = el.querySelector('[name="mc' + i + '"]:checked');
    if (c) { key.mc[i] = c.value; any = true; } else missing++;
  }
  for (let i = 1; i <= n.tf; i++) {
    if (el.querySelector(`[data-skip="tf:${i}"]`)?.checked) { skip.tf.push(i); continue; }
    let s = "";
    for (let j = 0; j < 4; j++) { const c = el.querySelector('[name="tf' + i + j + '"]:checked'); s += c ? c.value : "?"; }
    if (s.includes("?")) { missing++; if (s !== "????") any = true; } else any = true;
    key.tf[i] = s;
  }
  for (let i = 1; i <= n.sa; i++) {
    if (el.querySelector(`[data-skip="sa:${i}"]`)?.checked) { skip.sa.push(i); continue; }
    const t = el.querySelector('[data-sa="' + i + '"]')?.value.trim() || "";
    if (t) { key.sa[i] = t; any = true; } else missing++;
  }
  return { key, skip, any, missing };
}

// giữ lại đáp án & các câu đã đánh dấu bỏ qua khi đổi số lượng câu
const keepKey = (el, n) => {
  const r = readKey(el, n);
  return {
    v: { mc: r.key.mc, tf: Object.fromEntries(Object.entries(r.key.tf).map(([i, s]) => [i, s.replace(/\?/g, "-")])), sa: r.key.sa },
    skip: r.skip,
  };
};
const counts = () => { const g = k => Math.max(0, Math.min(100, parseInt($(k).value) || 0)); return { mc: g("eMc"), tf: g("eTf"), sa: g("eSa") }; };
let lastN = counts();
function redrawKey() { const prev = keepKey($("keyGrid"), lastN); lastN = counts(); keyGrid($("keyGrid"), lastN, prev.v, prev.skip); }
for (const k of ["eMc", "eTf", "eSa"]) $(k).oninput = redrawKey;
keyGrid($("keyGrid"), lastN);

let keyExam = null;
async function openKey(e) {
  keyExam = e;
  const { data } = await sb.from("exam_keys").select("*").eq("exam_id", e.id).maybeSingle();
  $("keyTitle").textContent = "Đáp án & câu bỏ qua: " + e.title;
  keyGrid($("kGrid"), { mc: e.n_mc, tf: e.n_tf, sa: e.n_sa }, data || {}, e.skip_qs);
  $("kErr").textContent = ""; $("keyCard").hidden = false; $("keyCard").scrollIntoView();
}
$("kClose").onclick = () => ($("keyCard").hidden = true);
$("kSave").onclick = async () => {
  const e = keyExam, { key, skip, any, missing } = readKey($("kGrid"), { mc: e.n_mc, tf: e.n_tf, sa: e.n_sa });
  if (any && missing) return ($("kErr").textContent = "Còn thiếu đáp án " + missing + " câu (Phần II cần đủ 4 ý, hoặc tích Bỏ qua cho câu lỗi).");
  $("kSave").disabled = true;
  let r = await sb.from("exams").update({ skip_qs: skip }).eq("id", e.id);
  if (!r.error && any) r = await sb.from("exam_keys").upsert({ exam_id: e.id, ...key });
  $("kSave").disabled = false;
  if (r.error) return ($("kErr").textContent = "Không lưu được: " + r.error.message);
  $("keyCard").hidden = true; loadExams();
};

async function enter() {
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) {
    await sb.auth.signOut();
    $("login").hidden = false; $("app").hidden = true;
    $("loginErr").textContent = "Tài khoản này không phải admin.";
    return;
  }
  $("login").hidden = true; $("app").hidden = false;
  switchAdminTab("create");
  loadExams();
  loadStudents();
}

const PROTECTED_ORDER = { admin: 0 };
const isProtectedAcc = u => Object.prototype.hasOwnProperty.call(PROTECTED_ORDER, String(u || "").toLowerCase());

async function loadStudents() {
  const { data, error } = await sb.from("profiles").select("*").order("created_at", { ascending: false });
  if (error) return ($("stuTbl").textContent = "Lỗi tải danh sách học sinh: " + error.message);
  students = (data || []).slice().sort((a, b) => {
    const au = String(a.username || "").toLowerCase();
    const bu = String(b.username || "").toLowerCase();
    const ap = isProtectedAcc(au), bp = isProtectedAcc(bu);
    if (ap && bp) return PROTECTED_ORDER[au] - PROTECTED_ORDER[bu];
    if (ap !== bp) return ap ? -1 : 1;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });
  if ($("cntStudents")) $("cntStudents").textContent = String(students.length);
  $("stuTitle").textContent = `Học sinh đã đăng ký (${students.length})`;
  $("stuTbl").innerHTML = students.length
    ? `<table class="adm"><tr><th>Họ tên</th><th>Lớp</th><th>Khối</th><th>Tên đăng nhập</th><th>Ngày đăng ký</th><th>Thao tác</th></tr>${students.map(p => {
      const protectedAcc = isProtectedAcc(p.username);
      const actCell = protectedAcc
        ? '<span class="badge prot" title="Tài khoản đặc biệt được bảo vệ">🛡️ Được bảo vệ</span>'
        : `<button type="button" class="btn sm danger" data-del-stu="${p.user_id}">Xóa</button>`;
      return `<tr${protectedAcc ? ' class="adm-pin"' : ""}><td>${esc(p.full_name)}</td><td>${esc(p.class)}</td><td>${p.grade}</td><td>${esc(p.username)}</td><td>${esc(fmtUploaded(p.created_at))}</td><td>${actCell}</td></tr>`;
    }).join("")}</table>`
    : '<p class="msg">Chưa có học sinh nào đăng ký.</p>';
}

function closeDelStuModal() {
  delTarget = null;
  if ($("delStuModal")) $("delStuModal").hidden = true;
  if ($("delStuPw")) $("delStuPw").value = "";
  if ($("delStuErr")) $("delStuErr").textContent = "";
}

$("stuTbl")?.addEventListener("click", ev => {
  const b = ev.target.closest("[data-del-stu]");
  if (!b) return;
  const st = students.find(x => x.user_id === b.dataset.delStu);
  if (!st || isProtectedAcc(st.username)) return;
  delTarget = st;
  $("delStuInfo").innerHTML = `Bạn có chắc muốn xóa vĩnh viễn tài khoản <b>${esc(st.full_name)}</b> (lớp <b>${esc(st.class)}</b>, tên đăng nhập <b>${esc(st.username)}</b>)? Hành động này không thể khôi phục.`;
  $("delStuSubs").checked = true;
  $("delStuPw").value = "";
  $("delStuErr").textContent = "";
  $("delStuModal").hidden = false;
  setTimeout(() => $("delStuPw")?.focus(), 20);
});

$("delStuCancel")?.addEventListener("click", closeDelStuModal);
$("delStuModal")?.addEventListener("click", ev => { if (ev.target === $("delStuModal")) closeDelStuModal(); });
addEventListener("keydown", ev => { if (ev.key === "Escape" && $("delStuModal") && !$("delStuModal").hidden) closeDelStuModal(); });

$("delStuForm")?.addEventListener("submit", async ev => {
  ev.preventDefault();
  if (!delTarget) return;
  const pw = $("delStuPw").value;
  if (!pw) return ($("delStuErr").textContent = "Vui lòng nhập mật khẩu tài khoản quản trị.");
  const btn = $("delStuGo");
  btn.disabled = true; btn.textContent = "Đang xác thực & xóa…";
  $("delStuErr").textContent = "";
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session?.access_token) throw new Error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    const r = await fetch(CFG.url + "/functions/v1/xoa-hoc-sinh", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + session.access_token,
      },
      body: JSON.stringify({
        user_id: delTarget.user_id,
        password: pw,
        delete_submissions: !!$("delStuSubs").checked,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Không xóa được tài khoản.");
    closeDelStuModal();
    loadStudents();
    loadExams();
  } catch (err) {
    $("delStuErr").textContent = err.message;
    $("delStuPw")?.focus();
    $("delStuPw")?.select();
  } finally {
    btn.disabled = false; btn.textContent = "Xóa vĩnh viễn";
  }
});

function renderFilterTabs(el, items, attr, curVal, allCount, makeLabel) {
  if (!el) return;
  const btns = items.map(({ key, count }) =>
    `<button type="button" class="btn daytab" role="tab" data-${attr}="${esc(key)}" aria-selected="${curVal === key}">${esc(makeLabel(key))}<i class="dot" title="${count} đề">${count}</i></button>`
  ).join("");
  const allBtn = `<button type="button" class="btn daytab" role="tab" data-${attr}="all" aria-selected="${curVal === "all"}">Tất cả<i class="dot" title="${allCount} đề">${allCount}</i></button>`;
  el.innerHTML = btns + allBtn;
}

function renderExams() {
  const yEl = $("yearTabs"), mEl = $("monthTabs"), gEl = $("gradeTabs");
  if (!exams.length) {
    if (yEl) yEl.innerHTML = "";
    if (mEl) mEl.innerHTML = "";
    if (gEl) gEl.innerHTML = "";
    $("list").innerHTML = '<p class="msg">Chưa có đề nào.</p>';
    return;
  }
  // 1. Tầng Năm (mới nhất đứng đầu, mặc định chọn năm mới nhất nếu chưa chọn "Tất cả")
  const years = [...new Set(exams.map(examYear).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  if (curYear !== "all" && !years.includes(curYear)) curYear = years[0] || "all";
  renderFilterTabs(yEl, years.map(y => ({ key: y, count: exams.filter(e => examYear(e) === y).length })), "year", curYear, exams.length, y => `Năm ${y}`);

  // 2. Tầng Tháng trong năm đang chọn
  const byYear = curYear === "all" ? exams : exams.filter(e => examYear(e) === curYear);
  const months = [...new Set(byYear.map(examMonth).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  if (curMonth !== "all" && !months.includes(curMonth)) curMonth = months[0] || "all";
  renderFilterTabs(mEl, months.map(m => ({ key: m, count: byYear.filter(e => examMonth(e) === m).length })), "month", curMonth, byYear.length, m => `Tháng ${Number(m)}`);

  // 3. Tầng Khối trong tháng đang chọn (ưu tiên Khối 12 đứng đầu & mặc định nếu có)
  const byMonth = curMonth === "all" ? byYear : byYear.filter(e => examMonth(e) === curMonth);
  const grades = [...new Set(byMonth.map(examGrade).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  if (curGrade !== "all" && !grades.includes(curGrade)) curGrade = grades.includes("12") ? "12" : (grades[0] || "all");
  renderFilterTabs(gEl, grades.map(g => ({ key: g, count: byMonth.filter(e => examGrade(e) === g).length })), "grade", curGrade, byMonth.length, g => `Khối ${g}`);

  // Danh sách đề khớp đủ 3 tầng lọc, nhóm gọn theo từng ngày làm bài mới -> cũ
  const shown = (curGrade === "all" ? byMonth : byMonth.filter(e => examGrade(e) === curGrade))
    .slice()
    .sort((a, b) => examDay(b).localeCompare(examDay(a)) || new Date(b.created_at) - new Date(a));
  if (!shown.length) {
    $("list").innerHTML = '<p class="msg">Chưa có đề nào trong mục đã chọn.</p>';
    return;
  }
  const byDay = [];
  for (const e of shown) {
    const d = examDay(e);
    if (!byDay.length || byDay[byDay.length - 1].d !== d) byDay.push({ d, items: [e] });
    else byDay[byDay.length - 1].items.push(e);
  }
  $("list").innerHTML = byDay.map(({ d, items }) =>
    `<div class="adm-dayhd">📅 ${dayLabel(d)} <span>(${items.length} đề)</span></div>` +
    items.map(e => {
      const skCnt = countSkip(e.skip_qs);
      const durTxt = e.duration_minutes > 0 ? `⏱ ${e.duration_minutes} phút` : "Không giới hạn giờ";
      return `<div class="ex">
      <div class="t"><b>${esc(e.title)}</b><small>Khối ${e.grade} · Đăng lúc ${fmtUploaded(e.created_at)} · ${durTxt} · ${e.n_mc} + ${e.n_tf} + ${e.n_sa} câu${skCnt ? ` · <b>bỏ qua ${skCnt} câu lỗi</b>` : ""}${e.has_essay ? " · <b>có Tự luận (nộp ảnh/file)</b>" : ""} · ${e.exam_keys ? "chấm tự động" : "CHƯA CÓ ĐÁP ÁN"} · ${e.submissions[0].count} bài nộp · ${e.is_open ? "đang mở (học sinh xem & làm được)" : "đã đóng"}</small></div>
      <label class="dt">Ngày làm bài<input type="date" data-act="date" data-id="${e.id}" value="${e.exam_date}"></label>
      <label class="dt">Thời gian (phút)<input type="number" min="0" max="600" style="width:82px" data-act="dur" data-id="${e.id}" value="${e.duration_minutes || 0}" title="0 = không giới hạn"></label>
      <input class="lnk" readonly value="${esc(link(e.id))}" onfocus="this.select()">
      <button type="button" class="btn dl-btn" data-act="dl" data-id="${e.id}" title="Tải file PDF đề về máy" aria-label="Tải đề PDF"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg><span>Tải đề</span></button>
      <button class="btn" data-act="key" data-id="${e.id}">Đáp án</button>
      <button class="btn" data-act="subs" data-id="${e.id}">Xem bài nộp</button>
      <button class="btn" data-act="toggle" data-id="${e.id}">${e.is_open ? "Đóng đề" : "Mở lại"}</button>
      <button class="btn" data-act="del" data-id="${e.id}">Xóa</button></div>`;
    }).join("")
  ).join("");
}

$("yearTabs")?.addEventListener("click", ev => {
  const b = ev.target.closest("[data-year]");
  if (!b) return;
  curYear = b.dataset.year;
  curMonth = null;
  curGrade = null;
  renderExams();
});
$("monthTabs")?.addEventListener("click", ev => {
  const b = ev.target.closest("[data-month]");
  if (!b) return;
  curMonth = b.dataset.month;
  curGrade = null;
  renderExams();
});
$("gradeTabs")?.addEventListener("click", ev => {
  const b = ev.target.closest("[data-grade]");
  if (!b) return;
  curGrade = b.dataset.grade;
  renderExams();
});

async function loadExams() {
  const { data, error } = await sb.from("exams").select("*, submissions(count), exam_keys(exam_id)").order("created_at", { ascending: false });
  if (error) { $("list").textContent = "Lỗi tải danh sách: " + error.message; return; }
  exams = data;
  if ($("cntExams")) $("cntExams").textContent = String(exams.length);
  renderExams();
}

async function showSubs(e) {
  const [sr, kr] = await Promise.all([
    sb.from("submissions").select("*").eq("exam_id", e.id).order("submitted_at"),
    sb.from("exam_keys").select("*").eq("exam_id", e.id).maybeSingle(),
  ]);
  if (sr.error) return alert("Lỗi tải bài nộp: " + sr.error.message);
  const data = sr.data || [];
  curExam = e; curSubs = data; curKey = kr.data || null;
  const idx = n => Array.from({ length: n }, (_, i) => i + 1);
  const fmtSpent = sec => { const s = Math.max(0, Math.round(Number(sec) || 0)); if (!s) return "—"; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return h ? `${h}g ${m}p ${r}s` : m ? `${m}p ${r}s` : `${r}s`; };
  table = [["Họ tên", "Lớp", "Giờ nộp", "Thời gian làm", "Điểm", "Số tệp ảnh/file", "Nhận xét", ...idx(e.n_mc).map(i => "I." + i), ...idx(e.n_tf).map(i => "II." + i), ...idx(e.n_sa).map(i => "III." + i)]];
  data.forEach(s => table.push([s.student_name, s.student_class, new Date(s.submitted_at).toLocaleString("vi-VN"), fmtSpent(s.time_spent_sec), s.score ?? "", Array.isArray(s.attachments) ? s.attachments.length : 0, s.teacher_note || "",
    ...idx(e.n_mc).map(i => s.answers?.mc?.[i] ?? ""), ...idx(e.n_tf).map(i => s.answers?.tf?.[i] ?? ""), ...idx(e.n_sa).map(i => s.answers?.sa?.[i] ?? "")]));
  tableName = e.title;
  $("subsTitle").textContent = `Bài nộp: ${e.title} (${data.length})`;
  const headers = ["Họ tên", "Lớp", "Giờ nộp", "Thời gian làm", "Điểm", "Chi tiết phiếu & Ảnh/File", "Chấm điểm thủ công", ...idx(e.n_mc).map(i => "I." + i), ...idx(e.n_tf).map(i => "II." + i), ...idx(e.n_sa).map(i => "III." + i)];
  const rowsHtml = data.length ? data.map(s => {
    const atts = Array.isArray(s.attachments) ? s.attachments : [];
    const viewLbl = atts.length ? `👁️ Xem bài & ${atts.length} tệp` : "👁️ Xem phiếu";
    const viewCell = `<button class="btn sm" data-view="${s.id}">${viewLbl}</button>`;
    const gradeCell = `<div class="gcell"><input type="number" step="0.25" min="0" max="10" placeholder="0-10" data-sc="${s.id}" value="${s.score ?? ""}"><input type="text" maxlength="500" placeholder="Nhận xét…" data-nt="${s.id}" value="${esc(s.teacher_note || "")}"><button class="btn go sm" data-grade="${s.id}">Lưu</button></div>`;
    const ansCells = [...idx(e.n_mc).map(i => s.answers?.mc?.[i] ?? ""), ...idx(e.n_tf).map(i => s.answers?.tf?.[i] ?? ""), ...idx(e.n_sa).map(i => s.answers?.sa?.[i] ?? "")].map(c => `<td>${esc(c)}</td>`).join("");
    return `<tr><td>${esc(s.student_name)}</td><td>${esc(s.student_class)}</td><td>${esc(new Date(s.submitted_at).toLocaleString("vi-VN"))}</td><td>${esc(fmtSpent(s.time_spent_sec))}</td><td data-score-cell="${s.id}">${s.score ?? "Chưa chấm"}</td><td>${viewCell}</td><td>${gradeCell}</td>${ansCells}</tr>`;
  }).join("") : `<tr><td colspan="${headers.length}" class="msg">Chưa có học sinh nào nộp bài.</td></tr>`;
  $("subsTbl").innerHTML = `<table class="adm"><tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${rowsHtml}</table>`;
  $("subs").hidden = false;
  $("attCard").hidden = true;
  $("subs").scrollIntoView();
}

// Dựng khung xem chi tiết toàn bộ phiếu trả lời học sinh đã điền (có so sánh đáp án đúng/sai & câu bỏ qua)
function renderAnswerSheetDetail(e, sub, key) {
  const sk = normSkip(e.skip_qs);
  const skMc = new Set(sk.mc), skTf = new Set(sk.tf), skSa = new Set(sk.sa);
  const ans = sub.answers || { mc: {}, tf: {}, sa: {} };
  const parts = [];

  if (e.n_mc) {
    const items = [];
    for (let i = 1; i <= e.n_mc; i++) {
      if (skMc.has(i)) { items.push(`<div class="ans-chip skip"><b>I.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = ans.mc?.[i] || "—", k = key?.mc?.[i];
      const cls = k ? (v.toUpperCase() === k.toUpperCase() ? "ok" : "no") : "";
      items.push(`<div class="ans-chip ${cls}"><b>I.${i}</b><span>${esc(v)}${k && cls === "no" ? ` <small>(ĐA: ${esc(k)})</small>` : ""}</span></div>`);
    }
    parts.push(`<h4>Phần I (Trắc nghiệm)</h4><div class="ans-grid">${items.join("")}</div>`);
  }
  if (e.n_tf) {
    const items = [];
    for (let i = 1; i <= e.n_tf; i++) {
      if (skTf.has(i)) { items.push(`<div class="ans-chip skip"><b>II.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = ans.tf?.[i] || "----", k = key?.tf?.[i];
      const rows = [0, 1, 2, 3].map(j => {
        const ch = v[j] || "-", kh = k?.[j];
        const cls = kh ? (ch === kh ? "ok" : "no") : "";
        return `<span class="tfc ${cls}">${"abcd"[j]}:${esc(ch)}${kh && cls === "no" ? `(${esc(kh)})` : ""}</span>`;
      }).join(" ");
      items.push(`<div class="ans-chip tf"><b>II.${i}</b><div>${rows}</div></div>`);
    }
    parts.push(`<h4>Phần II (Đúng / Sai)</h4><div class="ans-grid tf">${items.join("")}</div>`);
  }
  if (e.n_sa) {
    const items = [];
    for (let i = 1; i <= e.n_sa; i++) {
      if (skSa.has(i)) { items.push(`<div class="ans-chip skip"><b>III.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = (ans.sa?.[i] || "").trim(), k = key?.sa?.[i];
      const norm = s => s.replace(/\s+/g, "").replace(/,/g, ".");
      const ok = k && v && norm(k).split("|").some(x => x.trim() === norm(v));
      const cls = k ? (ok ? "ok" : "no") : "";
      items.push(`<div class="ans-chip ${cls}"><b>III.${i}</b><span>${esc(v || "—")}${k && cls === "no" ? ` <small>(ĐA: ${esc(k)})</small>` : ""}</span></div>`);
    }
    parts.push(`<h4>Phần III (Trả lời ngắn)</h4><div class="ans-grid">${items.join("")}</div>`);
  }
  return parts.length ? parts.join("") : '<p class="msg">Đề thuần tự luận (không có câu trắc nghiệm).</p>';
}

let curDetailSub = null;

async function renderTeacherAttachments(sub) {
  const grid = $("tAttGrid");
  if (!grid) return;
  const list = Array.isArray(sub.teacher_attachments) ? sub.teacher_attachments : [];
  if (!list.length) {
    grid.innerHTML = '<p class="msg">Chưa có ảnh/file chấm bài. Thầy/cô có thể bấm "✏️ Chấm trực tiếp trên ảnh" ở ảnh học sinh hoặc tải lên ảnh/file đã sửa.</p>';
    return;
  }
  grid.innerHTML = '<p class="msg">Đang tải ảnh đã chấm…</p>';
  const cards = await Promise.all(list.map(async (f, idx) => {
    const { data, error } = await sb.storage.from("submissions").createSignedUrl(f.path, 3600);
    if (error || !data?.signedUrl) return `<div class="attcard"><p class="err">Không mở được ${esc(f.name)}</p><button type="button" class="btn sm" data-rm-tatt="${idx}">✕ Xóa</button></div>`;
    const url = data.signedUrl;
    const isImg = /^image\//i.test(f.type || "") || /\.(jpe?g|png|webp|gif)$/i.test(f.name || "");
    const body = isImg
      ? `<a class="attitem" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(f.name)}"><span>${esc(f.name)}</span><small>Bấm để mở ảnh gốc</small></a>`
      : `<a class="attitem doc" href="${esc(url)}" target="_blank" rel="noopener"><span class="docic">📄</span><span>${esc(f.name)}</span><small>Mở / Tải tệp</small></a>`;
    return `<div class="attcard">${body}<button type="button" class="btn sm" data-rm-tatt="${idx}">✕ Xóa tệp chấm này</button></div>`;
  }));
  grid.innerHTML = cards.join("");
}

async function openSubmissionDetail(sub) {
  curDetailSub = sub;
  const atts = Array.isArray(sub.attachments) ? sub.attachments : [];
  $("attTitle").textContent = `Chi tiết bài nộp: ${sub.student_name} (${sub.student_class})`;
  $("attInfo").textContent = `Nộp lúc ${new Date(sub.submitted_at).toLocaleString("vi-VN")} · Điểm hiện tại: ${sub.score ?? "Chưa chấm"} · ${atts.length} tệp ảnh/file đính kèm`;
  $("attAnswers").innerHTML = renderAnswerSheetDetail(curExam, sub, curKey);
  $("attGrade").innerHTML = `<div class="gcell detail"><label>Điểm (0–10)<input type="number" step="0.25" min="0" max="10" id="detSc" value="${sub.score ?? ""}"></label><label style="flex:1">Nhận xét<input type="text" maxlength="500" id="detNt" placeholder="Nhận xét cho học sinh…" value="${esc(sub.teacher_note || "")}"></label><button class="btn go" id="detSave" data-sub="${sub.id}" style="flex:none">Lưu điểm</button></div>`;
  if ($("tAttErr")) $("tAttErr").textContent = "";
  $("attCard").hidden = false;
  $("attCard").scrollIntoView({ behavior: "smooth" });
  renderTeacherAttachments(sub);

  if (!atts.length) {
    $("attGrid").innerHTML = '<p class="msg">Học sinh không đính kèm ảnh chụp hoặc file bài làm.</p>';
    return;
  }
  $("attGrid").innerHTML = '<p class="msg">Đang tải ảnh/file…</p>';
  const cards = await Promise.all(atts.map(async f => {
    const { data, error } = await sb.storage.from("submissions").createSignedUrl(f.path, 3600);
    if (error || !data?.signedUrl) return `<div class="attcard"><p class="err">Không mở được ${esc(f.name)}</p></div>`;
    const url = data.signedUrl;
    const isImg = /^image\//i.test(f.type || "") || /\.(jpe?g|png|webp|gif)$/i.test(f.name || "");
    return isImg
      ? `<div class="attcard"><a class="attitem" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(f.name)}"><span>${esc(f.name)}</span><small>Bấm để mở ảnh gốc</small></a><button type="button" class="btn sm ann-open" data-url="${esc(url)}" data-name="${esc(f.name)}">✏️ Chấm trực tiếp trên ảnh</button></div>`
      : `<div class="attcard"><a class="attitem doc" href="${esc(url)}" target="_blank" rel="noopener"><span class="docic">📄</span><span>${esc(f.name)}</span><small>Mở / Tải tệp</small></a></div>`;
  }));
  $("attGrid").innerHTML = cards.join("");
}

async function appendTeacherAttachment(sub, blob, filename, contentType) {
  const list = Array.isArray(sub.teacher_attachments) ? [...sub.teacher_attachments] : [];
  if (list.length >= 10) throw new Error("Tối đa 10 tệp chấm bài cho mỗi bài nộp.");
  const extMatch = /\.([a-z0-9]{1,8})$/i.exec(filename);
  const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
  const ownerFolder = sub.user_id || "anon";
  const path = `${curExam.id}/${ownerFolder}/graded-${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from("submissions").upload(path, blob, { contentType: contentType || "image/jpeg", upsert: false });
  if (up.error) throw new Error("Không tải ảnh chấm lên được: " + up.error.message);
  list.push({ path, name: filename.slice(0, 120), type: contentType || "image/jpeg", size: blob.size || 0 });
  const { data, error } = await sb.rpc("save_teacher_attachments", { p_sub_id: sub.id, p_attachments: list });
  if (error) {
    await sb.storage.from("submissions").remove([path]).catch(() => {});
    throw new Error("Không lưu danh sách ảnh chấm: " + error.message);
  }
  sub.teacher_attachments = data.teacher_attachments || list;
  renderTeacherAttachments(sub);
}

// Tải ảnh / file đã chấm từ máy giáo viên
$("tAttPick")?.addEventListener("click", () => $("tAttIn")?.click());
$("tAttIn")?.addEventListener("change", async () => {
  if (!curDetailSub) return;
  const errEl = $("tAttErr");
  if (errEl) errEl.textContent = "";
  const files = [...($("tAttIn").files || [])];
  $("tAttIn").value = "";
  const btn = $("tAttPick");
  if (btn) { btn.disabled = true; btn.textContent = "Đang tải lên…"; }
  try {
    for (const f of files) {
      if (f.size > 15 * 1024 * 1024) throw new Error(`"${f.name}" vượt quá 15MB.`);
      await appendTeacherAttachment(curDetailSub, f, f.name, f.type || "application/octet-stream");
    }
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📤 Tải lên ảnh/file đã chấm"; }
  }
});

// Xóa tệp chấm của giáo viên
$("tAttGrid")?.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-rm-tatt]");
  if (!b || !curDetailSub) return;
  if (!confirm("Xóa tệp chấm bài này?")) return;
  const idx = +b.dataset.rmTatt;
  const list = Array.isArray(curDetailSub.teacher_attachments) ? [...curDetailSub.teacher_attachments] : [];
  const [removed] = list.splice(idx, 1);
  if (!removed) return;
  b.disabled = true;
  const { data, error } = await sb.rpc("save_teacher_attachments", { p_sub_id: curDetailSub.id, p_attachments: list });
  if (error) { b.disabled = false; return alert("Không xóa được: " + error.message); }
  if (removed.path) await sb.storage.from("submissions").remove([removed.path]).catch(() => {});
  curDetailSub.teacher_attachments = data.teacher_attachments || list;
  renderTeacherAttachments(curDetailSub);
});

// Bộ công cụ vẽ / ghi chú chấm bài trực tiếp lên ảnh học sinh
const annState = { tool: "pen", color: "#e11d48", drawing: false, baseImg: null, undo: [], srcName: "bai-cham.jpg", blobUrl: "" };
const annCv = $("annCanvas");
const annCtx = annCv ? annCv.getContext("2d") : null;

function annCanvasPos(ev) {
  const r = annCv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (annCv.width / r.width), y: (ev.clientY - r.top) * (annCv.height / r.height) };
}
function annPushUndo() {
  if (!annCtx || !annCv.width) return;
  annState.undo.push(annCtx.getImageData(0, 0, annCv.width, annCv.height));
  if (annState.undo.length > 25) annState.undo.shift();
}
function annCloseModal() {
  if ($("annModal")) $("annModal").hidden = true;
  if (annState.blobUrl) { URL.revokeObjectURL(annState.blobUrl); annState.blobUrl = ""; }
  annState.undo = [];
  annState.baseImg = null;
}
async function openAnnotator(url, name) {
  if (!annCv || !annCtx || !curDetailSub) return;
  $("annErr").textContent = "";
  $("annTitle").textContent = `Chấm trực tiếp: ${name}`;
  $("annModal").hidden = false;
  annState.srcName = name.replace(/\.[^.]+$/, "") + "-da-cham.jpg";
  annState.undo = [];
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("Không tải được ảnh gốc.");
    const blob = await resp.blob();
    if (annState.blobUrl) URL.revokeObjectURL(annState.blobUrl);
    annState.blobUrl = URL.createObjectURL(blob);
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("Ảnh không hợp lệ.")); img.src = annState.blobUrl; });
    const maxW = 1600;
    const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    annCv.width = Math.max(1, Math.round(img.naturalWidth * scale));
    annCv.height = Math.max(1, Math.round(img.naturalHeight * scale));
    annState.baseImg = img;
    annCtx.drawImage(img, 0, 0, annCv.width, annCv.height);
  } catch (err) {
    $("annErr").textContent = err.message;
  }
}

$("attGrid")?.addEventListener("click", ev => {
  const b = ev.target.closest(".ann-open");
  if (!b) return;
  openAnnotator(b.dataset.url, b.dataset.name || "bai-lam.jpg");
});
document.querySelectorAll(".ann-t").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".ann-t").forEach(x => x.classList.remove("on"));
    btn.classList.add("on");
    annState.tool = btn.dataset.tool || "pen";
    annState.color = btn.dataset.color || "#e11d48";
  });
});
annCv?.addEventListener("pointerdown", ev => {
  if (!annState.baseImg) return;
  const p = annCanvasPos(ev);
  const sz = Number($("annSize")?.value || 4) * Math.max(1, annCv.width / 800);
  if (annState.tool === "text") {
    const txt = prompt("Nhập nội dung ghi chú lên ảnh (vd: Đúng, Sai dấu, +1đ):");
    if (!txt || !txt.trim()) return;
    annPushUndo();
    const fsz = Math.round(Math.max(20, sz * 6));
    annCtx.font = `700 ${fsz}px "Be Vietnam Pro", system-ui, sans-serif`;
    annCtx.lineWidth = Math.max(3, fsz / 7);
    annCtx.strokeStyle = "#ffffff";
    annCtx.fillStyle = annState.color;
    annCtx.strokeText(txt.trim(), p.x, p.y);
    annCtx.fillText(txt.trim(), p.x, p.y);
    return;
  }
  annPushUndo();
  annState.drawing = true;
  annCv.setPointerCapture(ev.pointerId);
  annCtx.beginPath();
  annCtx.moveTo(p.x, p.y);
  annCtx.strokeStyle = annState.color;
  annCtx.lineWidth = sz;
  annCtx.lineCap = "round";
  annCtx.lineJoin = "round";
});
annCv?.addEventListener("pointermove", ev => {
  if (!annState.drawing) return;
  const p = annCanvasPos(ev);
  annCtx.lineTo(p.x, p.y);
  annCtx.stroke();
});
const endDraw = () => { annState.drawing = false; };
annCv?.addEventListener("pointerup", endDraw);
annCv?.addEventListener("pointercancel", endDraw);

$("annUndo")?.addEventListener("click", () => {
  const prev = annState.undo.pop();
  if (prev && annCtx) annCtx.putImageData(prev, 0, 0);
});
$("annClear")?.addEventListener("click", () => {
  if (!annState.baseImg || !annCtx) return;
  annPushUndo();
  annCtx.drawImage(annState.baseImg, 0, 0, annCv.width, annCv.height);
});
$("annClose")?.addEventListener("click", annCloseModal);
$("annSave")?.addEventListener("click", async () => {
  if (!curDetailSub || !annState.baseImg) return;
  const btn = $("annSave");
  $("annErr").textContent = "";
  btn.disabled = true; btn.textContent = "Đang lưu ảnh…";
  try {
    const blob = await new Promise((res, rej) => annCv.toBlob(b => (b ? res(b) : rej(new Error("Không xuất được ảnh."))), "image/jpeg", 0.9));
    await appendTeacherAttachment(curDetailSub, blob, annState.srcName, "image/jpeg");
    annCloseModal();
  } catch (err) {
    $("annErr").textContent = err.message;
  } finally {
    btn.disabled = false; btn.textContent = "💾 Lưu ảnh đã chấm";
  }
});

async function saveManualGrade(sid, rawScore, note, btn) {
  const numScore = rawScore === "" ? NaN : Number(String(rawScore).replace(",", "."));
  if (!Number.isFinite(numScore) || numScore < 0 || numScore > 10) return alert("Điểm phải từ 0 đến 10.");
  const oldTxt = btn.textContent;
  btn.disabled = true; btn.textContent = "Đang lưu…";
  const { data, error } = await sb.rpc("grade_manual_submission", { p_sub_id: sid, p_score: numScore, p_note: note || "" });
  btn.disabled = false;
  if (error) { btn.textContent = oldTxt; return alert("Không lưu được điểm: " + error.message); }
  btn.textContent = "✓ Đã lưu";
  setTimeout(() => { btn.textContent = oldTxt; }, 1800);
  const scCell = $("subsTbl").querySelector(`[data-score-cell="${sid}"]`);
  if (scCell) scCell.textContent = data.score;
  const scIn = $("subsTbl").querySelector(`[data-sc="${sid}"]`);
  if (scIn) scIn.value = data.score;
  const ntIn = $("subsTbl").querySelector(`[data-nt="${sid}"]`);
  if (ntIn) ntIn.value = data.teacher_note || "";
  const sub = curSubs.find(x => x.id === sid);
  if (sub) {
    sub.score = data.score; sub.teacher_note = data.teacher_note;
    if (!$("attCard").hidden && $("detSave")?.dataset.sub === sid) {
      const atts = Array.isArray(sub.attachments) ? sub.attachments : [];
      $("attInfo").textContent = `Nộp lúc ${new Date(sub.submitted_at).toLocaleString("vi-VN")} · Điểm hiện tại: ${sub.score} · ${atts.length} tệp ảnh/file đính kèm`;
    }
  }
}

$("attClose").onclick = () => ($("attCard").hidden = true);
$("attGrade").onclick = ev => {
  const b = ev.target.closest("#detSave");
  if (!b) return;
  saveManualGrade(b.dataset.sub, $("detSc")?.value?.trim() || "", $("detNt")?.value || "", b);
};

$("subsTbl").onclick = async ev => {
  const vb = ev.target.closest("[data-view]");
  if (vb) {
    const sub = curSubs.find(x => x.id === vb.dataset.view);
    if (sub) openSubmissionDetail(sub);
    return;
  }
  const gb = ev.target.closest("[data-grade]");
  if (!gb) return;
  const sid = gb.dataset.grade;
  const scIn = $("subsTbl").querySelector(`[data-sc="${sid}"]`);
  const ntIn = $("subsTbl").querySelector(`[data-nt="${sid}"]`);
  saveManualGrade(sid, scIn?.value?.trim() || "", ntIn?.value || "", gb);
};

async function downloadExam(e, btn) {
  if (!e?.pdf_path) return alert("Đề này chưa có file PDF đính kèm.");
  const origHtml = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = "Đang tải…";
  const fileName = ((e.title || "de-kiem-tra").replace(/[\\/:*?"<>|]+/g, "_").trim() || "de-kiem-tra") + ".pdf";
  try {
    const { data, error } = await sb.storage.from("exams").download(e.pdf_path);
    if (!error && data) {
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    }
    const signed = await sb.storage.from("exams").createSignedUrl(e.pdf_path, 300, { download: fileName });
    if (!signed.error && signed.data?.signedUrl) {
      window.open(signed.data.signedUrl, "_blank", "noopener");
      return;
    }
    const pub = sb.storage.from("exams").getPublicUrl(e.pdf_path, { download: fileName });
    if (pub.data?.publicUrl) {
      window.open(pub.data.publicUrl, "_blank", "noopener");
      return;
    }
    throw error || signed.error || new Error("Không lấy được file PDF của đề.");
  } catch (err) {
    alert("Không tải được đề: " + (err?.message || err));
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHtml;
  }
}

$("list").onclick = async ev => {
  const b = ev.target.closest("[data-act]");
  if (!b) return;
  const e = exams.find(x => x.id === b.dataset.id);
  if (b.dataset.act === "dl") return downloadExam(e, b);
  if (b.dataset.act === "subs") return showSubs(e);
  if (b.dataset.act === "key") return openKey(e);
  if (b.dataset.act === "date" || b.dataset.act === "dur") return;
  if (b.dataset.act === "toggle") {
    const { error } = await sb.from("exams").update({ is_open: !e.is_open }).eq("id", e.id);
    if (error) alert(error.message);
  } else if (confirm(`Xóa đề "${e.title}" và toàn bộ bài nộp của nó? Không khôi phục được.`)) {
    const { data: subFiles } = await sb.from("submissions").select("attachments,teacher_attachments").eq("exam_id", e.id);
    const paths = (subFiles || []).flatMap(r => [
      ...(Array.isArray(r.attachments) ? r.attachments : []),
      ...(Array.isArray(r.teacher_attachments) ? r.teacher_attachments : []),
    ].map(a => a.path).filter(Boolean));
    const { error } = await sb.from("exams").delete().eq("id", e.id);
    if (error) return alert(error.message);
    await sb.storage.from("exams").remove([e.pdf_path]);
    if (paths.length) await sb.storage.from("submissions").remove(paths).catch(() => {});
    $("subs").hidden = true;
    $("attCard").hidden = true;
  }
  loadExams();
};

$("list").onchange = async ev => {
  const i = ev.target.closest('[data-act="date"],[data-act="dur"]');
  if (!i) return;
  if (i.dataset.act === "date") {
    if (!i.value) return;
    const { error } = await sb.from("exams").update({ exam_date: i.value }).eq("id", i.dataset.id);
    if (error) alert(error.message);
    else {
      if (curYear !== "all") curYear = i.value.slice(0, 4);
      if (curMonth !== "all") curMonth = i.value.slice(5, 7);
    }
  } else {
    const dur = Math.max(0, Math.min(600, parseInt(i.value) || 0));
    i.value = dur;
    const { error } = await sb.from("exams").update({ duration_minutes: dur }).eq("id", i.dataset.id);
    if (error) alert(error.message);
  }
  loadExams();
};

$("csv").onclick = () => {
  const csv = table.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = tableName.replace(/[\\/:*?"<>|]+/g, "_") + ".csv";
  a.click();
};

$("newForm").onsubmit = async ev => {
  ev.preventDefault();
  const n = k => Math.max(0, Math.min(100, parseInt($(k).value) || 0));
  const mc = n("eMc"), tf = n("eTf"), sa = n("eSa"), dur = Math.max(0, Math.min(600, parseInt($("eDur")?.value) || 0)), hasEssay = !!$("eEssay")?.checked, f = $("ePdf").files[0];
  $("newErr").textContent = "";
  if ($("newOk")) $("newOk").hidden = true;
  if (mc + tf + sa === 0 && !hasEssay) return ($("newErr").textContent = "Cần ít nhất một câu trắc nghiệm hoặc tích chọn \"Có phần Tự luận\".");
  const { key, skip, any, missing } = readKey($("keyGrid"), { mc, tf, sa });
  if (any && missing) return ($("newErr").textContent = "Đáp án còn thiếu " + missing + " câu (Phần II cần đủ 4 ý, hoặc tích Bỏ qua cho câu lỗi). Nhập đủ hoặc bỏ trống hết để không chấm tự động.");
  if (!any && !hasEssay && !confirm("Chưa nhập đáp án: đề này sẽ KHÔNG được chấm điểm tự động và học sinh không lên cấp cho tới khi thầy/cô chấm. Vẫn tạo đề?")) return;
  if (f.type !== "application/pdf") return ($("newErr").textContent = "Chỉ nhận file PDF.");
  $("eBtn").disabled = true;
  const path = crypto.randomUUID() + ".pdf";
  let r = await sb.storage.from("exams").upload(path, f, { contentType: "application/pdf" });
  if (!r.error) {
    r = await sb.from("exams").insert({ title: $("eTitle").value.trim(), pdf_path: path, n_mc: mc, n_tf: tf, n_sa: sa, duration_minutes: dur, has_essay: hasEssay, skip_qs: skip, grade: +$("eGrade").value, exam_date: $("eDate").value }).select("id").single();
    if (!r.error && any) { const k = await sb.from("exam_keys").insert({ exam_id: r.data.id, ...key }); if (k.error) { await sb.from("exams").delete().eq("id", r.data.id); r = k; } }
    if (r.error) await sb.storage.from("exams").remove([path]);
  }
  $("eBtn").disabled = false;
  if (r.error) return ($("newErr").textContent = "Không tạo được đề: " + r.error.message);
  const newTitle = $("eTitle").value.trim(), newDate = $("eDate").value, newGrade = $("eGrade").value;
  $("newForm").reset(); lastN = counts(); keyGrid($("keyGrid"), lastN);
  $("eDate").value = todayVN();
  if (newDate) {
    curYear = newDate.slice(0, 4);
    curMonth = newDate.slice(5, 7);
  }
  if (newGrade) curGrade = String(newGrade);
  if ($("newOk")) {
    $("newOk").innerHTML = `✅ Đã tạo đề <b>${esc(newTitle)}</b> (Khối ${esc(newGrade)} · ${fmtDate(newDate)}). <button type="button" class="btn sm go" id="goNewExam">Xem trong Danh sách đề →</button>`;
    $("newOk").hidden = false;
    $("goNewExam")?.addEventListener("click", () => switchAdminTab("exams"));
  }
  loadExams();
};

$("loginForm").onsubmit = async ev => {
  ev.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $("email").value, password: $("pw").value });
  if (error) return ($("loginErr").textContent = "Sai email hoặc mật khẩu.");
  $("loginErr").textContent = "";
  enter();
};
$("logout").onclick = async () => { await sb.auth.signOut(); location.reload(); };

$("eDate").value = todayVN();
sb.auth.getSession().then(({ data }) => (data.session ? enter() : ($("login").hidden = false)));
