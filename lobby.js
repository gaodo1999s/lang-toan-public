// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Phần chung của Làng Toán (game.js): đăng nhập/đăng ký, thanh trên cùng, hộp thoại NPC,
// đề hôm nay, cần điều khiển + nút F trên điện thoại. Trang game chỉ lo vẽ, di chuyển và báo NPC nào đang ở gần.
//   Lobby.start({ base: "" })                base: đường từ trang này về gốc web
//   Lobby.setNear({ name, grade } | null)    mỗi khi NPC gần nhất đổi
//   Lobby.busy()                             true khi chưa đăng nhập hoặc hộp thoại đang mở: game đứng yên
//   Lobby.mark(grade)                        "todo" | "done" | null: dấu ! / ✓ trên đầu NPC
//   Lobby.joy                                {x, y} của cần điều khiển, mỗi trục -1..1
//   Lobby.me.avatar                          "nane" | "ichika" | "shiho" | "honami" | "nene" | "kai" | "kaito" | "riku" | "nova": nhân vật học sinh chọn
window.Lobby = (() => {
  const $ = i => document.getElementById(i);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isTouch = matchMedia("(pointer: coarse)").matches || (new URLSearchParams(location.search).get("touch") === "1" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));
  if (isTouch) document.body.classList.add("touch-ui");
  const joy = { x: 0, y: 0, run: false };
  let prog = { level: 1, points: 0, skills: [] }, sb, base = "", me = null, dlgOpen = false, today = [], done = new Map(), inProg = new Map(), near = null;

  // Nhân vật chọn được: tên + hình nhỏ (SVG dự phòng khi chưa tải xong sprite)
  const AVATARS = {
    nane: { name: "Nane", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#6f5a67"/><circle cx="20" cy="18" r="7" fill="#fceee6"/><path d="M12 16q4-7 16 0q-4-3-8-1t-8 1z" fill="#6f5a67"/><rect x="13" y="25" width="14" height="6" rx="2" fill="#6d8b74"/><path d="M12 31h16l2 7H10z" fill="#b48158"/></svg>' },
    ichika: { name: "Ichika", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#2c3e5e"/><circle cx="20" cy="18" r="7" fill="#fdebe2"/><path d="M11 16q5-7 18 0q-5-3-9-1t-9 1z" fill="#2c3e5e"/><rect x="12" y="25" width="16" height="9" rx="2" fill="#9fb6c9"/><rect x="16" y="25" width="8" height="9" fill="#f4f6f9"/></svg>' },
    shiho: { name: "Shiho", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#b7b4c2"/><circle cx="20" cy="18" r="7" fill="#fceee6"/><path d="M11 16q5-7 18 0q-5-3-9-1t-9 1z" fill="#b7b4c2"/><rect x="12" y="25" width="16" height="8" rx="2" fill="#4f7c9e"/><rect x="13" y="33" width="14" height="5" fill="#523c36"/></svg>' },
    honami: { name: "Honami", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#c38e8b"/><circle cx="20" cy="18" r="7" fill="#fceee6"/><path d="M11 16q5-7 18 0q-5-3-9-1t-9 1z" fill="#c38e8b"/><rect x="13" y="25" width="14" height="7" rx="2" fill="#d9a19f"/><path d="M12 32h16l2 6H10z" fill="#5c5c64"/></svg>' },
    nene: { name: "Nene", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#a8c3ad"/><circle cx="20" cy="18" r="7" fill="#fceee6"/><path d="M11 16q5-7 18 0q-5-3-9-1t-9 1z" fill="#a8c3ad"/><rect x="13" y="25" width="14" height="12" rx="2" fill="#cfd6b4"/></svg>' },
    kai: { name: "Kai", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#2c303a"/><circle cx="20" cy="18" r="7" fill="#fce3cf"/><path d="M11 16q5-7 18 0q-5-3-9-1t-9 1z" fill="#2c303a"/><rect x="12" y="25" width="16" height="10" rx="2" fill="#2b6782"/><rect x="16" y="25" width="8" height="10" fill="#4f2d3b"/></svg>' },
    kaito: { name: "Kaito", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#18191e"/><circle cx="20" cy="18" r="7" fill="#f7d7c4"/><rect x="13" y="16" width="6" height="4" fill="none" stroke="#18191e" stroke-width="1.4"/><rect x="21" y="16" width="6" height="4" fill="none" stroke="#18191e" stroke-width="1.4"/><rect x="12" y="25" width="16" height="12" rx="2" fill="#27282e"/></svg>' },
    riku: { name: "Riku", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="10" fill="#d8dce2"/><circle cx="20" cy="18" r="7" fill="#f5d7c4"/><rect x="11" y="25" width="18" height="13" rx="2" fill="#f2efe9" stroke="#7d4a3a" stroke-width="1.5"/></svg>' },
    nova: { name: "Nova", svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="10" fill="#2c333a"/><circle cx="20" cy="18" r="7" fill="#f7d8c0"/><circle cx="17" cy="18" r="1.4" fill="#22d3ee"/><circle cx="23" cy="18" r="1.4" fill="#22d3ee"/><rect x="12" y="23" width="16" height="4" rx="1.5" fill="#a8282b"/><rect x="12" y="27" width="16" height="9" rx="2" fill="#1e2b33"/></svg>' },
  };
  // nhân vật dành riêng cho tài khoản quản trị (nếu có cấu hình thêm)
  const ONLY = {};
  const canUse = k => isOwner() || !ONLY[k] || me?.username === ONLY[k];
  // danh sách nhân vật mở sẵn theo tài khoản (để trống trên bản Public)
  const FREE_OWN = {};
  const isFreeOwn = k => isVip() || (!!FREE_OWN[k] && me?.username === FREE_OWN[k]);
  // cấp cần để chọn nhân vật (CSDL cũng chặn); nhân vật không ghi ở đây mở từ cấp 1
  const AV_LV = { ichika: 2, shiho: 3, honami: 4, nene: 5, kaito: 2, riku: 3, nova: 5 };
  // Dùng thử mọi nhân vật có hạn (hàm trial_state trên máy chủ, xem dung-thu.sql): trong thời gian đó mọi nhân vật mở khóa; hết hạn thì trả về như cũ
  let trialEnd = 0, trialTimer = 0;
  const trialOn = () => Date.now() < trialEnd;
  const avLv = k => (isFreeOwn(k) || trialOn() ? 1 : AV_LV[k] || 1);
  const avLock = (k, lv) => (avLv(k) > lv ? ` locked"` : `"`);
  const avTag = (k, a, lv) => `${icon(k)}<span>${a.name}</span>${avLv(k) > lv ? `<small class="lk">🔒 Lv.${avLv(k)}</small>` : trialOn() && !isFreeOwn(k) && (AV_LV[k] || 1) > lv ? `<small class="lk try">Dùng thử</small>` : ""}`;
  const avatarRadios = () => Object.entries(AVATARS).filter(([k]) => canUse(k)).map(([k, a], i) => `<label class="av${avLock(k, 1)}><input type="radio" name="rAvatar" value="${k}"${i ? "" : " checked"}${avLv(k) > 1 ? " disabled" : ""}>${avTag(k, a, 1)}</label>`).join("");

  // Hình nhân vật ở ô chọn: game.js đặt window.AVATAR_ICONS (ảnh pixel của chính sprite trong làng); chưa có thì dùng hình SVG
  const icon = k => (window.AVATAR_ICONS?.[k] ? `<img src="${window.AVATAR_ICONS[k]}" alt="">` : (AVATARS[k] || AVATARS.nane).svg);

  const html = () => `
<div id="hud" hidden>
  <button class="btn" id="avBtn" aria-label="Đổi nhân vật" title="Đổi nhân vật"></button>
  <span id="hello"></span>
  <button class="btn" id="fsBtn" type="button" aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button>
  <button class="btn" id="logout">Đăng xuất</button>
  <button type="button" id="hudMenuToggle" aria-label="Mở/thu gọn thanh tính năng" aria-expanded="false"><span class="hm-ic" aria-hidden="true">☰</span><span class="hm-ar" aria-hidden="true">❯</span></button>
  <div id="hudMenu">
  <button class="btn" id="shopBtn">Cửa hàng</button>
  <button class="btn" id="badgeBtn">Huy hiệu</button>
  <button class="btn" id="skillBtn">Kỹ năng</button>
  <button class="btn" id="questBtn">Nhiệm vụ</button>
  <button class="btn" id="myExams">Danh sách đề</button>
  </div>
</div>
<div id="hint" hidden aria-live="polite"></div>
<div id="toast" hidden role="status"></div>
<div id="pad" hidden>
  <div id="stick" aria-hidden="true"><i id="knob"></i></div>
  <button id="shiftBtn" type="button" hidden aria-label="Chạy nhanh (Shift)" aria-pressed="false">Shift</button>
  <button id="fBtn" aria-label="Nói chuyện với NPC" disabled>F</button>
  <button id="xBtn" aria-label="Ô trống, chưa có chức năng" disabled></button>
</div>
<div id="dlg" class="overlay" hidden>
  <div class="card dlgbox" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
    <h2 id="dlgTitle"></h2>
    <p id="dlgSay"></p>
    <div id="dlgList"></div>
    <div class="act"><button class="btn" id="dlgClose">Đóng (Esc)</button></div>
  </div>
</div>
<div id="auth" class="overlay" hidden>
  <div class="card authbox">
    <h1>Làng Toán</h1>
    <p class="sub">Đăng nhập rồi đi gặp NPC để chọn đề kiểm tra</p>
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected="true" data-tab="loginForm">Đăng nhập</button>
      <button role="tab" aria-selected="false" data-tab="regForm">Đăng ký</button>
    </div>
    <form id="loginForm">
      <label>Tên đăng nhập<input id="lUser" required autocomplete="username" autocapitalize="none"></label>
      <label>Mật khẩu<input id="lPw" type="password" required autocomplete="current-password"></label>
      <button class="btn go">Vào làng</button>
    </form>
    <form id="regForm" hidden>
      <label>Họ và tên<input id="rName" required maxlength="100" autocomplete="name"></label>
      <div class="two">
        <label>Lớp<input id="rClass" required maxlength="20" placeholder="12A1"></label>
        <label>Khối<select id="rGrade"><option>10</option><option>11</option><option selected>12</option></select></label>
      </div>
      <label>Tên đăng nhập (chữ không dấu, số, _ hoặc .)<input id="rUser" required minlength="3" maxlength="30" pattern="[a-zA-Z0-9_.]{3,30}" autocomplete="username" autocapitalize="none" placeholder="vd: an.nguyen"></label>
      <label>Mật khẩu (ít nhất 6 ký tự)<input id="rPw" type="password" required minlength="6" maxlength="72" autocomplete="new-password"></label>
      <fieldset class="avpick"><legend>Chọn nhân vật</legend>${avatarRadios()}</fieldset>
      <button class="btn go">Tạo tài khoản</button>
    </form>
    <p class="err" id="authErr" role="alert"></p>
    <p class="lt-credit">© 2026 <b>Hữu Trung (HTRUNG)</b> · Dự án gốc <a href="https://lang-toan.vercel.app" target="_blank" rel="noopener">Làng Toán</a></p>
  </div>
</div>`;

  const err = m => ($("authErr").textContent = m);
  const busyClass = () => document.body.classList.toggle("lobby-busy", !me || dlgOpen);

  function showAuth(msg = "") {
    me = null;
    window.Online?.stop();
    $("hud").hidden = $("pad").hidden = $("hint").hidden = true;
    $("auth").hidden = false;
    err(msg);
    busyClass();
  }

  async function enter(user) {
    const { data } = await sb.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
    if (!data) return showAuth("Đây không phải tài khoản học sinh. Thầy/cô vào trang admin.html nhé.");
    me = data;
    $("auth").hidden = true; $("hud").hidden = false; $("pad").hidden = !isTouch;
    prog = isVip() ? ownerProg() : { level: 1, points: 0, skills: [] };
    $("hello").textContent = `${me.full_name} · ${me.class} · Cấp 1`;
    $("avBtn").innerHTML = icon(me.avatar);
    busyClass();
    loadToday().catch(() => {});
    loadProgress().catch(() => {}).finally(() => { window.Online?.start(sb, me, prog.level, stats.streak).catch(() => {}); if (claimable()) toast("Em có nhiệm vụ đã xong! Bấm nút Nhiệm vụ để nhận xu nhé.", 5000); });   // vào kênh sau khi biết cấp để hiện lv. cho bạn bè   // thấy bạn khác + chat; lỗi mạng thì làng vẫn chạy một mình
  }

  // ===== Cấp + kỹ năng: điểm do máy chủ cộng khi nộp bài đạt mức thầy/cô đặt; chọn kỹ năng qua hàm choose_skill =====
  const SKILLS = [
    { id: "cau-ca", name: "Câu cá", need: 1, ready: true, ic: "🎣", tag: "Giải trí", tone: "sky", desc: "Đứng sát bờ ao, quay mặt ra nước, bấm K (điện thoại: nút E). Kéo cần đúng lúc cá cắn." },
    { id: "bat-buom", name: "Bắt bướm", need: 1, ready: false, ic: "🦋", tag: "Khám phá", tone: "pink", desc: "Vợt bắt bướm quanh vườn." },
    { id: "trong-cay", name: "Trồng cây", need: 1, ready: true, ic: "🌱", tag: "Nông trại", tone: "emerald", desc: "Trồng rau củ trong vườn riêng của em, lớn dần theo giờ. Đứng gần vườn (góc trên bên trái) rồi bấm K (điện thoại: nút E)." },
    { id: "trong-hoa", name: "Trồng hoa", need: 1, ready: true, ic: "🌸", tag: "Nông trại", tone: "rose", desc: "Trồng hoa trong vườn riêng của em, nở sau 20 phút." },
    { id: "may-cay", name: "Máy cày", need: 4, ready: false, ic: "🚜", tag: "Cơ giới", tone: "amber", desc: "Lái máy cày cày ruộng rau." },
    { id: "nang-nha", name: "Nâng nhà", need: 4, ready: false, ic: "🏠", tag: "Sức mạnh", tone: "violet", desc: "Nâng cả ngôi nhà như nâng tạ." },
    { id: "trung-bay", name: "Trưng bày vườn", need: 6, ready: true, ic: "🌼", tag: "Vinh danh", tone: "gold", desc: "Đưa vườn của em ra sân giữa làng, kèm tên \"Vườn của …\" cho cả lớp xem (cần có Trồng cây hoặc Trồng hoa)." },
  ];
  // tài khoản quản trị mẫu (admin): luôn có cấp 99 và mọi kỹ năng để kiểm thử
  const OWNER = "admin", isOwner = () => me?.username === OWNER;
  const VIP = new Set(["admin"]), isVip = () => VIP.has(me?.username);
  const ownerProg = () => ({ level: 99, points: 0, skills: SKILLS.map(s => s.id) });
  // chuỗi đề liên tiếp + huy hiệu do máy chủ tính (hàm my_stats, xem huy-hieu.sql)
  // 5 biểu tượng pixel art động riêng biệt từ pixelfx (assets/badges/*.png) + nền Sảnh Danh Vọng ánh sáng 2D từ pixelcore
  const BADGES = [
    { id: "diem-tuyet-doi", name: "Điểm tuyệt đối", tag: "Huyền thoại", tone: "gold",    desc: "Được 10 điểm ở một đề.",                 tip: "Làm thật cẩn thận để đạt trọn 10/10 điểm ở bất kỳ đề nào." },
    { id: "tro-lai",        name: "Trở lại mạnh mẽ", tag: "Bứt phá",     tone: "emerald", desc: "Điểm đề này cao hơn đề trước từ 2 điểm.", tip: "Cải thiện ít nhất +2 điểm so với bài nộp liền trước là mở ngay." },
    { id: "cu-dem",         name: "Cú đêm",          tag: "Bí ẩn",       tone: "indigo",  desc: "Nộp bài sau 21 giờ.",                     tip: "Hoàn thành và nộp một đề sau 21:00 (giờ Việt Nam)." },
    { id: "cham-chi",       name: "Chăm chỉ",        tag: "Bền bỉ",      tone: "ember",   desc: "Nộp liền 5 đề liên tiếp.",                tip: "Nộp đủ 5 đề liên tiếp không bỏ đề nào để thắp sáng Mặt Trời Bền Bỉ." },
  ];
  // ===== Nhiệm vụ (5 nhiệm vụ ngày + 10 nhiệm vụ tuần): máy chủ tính tiến độ (quest_state) và trả thưởng (quest_claim), xem nhiem-vu.sql =====
  const QUESTS = {
    // --- 5 Nhiệm vụ ngày (reset 00:00 giờ VN) ---
    d_login:   { name: "Điểm danh vào làng", desc: "Đăng nhập vào Làng Toán hôm nay.", ic: "☀️", tone: "gold", tag: "Điểm danh" },
    d_visit:   { name: "Ghé xem bài & BXH", desc: "Mở Danh sách đề hoặc xem Bảng Xếp Hạng hôm nay.", ic: "📘", tone: "sky", tag: "Khởi động" },
    d_chat:    { name: "Chào hỏi cả làng", desc: "Nhắn 1 câu chào hoặc trao đổi bài trên khung Chat làng.", ic: "💬", tone: "pink", tag: "Giao lưu" },
    d_exam:    { name: "Hoàn thành 1 đề hôm nay", desc: "Nộp 1 đề kiểm tra bất kỳ trong ngày.", ic: "📝", tone: "emerald", tag: "Học tập" },
    d_score7:  { name: "Đạt từ 7 điểm hôm nay", desc: "Có 1 bài nộp hôm nay đạt từ 7,0 điểm trở lên.", ic: "⭐", tone: "amber", tag: "Thành tích" },
    // --- 10 Nhiệm vụ tuần (reset 00:00 thứ Hai giờ VN) ---
    de:        { name: "Làm 2 đề trong tuần", desc: "Nộp đủ 2 đề kiểm tra trong tuần này.", ic: "📝", tone: "sky", tag: "Học tập" },
    w_exam4:   { name: "Chăm chỉ 4 đề", desc: "Nộp đủ 4 đề kiểm tra trong tuần này.", ic: "📚", tone: "sky", tag: "Chăm chỉ" },
    w_days3:   { name: "Học đều 3 ngày", desc: "Nộp bài vào ít nhất 3 ngày khác nhau trong tuần.", ic: "🗓️", tone: "emerald", tag: "Thói quen" },
    w_avg7:    { name: "Giữ phong độ tốt", desc: "Có ít nhất 2 đề đạt từ 7,0 điểm trở lên trong tuần.", ic: "🔥", tone: "amber", tag: "Ổn định" },
    diem:      { name: "Đạt 8 điểm", desc: "Có một đề đạt từ 8,0 điểm trở lên trong tuần.", ic: "🏆", tone: "gold", tag: "Thành tích" },
    w_score9:  { name: "Bứt phá 9 điểm", desc: "Có một đề đạt từ 9,0 điểm trở lên trong tuần.", ic: "💎", tone: "violet", tag: "Xuất sắc" },
    w_score10: { name: "Điểm 10 tuyệt đối", desc: "Đạt trọn 10/10 điểm ở ít nhất 1 đề trong tuần.", ic: "👑", tone: "gold", tag: "Huyền thoại" },
    w_login3:  { name: "Điểm danh 3 ngày", desc: "Vào Làng Toán ít nhất 3 ngày khác nhau trong tuần.", ic: "🌟", tone: "rose", tag: "Chuyên cần" },
    w_chat3:   { name: "Giao lưu sôi nổi", desc: "Nhắn ít nhất 3 tin nhắn trên khung Chat làng trong tuần.", ic: "💌", tone: "pink", tag: "Cộng đồng" },
    ca:        { name: "Câu 3 con cá", desc: "Câu được 3 con cá ở ao làng (cần kỹ năng Câu cá).", ic: "🎣", tone: "emerald", tag: "Giải trí" },
  };
  let dailyQuests = [], weeklyQuests = [], questTab = "daily";
  const allQuests = () => [...dailyQuests, ...weeklyQuests];
  const readyCount = arr => arr.filter(q => !q.claimed && !q.locked && q.have >= q.need).length;
  const claimable = () => readyCount(allQuests()) > 0;
  const updateQuestBtn = () => {
    const b = $("questBtn");
    if (!b) return;
    const n = readyCount(allQuests());
    b.classList.toggle("go", n > 0);
    b.textContent = n > 0 ? `Nhiệm vụ (${n})` : "Nhiệm vụ";
  };
  const loadQuests = async () => {
    const { data } = await sb.rpc("quest_state");
    if (data) {
      dailyQuests = Array.isArray(data.daily) ? data.daily : [];
      weeklyQuests = Array.isArray(data.weekly) ? data.weekly : (Array.isArray(data.quests) ? data.quests : []);
    }
    updateQuestBtn();
  };
  const pingedOnce = new Set();
  async function questPing(ev) {
    if (!me || !sb) return;
    if ((ev === "login" || ev === "visit") && pingedOnce.has(ev)) return;
    if (ev === "login" || ev === "visit") pingedOnce.add(ev);
    const prevReady = readyCount(allQuests());
    try {
      await sb.rpc("quest_ping", { p_event: ev });
      await loadQuests();
      if (ev !== "login" && readyCount(allQuests()) > prevReady) {
        toast("🎉 Em vừa xong 1 nhiệm vụ! Bấm nút Nhiệm vụ để nhận xu nhé.", 3800);
      }
    } catch (_) {}
  }
  const fmt = n => String(n).replace(".", ",");
  const nextMondayText = () => {
    const now = new Date();
    const vn = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
    const days = (8 - (vn.getDay() || 7)) % 7 || 7;
    const hrs = 23 - vn.getHours();
    return days > 1 ? `Làm mới sau ${days - 1} ngày ${hrs} giờ` : `Làm mới sau ${hrs + 1} giờ`;
  };
  const nextMidnightText = () => {
    const now = new Date();
    const vn = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
    const hrs = 23 - vn.getHours(), mins = 59 - vn.getMinutes();
    return hrs > 0 ? `Làm mới sau ${hrs} giờ ${mins} phút` : `Làm mới sau ${mins + 1} phút`;
  };
  const questBlock = (tab = "daily", justClaimed = "") => {
    const raw = tab === "daily" ? dailyQuests : weeklyQuests;
    const list = raw.filter(q => QUESTS[q.id]);
    const rank = q => (q.claimed ? 3 : (!q.locked && q.have >= q.need) ? 0 : q.locked ? 2 : 1);
    const sorted = [...list].sort((a, b) => rank(a) - rank(b));
    const doneCnt = list.filter(q => q.claimed || (!q.locked && q.have >= q.need)).length;
    const pctAll = list.length ? Math.round((doneCnt / list.length) * 100) : 0;
    const dReady = readyCount(dailyQuests), wReady = readyCount(weeklyQuests);
    const coinUrl = window.CoinArt?.url() || "";
    const coinImg = coinUrl ? `<img class="coin" src="${coinUrl}" alt="" width="15" height="15">` : "";
    const subTabs = `<div class="shop-tabs qst-tabs" role="tablist">
      <button type="button" role="tab" data-qtab="daily" aria-selected="${tab === "daily"}">☀️ Nhiệm vụ ngày <em>${dailyQuests.filter(q => q.claimed).length}/${dailyQuests.length || 5}</em>${dReady ? `<i class="qst-rdot" title="${dReady} thưởng chờ nhận">${dReady}</i>` : ""}</button>
      <button type="button" role="tab" data-qtab="weekly" aria-selected="${tab === "weekly"}">📅 Nhiệm vụ tuần <em>${weeklyQuests.filter(q => q.claimed).length}/${weeklyQuests.length || 10}</em>${wReady ? `<i class="qst-rdot" title="${wReady} thưởng chờ nhận">${wReady}</i>` : ""}</button>
    </div>`;
    const summary = `<div class="qst-sum">
      <div class="qst-sum-top"><span>${tab === "daily" ? "Tiến độ hôm nay" : "Tiến độ tuần này"}: <b>${doneCnt}/${list.length}</b> nhiệm vụ</span><span class="qst-reset">⏳ ${tab === "daily" ? nextMidnightText() : nextMondayText()}</span></div>
      <div class="qst-bar all"><i style="width:${pctAll}%"></i></div>
    </div>`;
    const cards = sorted.map(q => {
      const t = QUESTS[q.id], done = !q.locked && q.have >= q.need, pct = Math.round(Math.min(1, q.have / q.need) * 100);
      const stCls = q.claimed ? "claimed" : q.locked ? "locked" : done ? "ready" : "inprog";
      const act = q.claimed ? `<span class="qst-st claimed">✓ Đã nhận</span>`
        : q.locked ? `<span class="qst-st locked">🔒 Cần Câu cá</span>`
        : done ? `<button type="button" class="qst-claim" data-claim="${q.id}">✨ Nhận thưởng</button>`
        : `<span class="qst-st inprog">${fmt(q.have)} / ${q.need}</span>`;
      const burst = justClaimed === q.id ? `<span class="qst-burst pop"></span>` : "";
      return `<div class="qst-card tone-${t.tone} ${stCls}">
        <div class="qst-ic"><span>${t.ic}</span>${burst}</div>
        <div class="qst-body">
          <div class="qst-head"><span class="qst-tag">${t.tag}</span><span class="qst-reward">${coinImg}<b>+${q.reward} xu</b></span></div>
          <b class="qst-name">${t.name}</b>
          <p class="qst-desc">${t.desc}</p>
          <div class="qst-bar"><i style="width:${pct}%"></i><span>${fmt(Math.min(q.have, q.need))} / ${q.need}</span></div>
        </div>
        <div class="qst-act">${act}</div>
      </div>`;
    }).join("");
    return `${subTabs}${summary}<div class="qst-list">${cards}</div>`;
  };
  let stats = { streak: 0, best: 0, badges: [] }, wallet = { coins: 0, owned: [], worn: {} };   // ví: xu + đồ đã mua + đồ đang đeo (bảng wallet, xu.sql)
  const setWallet = w => { wallet = w; };
  const loadWallet = async () => { const { data } = await sb.from("wallet").select("coins,owned,worn").eq("user_id", me.user_id).maybeSingle(); setWallet(data || { coins: 0, owned: [], worn: {} }); };
  const loadStats = async () => { const { data } = await sb.rpc("my_stats"); if (data) stats = data; };
  async function loadProgress() {
    pingedOnce.clear();
    const st = (async () => {
      try { await sb.rpc("quest_ping", { p_event: "login" }); pingedOnce.add("login"); } catch (_) {}
      await Promise.all([
        loadStats().catch(() => {}),
        loadWallet().catch(() => {}),
        loadQuests().catch(() => {}),
      ]);
    })();
    if (isVip()) prog = ownerProg();
    else { const { data } = await sb.from("progress").select("*").eq("user_id", me.user_id).maybeSingle(); prog = data || { level: 1, points: 0, skills: [] }; }
    await st;
    await loadTrial().catch(() => {});
    showProgress();
  }
  const fmtEnd = ms => new Date(ms).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", hour12: false });
  async function loadTrial() {
    const { data } = await sb.rpc("trial_state");   // { end, active } hoặc null
    trialEnd = data?.end ? new Date(data.end).getTime() : 0;
    clearTimeout(trialTimer);
    if (trialOn()) {
      trialTimer = setTimeout(revertTrial, Math.min(trialEnd - Date.now() + 1500, 2 ** 31 - 1));   // hết giờ giữa chừng thì tự trả nhân vật về
      toast(`Đang mở thử mọi nhân vật đến ${fmtEnd(trialEnd)}. Bấm ô nhân vật để chọn nhé!`, 6000);
    } else if (!isVip() && avLv(me.avatar) > prog.level) await revertTrial();   // đăng nhập sau khi hết hạn mà vẫn đang dùng nhân vật dùng thử
  }
  async function revertTrial() {
    if (!me) return;
    const { data } = await sb.rpc("trial_revert");   // nhân vật mới nếu bị trả về, không thì null
    if (data && data !== me.avatar) {
      me.avatar = data;
      $("avBtn").innerHTML = icon(data);
      window.Online?.setMeta({ av: data });
      toast("Hết thời gian dùng thử, nhân vật đã về như cũ.", 6000);
    }
  }
  async function openBadges() {
    if (dlgOpen || !me) return;
    await loadStats().catch(() => {});
    if (dlgOpen) return;
    dlgOpen = true; busyClass();
    document.exitPointerLock?.();
    endJoy();
    const box = $("dlg").querySelector(".dlgbox");
    box?.classList.remove("rpg-bxh", "rpg-shop", "rpg-quests", "rpg-skills", "rpg-exams");
    box?.classList.add("rpg-badges");
    const owned = new Set(stats.badges || []);
    const got = BADGES.filter(b => owned.has(b.id)).length;
    const pct = Math.round((got / BADGES.length) * 100);
    const st = Number(stats.streak || 0), best = Number(stats.best || 0);
    const pips = Array.from({ length: 5 }, (_, i) => `<i class="bdg-pip${i < Math.min(5, st) ? " on" : ""}"></i>`).join("");

    $("dlgTitle").innerHTML = `
      <div class="bdg-hero">
        <div class="bdg-hero-in">
          <span class="bdg-ribbon">🏆 HUY HIỆU LÀNG TOÁN</span>
          <span class="bdg-count"><b>${got}/${BADGES.length}</b> đã mở</span>
        </div>
      </div>`;
    $("dlgSay").innerHTML = `<div class="bdg-prog"><div class="bdg-bar"><i style="width:${pct}%"></i></div><span>Hoàn thành ${pct}% bộ sưu tập</span></div>`;
    $("dlgList").innerHTML = `
      <div class="bdg-streak${st > 0 ? " lit" : ""}">
        <div class="bdg-ic tone-ember sm" aria-hidden="true"><span class="bdg-spr" style="background-image:url(assets/badges/streak-fire.png?v=2)"></span></div>
        <div class="bdg-st-info">
          <div class="bdg-st-top">
            <b>${st > 0 ? `Chuỗi ${st} đề liên tiếp` : "Chưa thắp lửa chuỗi"}</b>
            <span class="bdg-best">Kỷ lục: ${best} đề</span>
          </div>
          <div class="bdg-pips" aria-label="Tiến độ mốc 5 đề">${pips}<small>${Math.min(5, st)}/5 đề</small></div>
          <p class="bdg-st-tip">Nộp đề liên tiếp để có ngọn lửa cạnh tên · Bỏ 1 đề chuỗi về 0.</p>
        </div>
      </div>
      <div class="bdg-grid">
        ${BADGES.map(b => {
          const has = owned.has(b.id);
          const progHtml = b.id === "cham-chi" && !has
            ? `<div class="bdg-mini"><i style="width:${Math.min(100, Math.round((st / 5) * 100))}%"></i><span>${Math.min(5, st)}/5</span></div>`
            : "";
          return `<button type="button" class="bdg-card tone-${b.tone} ${has ? "unlocked" : "locked"}" data-bdg="${b.id}">
            <div class="bdg-ic tone-${b.tone}" aria-hidden="true">
              <span class="bdg-spr" style="background-image:url(assets/badges/${b.id}.png?v=2)"></span>
              <span class="bdg-burst"></span>
              ${has ? "" : '<span class="bdg-lock" title="Chưa mở khóa">🔒</span>'}
            </div>
            <div class="bdg-body">
              <div class="bdg-meta">
                <span class="bdg-tier">${b.tag}</span>
                ${has ? '<span class="bdg-state has">★ Đã đạt</span>' : ""}
              </div>
              <b class="bdg-name">${b.name}</b>
              <small class="bdg-desc">${b.desc}</small>
              ${progHtml}
            </div>
          </button>`;
        }).join("")}
      </div>
      <div class="bdg-detail" id="bdgDetail" aria-live="polite">Chạm vào từng huy hiệu để xem mẹo mở khóa.</div>`;

    $("dlgList").querySelectorAll("[data-bdg]").forEach(el => {
      el.onclick = () => {
        const b = BADGES.find(x => x.id === el.dataset.bdg);
        if (!b) return;
        const has = owned.has(b.id);
        $("dlgList").querySelectorAll(".bdg-card.sel").forEach(x => x.classList.remove("sel"));
        el.classList.add("sel");
        const det = $("bdgDetail");
        if (det) det.innerHTML = has
          ? `<b class="ok">★ Đã sở hữu "${b.name}"!</b> ${b.desc}`
          : `<b>🎯 Cách mở "${b.name}":</b> ${b.tip}`;
        // Bắn hiệu ứng lóe sao `collect-burst` từ pixelfx khi chạm vào huy hiệu
        const br = el.querySelector(".bdg-burst");
        if (br) { br.classList.remove("pop"); void br.offsetWidth; br.classList.add("pop"); }
      };
    });

    $("dlg").hidden = false; $("hint").hidden = true;
    $("dlgClose").focus();
  }
  function showProgress() {
    $("hello").textContent = `${me.full_name} · ${me.class} · Cấp ${prog.level}`;
    $("skillBtn").textContent = prog.points > 0 ? `Kỹ năng (${prog.points})` : "Kỹ năng";
    $("skillBtn").classList.toggle("go", prog.points > 0);
  }
  function openSkills() {
    if (dlgOpen || !me) return;
    dlgOpen = true; busyClass();
    document.exitPointerLock?.();
    endJoy();
    const box = $("dlg").querySelector(".dlgbox");
    box?.classList.remove("rpg-bxh", "rpg-badges", "rpg-shop", "rpg-quests", "rpg-exams");
    box?.classList.add("rpg-skills");
    const ownedCnt = SKILLS.filter(s => prog.skills.includes(s.id)).length;
    const pctAll = Math.round((ownedCnt / SKILLS.length) * 100);
    const pts = Number(prog.points || 0);
    $("dlgTitle").innerHTML = `<div class="skl-hero"><div class="skl-hero-in"><span class="skl-ribbon">✨ KỸ NĂNG LÀNG</span><span class="shop-wallet-pill">⭐ <b>Cấp ${prog.level}</b><small>· ${pts} điểm kỹ năng</small></span></div></div>`;
    $("dlgSay").textContent = pts > 0 ? `Em đang có ${pts} điểm kỹ năng. Chọn một kỹ năng bên dưới để mở khóa nhé!` : "Làm bài kiểm tra để lên cấp và nhận điểm mở kỹ năng (mỗi cấp tặng 1 điểm)!";
    const summary = `<div class="qst-sum skl-sum">
      <div class="qst-sum-top"><span>Đã mở khóa: <b>${ownedCnt}/${SKILLS.length}</b> kỹ năng</span><span class="skl-rule">5đ +1 · 7đ +2 · 8đ +3 · <b>10đ +8 LV</b></span></div>
      <div class="qst-bar all"><i style="width:${pctAll}%"></i></div>
    </div>`;
    const cards = SKILLS.map(s => {
      const has = prog.skills.includes(s.id), locked = prog.level < s.need;
      const stCls = has ? "claimed" : !s.ready ? "locked" : locked ? "locked" : pts > 0 ? "ready" : "inprog";
      const act = has ? `<span class="qst-st claimed">✓ Đã có</span>`
        : !s.ready ? `<span class="qst-st locked">⏳ Sắp có</span>`
        : locked ? `<span class="qst-st locked">🔒 Cấp ${s.need}</span>`
        : pts > 0 ? `<button type="button" class="qst-claim" data-skill="${s.id}">✨ Mở (1đ)</button>`
        : `<button type="button" class="skl-need" disabled>Cần 1 điểm</button>`;
      const reqPill = s.need > 1 ? `<span class="skl-req">Cấp ${s.need}+</span>` : "";
      return `<div class="qst-card skl-card tone-${s.tone} ${stCls}">
        <div class="qst-ic"><span>${s.ic}</span></div>
        <div class="qst-body">
          <div class="qst-head"><span class="qst-tag">${s.tag}</span>${reqPill}</div>
          <b class="qst-name">${s.name}</b>
          <p class="qst-desc">${s.desc}</p>
        </div>
        <div class="qst-act">${act}</div>
      </div>`;
    }).join("");
    $("dlgList").innerHTML = `${summary}<div class="qst-list">${cards}</div>`;
    $("dlg").hidden = false; $("hint").hidden = true;
    $("dlgList").querySelectorAll("[data-skill]").forEach(b => (b.onclick = async () => {
      const s = SKILLS.find(x => x.id === b.dataset.skill);
      if (!confirm(`Dùng 1 điểm kỹ năng để mở "${s.name}"?`)) return;
      const { data, error } = await sb.rpc("choose_skill", { p_skill: s.id });
      if (error) { $("dlgSay").textContent = error.message; return; }
      prog = data; showProgress(); closeDlg(); toast(`Đã mở kỹ năng ${s.name}!`, 3500);
    }));
    ($("dlgList").querySelector("[data-skill]") || $("dlgClose")).focus();
  }

  const fmtUploaded = iso => {
    if (!iso) return "";
    const d = new Date(iso);
    const time = d.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
    const date = d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
    return `${time} ngày ${date}`;
  };

  async function loadToday() {
    // Máy chủ trả mọi đề đang mở (kể cả đề đăng các ngày trước), xếp mới nhất lên đầu
    const [e, s, pr] = await Promise.all([
      sb.from("exams").select("id,title,grade,n_mc,n_tf,n_sa,duration_minutes,has_essay,created_at,exam_date").eq("is_open", true).order("created_at", { ascending: false }),
      sb.from("submissions").select("exam_id,score,submitted_at,teacher_note,teacher_attachments").eq("user_id", me.user_id),
      sb.from("exam_progress").select("exam_id,elapsed_sec").eq("user_id", me.user_id),
    ]);
    if (e.error) throw e.error;
    today = e.data;
    done = new Map((s.data || []).map(x => [x.exam_id, x]));
    inProg = new Map((pr.data || []).map(x => [x.exam_id, Number(x.elapsed_sec || 0)]));
  }

  const act = n => (n.board ? openBoard(n.grade) : talk(n.grade));
  // Top 3 BXH theo ngày cho từng khối Toán 10, 11, 12 (hàm grade_daily_board, giao diện BXH game mobile RPG)
  async function openBoard(grade) {
    if (dlgOpen || !me) return;
    dlgOpen = true; busyClass(); document.exitPointerLock?.(); endJoy();
    const box = $("dlg").querySelector(".dlgbox");
    box?.classList.remove("rpg-badges", "rpg-shop", "rpg-quests", "rpg-skills", "rpg-exams");
    box?.classList.add("rpg-bxh");
    questPing("visit");
    $("dlgTitle").innerHTML = `<span class="bxh-ribbon"><i>🏆</i> TOP BXH TOÁN ${grade}</span>`;
    $("dlgSay").textContent = "Đang tải bảng xếp hạng cao thủ…";
    $("dlgList").innerHTML = "";
    $("dlgList").onclick = null;
    $("dlg").hidden = false; $("hint").hidden = true; $("dlgClose").focus();

    const { data, error } = await sb.rpc("grade_daily_board", { p_grade: grade });
    if (error) { $("dlgSay").textContent = "Chưa tải được BXH, em thử lại sau nhé."; return; }
    const rows = Array.isArray(data) ? data : [];
    if (!rows.length) {
      $("dlgSay").textContent = `Khối Toán ${grade} chưa có điểm xếp hạng nào.`;
      $("dlgList").innerHTML = `<div class="bxh-empty"><b>⚔️ Đấu trường đang chờ chủ nhân Top 1!</b><span>Hãy làm đề Toán ${grade} để ghi tên mình lên BXH nhé.</span></div>`;
      return;
    }

    const thisYear = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).slice(0, 4);
    const fmtDayShort = d => {
      const [y, m, dd] = String(d).split("-");
      return `Ngày ${dd}/${m}` + (y !== thisYear ? `/${y}` : "");
    };
    const days = [...new Set(rows.map(r => r.day))];
    let curDay = days[0];

    const fmtScore = r => {
      const sc = String(Number(r.total_score)).replace(".", ",");
      return `${sc}đ` + (r.exam_count > 1 ? ` <small>(${r.exam_count} đề)</small>` : "");
    };

    const podCard = (r, rank) => {
      if (!r) {
        return `<div class="bxh-pod r${rank} empty"><div class="bxh-rk">#${rank}</div><div class="bxh-empty-slot">Trống</div></div>`;
      }
      const isMe = r.user_id === me.user_id;
      const crown = rank === 1 ? '<span class="bxh-crown" aria-hidden="true">👑</span>' : "";
      return `<div class="bxh-pod r${rank}${isMe ? " is-me" : ""}">
        ${crown}
        <div class="bxh-av">${icon(r.avatar)}<span class="bxh-med">${rank}</span></div>
        <div class="bxh-nm" title="${esc(r.full_name)}">${esc(r.full_name)}${isMe ? '<i class="bxh-me">BẠN</i>' : ""}</div>
        <div class="bxh-sub">@${esc(r.username)} · ${esc(r.class)}</div>
        <div class="bxh-sc">🏆 ${fmtScore(r)}</div>
      </div>`;
    };

    const draw = () => {
      const dayRows = rows.filter(r => r.day === curDay).sort((a, b) => a.rk - b.rk);
      $("dlgSay").textContent = `Vinh danh Top 3 cao thủ Toán ${grade} · ${fmtDayShort(curDay)}`;
      const tabs = days.map(d =>
        `<button type="button" class="bxh-tab${d === curDay ? " on" : ""}" data-bxh-day="${d}"><span>${fmtDayShort(d)}</span></button>`
      ).join("");
      const r1 = dayRows.find(x => x.rk === 1);
      const r2 = dayRows.find(x => x.rk === 2);
      const r3 = dayRows.find(x => x.rk === 3);
      $("dlgList").innerHTML =
        `<div class="bxh-tabs" role="tablist">${tabs}</div>`
        + `<div class="bxh-podium">${podCard(r2, 2)}${podCard(r1, 1)}${podCard(r3, 3)}</div>`;
    };
    draw();
    $("dlgList").onclick = ev => {
      const b = ev.target.closest("[data-bxh-day]");
      if (!b) return;
      curDay = b.dataset.bxhDay;
      draw();
    };
  }

  async function talk(grade) {
    if (dlgOpen || !me) return;
    dlgOpen = true; busyClass();
    document.exitPointerLock?.();
    endJoy();
    const box = $("dlg").querySelector(".dlgbox");
    box?.classList.remove("rpg-bxh", "rpg-badges", "rpg-shop", "rpg-quests", "rpg-skills");
    box?.classList.add("rpg-exams");
    questPing("visit");
    const first = me.full_name.split(" ").pop();
    const setHero = (pillTxt = "Đang tải…") => {
      $("dlgTitle").innerHTML = `<div class="exm-hero"><div class="exm-hero-in"><span class="exm-ribbon">📘 DANH SÁCH ĐỀ · TOÁN ${grade}</span><span class="shop-wallet-pill">${pillTxt}</span></div></div>`;
    };
    setHero("⏳ Đang tải danh sách đề…");
    $("dlgSay").textContent = "Để thầy xem danh sách đề…";
    $("dlgList").innerHTML = "";
    $("dlgList").onclick = null;
    $("dlg").hidden = false; $("hint").hidden = true;
    $("dlgClose").focus();
    try { await loadToday(); } catch (e) { setHero("⚠️ Lỗi kết nối"); $("dlgSay").textContent = "Thầy chưa lấy được danh sách đề. Em kiểm tra mạng rồi thử lại nhé."; return; }
    const list = today.filter(e => e.grade === grade);
    const doneCnt = list.filter(e => done.has(e.id)).length;
    const left = list.length - doneCnt;
    setHero(!list.length ? "📭 Chưa có đề mở" : left ? `📝 Còn <b>${left}</b>/${list.length} đề chưa làm` : `🎉 Đã hoàn thành <b>${doneCnt}/${list.length}</b> đề!`);
    let say = !list.length ? `Chào ${first}! Hiện thầy chưa mở đề nào cho khối ${grade}. Em quay lại sau nhé.`
      : left ? `Chào ${first}! Khối ${grade} hiện có ${list.length} đề đang mở (mỗi tài khoản chỉ nộp 1 lần/đề). Chọn ngày và bấm Làm bài nhé.`
      : `Chào ${first}! Em đã nộp hết ${list.length} đề đang mở của khối ${grade} rồi. Giỏi lắm!`;
    if (left && me.grade !== grade) say += ` (Em đang học khối ${me.grade}, nhớ chọn đúng đề của mình.)`;
    $("dlgSay").textContent = say;
    const fmtLeft = sec => {
      const s = Math.max(0, Math.ceil(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      const p = n => String(n).padStart(2, "0");
      return h ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
    };
    const examItem = e => {
      const sub = done.get(e.id);
      const uploaded = fmtUploaded(e.created_at);
      const hasObj = (e.n_mc + e.n_tf + e.n_sa) > 0;
      const qChip = hasObj
        ? `📋 ${e.n_mc}+${e.n_tf}+${e.n_sa} câu${e.has_essay ? " + Tự luận" : ""}`
        : "✏️ Tự luận (ảnh/file)";
      const durChip = e.duration_minutes > 0 ? `⏱ ${e.duration_minutes} phút` : "⏱ Tự do";
      const hasNote = !!(sub && sub.teacher_note && sub.teacher_note.trim());
      const hasGradedImg = !!(sub && Array.isArray(sub.teacher_attachments) && sub.teacher_attachments.length);
      const fbLine = hasNote || hasGradedImg
        ? `<div class="exm-fb">${hasNote && hasGradedImg ? "💬 Có nhận xét & ảnh chấm của thầy/cô" : hasNote ? "💬 Có nhận xét của thầy/cô" : "✏️ Có ảnh bài đã chấm của thầy/cô"}</div>`
        : "";
      const spent = !sub ? (inProg.get(e.id) || 0) : 0;
      const progLine = spent > 0
        ? `<div class="exm-prog">⏸ Đang tạm dừng${e.duration_minutes > 0 ? ` · còn <b>${fmtLeft(Math.max(0, e.duration_minutes * 60 - spent))}</b>` : ` · đã làm ${fmtLeft(spent)}`}</div>`
        : "";
      const is10 = sub && Number(sub.score) >= 10;
      const ic = is10 ? "👑" : sub ? "✅" : spent > 0 ? "⏸️" : "📝";
      const tone = is10 ? "gold" : sub ? "emerald" : spent > 0 ? "amber" : "sky";
      const stCls = sub ? "claimed" : "ready";
      const actBtn = sub
        ? `<div class="exm-acts"><span class="qst-st claimed" title="Đã nộp lúc ${esc(fmtUploaded(sub.submitted_at))}">✓ ${sub.score != null ? `${fmt(sub.score)}đ` : "Đã nộp"}</span><a class="exm-rev" href="${base}lam-bai/?exam=${e.id}">👁 Xem lại</a></div>`
        : `<a class="exm-go" href="${base}lam-bai/?exam=${e.id}">${spent > 0 ? "▶ Tiếp tục" : "▶ Làm bài"}</a>`;
      return `<div class="qst-card exm-card tone-${tone} ${stCls}">
        <div class="qst-ic"><span>${ic}</span></div>
        <div class="qst-body">
          <b class="qst-name">${esc(e.title)}</b>
          <div class="exm-chips"><span>${qChip}</span><span>${durChip}</span><span>🕒 ${uploaded}</span></div>
          ${progLine}${fbLine}
        </div>
        <div class="qst-act">${actBtn}</div>
      </div>`;
    };
    const dayKey = iso => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }) : "");
    const examDay = e => (e?.exam_date && /^\d{4}-\d{2}-\d{2}$/.test(e.exam_date) ? e.exam_date : dayKey(e?.created_at));
    const thisYear = dayKey(new Date().toISOString()).slice(0, 4);
    const dayLabel = k => { if (!k) return "Không rõ ngày"; const [y, m, d] = k.split("-"); return `Ngày ${d}/${m}` + (y !== thisYear ? `/${y}` : ""); };
    const days = [...new Set(list.map(examDay))].sort((a, b) => b.localeCompare(a));
    let openDay = days[0] ?? null;
    const draw = () => {
      if (!days.length) {
        $("dlgList").innerHTML = `<div class="bxh-empty"><b>Chưa có đề nào đang mở</b><span>Khi thầy/cô đăng đề mới cho khối ${grade}, đề sẽ hiện ngay tại đây.</span></div>`;
        return;
      }
      const tabs = days.map(k => {
        const n = list.filter(e => examDay(e) === k && !done.has(e.id)).length;
        return `<button type="button" role="tab" data-day="${k}" aria-selected="${k === openDay}">${dayLabel(k)}${n ? `<i class="qst-rdot" title="${n} đề chưa làm">${n}</i>` : ""}</button>`;
      }).join("");
      const items = openDay === null ? "" : list.filter(e => examDay(e) === openDay).map(examItem).join("");
      $("dlgList").innerHTML = `<div class="shop-tabs exm-tabs" role="tablist">${tabs}</div><div class="qst-list exm-list">${items}</div>`;
    };
    draw();
    $("dlgList").onclick = ev => {
      const b = ev.target.closest("[data-day]");
      if (!b) return;
      const k = b.dataset.day;
      openDay = k;
      draw();
      $("dlgList").querySelector(`[data-day="${k}"]`)?.focus();
    };
    $("dlgList").querySelector("[data-day]")?.focus();
  }

  // Nhiệm vụ (2 tab nhỏ: Nhiệm vụ ngày & Nhiệm vụ tuần): hộp thoại phong cách RPG (nhận thưởng xu ngay tại đây)
  async function openQuests() {
    if (dlgOpen || !me) return;
    dlgOpen = true; busyClass();
    document.exitPointerLock?.();
    endJoy();
    const box = $("dlg").querySelector(".dlgbox");
    box?.classList.remove("rpg-bxh", "rpg-badges", "rpg-shop", "rpg-skills", "rpg-exams");
    box?.classList.add("rpg-quests");
    const renderHero = () => {
      const coinUrl = window.CoinArt?.url() || "";
      $("dlgTitle").innerHTML = `<div class="qst-hero"><div class="qst-hero-in"><span class="qst-ribbon">📜 NHIỆM VỤ LÀNG TOÁN</span><span class="shop-wallet-pill" title="Xu hiện có">${coinUrl ? `<img class="coin coin-spin" src="${coinUrl}" alt="" width="20" height="20">` : ""}<b>${Number(wallet.coins || 0).toLocaleString("vi-VN")}</b><small>xu</small></span></div></div>`;
    };
    renderHero();
    $("dlgSay").textContent = "Đang tải nhiệm vụ ngày & tuần…";
    $("dlgList").innerHTML = "";
    $("dlgList").onclick = null;
    $("dlg").hidden = false; $("hint").hidden = true;
    $("dlgClose").focus();
    await Promise.all([loadWallet().catch(() => {}), loadQuests().catch(() => {})]);
    if (!allQuests().length) { $("dlgSay").textContent = "Chưa tải được nhiệm vụ, em thử lại sau nhé."; return; }
    if (readyCount(dailyQuests) > 0) questTab = "daily";
    else if (readyCount(weeklyQuests) > 0) questTab = "weekly";
    const draw = (justClaimed = "") => {
      renderHero();
      $("dlgSay").textContent = questTab === "daily"
        ? "5 nhiệm vụ nhanh mỗi ngày — làm mới lúc 00:00 hàng ngày!"
        : "10 nhiệm vụ học tập & giải trí mỗi tuần — làm mới vào mỗi thứ Hai!";
      $("dlgList").innerHTML = questBlock(questTab, justClaimed);
    };
    draw();
    $("dlgList").onclick = async ev => {
      const tb = ev.target.closest("[data-qtab]");
      if (tb) {
        questTab = tb.dataset.qtab;
        draw();
        return;
      }
      const b = ev.target.closest("[data-claim]");
      if (!b) return;
      const qid = b.dataset.claim;
      b.disabled = true;
      const { data, error } = await sb.rpc("quest_claim", { p_quest: qid });
      if (error) { b.disabled = false; $("dlgSay").textContent = error.message; return; }
      const gain = data.coins - wallet.coins;
      setWallet(data);
      await loadQuests().catch(() => {});
      draw(qid);
      toast(`🎉 Nhận được +${gain} xu! Em đang có ${Number(wallet.coins).toLocaleString("vi-VN")} xu.`, 3500);
    };
    ($("dlgList").querySelector("[data-claim]") || $("dlgClose")).focus();
  }

  // Đổi nhân vật: hộp thoại dùng chung với NPC; chỉ cột avatar của chính mình được sửa (RLS + quyền cột)
  function pickAvatar() {
    if (dlgOpen || !me) return;
    if (window.Combat?.inDuel?.()) {
      toast("⚔️ Đang trong trận thách đấu, không thể đổi nhân vật!", 2600);
      return;
    }
    dlgOpen = true; busyClass();
    document.exitPointerLock?.();
    endJoy();
    $("dlgTitle").textContent = "Chọn nhân vật";
    $("dlgSay").textContent = trialOn() && !isVip() ? `Đang dùng thử mọi nhân vật đến ${fmtEnd(trialEnd)}. Hết giờ nhân vật sẽ về như cũ.` : "Em muốn đi trong làng với hình dạng nào?";
    $("dlgList").innerHTML = `<div class="avpick">${Object.entries(AVATARS).filter(([k]) => canUse(k)).map(([k, a]) => `<button class="av${avLock(k, prog.level)} data-av="${k}" aria-pressed="${me.avatar === k}"${avLv(k) > prog.level && me.avatar !== k ? " disabled" : ""}>${avTag(k, a, prog.level)}</button>`).join("")}</div>`;
    $("dlg").hidden = false; $("hint").hidden = true;
    $("dlgList").querySelectorAll("[data-av]").forEach(b => (b.onclick = async () => {
      if (window.Combat?.inDuel?.()) {
        toast("⚔️ Đang trong trận thách đấu, không thể đổi nhân vật!", 2600);
        closeDlg();
        return;
      }
      const avatar = b.dataset.av;
      if (avatar !== me.avatar) {
        const { error } = await sb.from("profiles").update({ avatar }).eq("user_id", me.user_id);
        if (error) {
          if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { $("dlgSay").textContent = "Chưa đổi được, em kiểm tra mạng rồi thử lại nhé."; return; }
          toast("Đang xem thử cục bộ (chưa chạy SQL trên Supabase).", 4000);
        }
        me.avatar = avatar;
        $("avBtn").innerHTML = icon(avatar);
        window.Online?.setMeta({ av: avatar });
      }
      closeDlg();
    }));
    $("dlgList").querySelector('[aria-pressed="true"]')?.focus();
  }

  function closeDlg() {
    dlgOpen = false; busyClass();
    $("dlg").querySelector(".dlgbox")?.classList.remove("rpg-bxh", "rpg-badges", "rpg-shop", "rpg-quests", "rpg-skills", "rpg-exams", "rpg-stats", "rpg-friends");
    $("dlg").hidden = true; $("hint").hidden = !near;
    document.activeElement?.blur?.();
  }

  function setNear(n) {
    if (n === near) return;
    near = n;
    $("fBtn").disabled = !near;
    $("hint").hidden = !near || dlgOpen || !me;
    if (near) $("hint").innerHTML = `${isTouch ? "Chạm nút" : "Nhấn"} <kbd>F</kbd> để ${near.board ? "xem" : "nói chuyện với"} <b>${esc(near.name)}</b>`;
  }

  let toastTimer = 0;
  function toast(msg, ms = 6000) {
    $("toast").textContent = msg; $("toast").hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").hidden = true), ms);
  }

  // ===== cần điều khiển đa chạm (độc lập từng ngón tay: vừa kéo joystick vừa bấm nút skill cùng lúc mượt trên cả Android Samsung/Chrome lẫn iOS Safari!) =====
  let jid = null, jTouchId = null;
  function updateJoyXY(clientX, clientY) {
    const r = $("stick").getBoundingClientRect(), R = r.width / 2;
    if (!R) return;
    let dx = clientX - r.left - R, dy = clientY - r.top - R;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R;
    $("knob").style.transform = `translate(${dx}px,${dy}px)`;
    const sb = $("shiftBtn");
    if (sb) {
      const mv = Math.hypot(joy.x, joy.y) > 0.15;
      sb.hidden = !mv;
      if (!mv && joy.run) { joy.run = false; sb.classList.remove("on"); sb.setAttribute("aria-pressed", "false"); }
    }
  }
  function endJoy(e) {
    if (e && e.pointerId !== undefined && e.pointerId !== jid) return;
    jid = null; jTouchId = null; joy.x = joy.y = 0; joy.run = false; $("knob").style.transform = "";
    const sb = $("shiftBtn");
    if (sb) { sb.hidden = true; sb.classList.remove("on"); sb.setAttribute("aria-pressed", "false"); }
  }

  // ===== Toàn màn hình (PC / Android Fullscreen API + chế độ gọn & hướng dẫn Thêm vào MH chính cho iPhone Safari) =====
  let iosFsTipped = false;
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains("immersive"));
  }
  function syncFsBtn() {
    const b = $("fsBtn");
    if (!b) return;
    const on = isFullscreen();
    b.classList.toggle("on", on);
    b.textContent = on ? "⤡" : "⛶";
    b.title = on ? "Thoát toàn màn hình" : "Toàn màn hình";
    b.setAttribute("aria-pressed", String(on));
  }
  async function toggleFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    const inNative = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (inNative && exit) {
      try { await exit.call(document); } catch (_) {}
      document.body.classList.remove("immersive");
      syncFsBtn();
      return;
    }
    if (req) {
      try {
        await req.call(el);
        syncFsBtn();
        return;
      } catch (_) {}
    }
    // iPhone Safari không hỗ trợ requestFullscreen -> bật chế độ gọn + hướng dẫn 1 lần Thêm vào Màn hình chính
    const next = !document.body.classList.contains("immersive");
    document.body.classList.toggle("immersive", next);
    if (next) {
      try { window.scrollTo(0, 1); } catch (_) {}
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
      if (isIOS && !standalone && !iosFsTipped) {
        iosFsTipped = true;
        toast("📱 Trên iPhone: bấm nút Chia sẻ (↑) → Thêm vào MH chính để chơi toàn màn hình 100% không thanh Safari!", 6500);
      }
    }
    syncFsBtn();
  }

  function wire() {
    const stick = $("stick");
    const hm = $("hudMenu"), hmt = $("hudMenuToggle");
    const setHudMenu = open => {
      if (!hm || !hmt) return;
      hm.classList.toggle("open", open);
      hmt.classList.toggle("open", open);
      hmt.setAttribute("aria-expanded", String(open));
    };
    hmt?.addEventListener("click", e => { e.stopPropagation(); setHudMenu(!hm.classList.contains("open")); });
    hm?.addEventListener("click", e => { if (isTouch && e.target.closest("button")) setHudMenu(false); });
    document.addEventListener("pointerdown", e => {
      if (isTouch && hm?.classList.contains("open") && !e.target.closest("#hudMenu,#hudMenuToggle")) setHudMenu(false);
    });

    // Joystick đa chạm thật: dùng touchstart/touchmove theo touch.identifier (không setPointerCapture chặn ngón thứ 2 trên Android!)
    stick.addEventListener("touchstart", e => {
      if (jTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      if (hm?.classList.contains("open")) setHudMenu(false);
      jTouchId = t.identifier;
      updateJoyXY(t.clientX, t.clientY);
    }, { passive: false });
    addEventListener("touchmove", e => {
      if (jTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === jTouchId) {
          e.preventDefault();
          updateJoyXY(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });
    const endStickTouch = e => {
      if (jTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === jTouchId) { endJoy(); break; }
      }
    };
    addEventListener("touchend", endStickTouch, { passive: true });
    addEventListener("touchcancel", endStickTouch, { passive: true });
    // Dự phòng cho chuột / bút cảm ứng trên thiết bị không dùng TouchEvent
    stick.addEventListener("pointerdown", e => {
      if (e.pointerType === "touch") return;
      if (hm?.classList.contains("open")) setHudMenu(false);
      jid = e.pointerId; stick.setPointerCapture(jid); updateJoyXY(e.clientX, e.clientY);
    });
    stick.addEventListener("pointermove", e => e.pointerId === jid && updateJoyXY(e.clientX, e.clientY));
    stick.addEventListener("pointerup", endJoy);
    stick.addEventListener("pointercancel", endJoy);

    // Chống lỗi khó chịu trên iOS Safari: lỡ chạm đúp/chụm ngón phóng to màn hình mất HUD & đè giữ chọn chữ copy!
    let lastTouchEndAt = 0;
    document.addEventListener("gesturestart", e => { if (document.body.classList.contains("lobby")) e.preventDefault(); }, { passive: false });
    document.addEventListener("gesturechange", e => { if (document.body.classList.contains("lobby")) e.preventDefault(); }, { passive: false });
    document.addEventListener("gestureend", e => { if (document.body.classList.contains("lobby")) e.preventDefault(); }, { passive: false });
    document.addEventListener("touchmove", e => {
      if (!document.body.classList.contains("lobby")) return;
      if (e.touches.length > 1 && !e.target.closest?.("#dlg,#auth")) e.preventDefault();
    }, { passive: false });
    document.addEventListener("touchend", e => {
      if (!document.body.classList.contains("lobby")) return;
      if (e.target.closest?.("input,textarea,select,a,label,#dlg,#auth,#chat")) return;
      const nowT = performance.now();
      if (nowT - lastTouchEndAt < 500) e.preventDefault();
      lastTouchEndAt = nowT;
    }, { passive: false });
    document.addEventListener("dblclick", e => {
      if (!document.body.classList.contains("lobby")) return;
      if (!e.target.closest?.("input,textarea,select,#dlg,#auth,#chat")) e.preventDefault();
    }, { passive: false });
    document.addEventListener("focusout", e => {
      if (!document.body.classList.contains("lobby")) return;
      if (e.target?.matches?.("input,textarea,select")) {
        setTimeout(() => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); }, 80);
      }
    });
    document.addEventListener("contextmenu", e => {
      if (document.body.classList.contains("lobby") && !e.target.closest?.("input,textarea")) e.preventDefault();
    });

    const shiftBtn = $("shiftBtn");
    shiftBtn.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      joy.run = !joy.run;
      shiftBtn.classList.toggle("on", joy.run);
      shiftBtn.setAttribute("aria-pressed", String(joy.run));
    });
    $("fBtn").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (near) act(near); });
    $("fsBtn")?.addEventListener("click", () => toggleFullscreen());
    document.addEventListener("fullscreenchange", syncFsBtn);
    document.addEventListener("webkitfullscreenchange", syncFsBtn);

    addEventListener("keydown", e => {
      if (dlgOpen) { if (e.code === "Escape") closeDlg(); return; }
      if (!me || e.target.closest?.("input,select,textarea,[contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
      const isF = e.code === "KeyF" || (e.code !== "" && e.keyCode === 70) || (e.key?.length === 1 && e.key.normalize("NFD").includes("\u0300"));
      if (isF && near) { e.preventDefault(); act(near); }
    });
    $("dlgClose").onclick = closeDlg;
    $("dlg").onclick = e => { if (e.target === $("dlg")) closeDlg(); }; // khối {} để không trả về false (false sẽ chặn link "Làm bài")
    $("myExams").onclick = () => talk(me.grade);
    $("avBtn").onclick = pickAvatar;
    $("skillBtn").onclick = openSkills;
    $("questBtn").onclick = openQuests;
    $("badgeBtn").onclick = openBadges;
    $("shopBtn").onclick = () => window.Shop?.open();
    $("logout").onclick = async () => { await sb.auth.signOut(); showAuth(); };

    document.querySelectorAll("[data-tab]").forEach(b => (b.onclick = () => {
      document.querySelectorAll("[data-tab]").forEach(x => { x.setAttribute("aria-selected", x === b); $(x.dataset.tab).hidden = x !== b; });
      err("");
    }));
    $("rClass").oninput = () => { const m = /^(10|11|12)/.exec($("rClass").value.trim()); if (m) $("rGrade").value = m[1]; };

    $("loginForm").onsubmit = async ev => {
      ev.preventDefault();
      const u = $("lUser").value.trim();
      const { data, error } = await sb.auth.signInWithPassword({ email: u.includes("@") ? u : u.toLowerCase() + "@hs.local", password: $("lPw").value });
      if (error) return err("Sai tên đăng nhập hoặc mật khẩu.");
      enter(data.user);
    };

    $("regForm").onsubmit = async ev => {
      ev.preventDefault();
      const btn = $("regForm").querySelector("button");
      const body = { username: $("rUser").value.trim().toLowerCase(), password: $("rPw").value, full_name: $("rName").value, class: $("rClass").value, grade: +$("rGrade").value, avatar: $("regForm").querySelector("[name=rAvatar]:checked")?.value };
      btn.disabled = true; err("");
      try {
        const r = await fetch(CFG.url + "/functions/v1/dang-ky", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Đăng ký chưa được, em thử lại sau.");
        const { data, error } = await sb.auth.signInWithPassword({ email: body.username + "@hs.local", password: body.password });
        if (error) throw new Error("Đã tạo tài khoản nhưng chưa vào được, em thử đăng nhập lại.");
        enter(data.user);
      } catch (e) { err(e.message); } finally { btn.disabled = false; }
    };

    // Quay lại bằng nút Back của trình duyệt: tải lại dấu ! / ✓ vì có thể vừa nộp bài
    addEventListener("pageshow", e => e.persisted && me && (loadToday().catch(() => {}), loadProgress().catch(() => {})));
  }

  return {
    start(opts = {}) {
      base = opts.base || "";
      sb = supabase.createClient(CFG.url, CFG.key);
      document.body.insertAdjacentHTML("beforeend", html());
      wire();
      busyClass();
      sb.auth.getSession().then(({ data }) => (data.session ? enter(data.session.user) : showAuth()));
    },
    get me() { return me; },
    get progress() { return prog; },
    get stats() { return stats; },
    get wallet() { return wallet; },
    async questFish() {   // vừa câu được một con cá: máy chủ đếm (nghỉ ít nhất 8 giây giữa hai con), xong nhiệm vụ thì báo
      if (!me) return;
      const was = weeklyQuests.find(q => q.id === "ca"), wasDone = was && was.have >= was.need;
      await sb.rpc("quest_fish");   // trả {error} chứ không ném lỗi
      await loadQuests().catch(() => {});
      const now = weeklyQuests.find(q => q.id === "ca");
      if (!wasDone && now && !now.locked && now.have >= now.need) setTimeout(() => toast(`Nhiệm vụ "Câu 3 con cá" xong rồi! Bấm nút Nhiệm vụ để nhận xu.`, 4500), 4200);
    },
    questPing,
    setWallet,
    get sb() { return sb; },
    // hộp thoại dùng chung cho các tính năng khác (vườn...): title, lời nói, html danh sách, wire(listEl) gắn sự kiện
    showDialog(title, say, html, wire) {
      if (!me) return;
      dlgOpen = true; busyClass();
      $("dlg").querySelector(".dlgbox")?.classList.remove("rpg-bxh", "rpg-badges", "rpg-shop", "rpg-quests", "rpg-skills", "rpg-exams", "rpg-stats", "rpg-friends");
      document.exitPointerLock?.(); endJoy();
      $("dlgTitle").textContent = title; $("dlgSay").textContent = say; $("dlgList").innerHTML = html;
      $("dlg").hidden = false; $("hint").hidden = true;
      wire?.($("dlgList"), t => ($("dlgSay").textContent = t));
      const bx = $("dlg").querySelector(".dlgbox");
      if (bx) bx.scrollTop = 0;
      $("dlgClose").focus({ preventScroll: true });
    },
    closeDialog: () => closeDlg(),
    setProgress(p) { prog = p; showProgress(); },
    can: skill => isVip() || prog.skills.includes(skill),   // tài khoản quản trị (admin) có mọi kỹ năng
    busy: () => !me || dlgOpen,
    joy, isTouch, setNear, talk, toast,
    mark(grade) {
      if (!me) return null;
      const list = today.filter(e => e.grade === grade);
      return !list.length ? null : list.some(e => !done.has(e.id)) ? "todo" : "done";
    },
  };
})();
