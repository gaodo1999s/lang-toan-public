// Áo giáp (6 mẫu) & Kiếm (7 mẫu) bán ở cửa hàng (shop.js).
// Tự canh theo điểm neo vai (cape[0]) và tâm ngang (cx) của từng nhân vật nên MỌI nhân vật trong làng đều đeo đẹp!
export function initGear({ R }) {
  const G = "#e3b43c", GL = "#fff0a8", GD = "#a97a1e", SILVER = "#c9ced8";
  const PAL = {
    "giap-bac":      { m: "#c8ced9", l: "#f0f3f8", d: "#8791a4", t: G,        gem: "#38bdf8", gemL: "#e0f2fe" },
    "giap-den":      { m: "#34353f", l: "#585a69", d: "#1a1b22", t: "#a855f7", gem: "#c084fc", gemL: "#f3e8ff" },
    "giap-rung":     { m: "#3f7d47", l: "#6db574", d: "#234f2a", t: G,        gem: "#4ade80", gemL: "#dcfce7" },
    "giap-rong":     { m: "#b91c1c", l: "#ef4444", d: "#6b0f1a", t: "#fbbf24", gem: "#ff7a18", gemL: "#fef08a" },
    "giap-bang":     { m: "#22a8d8", l: "#9ef0ff", d: "#165c82", t: "#e0f7ff", gem: "#38e8ff", gemL: "#ffffff" },
    "giap-hoangkim": { m: "#eab308", l: "#fef08a", d: "#a16207", t: "#ffffff", gem: "#f97316", gemL: "#fffbeb" },
  };

  function armor(g, id, X, Y, dir, a = null) {
    const p = PAL[id];
    if (!p) return;
    const cxOff = (a?.cx ?? 16) - 16;
    const syOff = a?.cape ? a.cape[0] - 22 : 0;
    const r = (c, x, y, w, h) => R(g, c, Math.round(X + cxOff + x), Math.round(Y + syOff + y), w, h);
    const side = dir === 2, front = dir === 0;
    const x0 = side ? 11 : 10, w = side ? 11 : 12;

    // thân giáp ngực + váy giáp
    if (front) {
      r(p.m, 10, 23, 4, 1); r(p.m, 18, 23, 4, 1);
      r(p.m, 10, 24, 5, 1); r(p.m, 17, 24, 5, 1);
      r(p.m, 10, 25, 12, 8);
    } else {
      r(p.m, x0, 23, w, 10);
    }
    r(p.m, x0 + 1, 33, w - 2, 2);
    r(p.d, x0 + w - 3, 25, 3, 8); r(p.d, x0 + w - 4, 33, 2, 2);
    r(p.l, x0, 25, 1, 7); r(p.l, x0, 23, 4, 1);
    r(p.t, x0, 33, w, 1); // thắt lưng giáp

    if (front) {
      r(p.d, 15, 25, 1, 8);
      if (id === "giap-bac") {
        r(G, 15, 27, 2, 1); r(G, 14, 28, 4, 2); r(G, 15, 30, 2, 1); r(GL, 15, 28, 1, 1);
      } else if (id === "giap-den") {
        for (let i = 0; i < 5; i++) { r(p.t, 13 + i, 26 + i, 1, 1); r(p.t, 18 - i, 26 + i, 1, 1); }
        r(p.gem, 15, 28, 2, 2); r(p.gemL, 15, 28, 1, 1);
      } else if (id === "giap-rung") {
        r(G, 15, 26, 2, 1); r(G, 14, 27, 4, 3); r(G, 15, 30, 2, 1); r(GL, 15, 27, 1, 1);
      } else if (id === "giap-rong") {
        // vảy rồng chữ V + lõi ngọc lửa rồng
        r(p.t, 11, 25, 10, 1); r(p.t, 12, 31, 8, 1);
        r(p.gem, 14, 27, 4, 3); r(p.gemL, 15, 27, 2, 2);
      } else if (id === "giap-bang") {
        // lõi tinh thể pha lê băng hình thoi sáng
        r(p.t, 15, 26, 2, 1); r(p.gem, 14, 27, 4, 3); r(p.t, 15, 30, 2, 1); r(p.gemL, 15, 27, 1, 2);
        r(p.l, 11, 26, 1, 4); r(p.l, 20, 26, 1, 4);
      } else if (id === "giap-hoangkim") {
        // ấn ký mặt trời hoàng kim + viền bạch kim
        r(p.t, 10, 25, 12, 1); r(p.t, 15, 26, 2, 6); r(p.t, 12, 28, 8, 2);
        r(p.gem, 15, 28, 2, 2); r(p.gemL, 15, 28, 1, 1);
      }
    } else if (dir === 1) {
      r(p.d, 15, 24, 1, 9);
      if (id === "giap-rong" || id === "giap-bang" || id === "giap-hoangkim") {
        r(p.t, 14, 26, 4, 4); r(p.gem, 15, 27, 2, 2);
      }
    }

    // giáp vai 2 bên (có gai/cánh đặc trưng cho từng loại cao cấp)
    const pauld = mirror => {
      const rows = [[7, 4], [6, 5], [5, 6], [5, 5], [6, 3]];
      rows.forEach(([x, wd], i) => {
        const xx = mirror ? 32 - x - wd : x;
        r(p.m, xx, 22 + i, wd, 1);
        if (i === 0) r(p.l, xx, 22 + i, Math.min(wd, 3), 1);
        if (i === 4) r(p.d, xx, 22 + i, wd, 1);
      });
      if (id === "giap-den") r(SILVER, mirror ? 24 : 7, 23, 1, 1);
      if (id === "giap-rung") r(p.l, mirror ? 27 : 4, 25, 1, 1);
      if (id === "giap-rong") { r(p.t, mirror ? 26 : 4, 21, 2, 2); r(p.gemL, mirror ? 27 : 4, 20, 1, 1); }
      if (id === "giap-bang") { r(p.gemL, mirror ? 27 : 4, 21, 1, 3); r(p.t, mirror ? 26 : 5, 22, 1, 2); }
      if (id === "giap-hoangkim") { r(p.t, mirror ? 25 : 5, 21, 2, 1); r(p.l, mirror ? 27 : 4, 22, 1, 3); }
    };
    if (side) {
      [[14, 4], [13, 6], [13, 6], [14, 5], [14, 4]].forEach(([x, wd], i) => {
        r(p.m, x, 22 + i, wd, 1);
        if (i === 0) r(p.l, x, 22, 3, 1);
        if (i === 4) r(p.d, x, 26, wd, 1);
      });
      if (id === "giap-rong" || id === "giap-hoangkim") r(p.t, 15, 21, 3, 1);
      if (id === "giap-bang") r(p.gemL, 15, 21, 2, 2);
    } else {
      pauld(false); pauld(true);
    }
  }

  // ===== 7 mẫu Kiếm pixel sắc nét =====
  const BLADE = {
    "kiem-bac":     { a: "#f1f5fa", b: "#94a3b8", g: G,         gl: GL,        hi: "#ffffff" },
    "kiem-ngoc":    { a: "#c9fcff", b: "#22b8cf", g: "#2a2a33", gl: "#f2c94c", hi: "#ffffff" },
    "kiem-doi":     { a: "#e8edf4", b: "#8b98b0", g: GD,        gl: GL,        hi: "#ffffff" },
    "kiem-lua":     { a: "#fef08a", b: "#ef4444", g: "#f59e0b", gl: "#fff7ae", hi: "#ffffff" },
    "kiem-bang":    { a: "#ecfeff", b: "#38bdf8", g: "#bae6fd", gl: "#ffffff", hi: "#ffffff" },
    "kiem-set":     { a: "#e0f2fe", b: "#6366f1", g: "#facc15", gl: "#fef9c3", hi: "#38e8ff" },
    "kiem-anhsang": { a: "#fffbeb", b: "#f59e0b", g: "#fde047", gl: "#ffffff", hi: "#ffffff" },
  };

  function blade(g, id, x, y, out, len) {
    const p = BLADE[id];
    if (!p) return;
    if (id === "kiem-doi") {
      R(g, p.g, x - 1, y, 4, 1);
      for (let i = 1; i <= len; i++) {
        const cv = i > len - 3 ? out * (i > len - 1 ? 2 : 1) : 0, xx = x + cv;
        R(g, p.a, xx, y + i, 1, 1); R(g, p.b, xx + 1, y + i, 1, 1);
      }
      return;
    }
    // chắn kiếm
    R(g, p.g, x - 2, y, 6, 1); R(g, p.gl, x - 1, y, 4, 1);
    if (id === "kiem-anhsang") {
      R(g, p.g, x - 2, y - 1, 1, 1); R(g, p.g, x + 3, y - 1, 1, 1);
      R(g, p.hi, x, y, 2, 1);
    }
    // lưỡi kiếm
    R(g, p.a, x, y + 1, 1, len);
    R(g, p.b, x + 1, y + 1, 1, Math.max(1, len - 1));
    R(g, p.hi, x, y + 2, 1, Math.min(3, len - 2));
    if (id === "kiem-lua") {
      for (let i = 2; i < len; i += 3) R(g, "#ff7a18", x + (i % 2 ? 2 : -1), y + i, 1, 2);
    } else if (id === "kiem-bang") {
      R(g, "#7dd3fc", x - 1, y + 3, 1, 2); R(g, "#ffffff", x, y + len, 1, 1);
    } else if (id === "kiem-set") {
      for (let i = 2; i < len - 1; i += 3) R(g, "#38e8ff", x + (i % 2 ? -1 : 2), y + i, 1, 1);
    } else if (id === "kiem-anhsang") {
      R(g, "#fde047", x - 1, y + 2, 1, Math.max(1, len - 4));
      R(g, "#fffbeb", x, y + 1, 2, len);
    }
  }

  function weapon(g, id, X, Y, dir, f, a = null) {
    const cxOff = (a?.cx ?? 16) - 16;
    const syOff = a?.cape ? a.cape[0] - 22 : 0;
    const twin = id === "kiem-doi", ay = d => 23 + syOff + d, len = id === "kiem-anhsang" ? 10 : 8;
    const hands = dir === 2 ? [[15 + (f === 1 ? 2 : f === 2 ? -2 : 0) + 1, ay(0), 1]]
      : twin ? [[6, ay(f === 2 ? 1 : 0), -1], [24, ay(f === 1 ? 1 : 0), 1]]
      : dir === 1 ? [[24, ay(f === 1 ? 1 : 0), 1]] : [[6, ay(f === 2 ? 1 : 0), -1]];
    for (const [bx, by, out] of hands) blade(g, id, Math.round(X + cxOff + bx), Math.round(Y + by + 12), out, len);
  }

  function weaponIcon(g, id) {
    const p = BLADE[id] || BLADE["kiem-bac"];
    R(g, p.g, 14, 2, 2, 2); R(g, "#6a4326", 14, 4, 2, 4);
    blade(g, id, 14, 8, 1, 16);
  }

  return { armor, weapon, weaponIcon };
}
