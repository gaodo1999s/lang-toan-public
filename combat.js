// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Hệ thống Chiến đấu, Chỉ số RPG, Kết bạn & Thách đấu PvP Tự Do Toàn Bản Đồ (combat.js)
// - Nhấp đúp chuột trái (hoặc chạm đúp trên điện thoại) vào người chơi đứng gần -> mở bảng tương tác: Thách đấu / Kết bạn / So sánh chỉ số.
// - Khi đồng ý Thách đấu: 2 đấu thủ đếm ngược 3..2..1..ĐẤU! ngay tại chỗ rồi chạy chiến đấu tự do khắp toàn bộ bản đồ (Làng Toán + Khu Thể Thao & Hồ Bơi)!
// - Tính sát thương chuẩn 5 bước (ACC vs EVA -> CD × Phạm vi × CC -> Hyperbolic DEF -> Chí mạng PRD -> Chữ sát thương nổi & Mũi tên chỉ hướng đối thủ ngoài màn hình).

import { STAT_META, calcStats, calcSkillBudget, calcHitChance, rollDamage } from "./combat-stats.js?v=3";

export function initCombat(E) {
  const { T, D, WW, WH, P, Lobby, Online, Shop, view } = E;
  const now = () => performance.now();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtNum = n => Math.round(Number(n || 0)).toLocaleString("vi-VN");
  const myId = () => Lobby.me?.user_id || null;

  const ARENAS = [];               // Chế độ đấu tự do toàn map (không giam trong ruộng)

  const NEAR_INTERACT_R = 118;     // khoảng cách đứng gần để mở menu nhấp đúp
  const MENU_KEEP_R = 175;         // đi xa quá mức này tự đóng menu mục tiêu
  const INVITE_MS = 15000;         // lời mời thách đấu có hiệu lực 15 giây
  const COUNTDOWN_MS = 2400;       // 3.. 2.. 1.. ĐẤU!
  const MATCH_MS = 120000;         // 120 giây (2 phút) giao hữu tự do toàn bản đồ
  const END_HOLD_MS = 2800;        // vinh danh người thắng 2.8 giây rồi trả tự do
  const BASIC_CD = 720;            // đòn đánh thường 0 Ki, hồi 0.72s
  const BASIC_KI_GAIN = 7;         // đánh thường trúng hồi +7 Ki
  const BASIC_RANGE = 46;          // tầm chém kiếm / quyền cước cơ bản
  const MAX_PVP_STUN = 1500;       // trần choáng PvP chống combo khóa cứng vô hạn

  let hooks = {};
  let loadedUid = null;
  let myStats = calcStats({});
  let myHp = myStats.hp, myTrailHp = myStats.hp, myKi = myStats.ki;
  let kiFlashUntil = 0, hitFlashUntil = 0, shakeUntil = 0, shakeAmp = 0;
  let combatStunUntil = 0, lastStunEnd = -99999;
  const remoteStunEnd = new Map(); // uid -> timestamp (chống choáng liên hoàn trên mục tiêu)
  const prdMap = new Map();        // uid -> { misses }
  const castHitTracker = new Map();// castKey -> count (giới hạn số đòn trúng của chiêu mưa đạn)

  // Trạng thái thách đấu toàn làng (để biết ruộng nào đang trống & vẽ kết giới cho khán giả xem!)
  const activeDuels = new Map();   // duelId -> { id, arena, a, b, startAt, fightAt, endsAt, over, winner, reason, finishAt }
  const fighterState = new Map();  // uid -> { hp, maxHp, ki, maxKi }
  let myDuelId = null;
  let savedPos = null;
  let pendingOut = null;           // { id, to, at }
  let pendingIn = null;            // { id, from, at }
  let selectedUid = null;
  let lastBasicAt = -99999;

  // Hiệu ứng chém cơ bản & số sát thương bay nổi trên canvas
  const slashes = [];              // [{ x, y, d, col1, col2, twin, start, dur }]
  const floats = [];               // [{ x, y, text, sub, kind, start, dur, vx }]
  const sparks = [];               // [{ x, y, vx, vy, col, sz, start, life }]

  // Danh sách bạn bè (bảng friendships trên Supabase)
  const friendsMap = new Map();    // uid -> { uid, name, class, avatar, status, incoming }
  let pendingFriendToast = null;   // { from, name, at }

  // ===== Âm thanh chiến đấu WebAudio dùng chung chuẩn iOS Safari =====
  function ensureAudio() { return window.LT_AUDIO?.ctx?.() || null; }
  function playSfx(type) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    try {
      if (type === "slash") {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(520, t0);
        o.frequency.exponentialRampToValueAtTime(170, t0 + 0.11);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.12, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.13);
      } else if (type === "hit" || type === "crit") {
        const isC = type === "crit";
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = isC ? "sawtooth" : "triangle";
        o.frequency.setValueAtTime(isC ? 340 : 230, t0);
        o.frequency.exponentialRampToValueAtTime(68, t0 + (isC ? 0.2 : 0.12));
        g.gain.setValueAtTime(isC ? 0.2 : 0.13, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + (isC ? 0.21 : 0.13));
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + (isC ? 0.22 : 0.14));
        if (isC) {
          const o2 = ctx.createOscillator(), g2 = ctx.createGain();
          o2.type = "sine";
          o2.frequency.setValueAtTime(880, t0);
          o2.frequency.exponentialRampToValueAtTime(1480, t0 + 0.14);
          g2.gain.setValueAtTime(0.11, t0);
          g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
          o2.connect(g2); g2.connect(ctx.destination);
          o2.start(t0); o2.stop(t0 + 0.17);
        }
      } else if (type === "dodge") {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(460, t0);
        o.frequency.exponentialRampToValueAtTime(920, t0 + 0.11);
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.13);
      } else if (type === "noki") {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(210, t0);
        o.frequency.setValueAtTime(165, t0 + 0.06);
        g.gain.setValueAtTime(0.08, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.15);
      } else if (type === "horn" || type === "win") {
        const notes = type === "win"
          ? [[523.25, 0, 0.13], [659.25, 0.09, 0.13], [783.99, 0.18, 0.15], [1046.5, 0.28, 0.34]]
          : [[440, 0, 0.12], [587.33, 0.11, 0.12], [880, 0.22, 0.26]];
        for (const [f, dt, dur] of notes) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(f, t0 + dt);
          g.gain.setValueAtTime(0.001, t0 + dt);
          g.gain.linearRampToValueAtTime(0.11, t0 + dt + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + dt + dur);
          o.connect(g); g.connect(ctx.destination);
          o.start(t0 + dt); o.stop(t0 + dt + dur + 0.02);
        }
      }
    } catch {}
  }

  // ===== Tra cứu thông tin & chỉ số người chơi bất kỳ =====
  function activeFormOf(uid) {
    if (!uid) return null;
    if (hooks.isMonster?.(uid)) return "monster";
    if (hooks.isWar?.(uid)) return "war";
    if (hooks.isAction?.(uid)) return "action";
    if (hooks.hasMugenForm?.(uid)) return "mugen";
    return null;
  }

  function statsOf(uid) {
    if (!uid || uid === myId()) {
      return calcStats({
        avatar: Lobby.me?.avatar || "nane",
        level: Lobby.progress?.level || 1,
        worn: Lobby.wallet?.worn || null,
        form: activeFormOf(myId()),
      });
    }
    const o = Online.others.get(uid);
    return calcStats({
      avatar: o?.av || "nane",
      level: o?.lv || 1,
      worn: o?.ac || null,
      form: activeFormOf(uid),
    });
  }

  function posOf(uid) {
    if (!uid) return null;
    if (uid === myId()) return { x: P.x, y: P.y, dir: P.dir, name: Lobby.me?.full_name || "Em", av: Lobby.me?.avatar || "nane", lv: Lobby.progress?.level || 1, worn: Lobby.wallet?.worn || {} };
    const o = Online.others.get(uid);
    return o?.has ? { x: o.rx, y: o.ry, dir: o.dir, name: o.name || "Bạn", av: o.av || "nane", lv: o.lv || 1, worn: o.ac || {} } : null;
  }

  function avatarHtml(av) {
    const src = window.AVATAR_ICONS?.[av];
    if (src) return `<img src="${src}" alt="">`;
    return `<span>⚔️</span>`;
  }

  // ===== Tải & quản lý Kết bạn (Supabase friendships) =====
  async function loadFriends() {
    if (!Lobby.me || !Lobby.sb) return;
    try {
      const { data, error } = await Lobby.sb.rpc("friend_list");
      if (error || !Array.isArray(data)) return;
      friendsMap.clear();
      for (const row of data) if (row?.uid) friendsMap.set(row.uid, row);
      syncFriendBtnBadge();
      if (selectedUid && !menuEl.hidden) renderTargetMenu();
    } catch {}
  }

  async function sendFriendReq(targetUid) {
    if (!Lobby.me || !Lobby.sb || !targetUid) return;
    const o = Online.others.get(targetUid);
    try {
      const { data, error } = await Lobby.sb.rpc("friend_request", { p_target: targetUid });
      if (error) { Lobby.toast(error.message || "Chưa gửi được lời mời kết bạn.", 2600); return; }
      const st = data?.state || "pending";
      await loadFriends();
      if (st === "accepted") {
        Online.pvp("facc", { to: targetUid });
        Lobby.toast(`💚 Đã trở thành bạn bè với ${o?.name || "bạn mới"}!`, 3200);
      } else {
        Online.pvp("freq", { to: targetUid });
        Lobby.toast(`🤝 Đã gửi lời mời kết bạn tới ${o?.name || "bạn"}!`, 2800);
      }
      if (!menuEl.hidden) renderTargetMenu();
    } catch {}
  }

  async function respondFriend(targetUid, accept) {
    if (!Lobby.me || !Lobby.sb || !targetUid) return;
    const prev = friendsMap.get(targetUid), o = Online.others.get(targetUid);
    const nm = o?.name || prev?.name || "bạn";
    try {
      const { data, error } = await Lobby.sb.rpc("friend_respond", { p_target: targetUid, p_accept: !!accept });
      if (error) { Lobby.toast(error.message || "Không thực hiện được.", 2400); return; }
      await loadFriends();
      if (accept && data?.state === "accepted") {
        Online.pvp("facc", { to: targetUid });
        Lobby.toast(`💚 Em và ${nm} đã kết bạn thành công!`, 3200);
      } else {
        Lobby.toast(`Đã cập nhật danh sách bạn bè.`, 2200);
      }
      if (pendingFriendToast?.from === targetUid) { pendingFriendToast = null; frdInviteEl.hidden = true; }
      if (!menuEl.hidden) renderTargetMenu();
    } catch {}
  }

  // ===== Giao diện DOM: HUD Máu/Ki, Menu Nhấp Đúp, Lời mời Đấu/Kết bạn, Thanh VS Đấu trường, Nút Đánh thường =====
  document.body.insertAdjacentHTML("beforeend", `
    <div id="cbtHud" class="cbt-hud" hidden title="Bấm để xem chi tiết 7 chỉ số & trang bị">
      <div class="cbt-hud-top">
        <span class="cbt-role" id="cbtRole">Đấu sĩ</span>
        <span class="cbt-cp" id="cbtCp">⚡ 1.000</span>
      </div>
      <div class="cbt-bar hp"><i class="trail" id="cbtHpTrail"></i><i class="fill" id="cbtHpFill"></i><span id="cbtHpTxt">1000 / 1000</span></div>
      <div class="cbt-bar ki" id="cbtKiBar"><i class="fill" id="cbtKiFill"></i><span id="cbtKiTxt">100 / 100 Ki</span></div>
    </div>

    <div id="duelMenu" class="duel-menu" hidden role="dialog" aria-label="Tương tác người chơi"></div>

    <div id="duelInvite" class="duel-invite" hidden role="alertdialog" aria-label="Lời mời thách đấu">
      <div class="duel-inv-head"><span class="duel-inv-tag">⚔️ THÁCH ĐẤU GIAO HỮU</span><small id="duelInvLeft">15s</small></div>
      <div class="duel-inv-body" id="duelInvBody"></div>
      <div class="duel-inv-acts">
        <button type="button" class="duel-btn accept" id="duelAccBtn">⚔️ Chấp nhận</button>
        <button type="button" class="duel-btn decline" id="duelDecBtn">Để sau</button>
      </div>
    </div>

    <div id="frdInvite" class="duel-invite frd" hidden role="status">
      <div class="duel-inv-head"><span class="duel-inv-tag">🤝 LỜI MỜI KẾT BẠN</span></div>
      <div class="duel-inv-body" id="frdInvBody"></div>
      <div class="duel-inv-acts">
        <button type="button" class="duel-btn accept" id="frdAccBtn">💚 Đồng ý</button>
        <button type="button" class="duel-btn decline" id="frdDecBtn">Đóng</button>
      </div>
    </div>

    <div id="duelVsHud" class="duel-vs" hidden>
      <div class="duel-side left">
        <div class="duel-av" id="duelAvA"></div>
        <div class="duel-bars">
          <div class="duel-nm"><b id="duelNmA">Đấu thủ A</b><small id="duelHpNumA">1000</small></div>
          <div class="cbt-bar hp"><i class="fill" id="duelHpA"></i></div>
          <div class="cbt-bar ki sm"><i class="fill" id="duelKiA"></i></div>
        </div>
      </div>
      <div class="duel-mid">
        <span class="duel-ar-tag" id="duelArTag">ĐẤU TOÀN MAP</span>
        <b class="duel-timer" id="duelTimer">120s</b>
        <button type="button" class="duel-giveup" id="duelGiveUp" title="Rời trận giao hữu">🏳️ Rời</button>
      </div>
      <div class="duel-side right">
        <div class="duel-bars">
          <div class="duel-nm"><small id="duelHpNumB">1000</small><b id="duelNmB">Đấu thủ B</b></div>
          <div class="cbt-bar hp"><i class="fill" id="duelHpB"></i></div>
          <div class="cbt-bar ki sm"><i class="fill" id="duelKiB"></i></div>
        </div>
        <div class="duel-av" id="duelAvB"></div>
      </div>
    </div>

    <button id="cbtAtkBtn" class="cbt-atk-btn" type="button" hidden title="Đánh thường hồi Ki (Nhấp chuột trái hoặc phím J)" aria-label="Đánh thường hồi Ki (Nhấp chuột trái hoặc phím J)">⚔️<small>Đánh</small></button>

    <div id="duelWinBanner" class="duel-win-banner" hidden role="status" aria-live="polite"></div>
  `);

  const $ = id => document.getElementById(id);
  const hudEl = $("cbtHud"), menuEl = $("duelMenu"), inviteEl = $("duelInvite"), frdInviteEl = $("frdInvite");
  const vsEl = $("duelVsHud"), atkBtn = $("cbtAtkBtn"), winBannerEl = $("duelWinBanner");

  // Chèn thêm nút "Chỉ số" và "Bạn bè" vào cột menu gỗ bên trái (#hudMenu)
  let statsMenuBtn = null, friendsMenuBtn = null;
  function ensureMenuButtons() {
    const hm = $("hudMenu");
    if (!hm || statsMenuBtn) return;
    statsMenuBtn = document.createElement("button");
    statsMenuBtn.className = "btn";
    statsMenuBtn.id = "statsBtn";
    statsMenuBtn.textContent = "Chỉ số";
    statsMenuBtn.onclick = () => openStatsModal(null);

    friendsMenuBtn = document.createElement("button");
    friendsMenuBtn.className = "btn";
    friendsMenuBtn.id = "friendsBtn";
    friendsMenuBtn.textContent = "Bạn bè";
    friendsMenuBtn.onclick = () => openFriendsModal();

    const shopBtn = $("shopBtn");
    if (shopBtn) shopBtn.after(statsMenuBtn, friendsMenuBtn);
    else hm.prepend(statsMenuBtn, friendsMenuBtn);
    syncFriendBtnBadge();
  }

  function syncFriendBtnBadge() {
    if (!friendsMenuBtn) return;
    let inc = 0;
    for (const f of friendsMap.values()) if (f.incoming) inc++;
    friendsMenuBtn.classList.toggle("go", inc > 0);
    friendsMenuBtn.textContent = inc > 0 ? `Bạn bè (${inc})` : "Bạn bè";
  }

  hudEl.addEventListener("click", () => { if (!Lobby.busy()) openStatsModal(null); });
  atkBtn.addEventListener("pointerdown", e => { e.preventDefault(); basicAttack(); });

  $("duelAccBtn").onclick = () => acceptInvite();
  $("duelDecBtn").onclick = () => declineInvite("decline");
  $("frdAccBtn").onclick = () => { if (pendingFriendToast) respondFriend(pendingFriendToast.from, true); };
  $("frdDecBtn").onclick = () => { pendingFriendToast = null; frdInviteEl.hidden = true; };
  $("duelGiveUp").onclick = () => surrenderDuel();

  // ===== Hộp thoại RPG: Bảng Chỉ số & So sánh đối thủ (.dlgbox.rpg-stats) =====
  function openStatsModal(compareUid = null) {
    if (!Lobby.me || Lobby.busy()) return;
    const meSt = statsOf(myId());
    const otherPos = compareUid ? posOf(compareUid) : null;
    const otherSt = otherPos ? statsOf(compareUid) : null;

    const titleHtml = `<div class="skl-hero"><div class="skl-hero-in"><span class="skl-ribbon">${otherSt ? "⚔️ SO SÁNH CHỈ SỐ CHIẾN ĐẤU" : "📊 CHỈ SỐ NHÂN VẬT"}</span><span class="shop-wallet-pill">⚡ <b>Lực chiến: ${fmtNum(meSt.cp)}</b><small>· ${meSt.role.name}</small></span></div></div>`;
    const subTxt = otherSt
      ? `Đối chiếu chỉ số trực tiếp (đã cộng Cấp độ & Trang bị Cửa hàng đang đeo)`
      : `Mặc trang bị từ Cửa hàng và lên cấp khi làm đề để gia tăng sức mạnh!`;

    let body = "";
    if (otherSt) {
      const hitMeToOther = Math.round(calcHitChance(meSt, otherSt) * 100);
      const hitOtherToMe = Math.round(calcHitChance(otherSt, meSt) * 100);
      body = `
        <div class="frd-cmp-head">
          <div class="frd-fighter">
            <div class="frd-av">${avatarHtml(Lobby.me.avatar)}</div>
            <div><b>${esc(Lobby.me.full_name)}</b><small>Lv.${meSt.lv} · ${meSt.role.name} · ⚡ ${fmtNum(meSt.cp)}</small></div>
          </div>
          <span class="frd-vs-pill">VS</span>
          <div class="frd-fighter right">
            <div><b>${esc(otherPos.name)}</b><small>Lv.${otherSt.lv} · ${otherSt.role.name} · ⚡ ${fmtNum(otherSt.cp)}</small></div>
            <div class="frd-av">${avatarHtml(otherPos.av)}</div>
          </div>
        </div>
        <div class="frd-stat-list">
          ${STAT_META.map(([k, lb, ic, , fmt]) => {
            const va = meSt[k], vb = otherSt[k];
            const clsA = va > vb ? "win" : va < vb ? "lose" : "";
            const clsB = vb > va ? "win" : vb < va ? "lose" : "";
            return `<div class="frd-cmp-row">
              <b class="val a ${clsA}">${fmt(va)}</b>
              <span class="lbl">${ic} ${lb}</span>
              <b class="val b ${clsB}">${fmt(vb)}</b>
            </div>`;
          }).join("")}
          <div class="frd-cmp-row note">
            <b class="val a">${meSt.mitPct}%</b>
            <span class="lbl">🛡️ Giảm sát thương từ Giáp</span>
            <b class="val b">${otherSt.mitPct}%</b>
          </div>
          <div class="frd-cmp-row note">
            <b class="val a">${hitMeToOther}%</b>
            <span class="lbl">🎯 Tỉ lệ đánh trúng đối phương</span>
            <b class="val b">${hitOtherToMe}%</b>
          </div>
        </div>`;
    } else {
      body = `
        <div class="frd-self-card">
          <div class="frd-av lg">${avatarHtml(Lobby.me.avatar)}</div>
          <div class="frd-self-meta">
            <b>${esc(Lobby.me.full_name)} <span class="cbt-role-badge" style="--rc:${meSt.role.col}">${meSt.role.name}</span></b>
            <small>Cấp ${meSt.lv} · Giáp giảm <b>${meSt.mitPct}%</b> sát thương · Nhấp đúp chuột trái vào bạn đứng gần để Thách đấu!</small>
          </div>
        </div>
        <div class="frd-stat-grid">
          ${STAT_META.map(([k, lb, ic, tone, fmt]) => `
            <div class="frd-st-card tone-${tone}">
              <span class="ic">${ic}</span>
              <div><small>${lb}</small><b>${fmt(meSt[k])}</b></div>
            </div>
          `).join("")}
        </div>`;
    }

    Lobby.showDialog("Chỉ số nhân vật", subTxt, body, () => {
      const box = $("dlg")?.querySelector(".dlgbox");
      box?.classList.add("rpg-skills", "rpg-stats");
      const t = $("dlgTitle");
      if (t) t.innerHTML = titleHtml;
    });
  }

  // ===== Hộp thoại RPG: Danh sách Bạn bè (.dlgbox.rpg-friends) =====
  async function openFriendsModal() {
    if (!Lobby.me || Lobby.busy()) return;
    await loadFriends();
    if (Lobby.busy()) return;

    const renderList = (listEl, setSay) => {
      const all = [...friendsMap.values()];
      const incoming = all.filter(f => f.incoming);
      const accepted = all.filter(f => f.status === "accepted");
      const outgoing = all.filter(f => f.status === "pending" && !f.incoming);

      const t = $("dlgTitle");
      if (t) {
        const onCnt = accepted.filter(f => Online.others.get(f.uid)?.has).length;
        t.innerHTML = `<div class="skl-hero"><div class="skl-hero-in"><span class="skl-ribbon">🤝 BẠN BÈ LÀNG TOÁN</span><span class="shop-wallet-pill">💚 <b>${accepted.length} bạn bè</b><small>· ${onCnt} đang online</small></span></div></div>`;
      }
      setSay("Đứng gần một bạn trong làng rồi nhấp đúp chuột trái để Kết bạn hoặc Thách đấu!");

      if (!all.length) {
        listEl.innerHTML = `<div class="qst-list"><div class="shop-soon"><span class="shop-soon-tag">🤝 CHƯA CÓ BẠN BÈ</span><b>Hãy kết bạn cùng cả lớp!</b><p>Đi lại gần một bạn đang online trong làng và <b>nhấp đúp chuột trái</b> vào bạn ấy để gửi lời mời Kết bạn hoặc Thách đấu nhé.</p></div></div>`;
        return;
      }

      const rowHtml = (f, mode) => {
        const live = Online.others.get(f.uid);
        const isOn = !!live?.has;
        const nearOk = isOn && Math.hypot(P.x - live.rx, P.y - live.ry) <= NEAR_INTERACT_R;
        const acts = mode === "in"
          ? `<button type="button" class="shop-btn buy" data-fa="acc" data-uid="${f.uid}">Đồng ý</button><button type="button" class="shop-btn off" data-fa="dec" data-uid="${f.uid}">Từ chối</button>`
          : mode === "out"
          ? `<span class="shop-st own">⏳ Đã gửi</span><button type="button" class="shop-btn off" data-fa="dec" data-uid="${f.uid}">Hủy</button>`
          : `${isOn ? `<button type="button" class="shop-btn try" data-fa="cmp" data-uid="${f.uid}">Chỉ số</button>` : ""}${nearOk ? `<button type="button" class="shop-btn go" data-fa="duel" data-uid="${f.uid}">⚔️ Đấu</button>` : ""}<button type="button" class="shop-btn off" data-fa="dec" data-uid="${f.uid}" title="Xóa bạn">✕</button>`;

        return `<div class="qst-card tone-${isOn ? "emerald" : "sky"}">
          <div class="frd-av">${avatarHtml(live?.av || f.avatar)}</div>
          <div class="qst-body">
            <div class="qst-head">
              <span class="frd-dot ${isOn ? "on" : ""}">${isOn ? "● Đang trong làng" : "○ Ngoại tuyến"}</span>
              ${f.class ? `<span class="qst-reward"><b>${esc(f.class)}</b></span>` : ""}
            </div>
            <b class="qst-name">${esc(live?.name || f.name)}</b>
            <p class="qst-desc">${mode === "in" ? "Muốn kết bạn với em!" : isOn ? (nearOk ? "Đang đứng ngay gần em — có thể Thách đấu!" : "Đang đi dạo trong Làng Toán") : "Chưa vào làng"}</p>
          </div>
          <div class="shop-acts">${acts}</div>
        </div>`;
      };

      listEl.innerHTML = `<div class="qst-list">
        ${incoming.map(f => rowHtml(f, "in")).join("")}
        ${accepted.map(f => rowHtml(f, "ok")).join("")}
        ${outgoing.map(f => rowHtml(f, "out")).join("")}
      </div>`;
    };

    Lobby.showDialog("Bạn bè", "", "", (listEl, setSay) => {
      const box = $("dlg")?.querySelector(".dlgbox");
      box?.classList.add("rpg-quests", "rpg-friends");
      renderList(listEl, setSay);
      listEl.onclick = async ev => {
        const b = ev.target.closest("[data-fa]");
        if (!b || b.disabled) return;
        const a = b.dataset.fa, uid = b.dataset.uid;
        if (a === "cmp") { Lobby.closeDialog(); openStatsModal(uid); return; }
        if (a === "duel") { Lobby.closeDialog(); sendChallenge(uid); return; }
        b.disabled = true;
        await respondFriend(uid, a === "acc");
        renderList(listEl, setSay);
      };
    });
  }

  // ===== Quản lý Sân đấu & Trạng thái Đấu trường =====
  function cleanupDuels(t = now()) {
    for (const [id, d] of activeDuels) {
      if (d.over && t >= d.finishAt) {
        if (id === myDuelId) leaveArenaLocal();
        activeDuels.delete(id);
        continue;
      }
      if (!d.over && t >= d.endsAt + 4000) {
        if (id === myDuelId) leaveArenaLocal();
        activeDuels.delete(id);
        continue;
      }
      // Nếu 1 trong 2 đấu thủ thoát làng giữa chừng
      const aIn = d.a === myId() || Online.others.has(d.a);
      const bIn = d.b === myId() || Online.others.has(d.b);
      if (!d.over && (!aIn || !bIn)) {
        const winUid = aIn ? d.a : bIn ? d.b : null;
        finishDuelLocal(d, winUid, winUid === d.a ? d.b : d.a, "leave");
      }
    }
  }

  function duelOfPlayer(uid) {
    if (!uid) return null;
    for (const d of activeDuels.values()) if (d.a === uid || d.b === uid) return d;
    return null;
  }

  function myDuel() {
    return myDuelId ? activeDuels.get(myDuelId) || null : null;
  }

  function isFighting() {
    const d = myDuel();
    return !!(d && !d.over && now() >= d.fightAt);
  }

  function isCountdown() {
    const d = myDuel();
    return !!(d && !d.over && now() < d.fightAt);
  }

  // Chỉ gây sát thương & choáng PvP khi 2 người đang trong trận Thách đấu với nhau!
  function canHit(fromUid, toUid) {
    if (!fromUid || !toUid || fromUid === toUid) return false;
    const d = duelOfPlayer(fromUid);
    if (!d || d.over || now() < d.fightAt) return false;
    return (d.a === fromUid && d.b === toUid) || (d.b === fromUid && d.a === toUid);
  }

  // ===== Menu Tương tác Nhấp đúp chuột trái lên đối thủ đứng gần =====
  function closeTargetMenu() {
    selectedUid = null;
    menuEl.hidden = true;
  }

  function renderTargetMenu() {
    if (!selectedUid) { closeTargetMenu(); return; }
    const o = Online.others.get(selectedUid);
    if (!o?.has || !o.name) { closeTargetMenu(); return; }
    const st = statsOf(selectedUid);
    const fr = friendsMap.get(selectedUid);
    const theyBusy = !!duelOfPlayer(selectedUid);
    const meBusy = !!myDuel();
    cleanupDuels();

    let duelLabel = "⚔️ Thách đấu";
    let duelDis = "";
    if (meBusy) { duelLabel = "⚔️ Đang thi đấu"; duelDis = "disabled"; }
    else if (theyBusy) { duelLabel = "⚔️ Bạn đang đấu"; duelDis = "disabled"; }
    else if (pendingOut && pendingOut.to === selectedUid && now() - pendingOut.at < INVITE_MS) {
      duelLabel = "⏳ Đang chờ đồng ý…"; duelDis = "disabled";
    }

    let frBtn = `<button type="button" class="duel-m-btn frd" data-ma="friend">🤝 Kết bạn</button>`;
    if (fr?.status === "accepted") {
      frBtn = `<span class="duel-frd-tag">💚 Bạn bè</span>`;
    } else if (fr?.incoming) {
      frBtn = `<button type="button" class="duel-m-btn frd acc" data-ma="facc">💚 Đồng ý kết bạn</button>`;
    } else if (fr?.status === "pending") {
      frBtn = `<span class="duel-frd-tag wait">⏳ Đã gửi lời mời</span>`;
    }

    menuEl.innerHTML = `
      <div class="duel-m-top">
        <div class="duel-m-av">${avatarHtml(o.av)}</div>
        <div class="duel-m-who">
          <b>${esc(o.name)}</b>
          <small>Lv.${o.lv || 1} · <span style="color:${st.role.col}">${st.role.name}</span> · <span style="white-space:nowrap">⚡ ${fmtNum(st.cp)}</span></small>
        </div>
        <button type="button" class="duel-m-x" data-ma="close" aria-label="Đóng">✕</button>
      </div>
      <div class="duel-m-stats">
        <span>❤️ ${fmtNum(st.hp)}</span>
        <span>⚔️ ${st.atk}</span>
        <span>🛡️ ${st.def}</span>
        <span>💥 ${st.crit}%</span>
      </div>
      <div class="duel-m-acts">
        <button type="button" class="duel-m-btn fight" data-ma="duel" ${duelDis}>${duelLabel}</button>
        <div class="duel-m-row">
          ${frBtn}
          <button type="button" class="duel-m-btn stat" data-ma="stats">📊 Chỉ số</button>
        </div>
      </div>`;
    menuEl.hidden = false;
    positionTargetMenu();
  }

  function positionTargetMenu() {
    if (!selectedUid || menuEl.hidden) return;
    const o = Online.others.get(selectedUid);
    if (!o?.has) { closeTargetMenu(); return; }
    const { camX, camY, S = 3 } = view();
    const sx = (o.rx - camX) * S;
    const sy = (o.ry - 34 - camY) * S;
    const mw = menuEl.offsetWidth || 262, mh = menuEl.offsetHeight || 156;
    let left = sx + 24;
    if (left + mw > innerWidth - 10) left = sx - mw - 24;
    left = clamp(left, 10, Math.max(10, innerWidth - mw - 10));
    const top = clamp(sy - mh * 0.5, 12, Math.max(12, innerHeight - mh - 12));
    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
  }

  menuEl.addEventListener("click", ev => {
    const b = ev.target.closest("[data-ma]");
    if (!b || b.disabled) return;
    const a = b.dataset.ma, uid = selectedUid;
    if (a === "close") { closeTargetMenu(); return; }
    if (!uid) return;
    if (a === "duel") { sendChallenge(uid); renderTargetMenu(); }
    else if (a === "friend") { sendFriendReq(uid); }
    else if (a === "facc") { respondFriend(uid, true); }
    else if (a === "stats") { closeTargetMenu(); openStatsModal(uid); }
  });

  // Bắt sự kiện Nhấp đúp chuột trái (PC) + Chạm đúp (Điện thoại) lên người chơi gần đó
  function findPlayerAtScreen(clientX, clientY) {
    const { camX, camY, S = 3 } = view();
    const wx = camX + clientX / S, wy = camY + clientY / S;
    let best = null, bestD = 30;
    for (const [uid, o] of Online.others) {
      if (!o.has || !o.name) continue;
      // Vùng thân sprite rộng ~30x46 quanh (o.rx, o.ry - 18)
      const dx = Math.abs(wx - o.rx), dy = Math.abs(wy - (o.ry - 18));
      if (dx <= 22 && dy <= 28) {
        const d = Math.hypot(dx, dy * 0.8);
        if (d < bestD) { bestD = d; best = { uid, o }; }
      }
    }
    return best;
  }

  function trySelectAt(clientX, clientY) {
    if (!Lobby.me || Lobby.busy() || myDuel()) return false;
    const hit = findPlayerAtScreen(clientX, clientY);
    if (!hit) return false;
    const dist = Math.hypot(P.x - hit.o.rx, P.y - hit.o.ry);
    if (dist > NEAR_INTERACT_R) {
      Lobby.toast(`🚶 Hãy lại gần ${hit.o.name} hơn rồi nhấp đúp chuột trái để Thách đấu / Kết bạn nhé!`, 2600);
      spawnSparks(hit.o.rx, hit.o.ry - 12, ["#fde047", "#38bdf8"], 8);
      return true;
    }
    selectedUid = hit.uid;
    renderTargetMenu();
    return true;
  }

  const cv = document.getElementById("game");
  cv?.addEventListener("dblclick", e => {
    if (e.button !== 0) return;
    if (trySelectAt(e.clientX, e.clientY)) e.preventDefault();
  });

  // Hỗ trợ:
  // - Trên PC khi đang trong trận Thách đấu: NHẤP ĐƠN CHUỘT TRÁI vào màn hình để Đánh thường hồi Ki (quay mặt về hướng bấm chuột)!
  // - Trên điện thoại / iPad: chạm đúp vào đối thủ gần để mở menu Thách đấu / Kết bạn
  // - Nhấp ra ngoài để đóng menu mục tiêu
  let lastTapT = 0, lastTapX = 0, lastTapY = 0;
  cv?.addEventListener("pointerdown", e => {
    if (!menuEl.hidden) closeTargetMenu();
    if (e.pointerType !== "touch" && e.button === 0 && isFighting() && !Lobby.busy()) {
      const { camX, camY, S = 3 } = view();
      const wx = camX + e.clientX / S, wy = camY + e.clientY / S;
      const dx = wx - P.x, dy = wy - (P.y - 12);
      if (Math.hypot(dx, dy) > 4) {
        P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 2 : 3) : (dy >= 0 ? 0 : 1);
      }
      basicAttack();
      return;
    }
    if (e.pointerType === "touch") {
      const t = now();
      if (t - lastTapT < 360 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 32) {
        lastTapT = 0;
        trySelectAt(e.clientX, e.clientY);
        return;
      }
      lastTapT = t; lastTapX = e.clientX; lastTapY = e.clientY;
    }
  });

  addEventListener("keydown", e => {
    if (e.code === "Escape" && !menuEl.hidden) { closeTargetMenu(); return; }
    if (Lobby.busy() || e.target?.closest?.("input,select,textarea,[contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
    // Phím J (luôn là Đánh thường trên PC) hoặc Phím F khi đang trong trận (không vướng NPC)
    const isJ = e.code === "KeyJ" || (e.code !== "" && e.keyCode === 74);
    const isF = e.code === "KeyF" || (e.code !== "" && e.keyCode === 70);
    if ((isJ || (isF && myDuel())) && !e.repeat) {
      e.preventDefault();
      basicAttack();
    }
  });

  // ===== Gửi / Nhận lời mời Thách đấu Tự Do Toàn Bản Đồ =====
  function sendChallenge(targetUid) {
    if (!Lobby.me || !targetUid || myDuel()) return;
    const o = Online.others.get(targetUid);
    if (!o?.has) return;
    if (Math.hypot(P.x - o.rx, P.y - o.ry) > MENU_KEEP_R) {
      Lobby.toast(`🚶 ${o.name} đã đi xa rồi, hãy lại gần bạn ấy nhé!`, 2400);
      return;
    }
    if (hooks.busyNonCombat?.()) {
      hooks.exitModes?.();
    }
    if (duelOfPlayer(targetUid)) {
      Lobby.toast(`⚔️ ${o.name} đang trong một trận đấu khác!`, 2400);
      return;
    }
    const id = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    pendingOut = { id, to: targetUid, at: now() };
    Online.pvp("ask", { to: targetUid, id });
    Lobby.toast(`⚔️ Đã gửi lời thách đấu tới ${o.name}! Chờ bạn đồng ý…`, 3200);
  }

  function acceptInvite() {
    if (!pendingIn || !Lobby.me) return;
    const inv = pendingIn;
    pendingIn = null;
    inviteEl.hidden = true;
    if (myDuel() || duelOfPlayer(inv.from)) {
      Lobby.toast("Một trong hai bạn đang ở trận khác rồi.", 2400);
      return;
    }
    Online.pvp("start", { id: inv.id, a: inv.from, b: myId(), ar: 0 });
  }

  function declineInvite(reason = "decline") {
    if (!pendingIn) return;
    const inv = pendingIn;
    pendingIn = null;
    inviteEl.hidden = true;
    Online.pvp("no", { to: inv.from, id: inv.id, r: reason });
  }

  function enterDuelAsParticipant(d) {
    closeTargetMenu();
    pendingOut = null;
    pendingIn = null;
    inviteEl.hidden = true;
    if (Lobby.busy()) Lobby.closeDialog?.();
    hooks.exitModes?.();

    // Không dịch chuyển vào ruộng: giữ nguyên vị trí hiện tại để 2 bạn chạy đấu tự do khắp bản đồ!
    myDuelId = d.id;
    savedPos = null;
    const oppUid = d.a === myId() ? d.b : d.a;
    const opp = Online.others.get(oppUid);
    if (opp?.has) {
      const dx = opp.rx - P.x, dy = opp.ry - P.y;
      P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 2 : 3) : (dy >= 0 ? 0 : 1);
    }
    P.vx = 0; P.vy = 0; P.step = 0;
    Online.setEx(null);
    Online.forcePos(P);

    // Hồi đầy 100% Máu & Ki trước giờ G!
    myStats = statsOf(myId());
    myHp = myTrailHp = myStats.hp;
    myKi = myStats.ki;
    combatStunUntil = 0;
    prdMap.clear();
    castHitTracker.clear();
    fighterState.set(myId(), { hp: myHp, maxHp: myStats.hp, ki: myKi, maxKi: myStats.ki });
    Online.pvp("hp", { id: d.id, hp: myHp, maxHp: myStats.hp, ki: myKi, maxKi: myStats.ki });
    Lobby.toast("⚔️ Trận đấu tự do toàn Làng Toán bắt đầu! Chạy & tung chiêu khắp bản đồ nhé!", 3200);
    playSfx("horn");
  }

  function leaveArenaLocal() {
    myDuelId = null;
    savedPos = null;
    combatStunUntil = 0;
    vsEl.hidden = true;
    atkBtn.hidden = true;
    myStats = statsOf(myId());
    myHp = myTrailHp = myStats.hp;
    myKi = myStats.ki;
  }

  const DUEL_BANNER_MS = 6000;
  const shownWinIds = new Map();
  const winBannerQueue = [];
  let winBannerShowing = false, winBannerTimer = 0, winBannerOutTimer = 0;

  function clearDuelWinBanner() {
    clearTimeout(winBannerTimer);
    clearTimeout(winBannerOutTimer);
    winBannerTimer = winBannerOutTimer = 0;
    winBannerQueue.length = 0;
    winBannerShowing = false;
    winBannerEl.classList.remove("show", "out");
    winBannerEl.hidden = true;
  }

  function showNextDuelWinBanner() {
    if (winBannerShowing || !winBannerQueue.length) return;
    winBannerShowing = true;
    const item = winBannerQueue.shift();
    winBannerEl.innerHTML = `<div class="duel-win-in">
      <div class="duel-win-ic" aria-hidden="true">🏆</div>
      <div class="duel-win-copy">
        <div class="duel-win-tag">⚔️ VINH DANH THÁCH ĐẤU · TOÀN LÀNG TOÁN ⚔️</div>
        <div class="duel-win-msg"><b class="duel-win-name"></b> vừa thắng giao hữu <b class="duel-win-opp"></b> trên toàn Làng Toán!</div>
      </div>
      <div class="duel-win-bar"><i></i></div>
    </div>`;
    winBannerEl.querySelector(".duel-win-name").textContent = item.winName;
    winBannerEl.querySelector(".duel-win-opp").textContent = item.loseName;
    winBannerEl.hidden = false;
    winBannerEl.classList.remove("show", "out");
    void winBannerEl.offsetWidth;
    winBannerEl.classList.add("show");
    clearTimeout(winBannerTimer);
    clearTimeout(winBannerOutTimer);
    winBannerTimer = setTimeout(() => {
      winBannerEl.classList.remove("show");
      winBannerEl.classList.add("out");
      winBannerOutTimer = setTimeout(() => {
        winBannerEl.hidden = true;
        winBannerEl.classList.remove("out");
        winBannerShowing = false;
        showNextDuelWinBanner();
      }, 380);
    }, DUEL_BANNER_MS);
  }

  function announceDuelWin(duelId, winName, loseName) {
    const w = String(winName || "").trim();
    const l = String(loseName || "").trim();
    if (!w || !l) return;
    const t = now();
    if (duelId) {
      if (shownWinIds.has(duelId)) return;
      shownWinIds.set(duelId, t);
      if (shownWinIds.size > 40) {
        for (const [k, at] of shownWinIds) {
          if (t - at > 30000) shownWinIds.delete(k);
        }
      }
    }
    winBannerQueue.push({ winName: w, loseName: l });
    showNextDuelWinBanner();
  }

  function finishDuelLocal(d, winUid, loseUid, reason) {
    if (!d || d.over) return;
    const t = now();
    d.over = true;
    d.winner = winUid;
    d.reason = reason;
    d.finishAt = t + END_HOLD_MS;

    const winName = posOf(winUid)?.name || (winUid === d.a ? d.aName : d.bName) || "";
    const loseName = posOf(loseUid)?.name || (loseUid === d.a ? d.aName : d.bName) || "";
    announceDuelWin(d.id, winName, loseName);
    if (d.id === myDuelId) {
      combatStunUntil = 0;
      const iWon = winUid === myId();
      playSfx(iWon ? "win" : "horn");
      addFloat(P.x, P.y - 36, iWon ? "🏆 CHIẾN THẮNG!" : "💫 KẾT THÚC!", "", iWon ? "crit" : "glance", 2200);
      spawnSparks(P.x, P.y - 16, iWon ? ["#fde047", "#f97316", "#ffffff", "#34d399"] : ["#94a3b8", "#e2e8f0"], iWon ? 26 : 12);
    }
  }

  function surrenderDuel() {
    const d = myDuel();
    if (!d || d.over) return;
    const opp = d.a === myId() ? d.b : d.a;
    Online.pvp("end", { id: d.id, win: opp, lose: myId(), reason: "giveup" });
  }

  // ===== Đòn đánh thường (Basic Attack — 0 Ki, hồi +7 Ki khi trúng, hiệu ứng kiếm theo trang bị Cửa hàng) =====
  const SWORD_THEME = {
    "kiem-bac":     ["#f8fafc", "#94a3b8", false],
    "kiem-ngoc":    ["#67e8f9", "#10b981", false],
    "kiem-doi":     ["#f1f5f9", "#38bdf8", true],
    "kiem-lua":     ["#fde047", "#ef4444", false],
    "kiem-bang":    ["#e0f2fe", "#38bdf8", false],
    "kiem-set":     ["#67e8f9", "#a855f7", false],
    "kiem-anhsang": ["#fffbeb", "#f59e0b", false],
  };

  function basicAttack() {
    if (!Lobby.me || Lobby.busy() || isStunned()) return false;
    if (hooks.busyNonCombat?.()) return false;
    const d = myDuel();
    if (d && (d.over || now() < d.fightAt)) return false;
    const t = now();
    if (t - lastBasicAt < BASIC_CD) return false;
    lastBasicAt = t;

    // Tự động hướng mặt về đối thủ đang đấu nếu đứng gần
    if (d) {
      const oppUid = d.a === myId() ? d.b : d.a;
      const op = posOf(oppUid);
      if (op && Math.hypot(op.x - P.x, op.y - P.y) <= BASIC_RANGE + 28) {
        const dx = op.x - P.x, dy = op.y - P.y;
        P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 2 : 3) : (dy >= 0 ? 0 : 1);
      }
    }

    const wp = Lobby.wallet?.worn?.weapon || "";
    Online.pvp("atk", { x: P.x, y: P.y, d: P.dir, wp });

    // Kiểm tra va chạm với đối thủ trong tầm chém hình quạt phía trước
    if (d && !d.over && t >= d.fightAt) {
      const oppUid = d.a === myId() ? d.b : d.a;
      const op = posOf(oppUid);
      if (op) {
        const [ux, uy] = P.dir === 0 ? [0, 1] : P.dir === 1 ? [0, -1] : P.dir === 2 ? [1, 0] : [-1, 0];
        const rx = op.x - P.x, ry = op.y - P.y;
        const fwd = rx * ux + ry * uy;
        const side = Math.abs(rx * (-uy) + ry * ux);
        if (fwd >= -8 && fwd <= BASIC_RANGE && side <= 32) {
          const res = reportHit(oppUid, { cdMs: BASIC_CD, scope: "single", stunMs: 0, freeKi: true, name: wp ? "Chém kiếm" : "Đánh thường" });
          if (res && res.kind !== "dodge") {
            gainKi(BASIC_KI_GAIN, false);
          }
        }
      }
    }
    return true;
  }

  // ===== Quản lý Tiêu hao Ki, Gây sát thương 5 bước & Hồi máu =====
  function addFloat(x, y, text, sub = "", kind = "hit", dur = 920) {
    floats.push({
      x: x + (Math.random() - 0.5) * 10,
      y,
      text, sub, kind,
      start: now(), dur,
      vx: (Math.random() - 0.5) * 10,
    });
  }

  function spawnSparks(x, y, cols, n = 10) {
    const t = now();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, sp = 24 + Math.random() * 46;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 12, col: cols[i % cols.length], sz: i % 3 === 0 ? 2.4 : 1.7, start: t, life: 320 + Math.random() * 200 });
    }
  }

  function gainKi(amount, showFloat = false) {
    if (!Lobby.me || amount <= 0) return;
    myStats = statsOf(myId());
    const prev = myKi;
    myKi = Math.min(myStats.ki, myKi + amount);
    if (showFloat && myKi - prev >= 4) {
      addFloat(P.x, P.y - 28, `+${Math.round(myKi - prev)} KI`, "", "ki", 850);
    }
  }

  function healSelf(hpPct = 0.35, kiGainAmt = 50) {
    if (!Lobby.me) return;
    myStats = statsOf(myId());
    const hpAdd = Math.max(1, Math.round(myStats.hp * hpPct));
    myHp = Math.min(myStats.hp, myHp + hpAdd);
    myKi = Math.min(myStats.ki, myKi + kiGainAmt);
    addFloat(P.x, P.y - 32, `+${hpAdd} HP`, kiGainAmt > 0 ? `+${kiGainAmt} KI` : "", "heal", 1100);
    const d = myDuel();
    if (d && !d.over) {
      fighterState.set(myId(), { hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
      Online.pvp("heal", { id: d.id, hpGain: hpAdd, kiGain: kiGainAmt, hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
    }
  }

  function trySpendKi(cost, label = "Chiêu thức") {
    if (!Lobby.me || cost <= 0) return true;
    const d = myDuel();
    if (d && (d.over || now() < d.fightAt)) return false; // chưa hết 3..2..1 chưa tung chiêu
    if (myKi + 0.25 < cost) {
      kiFlashUntil = now() + 520;
      playSfx("noki");
      addFloat(P.x, P.y - 30, `Thiếu Ki (${cost})`, "", "noki", 800);
      return false;
    }
    myKi = Math.max(0, myKi - cost);
    if (d && !d.over) {
      fighterState.set(myId(), { hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
    }
    return true;
  }

  function tryCast(skillCfg) {
    const budget = calcSkillBudget(skillCfg);
    return trySpendKi(budget.kiCost, skillCfg?.name);
  }

  // Người tấn công gọi hàm này khi chiêu chạm trúng đối thủ
  function reportHit(toUid, skillCfg = {}) {
    if (!canHit(myId(), toUid)) return null;
    const d = myDuel();
    if (!d) return null;

    // Giới hạn tối đa 4 mảnh đạn trúng trong cùng 1 lần tung chiêu mưa đạn (tránh 14 nắm đấm nhân 14 lần!)
    if (skillCfg.castKey) {
      const cnt = castHitTracker.get(skillCfg.castKey) || 0;
      const cap = skillCfg.maxHits || 4;
      if (cnt >= cap) return null;
      castHitTracker.set(skillCfg.castKey, cnt + 1);
    }

    const atkSt = statsOf(myId());
    const defSt = statsOf(toUid);
    const isPctTrue = Number.isFinite(skillCfg.pctMaxHp) && skillCfg.pctMaxHp > 0;
    const isFixedTrue = Number.isFinite(skillCfg.fixedTrueDmg) && skillCfg.fixedTrueDmg > 0;
    let res;
    if (isPctTrue) {
      res = {
        dmg: Math.max(1, Math.round(defSt.hp * skillCfg.pctMaxHp)),
        kind: skillCfg.kind || "nuke",
      };
    } else if (isFixedTrue) {
      res = {
        dmg: Math.max(1, Math.round(skillCfg.fixedTrueDmg)),
        kind: skillCfg.kind || "true500",
      };
    } else {
      const budget = calcSkillBudget(skillCfg);
      let prd = prdMap.get(myId());
      if (!prd) prdMap.set(myId(), (prd = { misses: 0 }));
      const guarding = !!hooks.isGuarding?.(toUid);
      res = rollDamage(atkSt, defSt, budget, { guarding, prd });
    }

    // Tính choáng PvP có giảm trừ chống khóa cứng liên hoàn (Diminishing Returns)
    let stun = 0;
    if (res.kind !== "dodge" && res.kind !== "block" && (skillCfg.stunMs || 0) > 0) {
      const t = now();
      const rawStun = Math.min(MAX_PVP_STUN, skillCfg.stunMs);
      const prevEnd = remoteStunEnd.get(toUid) || -99999;
      stun = (t - prevEnd < 1300) ? Math.round(rawStun * 0.5) : rawStun;
      remoteStunEnd.set(toUid, t + stun);
    }

    Online.pvp("hit", {
      id: d.id,
      to: toUid,
      dmg: res.dmg,
      kind: res.kind,
      sk: (skillCfg.name || "Chiêu").slice(0, 32),
      x: stun, // gửi thời gian choáng đồng bộ qua trường số x
      ...(skillCfg.unavoidable || isPctTrue || isFixedTrue ? { tru: 1 } : {}),
    });
    return res;
  }

  // ===== Xử lý gói tin Realtime PvP & Kết bạn =====
  Online.onPvp?.(ev => {
    const t = now();
    if (ev.k === "freq") {
      if (ev.to === myId()) {
        loadFriends();
        const o = Online.others.get(ev.from);
        if (o?.name) {
          pendingFriendToast = { from: ev.from, name: o.name, at: t };
          $("frdInvBody").innerHTML = `<b>${esc(o.name)}</b> muốn kết bạn với em!`;
          frdInviteEl.hidden = false;
        }
      }
      return;
    }
    if (ev.k === "facc") {
      if (ev.to === myId()) {
        loadFriends();
        const o = Online.others.get(ev.from);
        Lobby.toast(`💚 ${o?.name || "Bạn"} đã đồng ý kết bạn với em!`, 3400);
      }
      return;
    }
    if (ev.k === "atk") {
      const customAtk = hooks.onBasicAttack?.(ev.from, ev.x ?? P.x, ev.y ?? P.y, ev.d ?? 2);
      if (!customAtk) {
        const [c1, c2, twin] = SWORD_THEME[ev.wp] || ["#fef08a", "#f97316", false];
        slashes.push({ x: ev.x ?? P.x, y: ev.y ?? P.y, d: ev.d ?? 2, col1: c1, col2: c2, twin, start: t, dur: 230 });
      }
      if (Math.hypot((ev.x ?? P.x) - P.x, (ev.y ?? P.y) - P.y) < 240) playSfx("slash");
      return;
    }
    if (ev.k === "ask") {
      if (ev.to !== myId()) return;
      const o = Online.others.get(ev.from);
      if (!o?.name) return;
      if (myDuel() || pendingIn) {
        Online.pvp("no", { to: ev.from, id: ev.id, r: "busy" });
        return;
      }
      const st = statsOf(ev.from);
      pendingIn = { id: ev.id, from: ev.from, at: t };
      $("duelInvBody").innerHTML = `<b>${esc(o.name)}</b> <small>(Lv.${o.lv || 1} · ${st.role.name} · ⚡ ${fmtNum(st.cp)})</small> mời em thách đấu tự do toàn Làng Toán!`;
      inviteEl.hidden = false;
      playSfx("horn");
      return;
    }
    if (ev.k === "no") {
      if (ev.to === myId() && pendingOut && pendingOut.id === ev.id) {
        const o = Online.others.get(ev.from);
        pendingOut = null;
        if (!menuEl.hidden) renderTargetMenu();
        const msg = ev.r === "busy" ? `${o?.name || "Bạn"} đang bận thi đấu.` : `${o?.name || "Bạn"} chưa sẵn sàng đấu lúc này.`;
        Lobby.toast(`⚔️ ${msg}`, 2600);
      }
      return;
    }
    if (ev.k === "start") {
      if (!ev.id || !ev.a || !ev.b) return;
      const duel = {
        id: ev.id, arena: 0, a: ev.a, b: ev.b,
        aName: posOf(ev.a)?.name || "", bName: posOf(ev.b)?.name || "",
        startAt: t, fightAt: t + COUNTDOWN_MS, endsAt: t + COUNTDOWN_MS + MATCH_MS,
        over: false, winner: null, reason: null, finishAt: 0,
      };
      activeDuels.set(ev.id, duel);
      const stA = statsOf(ev.a), stB = statsOf(ev.b);
      fighterState.set(ev.a, { hp: stA.hp, maxHp: stA.hp, ki: stA.ki, maxKi: stA.ki });
      fighterState.set(ev.b, { hp: stB.hp, maxHp: stB.hp, ki: stB.ki, maxKi: stB.ki });

      if (ev.a === myId() || ev.b === myId()) {
        enterDuelAsParticipant(duel);
      }
      return;
    }
    if (ev.k === "hit") {
      const d = ev.id ? activeDuels.get(ev.id) : null;
      if (!d || d.over) return;
      const targetPos = posOf(ev.to);
      let dmg = Math.max(0, Math.round(ev.dmg || 0));
      let kind = ev.kind || "hit";
      let stunMs = Math.max(0, Math.round(ev.x || 0));

      // Nếu mục tiêu chính là mình: trừ HP thật, kiểm tra Đỡ đòn (trừ đòn xuyên giáp ev.tru) & báo HP chuẩn cho cả làng
      if (ev.to === myId()) {
        if (!ev.tru && kind !== "dodge" && kind !== "block" && hooks.isGuarding?.(myId())) {
          dmg = Math.max(1, Math.round(dmg * 0.25));
          kind = "block";
          stunMs = 0;
        }
        if (dmg > 0) {
          myHp = Math.max(0, myHp - dmg);
          hitFlashUntil = t + (kind === "nuke" ? 280 : 180);
          shakeAmp = kind === "nuke" ? 5.5 : (kind === "crit" ? 3.8 : 2.2);
          shakeUntil = t + (kind === "nuke" ? 380 : (kind === "crit" ? 260 : 160));
        }
        if (stunMs > 0 && myHp > 0) {
          const eff = (t - lastStunEnd < 1300) ? Math.round(stunMs * 0.5) : stunMs;
          combatStunUntil = Math.max(combatStunUntil, t + Math.min(MAX_PVP_STUN, eff));
          lastStunEnd = combatStunUntil;
        }
        myStats = statsOf(myId());
        fighterState.set(myId(), { hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
        Online.pvp("hp", { id: d.id, hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
        if (myHp <= 0) {
          const winUid = d.a === myId() ? d.b : d.a;
          Online.pvp("end", { id: d.id, win: winUid, lose: myId(), reason: "ko" });
        }
      } else if (dmg > 0) {
        // Khán giả & người đánh cập nhật tạm thanh máu trước khi gói hp phản hồi tới
        const cur = fighterState.get(ev.to);
        if (cur) cur.hp = Math.max(0, cur.hp - dmg);
      }

      if (targetPos) {
        if (kind === "dodge") {
          addFloat(targetPos.x, targetPos.y - 28, "🍃 NÉ!", "", "dodge", 860);
          if (Math.hypot(targetPos.x - P.x, targetPos.y - P.y) < 260) playSfx("dodge");
        } else if (kind === "block") {
          addFloat(targetPos.x, targetPos.y - 28, `🛡️ CHẶN ${dmg}`, "", "block", 900);
          spawnSparks(targetPos.x, targetPos.y - 14, ["#e2e8f0", "#38bdf8"], 8);
          if (Math.hypot(targetPos.x - P.x, targetPos.y - P.y) < 260) playSfx("hit");
        } else if (kind === "glance") {
          addFloat(targetPos.x, targetPos.y - 28, `SƯỢT ${dmg}`, "", "glance", 880);
          if (Math.hypot(targetPos.x - P.x, targetPos.y - P.y) < 260) playSfx("hit");
        } else if (kind === "nuke") {
          addFloat(targetPos.x, targetPos.y - 36, `☢️ -${dmg}!`, "TÊN LỬA -75% HP", "crit", 1450);
          spawnSparks(targetPos.x, targetPos.y - 14, ["#ffffff", "#fde047", "#f97316", "#ef4444"], 22);
        } else if (kind === "true500") {
          addFloat(targetPos.x, targetPos.y - 34, `🔫 -${dmg}!`, "SÁT THƯƠNG CHUẨN", "crit", 1300);
          spawnSparks(targetPos.x, targetPos.y - 14, ["#ffffff", "#fde047", "#e2e8f0", "#f97316"], 16);
        } else if (kind === "mg50") {
          addFloat(targetPos.x + (Math.random() - 0.5) * 20, targetPos.y - 26 - Math.random() * 12, `-${dmg}`, "", "crit", 680);
          spawnSparks(targetPos.x, targetPos.y - 12, ["#ffffff", "#fde047", "#f97316"], 6);
        } else if (kind === "crit") {
          addFloat(targetPos.x, targetPos.y - 32, `💥 ${dmg}!`, "CHÍ MẠNG", "crit", 1120);
          spawnSparks(targetPos.x, targetPos.y - 14, ["#fde047", "#f97316", "#ef4444", "#ffffff"], 16);
          if (Math.hypot(targetPos.x - P.x, targetPos.y - P.y) < 280) playSfx("crit");
        } else {
          addFloat(targetPos.x, targetPos.y - 28, `-${dmg}`, "", "hit", 880);
          spawnSparks(targetPos.x, targetPos.y - 14, ["#ffffff", "#fca5a5"], 8);
          if (Math.hypot(targetPos.x - P.x, targetPos.y - P.y) < 260) playSfx("hit");
        }
      }
      return;
    }
    if (ev.k === "hp") {
      if (Number.isFinite(ev.hp) && Number.isFinite(ev.maxHp)) {
        fighterState.set(ev.from, {
          hp: clamp(ev.hp, 0, ev.maxHp),
          maxHp: Math.max(1, ev.maxHp),
          ki: clamp(ev.ki ?? 100, 0, ev.maxKi ?? 100),
          maxKi: Math.max(1, ev.maxKi ?? 100),
        });
      }
      return;
    }
    if (ev.k === "heal") {
      if (Number.isFinite(ev.hp) && Number.isFinite(ev.maxHp)) {
        fighterState.set(ev.from, { hp: ev.hp, maxHp: ev.maxHp, ki: ev.ki ?? 100, maxKi: ev.maxKi ?? 100 });
      }
      if (ev.from !== myId()) {
        const p = posOf(ev.from);
        if (p && ev.hpGain > 0) addFloat(p.x, p.y - 30, `+${Math.round(ev.hpGain)} HP`, "", "heal", 1050);
      }
      return;
    }
    if (ev.k === "end") {
      const d = ev.id ? activeDuels.get(ev.id) : null;
      if (d && !d.over) {
        finishDuelLocal(d, ev.win, ev.lose, ev.reason || "ko");
      } else if (!d && ev.win && ev.lose) {
        const winP = posOf(ev.win), loseP = posOf(ev.lose);
        if (winP?.name && loseP?.name) {
          announceDuelWin(ev.id || `${ev.win}:${ev.lose}:${Math.floor(now() / 3000)}`, winP.name, loseP.name);
        }
      }
    }
  });

  // ===== Đấu tự do toàn bản đồ: không giới hạn phạm vi di chuyển =====
  function arenaBlocksOutsider() { return false; }

  function isStunned(uid = myId()) {
    if (uid !== myId()) return false;
    return now() < combatStunUntil;
  }

  function control() {
    if (!Lobby.me) return false;
    const d = myDuel();
    if (d && !d.over && now() < d.fightAt) {
      // Đang đếm ngược 3.. 2.. 1.. ngay tại chỗ trước khi chạy toàn map!
      P.vx = 0; P.vy = 0; P.step = 0;
      return true;
    }
    if (isStunned()) {
      P.vx = 0; P.vy = 0; P.step = 0;
      return true;
    }
    return false;
  }

  // ===== Cập nhật mỗi khung hình (Hồi Ki, HUD, Đồng hồ trận đấu, Hiệu ứng) =====
  let lastHudSig = "", lastStatsSig = "", lastVsAvSig = "", lastVsSig = "", lastTrailPct = "";
  function myStatsSig() {
    const w = Lobby.wallet?.worn;
    const wk = w ? `${w.hat || ""}|${w.glasses || ""}|${w.cape || ""}|${w.armor || ""}|${w.weapon || ""}` : "";
    return `${Lobby.me?.avatar || ""}|${Lobby.progress?.level || 1}|${wk}|${activeFormOf(myId()) || ""}`;
  }
  function tick(dt, t) {
    ensureMenuButtons();
    const uid = myId();
    if (uid !== loadedUid) {
      loadedUid = uid;
      lastStatsSig = ""; lastHudSig = ""; lastVsAvSig = ""; lastVsSig = ""; lastTrailPct = "";
      friendsMap.clear();
      activeDuels.clear();
      myDuelId = null;
      if (uid) {
        myStats = statsOf(uid);
        lastStatsSig = myStatsSig();
        myHp = myTrailHp = myStats.hp;
        myKi = myStats.ki;
        loadFriends();
      }
    }

    if (!uid) {
      hudEl.hidden = vsEl.hidden = atkBtn.hidden = menuEl.hidden = inviteEl.hidden = frdInviteEl.hidden = true;
      clearDuelWinBanner();
      return;
    }

    cleanupDuels(t);

    // Chỉ tính lại chỉ số tối đa khi thật sự đổi đồ / đổi nhân vật / lên cấp / biến hình (tránh chạy calcStats 60 lần/giây)
    const sSig = myStatsSig();
    if (sSig !== lastStatsSig) {
      lastStatsSig = sSig;
      const prevMaxHp = myStats.hp, prevMaxKi = myStats.ki;
      myStats = statsOf(uid);
      if (!myDuel()) {
        myHp = myStats.hp;
        if (myStats.ki > prevMaxKi) myKi = Math.min(myStats.ki, myKi + (myStats.ki - prevMaxKi));
      } else if (myStats.hp !== prevMaxHp && prevMaxHp > 0) {
        myHp = clamp(Math.round((myHp / prevMaxHp) * myStats.hp), 1, myStats.hp);
      }
    } else if (!myDuel()) {
      myHp = myStats.hp;
    }
    myHp = clamp(myHp, 0, myStats.hp);

    // Tự hồi Ki mượt theo giây (+ thưởng thêm +20 Ki/s khi đang gồng ki!)
    const extraCharge = hooks.isChargingKi?.() ? 20 : 0;
    myKi = clamp(myKi + (myStats.kiRegen + extraCharge) * dt, 0, myStats.ki);
    myTrailHp += (myHp - myTrailHp) * Math.min(1, dt * 6.5);

    // Hết hạn lời mời thách đấu 15s
    if (pendingIn) {
      const rem = Math.ceil((INVITE_MS - (t - pendingIn.at)) / 1000);
      if (rem <= 0) { pendingIn = null; inviteEl.hidden = true; }
      else $("duelInvLeft").textContent = rem + "s";
    }
    if (pendingOut && t - pendingOut.at > INVITE_MS) {
      pendingOut = null;
      if (!menuEl.hidden) renderTargetMenu();
    }
    if (pendingFriendToast && t - pendingFriendToast.at > 18000) {
      pendingFriendToast = null;
      frdInviteEl.hidden = true;
    }

    // Menu nhấp đúp bám theo đối thủ & tự đóng nếu đối thủ đi quá xa
    if (selectedUid && !menuEl.hidden) {
      const o = Online.others.get(selectedUid);
      if (!o?.has || Math.hypot(P.x - o.rx, P.y - o.ry) > MENU_KEEP_R || Lobby.busy()) closeTargetMenu();
      else positionTargetMenu();
    }

    // Xử lý trận đấu của mình (Hết giờ 90s -> phân thắng bại theo % HP còn lại!)
    const d = myDuel();
    const busy = Lobby.busy();
    hudEl.hidden = busy || !!d; // khi đang đấu đã có thanh VS lớn ở trên cùng
    atkBtn.hidden = busy || !d || d.over;
    if (!atkBtn.hidden) {
      const cdRem = BASIC_CD - (t - lastBasicAt);
      atkBtn.disabled = t < d.fightAt || cdRem > 0 || isStunned();
    }

    if (d) {
      vsEl.hidden = busy;
      fighterState.set(uid, { hp: myHp, maxHp: myStats.hp, ki: Math.round(myKi), maxKi: myStats.ki });
      const pA = posOf(d.a), pB = posOf(d.b);
      const sA = fighterState.get(d.a) || { hp: 1000, maxHp: 1000, ki: 100, maxKi: 100 };
      const sB = fighterState.get(d.b) || { hp: 1000, maxHp: 1000, ki: 100, maxKi: 100 };

      // Chỉ cập nhật avatar/tên VS khi thay đổi (tránh phá & tạo lại thẻ <img> 120 lần/giây!)
      const avSig = `${d.id}|${pA?.av || ""}|${pA?.name || ""}|${pB?.av || ""}|${pB?.name || ""}`;
      if (avSig !== lastVsAvSig) {
        lastVsAvSig = avSig;
        $("duelAvA").innerHTML = avatarHtml(pA?.av);
        $("duelAvB").innerHTML = avatarHtml(pB?.av);
        $("duelNmA").textContent = pA?.name || "Đấu thủ 1";
        $("duelNmB").textContent = pB?.name || "Đấu thủ 2";
        $("duelArTag").textContent = "ĐẤU TOÀN MAP";
      }

      let timerTxt = "";
      if (d.over) {
        const winNm = posOf(d.winner)?.name || "Chiến thắng";
        timerTxt = `🏆 ${winNm}`;
      } else if (t < d.fightAt) {
        const c = Math.ceil((d.fightAt - t) / 750);
        timerTxt = c >= 1 ? String(Math.min(3, c)) : "ĐẤU!";
      } else {
        const secLeft = Math.max(0, Math.ceil((d.endsAt - t) / 1000));
        timerTxt = secLeft + "s";
        if (secLeft <= 0 && d.a === uid) {
          const pctA = sA.hp / sA.maxHp, pctB = sB.hp / sB.maxHp;
          const win = pctA >= pctB ? d.a : d.b;
          Online.pvp("end", { id: d.id, win, lose: win === d.a ? d.b : d.a, reason: "time" });
        }
      }

      const hpA = Math.round(sA.hp), mHpA = Math.round(sA.maxHp), kiA = Math.round(sA.ki), mKiA = Math.round(sA.maxKi);
      const hpB = Math.round(sB.hp), mHpB = Math.round(sB.maxHp), kiB = Math.round(sB.ki), mKiB = Math.round(sB.maxKi);
      const vsSig = `${hpA}/${mHpA}|${kiA}/${mKiA}|${hpB}/${mHpB}|${kiB}/${mKiB}|${timerTxt}|${d.over ? 1 : 0}`;
      if (vsSig !== lastVsSig) {
        lastVsSig = vsSig;
        $("duelHpNumA").textContent = `${hpA}/${mHpA}`;
        $("duelHpNumB").textContent = `${hpB}/${mHpB}`;
        $("duelHpA").style.width = `${clamp((sA.hp / sA.maxHp) * 100, 0, 100).toFixed(1)}%`;
        $("duelHpB").style.width = `${clamp((sB.hp / sB.maxHp) * 100, 0, 100).toFixed(1)}%`;
        $("duelKiA").style.width = `${clamp((sA.ki / sA.maxKi) * 100, 0, 100).toFixed(1)}%`;
        $("duelKiB").style.width = `${clamp((sB.ki / sB.maxKi) * 100, 0, 100).toFixed(1)}%`;
        $("duelGiveUp").hidden = d.over;
        $("duelTimer").textContent = timerTxt;
      }
    } else {
      vsEl.hidden = true;
      lastVsAvSig = ""; lastVsSig = "";
      // Cập nhật cụm HUD Máu / Ki góc màn hình (chỉ ghi DOM khi số đổi để mượt 60 FPS)
      const hpInt = Math.round(myHp), kiInt = Math.round(myKi);
      const sig = `${myStats.role.id}|${myStats.cp}|${hpInt}/${myStats.hp}|${kiInt}/${myStats.ki}|${t < kiFlashUntil ? 1 : 0}`;
      if (sig !== lastHudSig) {
        lastHudSig = sig;
        const roleEl = $("cbtRole");
        roleEl.textContent = myStats.role.name;
        roleEl.style.setProperty("--rc", myStats.role.col);
        $("cbtCp").textContent = `⚡ ${fmtNum(myStats.cp)}`;
        $("cbtHpFill").style.width = `${clamp((myHp / myStats.hp) * 100, 0, 100).toFixed(1)}%`;
        $("cbtHpTxt").textContent = `${hpInt} / ${myStats.hp} HP`;
        $("cbtKiFill").style.width = `${clamp((myKi / myStats.ki) * 100, 0, 100).toFixed(1)}%`;
        $("cbtKiTxt").textContent = `${kiInt} / ${myStats.ki} Ki`;
        $("cbtKiBar").classList.toggle("flash", t < kiFlashUntil);
      }
      const trailPct = `${clamp((myTrailHp / myStats.hp) * 100, 0, 100).toFixed(1)}%`;
      if (trailPct !== lastTrailPct) {
        lastTrailPct = trailPct;
        $("cbtHpTrail").style.width = trailPct;
      }
    }

    // Dọn mảng hiệu ứng ngắn hạn
    for (let i = slashes.length - 1; i >= 0; i--) if (t - slashes[i].start >= slashes[i].dur) slashes.splice(i, 1);
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      if (t - f.start >= f.dur) floats.splice(i, 1);
      else f.x += f.vx * dt;
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      if (t - sp.start >= sp.life) { sparks.splice(i, 1); continue; }
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 90 * dt;
    }
  }

  // ===== Vẽ vòng chọn đối thủ & vòng hào quang đấu thủ toàn map =====
  function drawGround(g, t) {
    const { camX, camY } = view();
    g.save();
    // Vòng hào quang mỏng dưới chân 2 đấu thủ đang giao hữu toàn map
    const md = myDuel();
    if (md && !md.over) {
      for (const uid of [md.a, md.b]) {
        const p = posOf(uid);
        if (!p) continue;
        const sx = p.x - camX, sy = p.y - camY - 1;
        g.strokeStyle = uid === myId() ? "rgba(74, 222, 128, 0.72)" : "rgba(248, 113, 113, 0.85)";
        g.lineWidth = 1.3;
        g.beginPath();
        g.ellipse(sx, sy, 11 + Math.sin(t / 160) * 1, 4.8, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }

    // Vòng mục tiêu dưới chân đối thủ đang được nhấp đúp chọn
    if (selectedUid && !menuEl.hidden) {
      const o = Online.others.get(selectedUid);
      if (o?.has) {
        const sx = o.rx - camX, sy = o.ry - camY - 1;
        const pulse = 12 + Math.sin(t / 130) * 1.5;
        g.strokeStyle = "#fde047";
        g.lineWidth = 1.4;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.ellipse(sx, sy, pulse, pulse * 0.44, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    }
    g.restore();
  }

  // ===== Vẽ Lớp trên cùng: Chém kiếm cơ bản, Thanh HP/Ki mini trên đầu đấu thủ, Đếm ngược 3-2-1, Số sát thương bay nổi =====
  function drawOverlay(g, t) {
    const { camX, camY } = view();

    // 1. Vệt chém kiếm / quyền cước cơ bản
    for (const s of slashes) {
      const u = clamp((t - s.start) / s.dur, 0, 1);
      const sx = s.x - camX, sy = s.y - 14 - camY;
      const baseA = s.d === 2 ? 0 : s.d === 3 ? Math.PI : s.d === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const sweep = -1.15 + u * 2.3;
      g.save();
      g.globalAlpha = 1 - u * 0.75;
      g.strokeStyle = s.col2;
      g.lineWidth = 4.2 * (1 - u * 0.45);
      g.lineCap = "round";
      g.beginPath();
      g.arc(sx, sy, 22 + u * 5, baseA + sweep - 0.65, baseA + sweep + 0.55);
      g.stroke();

      g.strokeStyle = s.col1;
      g.lineWidth = 2.0 * (1 - u * 0.4);
      g.beginPath();
      g.arc(sx, sy, 22 + u * 5, baseA + sweep - 0.5, baseA + sweep + 0.5);
      g.stroke();

      if (s.twin) {
        g.strokeStyle = s.col1;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(sx, sy, 15 + u * 4, baseA - sweep - 0.45, baseA - sweep + 0.45);
        g.stroke();
      }
      g.restore();
    }

    // 2. Tia lửa va chạm
    if (sparks.length) {
      g.save();
      for (const sp of sparks) {
        const u = clamp((t - sp.start) / sp.life, 0, 1);
        g.globalAlpha = 1 - u;
        g.fillStyle = sp.col;
        g.fillRect(sp.x - camX, sp.y - camY, sp.sz, sp.sz);
      }
      g.restore();
    }

    // 3. Thanh Máu (HP) & Ki (MP) mini ngay dưới chân + Đếm ngược 3..2..1 trên Ruộng Đấu (cả đấu thủ lẫn khán giả đều thấy!)
    for (const d of activeDuels.values()) {
      for (const uid of [d.a, d.b]) {
        const p = posOf(uid), st = fighterState.get(uid);
        if (!p || !st) continue;
        const bx = Math.round(p.x - camX - 15), by = Math.round(p.y - camY + 3);
        const hpU = clamp(st.hp / st.maxHp, 0, 1), kiU = clamp(st.ki / st.maxKi, 0, 1);
        g.save();
        g.fillStyle = "rgba(9, 13, 26, 0.86)";
        g.fillRect(bx - 1, by - 1, 32, 7);
        g.fillStyle = uid === myId() ? "#22c55e" : "#ef4444";
        g.fillRect(bx, by, Math.round(30 * hpU), 3);
        g.fillStyle = "#38bdf8";
        g.fillRect(bx, by + 3.5, Math.round(30 * kiU), 1.5);
        g.restore();
      }

      if (!d.over && t < d.fightAt) {
        const pA = posOf(d.a), pB = posOf(d.b);
        const cx = pA && pB ? (pA.x + pB.x) * 0.5 : P.x;
        const cy = pA && pB ? (pA.y + pB.y) * 0.5 - 26 : P.y - 34;
        const rem = d.fightAt - t;
        const txt = rem > 1650 ? "3" : rem > 950 ? "2" : rem > 250 ? "1" : "ĐẤU!!";
        g.save();
        g.font = '900 16px "Be Vietnam Pro", system-ui, sans-serif';
        g.textAlign = "center";
        g.lineWidth = 3.5;
        g.strokeStyle = "#1a1025";
        g.strokeText(txt, cx - camX, cy - camY);
        g.fillStyle = txt === "ĐẤU!!" ? "#ef4444" : "#fde047";
        g.fillText(txt, cx - camX, cy - camY);
        g.restore();
      }
    }

    // 3B. Mũi tên chỉ hướng đối thủ khi rượt đuổi xa nhau trên bản đồ rộng 56x56!
    const md = myDuel();
    if (md && !md.over) {
      const oppUid = md.a === myId() ? md.b : md.a;
      const opp = posOf(oppUid);
      const { vw, vh } = view();
      if (opp) {
        const ox = opp.x - camX, oy = opp.y - 14 - camY;
        const offScreen = ox < 10 || ox > vw - 10 || oy < 18 || oy > vh - 10;
        if (offScreen) {
          const ang = Math.atan2(oy - vh / 2, ox - vw / 2);
          const margin = 22;
          const ix = clamp(vw / 2 + Math.cos(ang) * (vw / 2 - margin), margin, vw - margin);
          const iy = clamp(vh / 2 + Math.sin(ang) * (vh / 2 - margin), 46, vh - margin);
          const distM = Math.max(1, Math.round(Math.hypot(opp.x - P.x, opp.y - P.y) / 16));
          g.save();
          g.translate(ix, iy);
          g.rotate(ang);
          g.fillStyle = "#ef4444";
          g.strokeStyle = "#fde047";
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(8, 0); g.lineTo(-5, -5.5); g.lineTo(-2.5, 0); g.lineTo(-5, 5.5);
          g.closePath(); g.fill(); g.stroke();
          g.restore();
          g.save();
          g.font = '800 7.5px "Be Vietnam Pro", system-ui, sans-serif';
          g.textAlign = "center";
          g.lineWidth = 2.4;
          g.strokeStyle = "#090d1a";
          const lbl = `⚔️ ${distM}m`;
          g.strokeText(lbl, ix, iy + 13);
          g.fillStyle = "#fde047";
          g.fillText(lbl, ix, iy + 13);
          g.restore();
        }
      }
    }

    // 4. Hiệu ứng sao choáng PvP trên đầu bản thân & chớp đỏ nhẹ khi trúng đòn
    if (isStunned()) {
      const sx = P.x - camX, sy = P.y - 30 - camY;
      g.save();
      for (let i = 0; i < 3; i++) {
        const a = t / 105 + i * (Math.PI * 2 / 3);
        g.fillStyle = "#fde047";
        g.fillRect(sx + Math.cos(a) * 7 - 1, sy + Math.sin(a) * 2.5 - 1, 2, 2);
      }
      g.restore();
    }
    if (t < hitFlashUntil) {
      g.save();
      g.fillStyle = "rgba(239, 68, 68, 0.14)";
      g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      g.restore();
    }

    // 5. Số sát thương bay nổi (Trắng thường · Vàng to CRIT! · Xanh ngọc NÉ! · Bạc CHẶN · Xanh lá +HP)
    if (floats.length) {
      g.save();
      g.textAlign = "center";
      for (const f of floats) {
        const u = clamp((t - f.start) / f.dur, 0, 1);
        const pop = u < 0.16 ? 0.75 + (u / 0.16) * 0.4 : 1.0;
        const alpha = u > 0.72 ? (1 - u) / 0.28 : 1;
        const fx = f.x - camX, fy = f.y - u * (f.kind === "crit" ? 24 : 18) - camY;
        const isCrit = f.kind === "crit";
        const sz = Math.round((isCrit ? 12.5 : 9.5) * pop * 10) / 10;
        g.globalAlpha = alpha;
        g.font = `900 ${sz}px "Be Vietnam Pro", system-ui, sans-serif`;
        g.lineWidth = isCrit ? 3.2 : 2.5;
        g.strokeStyle = "#090d1a";
        g.strokeText(f.text, fx, fy);
        g.fillStyle = isCrit ? "#fde047"
          : f.kind === "dodge" ? "#67e8f9"
          : f.kind === "glance" ? "#bae6fd"
          : f.kind === "block" ? "#e2e8f0"
          : f.kind === "heal" ? "#4ade80"
          : f.kind === "ki" || f.kind === "noki" ? "#38bdf8"
          : "#ffffff";
        g.fillText(f.text, fx, fy);
        if (f.sub) {
          g.font = `800 6.5px "Be Vietnam Pro", system-ui, sans-serif`;
          g.lineWidth = 2;
          g.strokeText(f.sub, fx, fy - sz - 1);
          g.fillStyle = "#fb923c";
          g.fillText(f.sub, fx, fy - sz - 1);
        }
      }
      g.restore();
    }
  }

  function shake(t) {
    if (t >= shakeUntil || shakeAmp <= 0) return { x: 0, y: 0 };
    const k = clamp((shakeUntil - t) / 240, 0, 1);
    return { x: (Math.random() - 0.5) * shakeAmp * k, y: (Math.random() - 0.5) * shakeAmp * k };
  }

  const api = {
    ARENAS,
    setHooks(h) { hooks = h || {}; },
    isFriend: uid => friendsMap.get(uid)?.status === "accepted",
    inDuel: () => !!myDuel(),
    duelOpponent: () => { const d = myDuel(); return !d || d.over ? null : (d.a === myId() ? d.b : d.a); },
    isFighting,
    isCountdown,
    isStunned,
    canHit,
    trySpendKi,
    tryCast,
    gainKi,
    healSelf,
    reportHit,
    basicAttack,
    arenaBlocksOutsider,
    control,
    tick,
    drawGround,
    drawOverlay,
    shake,
    openStatsModal,
    openFriendsModal,
  };
  window.Combat = api;
  return api;
}
