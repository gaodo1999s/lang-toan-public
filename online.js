// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Làng online: thấy các bạn đang ở trong làng đi lại + khung chat. Dùng Supabase Realtime (kênh riêng "lang-toan").
//   Online.start(sb, me)   me = hồ sơ học sinh; gọi lúc đăng nhập      Online.stop()   lúc đăng xuất
//   Online.tick(P, ms)     game gọi mỗi khung hình: gửi vị trí khi đổi hướng đi / dừng (không gửi mỗi khung hình)
//   Online.update(dt, free) cho các bạn khác tiếp tục đi theo hướng đã báo, cùng luật va chạm với người chơi
//   Online.others          Map uid -> { name, av, x, y, rx, ry, vx, vy, run, dir, step, say, until }  (rx, ry là chỗ vẽ)
// Giới hạn gói Free: 100 tin/giây cả dự án, nên chỉ gửi khi đổi hướng (+ nhắc lại mỗi 2 giây khi đang đi).
window.Online = (() => {
  const SAY_GAP = 2000, SAY_MAX = 100, SAY_SHOW = 6000, MOVE_GAP = 200, BEAT = 2000, WALK = 85, RUN = 125;
  const others = new Map(), mine = { say: "", until: 0 };
  let meta = null, jumpFlag = false, sb, me, ch, ex = null, ready = false, lastSig = null, lastSend = 0, helloAt = 0, lastSay = 0, ui = null;
  let retryTimer = 0, retryMs = 2500, connecting = false, soloMode = false, listenersBound = false;
  const lastP10 = new Map(), p10Queue = [];
  let p10Showing = false, p10El = null;
  const lastDau = {}, lastPvp = {};
  const dauListeners = [], pvpListeners = [];
  const now = () => performance.now();
  const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
  const cleanAc = a => { const o = {}; if (a && typeof a === "object") for (const k of ["hat", "glasses", "cape", "armor", "weapon"]) if (typeof a[k] === "string" && /^[a-z-]{1,18}$/.test(a[k])) o[k] = a[k]; return o; };   // đồ bạn đang đeo (chỉ nhận mã ngắn)
  const clean = s => String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, SAY_MAX);

  // ===== khung chat =====
  function buildUI() {
    if (ui) return ui;
    document.body.insertAdjacentHTML("beforeend", `
<button id="chatBtn" class="btn" aria-label="Mở chat" hidden>Chat</button>
<section id="chat" hidden aria-label="Chat của làng">
  <div id="chatHead"><b>Chat</b> <span id="chatCnt"></span></div>
  <div id="chatLog" role="log" aria-live="polite"></div>
  <form id="chatForm" autocomplete="off"><input id="chatIn" maxlength="${SAY_MAX}" placeholder="Nhắn cho cả làng (nhấn Enter)" aria-label="Tin nhắn"><button class="btn go">Gửi</button></form>
  <p id="chatErr" role="alert"></p>
</section>`);
    const $ = i => document.getElementById(i);
    ui = { box: $("chat"), btn: $("chatBtn"), log: $("chatLog"), form: $("chatForm"), input: $("chatIn"), err: $("chatErr"), cnt: $("chatCnt") };
    ui.btn.onclick = () => { ui.box.classList.toggle("open"); if (ui.box.classList.contains("open")) ui.input.focus(); };
    ui.form.onsubmit = e => {
      e.preventDefault();
      const msg = say(ui.input.value);
      ui.err.textContent = msg;
      if (!msg) { ui.input.value = ""; ui.input.blur(); }   // gửi xong trả phím W A S D về cho game
    };
    ui.input.addEventListener("keydown", e => { if (e.code === "Escape") ui.input.blur(); e.stopPropagation(); });
    addEventListener("keydown", e => {
      if (e.code === "Enter" && ready && !Lobby.busy() && !e.target.closest?.("input,select,textarea,button,a")) { e.preventDefault(); ui.box.classList.add("open"); ui.input.focus(); }
    });
    return ui;
  }
  function addLine(name, text, self, gold = false) {
    const u = buildUI(), row = document.createElement("div"), b = document.createElement("b");
    row.className = "cl" + (self ? " me" : "") + (gold ? " p10-chat" : "");
    b.textContent = name + ": "; row.append(b, document.createTextNode(text));
    u.log.append(row);
    while (u.log.children.length > 30) u.log.firstChild.remove();
    u.log.scrollTop = u.log.scrollHeight;
    if (!gold) setTimeout(() => row.classList.add("old"), 15000);   // dòng cũ mờ đi khi không đang gõ
  }

  // ===== Thông báo toàn làng khi có học sinh đạt 10/10 (+8 Level) =====
  function playFanfare() {
    try {
      const ctx = window.LT_AUDIO?.ctx?.();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.03;
      const notes = [[523.25, 0, 0.14], [659.25, 0.1, 0.14], [783.99, 0.2, 0.16], [1046.5, 0.32, 0.38], [1318.5, 0.44, 0.42]];
      for (const [freq, dt, dur] of notes) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(freq, t0 + dt);
        g.gain.setValueAtTime(0.001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.11, t0 + dt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + dt + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0 + dt); o.stop(t0 + dt + dur + 0.02);
      }
    } catch (_) {}
  }
  function showNextP10() {
    if (p10Showing || !p10Queue.length) return;
    p10Showing = true;
    const item = p10Queue.shift();
    if (!p10El) {
      p10El = document.createElement("div");
      p10El.id = "p10Banner";
      p10El.className = "p10-banner";
      p10El.setAttribute("role", "status");
      p10El.setAttribute("aria-live", "assertive");
      document.body.append(p10El);
    }
    p10El.innerHTML = `<div class="p10-in">
      <div class="p10-emblem"><span>👑</span><i class="p10-burst"></i></div>
      <div class="p10-copy">
        <div class="p10-eyebrow">✨ VINH DANH TOÀN LÀNG · ĐIỂM 10 TUYỆT ĐỐI ✨</div>
        <div class="p10-main"><b class="p10-who"></b><span class="p10-cls"></span> vừa đạt <em class="p10-ten">10/10</em> đề <span class="p10-ex"></span>!</div>
      </div>
      <div class="p10-badge"><b>+${item.gain} LV</b><small>Cấp ${item.lv}</small></div>
    </div>`;
    p10El.querySelector(".p10-who").textContent = item.name;
    p10El.querySelector(".p10-cls").textContent = item.cls ? ` (${item.cls})` : "";
    p10El.querySelector(".p10-ex").textContent = item.exam;
    p10El.classList.remove("out");
    void p10El.offsetWidth;
    p10El.classList.add("show");
    playFanfare();
    setTimeout(() => {
      p10El?.classList.remove("show");
      p10El?.classList.add("out");
      setTimeout(() => { p10Showing = false; showNextP10(); }, 460);
    }, 9000);
  }
  function onPerfect10(p) {
    if (!p || typeof p.name !== "string") return;
    const uid = typeof p.u === "string" ? p.u : p.name;
    if (now() - (lastP10.get(uid) || 0) < 10000) return;
    lastP10.set(uid, now());
    const name = clean(p.name).slice(0, 48);
    const cls = clean(p.cls || "").slice(0, 16);
    const exam = clean(p.exam || "Đề kiểm tra").slice(0, 60);
    const gain = Math.max(1, Math.min(20, Number(p.gain) || 8));
    const lv = Math.max(1, Math.min(999, Number(p.lv) || (1 + gain)));
    if (!name) return;
    p10Queue.push({ name, cls, exam, gain, lv });
    addLine("🏆 TOÀN LÀNG", `${name}${cls ? ` (${cls})` : ""} vừa đạt 10/10 đề "${exam}" — nhận +${gain} Level (Cấp ${lv})!`, false, true);
    showNextP10();
  }
  const count = (statusText = "") => {
    if (!ui) return;
    ui.cnt.textContent = ready ? `· ${others.size + 1} đang online` : (statusText || "· đang kết nối…");
  };

  // ===== gửi / nhận chat =====
  function say(raw) {
    const t = clean(raw);
    if (!t) return "";
    if (!ready) {
      if (me && !soloMode && !connecting) scheduleReconnect(200);
      return "Đang kết nối lại chat làng, chờ 1–2 giây nhé…";
    }
    if (now() - lastSay < SAY_GAP) return "Chậm một chút nhé, 2 giây mới nhắn được một tin.";
    if (BadWords(t)) return "Tin nhắn có từ không phù hợp nên chưa gửi. Em nhắn lại nhé.";
    lastSay = now();
    ch.send({ type: "broadcast", event: "say", payload: { u: me.user_id, t } });
    mine.say = t; mine.until = now() + SAY_SHOW;
    addLine(me.full_name, t, true);
    window.Lobby?.questPing?.("chat");
    return "";
  }
  function onDauMsg(p) {
    if (!p || typeof p.u !== "string" || !["rev", "wave", "fly", "land", "park"].includes(p.k)) return;
    const fromO = others.get(p.u);
    if (!fromO?.has || now() - ((fromO.lastDau && fromO.lastDau[p.k]) || 0) < 220) return;
    const x = num(p.x, 0, 4000), y = num(p.y, 0, 4000);
    const lf = num(p.lf, 0, 200) ?? 0;
    const d = [0, 1, 2, 3].includes(p.d) ? p.d : 2;
    if (x === null || y === null) return;
    (fromO.lastDau ||= {})[p.k] = now();
    for (const fn of dauListeners) fn({ from: p.u, k: p.k, x, y, lf, d });
  }
  const PVP_KINDS = ["ask", "no", "start", "atk", "hit", "hp", "heal", "end", "freq", "facc"];
  function onPvpMsg(p) {
    if (!p || typeof p.u !== "string" || !PVP_KINDS.includes(p.k)) return;
    const fromO = others.get(p.u);
    if (!fromO?.name) return;
    const minGap = p.k === "hit" || p.k === "hp" ? 45 : 140;
    const prevT = (fromO.lastPvp && fromO.lastPvp[p.k]) || 0;
    if (now() - prevT < minGap) return;
    (fromO.lastPvp ||= {})[p.k] = now();
    const ev = { from: p.u, k: p.k };
    for (const key of ["to", "id", "a", "b", "win", "lose", "reason", "kind", "sk", "wp", "r"]) {
      if (typeof p[key] === "string" && p[key].length <= 64) ev[key] = clean(p[key]);
    }
    for (const key of ["ar", "x", "y", "d", "dmg", "hp", "maxHp", "ki", "maxKi", "hpGain", "kiGain", "tru"]) {
      const v = num(p[key], -50, 99999);
      if (v !== null) ev[key] = v;
    }
    if (p.k === "start") {
      // Nếu bạn này vừa được dịch chuyển vào sân đấu thì cho đồng bộ ngay tọa độ tiếp theo không bị giật
      const oa = others.get(ev.a), ob = others.get(ev.b);
      if (oa) oa.snapNext = true;
      if (ob) ob.snapNext = true;
    }
    for (const fn of pvpListeners) fn(ev);
  }
  function onSay(p) {
    const o = others.get(p?.u), t = clean(p?.t);
    // người gửi phải đang trong làng; nhận cũng lọc từ tục một lần nữa phòng máy gửi bị sửa; mỗi người tối đa 1 tin/giây
    if (!o?.name || !t || BadWords(t) || now() - (o.lastSay || 0) < 1000) return;
    o.lastSay = now(); o.say = t; o.until = now() + SAY_SHOW;
    addLine(o.name, t, false);
  }

  // ===== vị trí =====
  function entry(u) {
    let o = others.get(u);
    if (!o) others.set(u, (o = { name: null, av: null, has: false, x: 0, y: 0, rx: 0, ry: 0, vx: 0, vy: 0, run: 0, dir: 0, step: 0, say: "", until: 0 }));
    return o;
  }
  const VSPEED = { t: 0.88, bike: 1.25, vf: 1.45, moto: 1.75, lambo: 2.15, dau: 1.55 };
  // dữ liệu thêm (câu cá, máy cày, 4 xe, Xe Dâu Tây + ghế phụ, nâng nhà): chỉ nhận số và vài từ khóa đã biết
  function cleanEx(e) {
    if (!e || typeof e !== "object") return null;
    const o = {};
    for (const k of ["bx", "by", "ph", "fi", "h", "up", "d", "st", "ax", "ay", "lf", "hi"]) { const v = num(e[k], -4000, 4000); if (v !== null) o[k] = v; }
    if (["t", "f", "l", "bike", "vf", "moto", "lambo", "dau", "daup"].includes(e.m)) o.m = e.m;
    if (typeof e.drv === "string" && e.drv.length > 0 && e.drv.length <= 64) o.drv = e.drv;
    if (Array.isArray(e.tr) && e.tr.length === 4) { const t = e.tr.map(v => num(v, -4000, 4000)); if (t.every(v => v !== null)) o.tr = t; }
    return o;
  }
  function onPos(p) {
    if (!p || typeof p.u !== "string" || p.u === me.user_id) return;
    const x = num(p.x, 0, 4000), y = num(p.y, 0, 4000), vx = num(p.vx, -1, 1), vy = num(p.vy, -1, 1);
    if (x === null || y === null || vx === null || vy === null) return;
    const o = entry(p.u);
    o.x = x; o.y = y; o.vx = vx; o.vy = vy; o.run = p.r ? 1 : 0;
    const e = cleanEx(p.e);
    if (e?.m !== o.ex?.m || e?.ph !== o.ex?.ph) o.exT = now();   // đổi hành động: bạn bè tính thời gian hoạt ảnh từ lúc này
    o.ex = e;
    if (p.j) o.jumpAt = now();   // bạn vừa nhảy
    if (!o.has || o.snapNext) { o.has = true; o.snapNext = false; o.rx = x; o.ry = y; }
    if (Math.hypot(vx, vy) > 0.15) o.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1;
  }
  function syncRoster() {
    const st = ch.presenceState();
    for (const u of [...others.keys()]) if (!st[u]) others.delete(u);
    for (const [u, metas] of Object.entries(st)) {
      if (u === me.user_id) continue;
      const m = metas[metas.length - 1], o = entry(u);
      o.name = clean(m?.name).slice(0, 40) || null; o.av = typeof m?.av === "string" ? m.av : null; o.lv = num(Number(m?.lv), 1, 999) ?? 1; o.st = num(Number(m?.st), 0, 9999) ?? 0; o.ac = cleanAc(m?.ac);
    }
    count();
  }
  function send(P, t) {
    ch.send({ type: "broadcast", event: "pos", payload: { u: me.user_id, x: Math.round(P.x * 10) / 10, y: Math.round(P.y * 10) / 10, vx: Math.round(P.vx * 100) / 100, vy: Math.round(P.vy * 100) / 100, r: P.run ? 1 : 0, e: ex || undefined, j: jumpFlag ? 1 : undefined } });
    jumpFlag = false;
    lastSend = t;
  }

  function scheduleReconnect(delay) {
    if (!me || soloMode || retryTimer) return;
    const wait = delay ?? retryMs;
    retryMs = Math.min(15000, Math.round(retryMs * 1.8));
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      if (me && !soloMode && !ready) connectChannel();
    }, wait);
  }
  async function connectChannel() {
    if (!sb || !me || soloMode || connecting) return;
    connecting = true;
    try {
      if (ch) { try { sb.removeChannel(ch); } catch (_) {} ch = null; }
      const { data: { session } } = await sb.auth.getSession();
      if (!session || !me) { connecting = false; return; }
      await sb.realtime.setAuth(session.access_token);   // kênh riêng cần mã đăng nhập (RLS trên realtime.messages)
      const chan = sb.channel("lang-toan", { config: { private: true, broadcast: { self: false }, presence: { key: me.user_id } } });
      ch = chan;
      chan.on("presence", { event: "sync" }, syncRoster)
        .on("presence", { event: "join" }, ({ key }) => { if (key !== me.user_id) helloAt = now() + Math.random() * 500; })   // có người mới vào: báo lại chỗ mình đứng (xen kẽ để khỏi dồn một lúc)
        .on("broadcast", { event: "pos" }, ({ payload }) => onPos(payload))
        .on("broadcast", { event: "say" }, ({ payload }) => onSay(payload))
        .on("broadcast", { event: "dau" }, ({ payload }) => onDauMsg(payload))
        .on("broadcast", { event: "pvp" }, ({ payload }) => onPvpMsg(payload))
        .on("broadcast", { event: "perfect10" }, ({ payload }) => onPerfect10(payload))
        .subscribe(async (status, err) => {
          if (chan !== ch) return;
          if (status !== "SUBSCRIBED") console.warn("Làng online:", status, err?.message || "");
          if (status === "SUBSCRIBED") {
            retryMs = 2500;
            ready = true; lastSig = null; count();
            if (ui) {
              ui.box.hidden = false; ui.btn.hidden = !Lobby.isTouch;
              ui.box.classList.toggle("touch", Lobby.isTouch);
            }
            try { await chan.track(meta); } catch (e) { console.warn("Làng online track:", e?.message || e); }
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            ready = false; count("· đang kết nối lại…");
            scheduleReconnect();
          }
        });
    } catch (e) {
      console.warn("Làng online connect:", e?.message || e);
      ready = false; count("· đang kết nối lại…");
      scheduleReconnect();
    } finally {
      connecting = false;
    }
  }
  function bindAutoReconnect() {
    if (listenersBound) return;
    listenersBound = true;
    addEventListener("online", () => { if (me && !soloMode && !ready) { retryMs = 2500; scheduleReconnect(300); } });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && me && !soloMode && !ready) { retryMs = 2500; scheduleReconnect(400); }
    });
  }

  return {
    others, mine, TK: 0.88, VSPEED,   // tốc độ từng loại xe (máy cày chậm hơn đi bộ, xe đạp/điện/mô tô/Lamborghini nhanh dần)
    setMeta(p) { meta = { ...meta, ...p }; if (ready) ch.track(meta); },   // đổi đồ đang đeo...: báo lại cho mọi người
    setEx(e) { ex = e; lastSig = null; },
    jump() { jumpFlag = true; lastSig = null; },   // báo cho mọi người thấy mình nhảy
    onDau(fn) { dauListeners.push(fn); },
    onPvp(fn) { pvpListeners.push(fn); },
    addSystemLine(tag, text, gold = false) { addLine(tag, text, false, gold); },
    forcePos(P) {
      if (!ready || !ch || !me) return;
      lastSig = null;
      send(P, now());
    },
    pvp(kind, data = {}) {                         // Đấu trường PvP thách đấu + đánh thường + kết bạn realtime
      if (!me || !PVP_KINDS.includes(kind)) return false;
      const minGap = kind === "hit" || kind === "hp" ? 35 : 120;
      if (now() - (lastPvp[kind] || 0) < minGap) return false;
      lastPvp[kind] = now();
      const payload = { u: me.user_id, k: kind };
      for (const key of ["to", "id", "a", "b", "win", "lose", "reason", "kind", "sk", "wp", "r"]) {
        if (typeof data[key] === "string" && data[key].length <= 64) payload[key] = clean(data[key]);
      }
      for (const key of ["ar", "x", "y", "d", "dmg", "hp", "maxHp", "ki", "maxKi", "hpGain", "kiGain", "tru"]) {
        if (Number.isFinite(data[key])) payload[key] = Math.round(data[key] * 10) / 10;
      }
      if (ready && ch) ch.send({ type: "broadcast", event: "pvp", payload });
      for (const fn of pvpListeners) fn({ ...payload, from: me.user_id });
      return true;
    },
    dau(kind, data) {                              // Xe Dâu Tây: rồ ga ("rev"), vẫy tay/còi ("wave"), bay ("fly"), hạ cánh ("land"), đỗ xe ("park")
      if (!me || !["rev", "wave", "fly", "land", "park"].includes(kind) || now() - (lastDau[kind] || 0) < 220) return false;
      lastDau[kind] = now();
      const d = [0, 1, 2, 3].includes(data?.d) ? data.d : 2;
      const lf = Number.isFinite(data?.lf) ? Math.max(0, Math.min(200, Math.round(data.lf))) : 0;
      const payload = { u: me.user_id, k: kind, x: Math.round((data?.x ?? 0) * 10) / 10, y: Math.round((data?.y ?? 0) * 10) / 10, lf, d };
      if (ready && ch) ch.send({ type: "broadcast", event: "dau", payload });
      for (const fn of dauListeners) fn({ from: me.user_id, k: kind, x: payload.x, y: payload.y, lf, d });
      return true;
    },
    async start(client, profile, level = 1, streak = 0) {
      this.stop();
      sb = client; me = profile;
      const qs = new URLSearchParams(location.search);
      const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
      soloMode = (isLocal && qs.get("online") !== "1") || qs.get("solo") === "1";
      if (soloMode) {
        window.Lobby?.toast?.("🕵️ Chế độ test ẩn danh: người chơi khác không thấy thầy.", 3200);
        return;
      }
      meta = { name: me.full_name, av: me.avatar, lv: level, st: streak, ac: Lobby.wallet.worn };
      buildUI();
      ui.box.hidden = false;
      ui.btn.hidden = !Lobby.isTouch;
      ui.box.classList.toggle("touch", Lobby.isTouch);
      count("· đang kết nối…");
      bindAutoReconnect();
      await connectChannel();
    },
    stop() {
      clearTimeout(retryTimer); retryTimer = 0; retryMs = 2500; connecting = false;
      if (ch) { try { sb?.removeChannel(ch); } catch (_) {} ch = null; }
      me = null; ready = false; ex = null; others.clear(); mine.say = "";
      if (ui) { ui.box.hidden = ui.btn.hidden = true; ui.log.innerHTML = ""; ui.err.textContent = ""; }
    },
    tick(P, t) {
      if (!ready) return;
      // Tự co giãn nhịp gửi vị trí theo số người online để không bao giờ vượt trần 100 tin/giây của gói Supabase Realtime Free
      const n = others.size;
      const moveGap = n > 18 ? 360 : n > 8 ? 260 : MOVE_GAP;
      const beatGap = n > 18 ? 3600 : n > 8 ? 2800 : BEAT;
      const sig = `${Math.round(P.vx * 5)},${Math.round(P.vy * 5)},${P.run}`, moving = P.vx || P.vy;
      if ((sig !== lastSig && t - lastSend >= moveGap) || (moving && t - lastSend >= beatGap) || (helloAt && t >= helloAt)) { send(P, t); lastSig = sig; helloAt = 0; }
    },
    update(dt, free) {
      const t = now();
      for (const o of others.values()) {
        if (!o.has) continue;
        if (Math.abs(o.vx) > 0.1 || Math.abs(o.vy) > 0.1) {
          const k = (o.ex?.m === "dau" && (o.ex.lf || 0) > 4) ? 1.98 : (VSPEED[o.ex?.m] || 1), v = (o.run ? RUN : WALK) * k, sp = v * dt, nx = o.x + o.vx * sp, ny = o.y + o.vy * sp;
          if (free(nx, o.y, o)) o.x = nx;
          if (free(o.x, ny, o)) o.y = ny;
          o.step += dt * v / 5.5;
        } else o.step = 0;
        const dx = o.x - o.rx, dy = o.y - o.ry;
        if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
          if (dx * dx + dy * dy > 2304) { o.rx = o.x; o.ry = o.y; } else { const k = Math.min(1, dt * 12); o.rx += dx * k; o.ry += dy * k; }
        }
        if (o.say && t > o.until) o.say = "";
      }
      if (mine.say && t > mine.until) mine.say = "";
    },
  };
})();
