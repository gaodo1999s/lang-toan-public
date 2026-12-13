// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Hệ thống Lướt Ván trên Hồ Bơi Nghỉ Dưỡng (ho-boi.js):
// - Giữ nguyên 100% nhân vật mặc định gốc (2D, MUGEN Hi-DPI & mọi trang bị đang đeo).
// - Khi nhân vật bước xuống mặt nước Hồ Bơi (PW), tự động bung Ván Lướt Sóng Pro Pixel-Art 2x dưới chân
//   (4 mẫu ván xịn theo phong cách từng nhân vật: Fiery Flame, Tropical Sunset Hibiscus, Lightning Cyan-Gold, Retro Teal-Cream),
//   xoay mượt 8 hướng + bồng bềnh trên sóng, rẽ sóng chữ V trắng muốt, bắn đuôi nước rooster-tail khi giữ Shift,
//   quả bóng bãi biển tương tác & âm thanh lướt nước chuẩn iOS Safari (window.LT_AUDIO).

export function initHoBoi(E) {
  const { T, D, P, Lobby, Online, clamp, view, PW } = E;

  const WX0 = PW.x0 * T, WY0 = PW.y0 * T;
  const WX1 = (PW.x0 + PW.w) * T, WY1 = (PW.y0 + PW.h) * T;

  const inPool = (x, y) => x > WX0 + 2 && x < WX1 - 2 && y > WY0 + 3 && y < WY1 - 1;
  // Chặn xe cộ (xe đạp, ô tô, máy cày...) chạy xuống lòng hồ; người đi bộ xuống lướt ván tự do!
  const blocksVeh = (x, y) => x > WX0 - 6 && x < WX1 + 6 && y > WY0 - 6 && y < WY1 + 4;

  // 4 dòng ván lướt sóng Pro theo phong cách từng nhân vật
  const BOARD_STYLE = {
    riku: "flame", nova: "flame",
    honami: "sunset", nane: "sunset", nene: "sunset",
    kai: "lightning", kaito: "lightning",
    ichika: "retro", shiho: "retro",
  };

  // ===== Âm thanh lướt sóng & bắn nước chuẩn iOS Safari (window.LT_AUDIO.ctx()) =====
  function playSplashSfx(big = true) {
    try {
      const ctx = window.LT_AUDIO?.ctx?.();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.004;
      const dur = big ? 0.30 : 0.16;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.min(1, u * 7) * Math.PI * 0.5) * Math.pow(1 - u, 1.4);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(big ? 980 : 1450, t0);
      bp.frequency.exponentialRampToValueAtTime(380, t0 + dur);
      bp.Q.value = 0.9;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(big ? 0.22 : 0.11, t0);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
      src.start(t0);

      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(big ? 165 : 290, t0 + 0.01);
      o.frequency.exponentialRampToValueAtTime(big ? 520 : 620, t0 + 0.13);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(big ? 0.12 : 0.06, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.17);
    } catch (_) {}
  }

  function playCarveSfx(fast = false) {
    try {
      const ctx = window.LT_AUDIO?.ctx?.();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.004;
      const dur = fast ? 0.16 : 0.19;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(fast ? 2100 : 1350, t0);
      bp.frequency.exponentialRampToValueAtTime(fast ? 1100 : 720, t0 + dur);
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(fast ? 0.095 : 0.055, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(t0);
    } catch (_) {}
  }

  // ===== Trạng thái từng người lướt ván, vệt sóng rẽ nước, giọt bắn & bóng bãi biển =====
  const ripples = [];   // { x, y, r0, r1, t0, life }
  const wakes = [];     // { x, y, vx, vy, r, col, t0, life } — bọt sóng rẽ chữ V sau đuôi ván
  const splashes = [];  // { x, y, vx, vy, vz, z, r, col, t0, life } — tia nước bắn rooster-tail & nhảy lên ván
  const riders = new Map(); // uid -> { wasIn, ang, prevAng, lastWake, lastRip, lastSfx, phase, seen }
  const ball = { x: WX0 + (WX1 - WX0) * 0.72, y: WY0 + (WY1 - WY0) * 0.42, vx: 0, vy: 0, rot: 0 };

  function dirToAngle(d) {
    return d === 0 ? Math.PI * 0.5 : d === 1 ? -Math.PI * 0.5 : d === 2 ? 0 : Math.PI;
  }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawnSplash(x, y, count = 10, big = true) {
    const t = performance.now();
    ripples.push({ x, y, r0: 5, r1: big ? 23 : 14, t0: t, life: big ? 660 : 440 });
    if (big) ripples.push({ x, y, r0: 2, r1: 15, t0: t + 100, life: 520 });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const sp = (big ? 26 : 15) + Math.random() * (big ? 32 : 18);
      splashes.push({
        x: x + Math.cos(a) * 4,
        y: y + Math.sin(a) * 2.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.55,
        vz: (big ? 62 : 34) + Math.random() * 28,
        z: 1,
        r: big ? (1.1 + Math.random() * 1.1) : (0.85 + Math.random() * 0.8),
        col: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#cffafe" : "#67e8f9",
        t0: t,
        life: (big ? 420 : 280) + Math.random() * 130,
      });
    }
  }

  function spawnRoosterTail(x, y, ang, run) {
    const t = performance.now();
    const backX = -Math.cos(ang), backY = -Math.sin(ang);
    const tailX = x + backX * 11, tailY = y + backY * 6.5;
    // 2 nhánh sóng bọt chữ V mở góc ±30° từ đuôi ván
    for (const side of [-1, 1]) {
      const wa = ang + Math.PI + side * 0.52;
      const sp = (run ? 24 : 14) + Math.random() * 10;
      wakes.push({
        x: tailX + Math.cos(wa) * 2,
        y: tailY + Math.sin(wa) * 1.5,
        vx: Math.cos(wa) * sp,
        vy: Math.sin(wa) * sp * 0.6,
        r: run ? (2.3 + Math.random() * 1.1) : (1.7 + Math.random() * 0.8),
        col: Math.random() < 0.65 ? "#ffffff" : "#a5f3fc",
        t0: t,
        life: run ? 560 : 440,
      });
    }
    // Bắn tia nước gà trống (rooster-tail spray) phía sau vây lái khi giữ Shift lướt siêu tốc!
    if (run) {
      for (let i = 0; i < 2; i++) {
        const sa = ang + Math.PI + (Math.random() - 0.5) * 0.55;
        const sp = 28 + Math.random() * 22;
        splashes.push({
          x: tailX,
          y: tailY,
          vx: Math.cos(sa) * sp,
          vy: Math.sin(sa) * sp * 0.55,
          vz: 38 + Math.random() * 26,
          z: 1.5,
          r: 1.0 + Math.random() * 0.9,
          col: i === 0 ? "#ffffff" : "#67e8f9",
          t0: t,
          life: 280 + Math.random() * 130,
        });
      }
    }
  }

  function updateRider(uid, x, y, dir, vx, vy, run, isMe, dt, t) {
    const inside = inPool(x, y);
    let st = riders.get(uid);
    if (!st) {
      st = { wasIn: inside, ang: dirToAngle(dir), lastWake: t, lastRip: t, lastSfx: t, phase: Math.random() * 6.28, seen: t };
      riders.set(uid, st);
    }
    st.seen = t;
    const nearMe = isMe || Math.hypot(x - P.x, y - P.y) < 340;
    const moving = Math.hypot(vx, vy) > 0.15;

    if (inside && !st.wasIn) {
      st.ang = moving ? Math.atan2(vy, vx) : dirToAngle(dir);
      spawnSplash(x, y, 12, true);
      if (nearMe) playSplashSfx(true);
    } else if (!inside && st.wasIn) {
      spawnSplash(x, y, 6, false);
      if (nearMe) playSplashSfx(false);
    }
    st.wasIn = inside;

    if (inside) {
      // Xoay mũi ván mượt theo đúng hướng 8 chiều đang lướt!
      const targetAng = moving ? Math.atan2(vy, vx) : dirToAngle(dir);
      const diff = wrapAngle(targetAng - st.ang);
      st.ang = wrapAngle(st.ang + diff * Math.min(1, dt * 14));
      // Nếu cua gấp khi đang chạy nhanh -> bắn cánh sóng rẽ nước cực ngầu!
      if (moving && Math.abs(diff) > 0.7 && t - st.lastSfx > 220) {
        spawnSplash(x, y, 5, false);
        if (nearMe) playCarveSfx(true);
        st.lastSfx = t;
      }

      if (moving) {
        const wakeGap = run ? 48 : 85;
        if (t - st.lastWake >= wakeGap) {
          st.lastWake = t;
          spawnRoosterTail(x, y, st.ang, run);
        }
        const sfxGap = run ? 260 : 460;
        if (t - st.lastSfx >= sfxGap) {
          st.lastSfx = t;
          if (nearMe) playCarveSfx(!!run);
        }
      } else if (t - st.lastRip >= 820) {
        st.lastRip = t;
        ripples.push({ x, y: y + 1, r0: 6, r1: 15, t0: t, life: 740 });
      }

      // Lướt ván đụng bóng bãi biển -> hất bóng trôi bồng bềnh!
      const dx = ball.x - x, dy = ball.y - y;
      const d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 14) {
        const push = (moving ? (run ? 88 : 54) : 20) * (1 - d / 14);
        ball.vx += (dx / d) * push;
        ball.vy += (dy / d) * push;
      }
    }
  }

  function tick(dt, t = performance.now(), busyMe = false) {
    if (Lobby.me && !busyMe) {
      updateRider("__me__", P.x, P.y, P.dir, P.vx, P.vy, P.run, true, dt, t);
    }
    for (const [uid, o] of Online.others) {
      if (!o?.has || o.ex?.m) continue;
      updateRider(uid, o.rx, o.ry, o.dir, o.vx || 0, o.vy || 0, o.run, false, dt, t);
    }
    for (const [k, st] of riders) if (t - st.seen > 6000) riders.delete(k);

    // Quả bóng bãi biển tương tác trong hồ
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.28, dt);
    ball.vy *= Math.pow(0.28, dt);
    ball.rot += Math.hypot(ball.vx, ball.vy) * dt * 0.14;
    if (ball.x < WX0 + 10) { ball.x = WX0 + 10; ball.vx = Math.abs(ball.vx) * 0.68; }
    if (ball.x > WX1 - 10) { ball.x = WX1 - 10; ball.vx = -Math.abs(ball.vx) * 0.68; }
    if (ball.y < WY0 + 12) { ball.y = WY0 + 12; ball.vy = Math.abs(ball.vy) * 0.68; }
    if (ball.y > WY1 - 8)  { ball.y = WY1 - 8;  ball.vy = -Math.abs(ball.vy) * 0.68; }

    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t0 > ripples[i].life) ripples.splice(i, 1);
    for (let i = wakes.length - 1; i >= 0; i--) {
      const w = wakes[i];
      if (t - w.t0 > w.life) { wakes.splice(i, 1); continue; }
      w.x += w.vx * dt; w.y += w.vy * dt;
      w.vx *= Math.pow(0.18, dt); w.vy *= Math.pow(0.18, dt);
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      if (t - sp.t0 > sp.life) { splashes.splice(i, 1); continue; }
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      sp.vz -= 225 * dt;
      sp.z = Math.max(0, sp.z + sp.vz * dt);
    }
  }

  // ===== Vẽ Ván Lướt Sóng Pro Pixel-Art (tỉ lệ 2.7:1, mũi nhọn, đuôi xẻ V, đệm chống trượt, 4 họa tiết xịn!) =====
  function traceBoardPath(g, L, W) {
    // Tọa độ cục bộ: mũi ván tại (+L, 0), đuôi xẻ V (swallow tail) tại (-L, 0), bề rộng tối đa W*2
    g.beginPath();
    g.moveTo(L, 0);                                                      // mũi ván nhọn bo sắc
    g.bezierCurveTo(L * 0.55, -W * 1.05, -L * 0.35, -W * 1.08, -L, -W * 0.64); // rail trên
    g.lineTo(-L * 0.78, 0);                                              // rãnh đuôi xẻ chữ V (swallow tail)
    g.lineTo(-L, W * 0.64);                                              // góc đuôi dưới
    g.bezierCurveTo(-L * 0.35, W * 1.08, L * 0.55, W * 1.05, L, 0);      // rail dưới
    g.closePath();
  }

  function drawSurfboard(g, style, sx, sy, ang, moving, run, bob, t) {
    const L = 15.5; // nửa chiều dài ván (tổng dài ~31 world px — nổi bật, cân đối hoàn hảo dưới chân nhân vật!)
    const W = 5.6;  // nửa bề rộng ván (tổng rộng ~11.2 world px)

    g.save();
    g.translate(sx, sy + 0.4 + bob);

    // 1. Ánh xanh ngọc rẽ nước & bóng đổ mềm dưới mép ván (phối cảnh 3/4 nén trục Y 0.68)
    g.save();
    g.scale(1, 0.68);
    g.rotate(ang);
    // Hào quang xanh ngọc trượt dưới thân ván
    g.fillStyle = run ? "rgba(103, 232, 249, 0.45)" : "rgba(56, 189, 248, 0.30)";
    traceBoardPath(g, L + 2.2, W + 2.0);
    g.fill();
    // Bóng đổ tối dưới bụng ván
    g.fillStyle = "rgba(12, 42, 68, 0.38)";
    g.translate(0, 2.4);
    traceBoardPath(g, L + 0.5, W + 0.4);
    g.fill();
    g.restore();

    // 2. Bọt trắng ôm sát mũi ván rẽ nước khi đang lướt!
    if (moving) {
      g.save();
      g.scale(1, 0.68);
      g.rotate(ang);
      g.strokeStyle = run ? "rgba(255, 255, 255, 0.92)" : "rgba(240, 253, 250, 0.72)";
      g.lineWidth = run ? 1.8 : 1.2;
      g.beginPath();
      g.moveTo(L + 1.5, 0);
      g.quadraticCurveTo(L * 0.6, -W - 2.2, -L * 0.2, -W - 2.6);
      g.moveTo(L + 1.5, 0);
      g.quadraticCurveTo(L * 0.6, W + 2.2, -L * 0.2, W + 2.6);
      g.stroke();
      g.restore();
    }

    // 3. Thân ván lướt sóng Pro (nén phối cảnh 3/4 Y = 0.68 rồi xoay theo hướng lướt)
    g.save();
    g.scale(1, 0.68);
    g.rotate(ang);

    // Dày thành ván 3D phía dưới (rail thickness)
    g.save();
    g.translate(0, 1.5);
    g.fillStyle = "#111827";
    traceBoardPath(g, L, W);
    g.fill();
    g.restore();

    // Clip mặt trên ván để vẽ họa tiết Pro siêu sắc nét!
    g.save();
    traceBoardPath(g, L, W);
    g.clip();

    if (style === "flame") {
      // === MẪU 1: FIERY FLAME PRO (Obsidian đen bóng + Ngọn lửa vàng-cam-đỏ cực cháy!) ===
      const bg = g.createLinearGradient(-L, 0, L, 0);
      bg.addColorStop(0, "#111827");
      bg.addColorStop(0.55, "#1e293b");
      bg.addColorStop(1, "#3b0764");
      g.fillStyle = bg;
      g.fillRect(-L - 2, -W - 2, L * 2 + 4, W * 2 + 4);
      // Lưỡi lửa đỏ-cam-vàng bùng từ mũi ván ngược ra sau!
      g.fillStyle = "#ef4444";
      g.beginPath();
      g.moveTo(L + 1, -W); g.lineTo(L + 1, W);
      g.lineTo(-4, W * 0.85); g.lineTo(2, W * 0.35); g.lineTo(-7, 0); g.lineTo(2, -W * 0.35); g.lineTo(-4, -W * 0.85);
      g.closePath(); g.fill();
      g.fillStyle = "#f97316";
      g.beginPath();
      g.moveTo(L + 1, -W * 0.72); g.lineTo(L + 1, W * 0.72);
      g.lineTo(1, W * 0.55); g.lineTo(5, W * 0.2); g.lineTo(-2, 0); g.lineTo(5, -W * 0.2); g.lineTo(1, -W * 0.55);
      g.closePath(); g.fill();
      g.fillStyle = "#fde047";
      g.beginPath();
      g.moveTo(L + 1, -W * 0.4); g.lineTo(L + 1, W * 0.4);
      g.lineTo(5, W * 0.22); g.lineTo(3, 0); g.lineTo(5, -W * 0.22);
      g.closePath(); g.fill();
      // Viền sọc vàng kim dọc giữa thân
      g.fillStyle = "rgba(250, 204, 21, 0.75)";
      g.fillRect(-L, -0.5, L * 1.4, 1.0);
    } else if (style === "sunset") {
      // === MẪU 2: TROPICAL SUNSET HIBISCUS (Hoàng hôn Vàng -> Cam -> Hồng San Hô + Hoa Dâm Bụt trắng!) ===
      const bg = g.createLinearGradient(-L, 0, L, 0);
      bg.addColorStop(0, "#ec4899");
      bg.addColorStop(0.42, "#fb7185");
      bg.addColorStop(0.74, "#fb923c");
      bg.addColorStop(1, "#fef08a");
      g.fillStyle = bg;
      g.fillRect(-L - 2, -W - 2, L * 2 + 4, W * 2 + 4);
      // Gân giữa màu kem ấm
      g.fillStyle = "rgba(255, 247, 237, 0.8)";
      g.fillRect(-L, -0.55, L * 2, 1.1);
      // Hoa dâm bụt nhiệt đới 5 cánh trắng + nhụy vàng gần mũi ván!
      const hx = 6.2, hy = -1.1;
      g.fillStyle = "#fffbeb";
      for (let k = 0; k < 5; k++) {
        const ha = (k / 5) * Math.PI * 2;
        g.beginPath(); g.arc(hx + Math.cos(ha) * 1.8, hy + Math.sin(ha) * 1.8, 1.4, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "#facc15";
      g.beginPath(); g.arc(hx, hy, 1.0, 0, Math.PI * 2); g.fill();
      // 2 sọc trắng thanh lịch phía đuôi
      g.fillStyle = "rgba(255, 255, 255, 0.82)";
      g.fillRect(-9.5, -W, 1.6, W * 2);
      g.fillRect(-6.8, -W, 0.9, W * 2);
    } else if (style === "lightning") {
      // === MẪU 3: LIGHTNING CYAN-GOLD RACING (Xanh Cobalt / Trắng + Tia chớp Xanh Ngọc & Vàng Kim!) ===
      const bg = g.createLinearGradient(-L, 0, L, 0);
      bg.addColorStop(0, "#0f172a");
      bg.addColorStop(0.45, "#1d4ed8");
      bg.addColorStop(1, "#38bdf8");
      g.fillStyle = bg;
      g.fillRect(-L - 2, -W - 2, L * 2 + 4, W * 2 + 4);
      // Hai dải đua trắng-ngọc sắc lẹm dọc thân
      g.fillStyle = "#e0f2fe";
      g.fillRect(-L, -2.6, L * 2, 1.3);
      g.fillRect(-L, 1.3, L * 2, 1.3);
      // Tia sét vàng kim chéo giữa thân ván!
      g.fillStyle = "#fde047";
      g.beginPath();
      g.moveTo(10, -1.6); g.lineTo(3, 0.6); g.lineTo(5.2, 0.6);
      g.lineTo(-2.5, 2.8); g.lineTo(1.5, -0.3); g.lineTo(-0.8, -0.3);
      g.closePath(); g.fill();
    } else {
      // === MẪU 4: CLASSIC RETRO TEAL-CREAM (Kem Ấm + 2 sọc Xanh Ngọc Lam + Gân gỗ!) ===
      g.fillStyle = "#fef3c7";
      g.fillRect(-L - 2, -W - 2, L * 2 + 4, W * 2 + 4);
      // Mũi ván sơn xanh ngọc cổ điển
      g.fillStyle = "#0d9488";
      g.fillRect(6.5, -W - 1, L, W * 2 + 2);
      // 2 sọc xanh ngọc & cam san hô chạy dọc mặt ván
      g.fillStyle = "#14b8a6";
      g.fillRect(-L, -3.2, L * 2, 1.6);
      g.fillRect(-L, 1.6, L * 2, 1.6);
      g.fillStyle = "#f97316";
      g.fillRect(-L, -0.65, L * 2, 1.3);
    }

    // Đệm chống trượt đen (Tail Traction Pad) đặt chuẩn phía đuôi ván
    g.fillStyle = "rgba(15, 23, 42, 0.85)";
    g.beginPath();
    g.moveTo(-L + 1.5, -W * 0.48);
    g.lineTo(-4.5, -W * 0.56);
    g.lineTo(-4.5, W * 0.56);
    g.lineTo(-L + 1.5, W * 0.48);
    g.lineTo(-L + 3.2, 0);
    g.closePath();
    g.fill();
    // Gân nổi chống trượt trên đệm đuôi
    g.strokeStyle = "rgba(148, 163, 184, 0.45)";
    g.lineWidth = 0.6;
    for (let px = -L + 4; px <= -5.5; px += 2.0) {
      g.beginPath(); g.moveTo(px, -W * 0.42); g.lineTo(px, W * 0.42); g.stroke();
    }

    // Vệt bóng phản chiếu nắng sáng dọc rail trên giúp ván bóng loáng chuẩn ván Pro!
    g.strokeStyle = "rgba(255, 255, 255, 0.52)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(L * 0.85, -0.7);
    g.quadraticCurveTo(L * 0.1, -W * 0.82, -L * 0.65, -W * 0.55);
    g.stroke();

    g.restore(); // kết thúc clip mặt ván

    // Viền ngoài ván sắc nét (nổi bật tuyệt đối trên nền nước xanh ngọc!)
    g.strokeStyle = "#0f172a";
    g.lineWidth = 1.35;
    traceBoardPath(g, L, W);
    g.stroke();

    g.restore(); // kết thúc transform ván
    g.restore();
  }

  // ===== Vẽ lớp mặt nước: sóng đồng tâm, vệt bọt chữ V & quả bóng bãi biển tương tác =====
  function drawWaterFx(g, t = performance.now()) {
    const { camX, camY, vw, vh } = view();
    const px = WX0 - camX, py = WY0 - camY, pw = WX1 - WX0, ph = WY1 - WY0;
    if (px + pw <= -30 || px >= vw + 30 || py + ph <= -30 || py >= vh + 30) return;

    g.save();
    // 1. Vòng sóng đồng tâm lan tỏa
    for (const r of ripples) {
      const u = clamp((t - r.t0) / r.life, 0, 1);
      if (u <= 0) continue;
      const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - u, 2));
      g.strokeStyle = `rgba(240, 253, 250, ${(1 - u) * 0.72})`;
      g.lineWidth = 1.2 * (1 - u * 0.35);
      g.beginPath();
      g.ellipse(r.x - camX, r.y - camY, rad, rad * 0.48, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // 2. Vệt bọt sóng chữ V rẽ nước tan dần sau đuôi ván lướt sóng!
    for (const w of wakes) {
      const u = clamp((t - w.t0) / w.life, 0, 1);
      g.globalAlpha = (1 - u) * 0.82;
      g.fillStyle = w.col;
      g.beginPath();
      g.arc(w.x - camX, w.y - camY, w.r * (0.65 + u * 0.75), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // 3. Quả bóng bãi biển tương tác trong hồ
    const bx = ball.x - camX;
    const by = ball.y - camY + Math.sin(t / 520) * 1.1;
    g.fillStyle = "rgba(7, 89, 133, 0.34)";
    g.beginPath(); g.ellipse(bx, by + 3, 5.2, 2.4, 0, 0, Math.PI * 2); g.fill();
    g.save();
    g.translate(bx, by);
    g.rotate(ball.rot);
    g.fillStyle = "#fde047";
    g.beginPath(); g.arc(0, 0, 4.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ef4444";
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 4.6, 0, Math.PI * 0.66); g.closePath(); g.fill();
    g.fillStyle = "#2563eb";
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 4.6, Math.PI, Math.PI * 1.66); g.closePath(); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(0, 0, 1.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(15,23,42,.55)"; g.lineWidth = 0.7;
    g.beginPath(); g.arc(0, 0, 4.6, 0, Math.PI * 2); g.stroke();
    g.restore();

    g.restore();
  }

  // ===== Vẽ tia nước bắn tung tóe (lớp overlay trên nhân vật) =====
  function drawOverlay(g, t = performance.now()) {
    if (!splashes.length) return;
    const { camX, camY } = view();
    g.save();
    for (const sp of splashes) {
      const u = clamp((t - sp.t0) / sp.life, 0, 1);
      g.globalAlpha = 1 - u * u;
      g.fillStyle = sp.col;
      g.beginPath();
      g.arc(sp.x - camX, sp.y - sp.z - camY, sp.r * (1 - u * 0.3), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // Vẽ chiếc ván lướt sóng NGAY DƯỚI CHÂN nhân vật mặc định gốc (không đổi hay cởi trang phục!)
  function drawBoardUnder(g, av, x, y, dir, vx, vy, run, uid, t, busy = false) {
    if (busy || !inPool(x, y)) return false;
    const { camX, camY } = view();
    const st = riders.get(uid);
    const phase = st?.phase || 0;
    const ang = st ? st.ang : dirToAngle(dir);
    const bob = Math.sin(t / 280 + phase) * 1.1;
    const moving = Math.hypot(vx || 0, vy || 0) > 0.15;
    const style = BOARD_STYLE[av] || "sunset";
    drawSurfboard(g, style, Math.round(x * D) / D - camX, Math.round(y * D) / D - camY, ang, moving, !!run, bob, t);
    return true;
  }

  // Độ nâng nhẹ để hai bàn chân nhân vật đứng bám chắc ngay chính giữa mặt ván lướt sóng!
  function boardLift(x, y, uid, t, busy = false) {
    if (busy || !inPool(x, y)) return 0;
    const st = riders.get(uid);
    const phase = st?.phase || 0;
    return 0.6 - Math.sin(t / 280 + phase) * 1.1;
  }

  // Tốc độ lướt ván trên mặt hồ: êm nhanh hơn đi bộ (1.15x WALK), giữ Shift tăng tốc lướt sóng (1.28x RUN)!
  function speedMul(x, y, run) {
    if (!inPool(x, y)) return 1;
    return run ? 1.28 : 1.15;
  }

  return {
    inPool,
    blocksVeh,
    speedMul,
    tick,
    drawWaterFx,
    drawBoardUnder,
    boardLift,
    drawOverlay,
  };
}
