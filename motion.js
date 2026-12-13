// Hiệu ứng phanh, quay đầu 180°, bụi gót chân & bóng chân động cho nhân vật tự thiết kế
// (giữ nguyên dáng đi/đứng thẳng sắc nét ban đầu, bỏ hoàn toàn độ nhún/co giãn gây cảm giác giật pixel).
export function initMotion({ D, O, clamp, view, JUMP_MS = 550 }) {
  const states = new Map();
  const dust = []; // { x, y, vx, vy, life, max, r, col }

  function getState(id) {
    let st = states.get(id);
    if (!st) {
      st = {
        lean: 0,
        wasAir: false,
        prevMoving: false, prevVx: 0, prevRun: 0,
        prevJumpAt: -1e9, lastDustAt: 0,
        seen: 0,
      };
      states.set(id, st);
    }
    return st;
  }

  function spawnDust(x, y, count = 3, spreadX = 16, vxBias = 0, vyBias = -4) {
    const cols = ["226,214,186", "205,190,158", "242,235,214"];
    for (let i = 0; i < count; i++) {
      const side = count === 1 ? (Math.random() - 0.5) * 2 : ((i / Math.max(1, count - 1)) * 2 - 1);
      dust.push({
        x: x + side * 3 + (Math.random() - 0.5) * 2,
        y: y - 1 + (Math.random() - 0.5) * 1.5,
        vx: vxBias + side * spreadX * (0.55 + Math.random() * 0.55),
        vy: vyBias - Math.random() * 5,
        life: 0,
        max: 0.28 + Math.random() * 0.18,
        r: 1.0 + Math.random() * 0.9,
        col: cols[i % cols.length],
      });
    }
  }

  // Giữ đúng nhịp bước gốc ban đầu của Làng Toán (đều, sắc nét, không giật)
  function strideFrame(kind, step) {
    return [0, 1, 0, 2][Math.floor(step) & 3];
  }

  function updateEntity(id, info, dt, t) {
    const st = getState(id);
    st.seen = t;
    const { x, y, vx = 0, vy = 0, step = 0, run = 0, jumpAt = -1e9, isNpc = false } = info;
    const moving = !isNpc && (Math.hypot(vx, vy) > 0.15 || step > 0);

    // Phanh dừng & quay đầu 180° + bụi gót chân khi chạy nhanh
    if (!isNpc) {
      if (st.prevMoving && !moving) {
        st.lean -= st.prevVx * (st.prevRun ? 0.11 : 0.05);
        if (st.prevRun) spawnDust(x, y, 4, 14, st.prevVx * 10, -5);
      } else if (st.prevMoving && moving && vx * st.prevVx < -0.45) {
        st.lean -= st.prevVx * 0.08;
        spawnDust(x, y, 4, 15, st.prevVx * 14, -5);
      }
      if (moving && run && t - st.lastDustAt > 175) {
        st.lastDustAt = t;
        spawnDust(x - vx * 4, y, 1, 6, -vx * 12, -3);
      }
    }

    // Bụi đất nhẹ lúc bật nhảy & tiếp đất
    const ju = (t - jumpAt) / JUMP_MS;
    const inJump = !isNpc && ju > 0 && ju < 1;
    if (!isNpc && jumpAt !== st.prevJumpAt && inJump) {
      st.prevJumpAt = jumpAt;
      spawnDust(x, y, 4, 18, 0, -4);
    }
    if (st.wasAir && !inJump) spawnDust(x, y, 4, 20, 0, -5);
    st.wasAir = inJump;

    // Nghiêng nhẹ khi chạy ngang & hồi êm khi phanh/quay đầu (đứng yên hoặc đi dọc = 0)
    const targetLean = moving && Math.abs(vx) > 0.15 ? vx * (run ? 0.11 : 0.035) : 0;
    st.lean += (targetLean - st.lean) * Math.min(1, dt * 15);
    if (Math.abs(st.lean) < 0.002 && targetLean === 0) st.lean = 0;

    st.prevMoving = moving;
    st.prevVx = vx;
    st.prevRun = run;
  }

  function tick(dt, t, selfInfo, friends, npcs) {
    if (selfInfo) updateEntity("__me__", selfInfo, dt, t);
    if (friends) for (const [uid, o] of friends) updateEntity(uid, o, dt, t);
    if (npcs) for (let i = 0; i < npcs.length; i++) updateEntity("npc_" + i, { x: npcs[i].x, y: npcs[i].y, kind: npcs[i].kind, isNpc: true }, dt, t);
    for (const [k, st] of states) if (t - st.seen > 5000) states.delete(k);
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.life += dt;
      if (p.life >= p.max) { dust.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.90; p.vy *= 0.92;
    }
  }

  function drawDust(g) {
    if (!dust.length) return;
    const { camX, camY } = view();
    g.save();
    for (const p of dust) {
      const a = 1 - p.life / p.max;
      const r = p.r + p.life * 2.2;
      g.fillStyle = `rgba(${p.col},${(a * 0.58).toFixed(2)})`;
      g.beginPath();
      g.arc(p.x - camX, p.y - camY, r, 0, 7);
      g.fill();
    }
    g.restore();
  }

  function drawAnimated(g, im, x, y, lift, id, fly = false) {
    const { camX, camY } = view();
    const st = id ? states.get(id) : null;
    const lean = st ? st.lean : 0;

    // Bóng chân động theo độ cao bay/nhảy
    const shScale = clamp(1 - lift / 46, 0.45, 1);
    const rx = (fly ? 5.0 : 6.0) * shScale;
    const ry = (fly ? 1.8 : 2.0) * shScale;
    g.save();
    g.fillStyle = fly ? `rgba(20,50,70,${(0.24 * shScale).toFixed(2)})` : `rgba(30,20,10,${(0.30 * shScale).toFixed(2)})`;
    g.beginPath();
    g.ellipse(Math.round(x) - camX, Math.round(y) - camY - 1, rx, ry, 0, 0, 7);
    g.fill();
    g.restore();

    const snap = v => Math.round(v * D) / D;
    const fx = snap(x) - camX;
    const fy = snap(y) - camY - lift;
    const dw = im.width / D, dh = im.height / D;
    const footOff = (im.height - O) / D;

    if (!lean) {
      g.drawImage(im, fx - dw / 2, fy - footOff, dw, dh);
      return;
    }
    g.save();
    g.translate(fx, fy);
    g.rotate(lean);
    g.drawImage(im, -dw / 2, -footOff, dw, dh);
    g.restore();
  }

  return { tick, strideFrame, drawDust, drawAnimated };
}
