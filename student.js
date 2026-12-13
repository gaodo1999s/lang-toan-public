// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Trang làm bài (lam-bai/?exam=<mã đề>). Bắt buộc đăng nhập tài khoản học sinh; tên/lớp lấy từ hồ sơ.
// Hỗ trợ tô phiếu trắc nghiệm (Phần I/II/III) VÀ nộp bài bằng ảnh chụp / file (PDF, Word) để thầy/cô chấm sau.
const $ = i => document.getElementById(i);
const sb = supabase.createClient(CFG.url, CFG.key);
const id = new URLSearchParams(location.search).get("exam");
const L = "ABCD", SYM = ["-", ",", ..."0123456789"];
const MAX_FILES = 10, MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOW_EXT = /\.(jpe?g|png|webp|gif|heic|heif|pdf|docx?)$/i;
const okSym = (s, c) => (s == "-" ? c == 0 : s == "," ? c > 0 : true); // dấu "-" chỉ ở cột 1, dấu "," không ở cột 1
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtSize = b => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1024 / 1024).toFixed(1) + " MB");
let ex, me, ans = {}, KEY, TKEY, TOTAL = 0;
let skMc = new Set(), skTf = new Set(), skSa = new Set();
let pickedFiles = []; // [{ file, url }]
// Bộ đếm thời gian tự động tạm dừng khi thoát trang / đổi tab và lưu đồng bộ lên Supabase (exam_progress)
let limitSec = 0, elapsedSec = 0, lastTickMs = null, manualPaused = false, timeUp = false, submitted = false;
let accessToken = "", timerInterval = 0, saveDebounce = 0, lastSyncedSec = -1, submitting = false;

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = n => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
}
function fmtSpentVN(sec) {
  const s = Math.max(0, Math.round(sec));
  if (!s) return "";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h} giờ ${m} phút ${r} giây` : m ? `${m} phút ${r} giây` : `${r} giây`;
}
function curElapsed() {
  return elapsedSec + (lastTickMs != null ? Math.max(0, (performance.now() - lastTickMs) / 1000) : 0);
}
function saveLocalTimer() {
  if (!TKEY) return;
  try { localStorage.setItem(TKEY, JSON.stringify({ elapsed: Math.floor(curElapsed()), updatedAt: Date.now() })); } catch {}
}
async function saveProgressToServer(useKeepalive = false) {
  if (!ex || !me || submitted) return;
  const sec = Math.floor(curElapsed());
  const payload = { exam_id: id, user_id: me.user_id, elapsed_sec: sec, answers: ans, updated_at: new Date().toISOString() };
  lastSyncedSec = sec;
  if (useKeepalive && accessToken) {
    try {
      fetch(`${CFG.url}/rest/v1/exam_progress?on_conflict=exam_id,user_id`, {
        method: "POST",
        keepalive: true,
        headers: {
          apikey: CFG.key,
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify(payload),
      });
    } catch {}
    return;
  }
  try { await sb.from("exam_progress").upsert(payload, { onConflict: "exam_id,user_id" }); } catch {}
}
function scheduleServerSave() {
  clearTimeout(saveDebounce);
  saveDebounce = setTimeout(() => saveProgressToServer(false), 2500);
}
function showPauseNotice(html, cls = "") {
  const el = $("pauseBanner");
  if (!el) return;
  if (!html) { el.hidden = true; el.className = "pause-banner"; el.innerHTML = ""; return; }
  el.className = "pause-banner" + (cls ? " " + cls : "");
  el.innerHTML = html;
  el.hidden = false;
}
function updateTimerUI() {
  const box = $("timerBox"), val = $("timerVal"), btn = $("pauseBtn");
  if (!box || !val) return;
  box.hidden = false;
  const el = curElapsed();
  if (limitSec > 0) {
    const rem = Math.max(0, limitSec - el);
    val.textContent = manualPaused ? `⏸ ${fmtClock(rem)}` : `⏱ ${fmtClock(rem)}`;
    val.classList.toggle("warn", !manualPaused && rem > 0 && rem <= 300 && rem > 60);
    val.classList.toggle("danger", !manualPaused && rem <= 60);
    val.classList.toggle("paused", manualPaused);
  } else {
    val.textContent = manualPaused ? `⏸ ${fmtClock(el)}` : `⏱ ${fmtClock(el)}`;
    val.classList.remove("warn", "danger");
    val.classList.toggle("paused", manualPaused);
  }
  if (btn) {
    btn.hidden = timeUp;
    btn.textContent = manualPaused ? "▶ Tiếp tục" : "⏸ Tạm dừng";
  }
}
function pauseTimer(syncServer = true, useKeepalive = false) {
  if (lastTickMs != null) {
    elapsedSec = curElapsed();
    lastTickMs = null;
  }
  saveLocalTimer();
  updateTimerUI();
  if (syncServer) saveProgressToServer(useKeepalive);
}
function resumeTimer() {
  if (manualPaused || timeUp || submitted || document.visibilityState !== "visible") return;
  if (lastTickMs == null) lastTickMs = performance.now();
  updateTimerUI();
}
function handleTimeUp() {
  if (timeUp || submitted) return;
  timeUp = true;
  elapsedSec = limitSec;
  lastTickMs = null;
  clearInterval(timerInterval);
  saveLocalTimer();
  updateTimerUI();
  document.body.classList.add("exam-timeup");
  if ((TOTAL > 0 && !ex.has_essay) || pickedFiles.length > 0) {
    showPauseNotice("⏰ <b>Đã hết thời gian làm bài!</b> Hệ thống đang tự động nộp bài làm của em…", "danger");
    doSubmit(true);
  } else {
    showPauseNotice("⏰ <b>Đã hết thời gian làm bài!</b> Phiếu trắc nghiệm đã khóa. Em hãy đính kèm ảnh chụp bài làm (nếu có) rồi bấm <b>Nộp bài</b> ngay nhé.", "danger");
  }
}
function startTimerLoop() {
  clearInterval(timerInterval);
  if (limitSec > 0 && elapsedSec >= limitSec) {
    handleTimeUp();
    return;
  }
  if (document.visibilityState === "visible" && !manualPaused) lastTickMs = performance.now();
  updateTimerUI();
  timerInterval = setInterval(() => {
    if (submitted || timeUp) return;
    const el = curElapsed();
    if (limitSec > 0 && el >= limitSec) {
      handleTimeUp();
      return;
    }
    updateTimerUI();
    saveLocalTimer();
    if (lastTickMs != null && Math.floor(el) - lastSyncedSec >= 15) saveProgressToServer(false);
  }, 500);
}

const bub = (q, a, label, cls = "") =>
  `<button class="bub ${cls}" role="radio" aria-checked="false" aria-label="${label}" data-q="${q}" data-a="${a}">${a}</button>`;
const symName = s => (s == "-" ? "dấu trừ" : s == "," ? "dấu phẩy" : s);

// Thay cả vùng làm bài bằng một thông báo (lỗi, đã nộp…)
function finish(title, html) {
  submitted = true;
  clearInterval(timerInterval);
  clearTimeout(saveDebounce);
  lastTickMs = null;
  $("title").textContent = title;
  document.querySelector(".bar").hidden = true;
  showPauseNotice("");
  document.body.classList.remove("exam-paused", "exam-timeup");
  document.querySelector(".layout").innerHTML = `<div class="card done" style="grid-column:1/-1">${html}<p><a class="btn go linkbtn" href="../">← Về làng</a></p></div>`;
}

function buildSheet() {
  const R = [];
  const skTotal = skMc.size + skTf.size + skSa.size;
  if (skTotal > 0) {
    R.push(`<p class="skip-banner">⚠️ Đề có <b>${skTotal}</b> câu lỗi đã được thầy/cô đánh dấu bỏ qua (em không cần làm các câu này).</p>`);
  }
  if (ex.n_mc) {
    R.push("<h4>PHẦN I</h4>");
    for (let i = 1; i <= ex.n_mc; i++) {
      if (skMc.has(i)) {
        R.push(`<div class="row skipped"><a>${i}</a><span class="skip-q">Câu lỗi — Bỏ qua</span></div>`);
      } else {
        R.push(`<div class="row" role="radiogroup" aria-label="Câu ${i}"><a>${i}</a><div class="g">${[...L].map(c => bub("q" + i, c, `Câu ${i} đáp án ${c}`)).join("")}</div></div>`);
      }
    }
  }
  if (ex.n_tf) {
    R.push('<h4>PHẦN II</h4><div class="tfg">');
    for (let i = 1; i <= ex.n_tf; i++) {
      if (skTf.has(i)) {
        R.push(`<div class="tfq skipped"><b>Câu ${i}</b><span class="skip-q">Câu lỗi — Bỏ qua</span></div>`);
      } else {
        R.push(`<div class="tfq"><b>Câu ${i}</b>${[..."abcd"].map(c => `<div class="row" role="radiogroup" aria-label="Câu ${i} ý ${c}"><span>${c}</span>${["Đ", "S"].map(v => bub("t" + i + c, v, `Câu ${i} ý ${c} ${v == "Đ" ? "đúng" : "sai"}`)).join("")}</div>`).join("")}</div>`);
      }
    }
    R.push("</div>");
  }
  if (ex.n_sa) {
    R.push('<h4>PHẦN III</h4><div class="tfg">');
    for (let i = 1; i <= ex.n_sa; i++) {
      if (skSa.has(i)) {
        R.push(`<div class="tfq skipped"><b>Câu ${i}</b><span class="skip-q">Câu lỗi — Bỏ qua</span></div>`);
      } else {
        R.push(`<div class="tfq"><b>Câu ${i}</b><div class="sg">${SYM.map(s => [0, 1, 2, 3].map(c => (okSym(s, c) ? bub(`n${i}c${c}`, s, `Câu ${i} cột ${c + 1} ký hiệu ${symName(s)}`, "sm") : "<i></i>")).join("")).join("")}</div><div class="ro" id="ro${i}"></div></div>`);
      }
    }
    R.push("</div>");
  }
  $("rows").innerHTML = R.join("");

  // Cấu hình khu vực nộp ảnh chụp / file bài làm (tự luận hoặc làm ngoài vở)
  const box = $("uploadBox");
  if (box) {
    box.classList.toggle("essay", !!ex.has_essay);
    if (ex.has_essay) {
      $("uploadTitle").textContent = TOTAL > 0 ? "PHẦN TỰ LUẬN — Nộp ảnh chụp / File bài làm" : "BÀI LÀM TỰ LUẬN — Nộp ảnh chụp / File";
      $("uploadNote").textContent = "Đề có phần tự luận: em làm bài ra giấy/vở rồi chụp ảnh hoặc tải file bài làm (tối đa 10 tệp, mỗi tệp ≤ 15MB) để thầy/cô chấm.";
    } else {
      $("uploadTitle").textContent = "Nộp ảnh chụp / File bài làm (tùy chọn)";
      $("uploadNote").textContent = "Em có thể làm ngoài vở/nháp rồi chụp ảnh hoặc chọn file (PDF, Word) gửi lên để thầy/cô chấm sau.";
    }
  }
  if (TOTAL === 0) {
    if ($("sheetTitle")) $("sheetTitle").textContent = "Nộp bài tự luận";
    if ($("sheetSub")) $("sheetSub").textContent = "Chụp ảnh bài làm hoặc tải file lên rồi bấm Nộp bài";
    const barSpan = document.querySelector(".bar span");
    if (barSpan) barSpan.innerHTML = 'Đề tự luận · Đã chọn <b id="cnt">0</b> tệp';
  }
}

function renderFiles() {
  const list = $("fileList");
  if (!list) return;
  list.innerHTML = pickedFiles.map((item, idx) => {
    const thumb = item.url
      ? `<img class="upthumb" src="${item.url}" alt="">`
      : `<span class="upicon" aria-hidden="true">📄</span>`;
    return `<div class="upitem">${thumb}<div class="upinfo"><b>${esc(item.file.name)}</b><small>${fmtSize(item.file.size)}</small></div><button type="button" class="updel" data-rm="${idx}" aria-label="Bỏ tệp ${esc(item.file.name)}">✕</button></div>`;
  }).join("");
  if (TOTAL === 0) {
    $("cnt").textContent = pickedFiles.length;
    $("pg").style.width = pickedFiles.length ? "100%" : "0%";
  }
}

function clearPickedFiles() {
  for (const it of pickedFiles) if (it.url) URL.revokeObjectURL(it.url);
  pickedFiles = [];
  if ($("fileIn")) $("fileIn").value = "";
  if ($("upErr")) $("upErr").textContent = "";
  renderFiles();
}

function paint() {
  document.querySelectorAll("[data-q]").forEach(b => b.setAttribute("aria-checked", ans[b.dataset.q] === b.dataset.a));
  let c = 0;
  for (let i = 1; i <= ex.n_mc; i++) if (!skMc.has(i) && ans["q" + i]) c++;
  for (let i = 1; i <= ex.n_tf; i++) {
    if (skTf.has(i)) continue;
    for (const k of "abcd") if (ans["t" + i + k]) c++;
  }
  for (let i = 1; i <= ex.n_sa; i++) {
    if (skSa.has(i)) continue;
    const v = [0, 1, 2, 3].map(k => ans[`n${i}c${k}`]);
    if (v.some(Boolean)) c++;
    const ro = $("ro" + i);
    if (ro) ro.textContent = v.map(x => x || "▢").join(" ");
  }
  if (TOTAL > 0) {
    $("cnt").textContent = c;
    $("pg").style.width = (c / TOTAL) * 100 + "%";
  } else {
    $("cnt").textContent = pickedFiles.length;
    $("pg").style.width = pickedFiles.length ? "100%" : "0%";
  }
  try { localStorage.setItem(KEY, JSON.stringify(ans)); } catch (e) {}
  if (ex && me && !submitted) scheduleServerSave();
}

async function renderPdfInto(box, pdfPath, withInk = false) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const url = sb.storage.from("exams").getPublicUrl(pdfPath).data.publicUrl;
  const pdf = await pdfjsLib.getDocument(url).promise;
  // vẽ tối thiểu 900px: khung có thể còn hẹp lúc tải (cửa sổ chưa mở hết, xoay điện thoại) và canvas không tự vẽ lại
  const w = Math.max(box.clientWidth, 900), dpr = Math.min(devicePixelRatio || 1, 2);
  box.innerHTML = "";
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p);
    const vp = pg.getViewport({ scale: (w / pg.getViewport({ scale: 1 }).width) * dpr });
    const cv = document.createElement("canvas"), wrap = document.createElement("div");
    cv.width = vp.width; cv.height = vp.height;
    wrap.className = "pg"; wrap.append(cv); box.append(wrap);
    await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    if (withInk) Ve.attach(wrap, cv, p);   // lớp nháp: bút, tẩy, kẻ thẳng, hình không gian (lam-bai/ve.js)
  }
}

async function showPdf() {
  return renderPdfInto($("pdf"), ex.pdf_path, true);
}

const fmtUploaded = iso => {
  if (!iso) return "";
  const d = new Date(iso);
  const time = d.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
  const date = d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
  return `${time} ngày ${date}`;
};

// Hiển thị danh sách ảnh/file (dùng signed URL riêng tư có hiệu lực 1 giờ)
async function renderSubmittedFiles(container, attachments, heading, big = false) {
  if (!container || !Array.isArray(attachments) || !attachments.length) return;
  const cards = await Promise.all(attachments.map(async f => {
    const { data } = await sb.storage.from("submissions").createSignedUrl(f.path, 3600);
    const url = data?.signedUrl || "";
    const isImg = /^image\//i.test(f.type || "") || /\.(jpe?g|png|webp|gif)$/i.test(f.name || "");
    if (!url) return `<div class="subfile"><span>📄 ${esc(f.name)}</span></div>`;
    return isImg
      ? `<a class="subfile img${big ? " big" : ""}" href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(f.name)}"><span>${esc(f.name)}</span>${big ? "<small>Bấm để xem ảnh lớn</small>" : ""}</a>`
      : `<a class="subfile" href="${esc(url)}" target="_blank" rel="noopener">📄 <span>${esc(f.name)}</span></a>`;
  }));
  container.innerHTML = `<h4>${esc(heading || `Tệp bài làm đã nộp (${attachments.length})`)}</h4><div class="subfiles-grid${big ? " big" : ""}">${cards.join("")}</div>`;
}

// Dựng bảng xem lại câu đúng / sai (Phần I, II, III) cho học sinh sau khi đã nộp bài
function renderReviewAnswers(eObj, subObj, keyObj) {
  const sk = eObj.skip_qs && typeof eObj.skip_qs === "object" ? eObj.skip_qs : {};
  const sMc = new Set((Array.isArray(sk.mc) ? sk.mc : []).map(Number));
  const sTf = new Set((Array.isArray(sk.tf) ? sk.tf : []).map(Number));
  const sSa = new Set((Array.isArray(sk.sa) ? sk.sa : []).map(Number));
  const a = subObj.answers || { mc: {}, tf: {}, sa: {} };
  const parts = [];
  let rightCnt = 0, gradedCnt = 0;

  if (eObj.n_mc) {
    const items = [];
    for (let i = 1; i <= eObj.n_mc; i++) {
      if (sMc.has(i)) { items.push(`<div class="ans-chip skip"><b>I.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = a.mc?.[i] || "—", k = keyObj?.mc?.[i];
      const ok = !!(k && v.toUpperCase() === k.toUpperCase());
      if (k) { gradedCnt++; if (ok) rightCnt++; }
      const cls = k ? (ok ? "ok" : "no") : "";
      items.push(`<div class="ans-chip ${cls}"><b>I.${i}</b><span>${esc(v)}${k && !ok ? ` <small>(ĐA: ${esc(k)})</small>` : ""}</span></div>`);
    }
    parts.push(`<h4>Phần I (Trắc nghiệm)</h4><div class="ans-grid">${items.join("")}</div>`);
  }
  if (eObj.n_tf) {
    const items = [];
    for (let i = 1; i <= eObj.n_tf; i++) {
      if (sTf.has(i)) { items.push(`<div class="ans-chip skip"><b>II.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = a.tf?.[i] || "----", k = keyObj?.tf?.[i];
      const rows = [0, 1, 2, 3].map(j => {
        const ch = v[j] || "-", kh = k?.[j];
        const ok = !!(kh && ch === kh);
        if (kh) { gradedCnt++; if (ok) rightCnt++; }
        const cls = kh ? (ok ? "ok" : "no") : "";
        return `<span class="tfc ${cls}">${"abcd"[j]}:${esc(ch)}${kh && !ok ? `(${esc(kh)})` : ""}</span>`;
      }).join(" ");
      items.push(`<div class="ans-chip tf"><b>II.${i}</b><div>${rows}</div></div>`);
    }
    parts.push(`<h4>Phần II (Đúng / Sai)</h4><div class="ans-grid tf">${items.join("")}</div>`);
  }
  if (eObj.n_sa) {
    const items = [];
    const norm = s => s.replace(/\s+/g, "").replace(/,/g, ".");
    for (let i = 1; i <= eObj.n_sa; i++) {
      if (sSa.has(i)) { items.push(`<div class="ans-chip skip"><b>III.${i}</b><span>Bỏ qua</span></div>`); continue; }
      const v = (a.sa?.[i] || "").trim(), k = keyObj?.sa?.[i];
      const ok = !!(k && v && norm(k).split("|").some(x => x.trim() === norm(v)));
      if (k) { gradedCnt++; if (ok) rightCnt++; }
      const cls = k ? (ok ? "ok" : "no") : "";
      items.push(`<div class="ans-chip ${cls}"><b>III.${i}</b><span>${esc(v || "—")}${k && !ok ? ` <small>(ĐA: ${esc(k)})</small>` : ""}</span></div>`);
    }
    parts.push(`<h4>Phần III (Trả lời ngắn)</h4><div class="ans-grid">${items.join("")}</div>`);
  }
  if (!parts.length) return "";
  const sum = gradedCnt ? `<p class="rev-summary">Kết quả phiếu trắc nghiệm: <b>Đúng ${rightCnt} / ${gradedCnt}</b> ý (màu xanh là đúng, màu đỏ là sai kèm đáp án đúng).</p>` : "";
  return `<div class="attans rev-sheet">${sum}${parts.join("")}</div>`;
}

async function init() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return location.replace("../"); // chưa đăng nhập thì về làng để đăng nhập
  if (!id) return finish("Không mở được đề", "<p>Đường link thiếu mã đề. Em vào làng gặp NPC để chọn đề nhé.</p>");
  const uid = session.user.id;
  accessToken = session.access_token || "";
  const [p, e, rev, prog] = await Promise.all([
    sb.from("profiles").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("exams").select("*").eq("id", id).maybeSingle(),
    sb.rpc("get_my_submission_review", { p_exam_id: id }),
    sb.from("exam_progress").select("elapsed_sec,answers,updated_at").eq("exam_id", id).eq("user_id", uid).maybeSingle(),
  ]);
  me = p.data;
  if (!me) return finish("Không mở được đề", "<p>Trang làm bài chỉ dành cho tài khoản học sinh.</p>");
  $("who").textContent = `Học sinh: ${me.full_name} · Lớp ${me.class}`;
  if (rev.data && rev.data.submission) {
    const rEx = rev.data.exam || e.data || { title: "Bài đã nộp", n_mc: 0, n_tf: 0, n_sa: 0 };
    const rSub = rev.data.submission;
    const rKey = rev.data.key;
    const atts = Array.isArray(rSub.attachments) ? rSub.attachments : [];
    const tAtts = Array.isArray(rSub.teacher_attachments) ? rSub.teacher_attachments : [];
    document.title = "Xem lại: " + rEx.title;
    const scoreLine = rSub.score != null
      ? `<p class="score">Điểm của em: <b>${String(rSub.score).replace(".", ",")}</b> / 10</p>`
      : `<p>Bài làm đang chờ thầy/cô chấm điểm.</p>`;
    const noteLine = rSub.teacher_note
      ? `<div class="tnote"><b>💬 Nhận xét của thầy/cô:</b><p>${esc(rSub.teacher_note)}</p></div>`
      : `<p class="msg" style="margin:6px 0">Thầy/cô chưa ghi nhận xét thêm cho bài này.</p>`;
    const gradedBox = tAtts.length ? `<div id="gradedFiles" class="donefiles rev-graded"></div>` : "";
    const pdfPath = rEx.pdf_path || e.data?.pdf_path || "";
    const pdfUrl = pdfPath ? sb.storage.from("exams").getPublicUrl(pdfPath).data.publicUrl : "";
    const examActBar = pdfPath
      ? `<div class="rev-actions"><button type="button" class="btn go" id="toggleExamBtn">📄 Xem lại đề</button><a class="btn" href="${esc(pdfUrl)}" target="_blank" rel="noopener">Mở file đề ↗</a></div><div id="reviewPdfWrap" class="rev-pdf-wrap" hidden><div id="reviewPdf" class="rev-pdf"><p class="msg">Đang tải đề…</p></div></div>`
      : "";
    const sheetHtml = renderReviewAnswers(rEx, rSub, rKey);
    const filesBox = atts.length ? `<div id="doneFiles" class="donefiles"></div>` : "";
    finish(
      `Xem lại bài: ${rEx.title}`,
      `<p>Đã nộp lúc <b>${fmtUploaded(rSub.submitted_at)}</b>.</p>${scoreLine}${noteLine}${examActBar}${gradedBox}${sheetHtml}${filesBox}`
    );
    if (pdfPath) {
      let pdfLoaded = false, pdfLoading = false;
      const btn = $("toggleExamBtn"), wrap = $("reviewPdfWrap"), box = $("reviewPdf");
      btn?.addEventListener("click", async () => {
        const open = wrap.hidden;
        wrap.hidden = !open;
        btn.textContent = open ? "📄 Ẩn đề" : "📄 Xem lại đề";
        if (open && !pdfLoaded && !pdfLoading) {
          pdfLoading = true;
          box.innerHTML = '<p class="msg">Đang tải file đề…</p>';
          try {
            await renderPdfInto(box, pdfPath, false);
            pdfLoaded = true;
          } catch {
            box.innerHTML = `<p class="msg">Không tải được đề trong trang. Em bấm nút <b>Mở file đề ↗</b> ở trên để xem nhé.</p>`;
          } finally {
            pdfLoading = false;
          }
        }
      });
    }
    if (tAtts.length) renderSubmittedFiles($("gradedFiles"), tAtts, `✏️ Ảnh / File thầy/cô đã chấm & chỉnh sửa (${tAtts.length})`, true);
    if (atts.length) renderSubmittedFiles($("doneFiles"), atts, `📎 Ảnh / File bài làm em đã nộp (${atts.length})`, false);
    return;
  }
  if (e.error || !e.data) return finish("Không mở được đề", "<p>Đề này không tồn tại hoặc thầy/cô đã đóng đề.</p>");
  ex = e.data;
  KEY = `exam-${id}-${uid}`;
  TKEY = `exam-time-${id}-${uid}`;
  limitSec = Math.max(0, Number(ex.duration_minutes || 0)) * 60;
  const sk = ex.skip_qs && typeof ex.skip_qs === "object" ? ex.skip_qs : {};
  skMc = new Set((Array.isArray(sk.mc) ? sk.mc : []).map(Number).filter(i => i >= 1 && i <= ex.n_mc));
  skTf = new Set((Array.isArray(sk.tf) ? sk.tf : []).map(Number).filter(i => i >= 1 && i <= ex.n_tf));
  skSa = new Set((Array.isArray(sk.sa) ? sk.sa : []).map(Number).filter(i => i >= 1 && i <= ex.n_sa));
  TOTAL = (ex.n_mc - skMc.size) + 4 * (ex.n_tf - skTf.size) + (ex.n_sa - skSa.size);
  document.title = ex.title;
  $("title").textContent = ex.title;
  const durInfo = ex.duration_minutes > 0 ? ` · ⏱ Thời gian: ${ex.duration_minutes} phút (tự tạm dừng khi thoát)` : "";
  $("who").textContent = `Học sinh: ${me.full_name} · Lớp ${me.class}${ex.created_at ? ` · Đăng lúc ${fmtUploaded(ex.created_at)}` : ""}${durInfo}`;
  if ($("tot")) $("tot").textContent = TOTAL;

  // Khôi phục đáp án nháp & thời gian đã làm từ localStorage + máy chủ (đồng bộ cả khi đổi thiết bị)
  let localAns = {}, localElapsed = 0, localAt = 0;
  try { localAns = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  try {
    const lt = JSON.parse(localStorage.getItem(TKEY));
    if (lt && Number.isFinite(lt.elapsed)) { localElapsed = Math.max(0, lt.elapsed); localAt = Number(lt.updatedAt || 0); }
  } catch {}
  const srv = prog?.data;
  const srvElapsed = srv ? Math.max(0, Number(srv.elapsed_sec || 0)) : 0;
  const srvAt = srv?.updated_at ? new Date(srv.updated_at).getTime() : 0;
  const srvAns = srv?.answers && typeof srv.answers === "object" ? srv.answers : {};
  ans = Object.keys(localAns).length && localAt >= srvAt ? localAns : (Object.keys(srvAns).length ? srvAns : localAns);
  elapsedSec = Math.max(localElapsed, srvElapsed);
  if (limitSec > 0) elapsedSec = Math.min(elapsedSec, limitSec);
  lastSyncedSec = Math.floor(elapsedSec);

  buildSheet();
  paint();
  Ve.init("ink-" + KEY, $("tools"));
  startTimerLoop();
  if (elapsedSec >= 3 && (!limitSec || elapsedSec < limitSec)) {
    const msg = limitSec > 0
      ? `⏸ Chào mừng em quay lại! Thời gian đã tự tạm dừng khi em thoát — tiếp tục làm với <b>${fmtClock(limitSec - elapsedSec)}</b> còn lại.`
      : `⏸ Chào mừng em quay lại! Đồng hồ tiếp tục tính từ <b>${fmtClock(elapsedSec)}</b>.`;
    showPauseNotice(msg, "info");
    setTimeout(() => { if (!manualPaused && !timeUp) showPauseNotice(""); }, 6000);
  }
  try { await showPdf(); } catch (e) { $("pdf").innerHTML = '<p class="msg">Không tải được file PDF của đề. Thử tải lại trang.</p>'; }
}

// Tự động tạm dừng khi học sinh chuyển tab / tắt màn hình / thoát trang, và tự chạy lại khi quay lại
document.addEventListener("visibilitychange", () => {
  if (!ex || submitted || timeUp) return;
  if (document.hidden) {
    pauseTimer(true, true);
  } else if (!manualPaused) {
    resumeTimer();
    const remTxt = limitSec > 0 ? ` (còn <b>${fmtClock(Math.max(0, limitSec - curElapsed()))}</b>)` : "";
    showPauseNotice(`▶ Đã quay lại làm bài — đồng hồ tiếp tục chạy${remTxt}.`, "info");
    setTimeout(() => { if (!manualPaused && !timeUp) showPauseNotice(""); }, 3500);
  }
});
window.addEventListener("pagehide", () => { if (ex && !submitted) pauseTimer(true, true); });
window.addEventListener("beforeunload", () => { if (ex && !submitted) pauseTimer(true, true); });

$("pauseBtn")?.addEventListener("click", () => {
  if (!ex || submitted || timeUp) return;
  manualPaused = !manualPaused;
  document.body.classList.toggle("exam-paused", manualPaused);
  if (manualPaused) {
    pauseTimer(true, false);
    showPauseNotice('⏸ <b>Đang tạm dừng tính giờ.</b> Em có thể rời trang bất cứ lúc nào — bấm <b>▶ Tiếp tục</b> khi sẵn sàng làm bài tiếp.', "paused");
  } else {
    showPauseNotice("");
    resumeTimer();
  }
});

$("backVillage")?.addEventListener("click", async ev => {
  if (!ex || submitted) return;
  ev.preventDefault();
  pauseTimer(false);
  await Promise.race([saveProgressToServer(false), new Promise(r => setTimeout(r, 800))]);
  location.href = "../";
});

// Chọn ảnh chụp / file bài làm
$("pickFiles")?.addEventListener("click", () => $("fileIn")?.click());
$("fileIn")?.addEventListener("change", () => {
  const errEl = $("upErr");
  if (errEl) errEl.textContent = "";
  const incoming = [...($("fileIn").files || [])];
  $("fileIn").value = "";
  const errs = [];
  for (const f of incoming) {
    if (pickedFiles.length >= MAX_FILES) { errs.push(`Tối đa ${MAX_FILES} tệp cho mỗi bài nộp.`); break; }
    if (f.size > MAX_FILE_BYTES) { errs.push(`"${f.name}" vượt quá 15MB.`); continue; }
    const okMime = /^(image\/|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)/i.test(f.type || "");
    if (!okMime && !ALLOW_EXT.test(f.name)) { errs.push(`"${f.name}" không phải ảnh, PDF hoặc Word.`); continue; }
    const url = /^image\//i.test(f.type || "") || /\.(jpe?g|png|webp|gif)$/i.test(f.name) ? URL.createObjectURL(f) : "";
    pickedFiles.push({ file: f, url });
  }
  if (errs.length && errEl) errEl.textContent = errs.join(" ");
  renderFiles();
});

document.addEventListener("click", e => {
  const rm = e.target.closest("[data-rm]");
  if (rm) {
    const idx = +rm.dataset.rm;
    const [removed] = pickedFiles.splice(idx, 1);
    if (removed?.url) URL.revokeObjectURL(removed.url);
    renderFiles();
    return;
  }
  const b = e.target.closest("[data-q]");
  if (!b) return;
  if (manualPaused || timeUp) return;
  ans[b.dataset.q] === b.dataset.a ? delete ans[b.dataset.q] : (ans[b.dataset.q] = b.dataset.a);
  paint();
});

$("reset").onclick = () => {
  if (manualPaused || timeUp) return;
  if (confirm("Xóa toàn bộ bài làm và các tệp đã chọn?")) {
    ans = {};
    clearPickedFiles();
    paint();
  }
};

async function doSubmit(auto = false) {
  if (submitting || submitted) return;
  const c = TOTAL > 0 ? +$("cnt").textContent : 0;
  const nf = pickedFiles.length;
  if (!auto && TOTAL === 0 && nf === 0) {
    if ($("upErr")) $("upErr").textContent = "Đề tự luận cần đính kèm ít nhất 1 ảnh chụp hoặc file bài làm trước khi nộp.";
    $("uploadBox")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  if (!auto) {
    let confirmMsg;
    if (nf > 0) {
      confirmMsg = TOTAL > 0
        ? `Em đã đính kèm ${nf} tệp bài làm${c ? ` và tô ${c}/${TOTAL} ô` : ""}. Mỗi đề chỉ nộp một lần. Em chắc chắn nộp bài?`
        : `Em đã đính kèm ${nf} tệp bài làm. Mỗi đề chỉ nộp một lần. Em chắc chắn nộp bài?`;
    } else {
      confirmMsg = c < TOTAL
        ? `Còn ${TOTAL - c} ô chưa tô (chưa đính kèm ảnh/file). Mỗi đề chỉ nộp một lần. Vẫn nộp bài?`
        : "Mỗi đề chỉ nộp một lần. Em chắc chắn nộp bài?";
    }
    if (!confirm(confirmMsg)) return;
  }

  submitting = true;
  pauseTimer(false);
  const spent = Math.max(1, Math.round(elapsedSec));

  const out = { mc: {}, tf: {}, sa: {} };
  for (let i = 1; i <= ex.n_mc; i++) out.mc[i] = skMc.has(i) ? "" : (ans["q" + i] || "");
  for (let i = 1; i <= ex.n_tf; i++) out.tf[i] = skTf.has(i) ? "----" : [..."abcd"].map(k => ans["t" + i + k] || "-").join(""); // Đ/S, "-" là bỏ trống
  for (let i = 1; i <= ex.n_sa; i++) out.sa[i] = skSa.has(i) ? "" : [0, 1, 2, 3].map(k => ans[`n${i}c${k}`] || "").join("");

  const btn = $("submit");
  btn.disabled = true;
  if ($("upErr")) $("upErr").textContent = "";

  // 1. Tải ảnh/file bài làm lên kho riêng tư submissions/<exam_id>/<user_id>/<uuid>.<ext>
  const uploadedPaths = [];
  const attachments = [];
  try {
    for (let i = 0; i < pickedFiles.length; i++) {
      const f = pickedFiles[i].file;
      btn.textContent = `Đang tải lên (${i + 1}/${pickedFiles.length})…`;
      const extMatch = /\.([a-z0-9]{1,8})$/i.exec(f.name);
      const ext = extMatch ? extMatch[1].toLowerCase() : (/^image\/png/i.test(f.type) ? "png" : "jpg");
      const path = `${id}/${me.user_id}/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from("submissions").upload(path, f, { contentType: f.type || "application/octet-stream", upsert: false });
      if (up.error) throw new Error(`Không tải được tệp "${f.name}": ${up.error.message}`);
      uploadedPaths.push(path);
      attachments.push({ path, name: f.name.slice(0, 120), type: f.type || "", size: f.size });
    }
  } catch (err) {
    if (uploadedPaths.length) await sb.storage.from("submissions").remove(uploadedPaths).catch(() => {});
    submitting = false;
    btn.disabled = false;
    btn.textContent = "Nộp bài";
    if ($("upErr")) $("upErr").textContent = err.message;
    resumeTimer();
    return;
  }

  // 2. Lưu bài nộp vào CSDL (tên, lớp, tài khoản, điểm trắc nghiệm do máy chủ tự điền/chấm)
  btn.textContent = "Đang nộp bài…";
  const { data: sub, error } = await sb.from("submissions")
    .insert({ exam_id: id, answers: out, attachments, time_spent_sec: spent })
    .select("score,passed,coins,level_gain,attachments")
    .single();
  if (error) {
    if (uploadedPaths.length) await sb.storage.from("submissions").remove(uploadedPaths).catch(() => {});
    submitting = false;
    btn.disabled = false;
    btn.textContent = "Nộp bài";
    if (error.code === "23505") return finish("Em đã nộp bài này rồi", "<p>Mỗi tài khoản chỉ được nộp một lần cho mỗi đề.</p>");
    if (error.code === "42501") return alert("Không nộp được: đề vừa bị đóng. Báo thầy/cô nhé.");
    resumeTimer();
    return alert("Nộp bài chưa được. Kiểm tra mạng rồi bấm nộp lại.\n(" + error.message + ")");
  }

  // Xóa dữ liệu nháp & tiến độ tạm dừng sau khi nộp thành công
  try { localStorage.removeItem(KEY); localStorage.removeItem(TKEY); } catch (e) {}
  sb.from("exam_progress").delete().eq("exam_id", id).eq("user_id", me.user_id).then(() => {}, () => {});
  Ve.forget();
  clearPickedFiles();
  const { data: pr } = await sb.from("progress").select("level,points").eq("user_id", me.user_id).maybeSingle();
  const vn = n => String(n).replace(".", ",");
  const attNote = attachments.length ? `<p>📎 Đã gửi kèm <b>${attachments.length} tệp bài làm</b> để thầy/cô chấm.</p><div id="doneFiles" class="donefiles"></div>` : "";
  const timeNote = `<p>⏱ Thời gian làm bài thực tế: <b>${fmtSpentVN(spent)}</b>${auto ? " (hết giờ — tự động nộp)" : ""}.</p>`;
  const gain = Number(sub?.level_gain || 0);
  const isPerfect10 = sub?.score != null && Number(sub.score) >= 10;
  if (isPerfect10) {
    // Phát thông báo vinh danh điểm 10 toàn Làng Toán qua kênh Realtime "lang-toan"
    (async () => {
      try {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) return;
        sb.realtime.setAuth(session.access_token);
        const bc = sb.channel("lang-toan", { config: { private: true, broadcast: { self: false } } });
        bc.subscribe(async status => {
          if (status === "SUBSCRIBED") {
            await bc.send({
              type: "broadcast",
              event: "perfect10",
              payload: {
                u: me.user_id,
                name: me.full_name,
                cls: me.class || "",
                exam: ex?.title || "Đề kiểm tra",
                gain,
                lv: pr?.level ?? (1 + gain),
              },
            });
            setTimeout(() => { try { sb.removeChannel(bc); } catch (_) {} }, 1200);
          }
        });
      } catch (_) {}
    })();
  }
  const perfectBanner = isPerfect10
    ? `<div class="p10-card"><div class="p10-card-top">👑 ĐIỂM 10 TUYỆT ĐỐI · +${gain} LEVEL 👑</div><p>Xuất sắc quá! Toàn thể người chơi đang ở <b>Làng Toán</b> vừa nhận được thông báo vinh danh em!</p></div>`
    : "";
  const result = sub?.score == null
    ? `<p>${attachments.length ? "Thầy/cô sẽ xem bài chụp/file của em và chấm điểm sau nhé." : "Đề này chưa có đáp án nên chưa chấm điểm tự động."}</p>`
    : `${perfectBanner}<p class="score">Điểm của em: <b>${vn(sub.score)}</b> / 10${ex.has_essay || attachments.length ? " <small>(phần tự luận/ảnh sẽ được thầy/cô chấm bổ sung)</small>" : ""}</p>` + (gain > 0
      ? `<p class="up">🎉 Đạt ${vn(sub.score)} điểm: em được cộng <b>+${gain} cấp</b> (lên <b>Cấp ${pr?.level ?? (1 + gain)}</b>) và nhận <b>+${gain} điểm kỹ năng</b>! Về làng, bấm nút <b>Kỹ năng</b> để mở.</p>`
      : `<p>Cần từ 5 điểm để lên cấp (5đ +1 cấp · 7đ +2 cấp · 8đ +3 cấp · 10đ +8 cấp). Cố gắng ở đề sau nhé!</p>`)
    + (sub.coins ? `<p class="coin-got"><img class="coin-spin" src="${window.CoinArt?.url() || ""}" alt="" width="24" height="24"> Em nhận được <b>${sub.coins} xu</b>! Về làng, bấm nút <b>Cửa hàng</b> để tiêu nhé.</p>` : "");
  const revBtn = `<p><a class="btn go linkbtn" href="javascript:location.reload()">📋 Xem lại đáp án &amp; đề</a></p>`;
  finish(auto ? "Đã hết giờ — Tự động nộp bài" : "Đã nộp bài", `<p>Cảm ơn <b class="who"></b>. Bài làm của em đã được ghi nhận.</p>${timeNote}${result}${attNote}${revBtn}`);
  document.querySelector(".done .who").textContent = me.full_name;
  if (attachments.length) renderSubmittedFiles($("doneFiles"), attachments);
}

$("submit").onclick = () => doSubmit(false);

init();
