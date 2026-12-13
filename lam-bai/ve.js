// Bút nháp trên đề: bút 3 màu, tẩy, kẻ thẳng nét liền / nét đứt, các hình không gian (lập phương, chóp tam giác, chóp tứ giác,
// chóp cụt, cầu, trụ, lăng trụ tam giác).
// Hình không gian vẽ theo phép chiếu song song như sách giáo khoa: cạnh khuất nét đứt, cạnh thấy nét liền.
// Nét vẽ chỉ lưu trên máy học sinh (localStorage), không gửi lên máy chủ và không tính vào bài làm.
// Toạ độ chuẩn hoá theo bề rộng trang (x, y đều chia cho bề rộng) nên trang phóng to / thu nhỏ vẫn đúng chỗ.
(() => {
  const COLORS = [["#111111", "Đen"], ["#d61f26", "Đỏ"], ["#14903a", "Xanh lá"]];
  // nét, chữ, tẩy, cỡ hình tính theo điểm ảnh màn hình (CSS px) để trên điện thoại vẫn đọc được, không teo theo bề rộng trang
  const DEF = 170, MIN = 36, TAP = 12, ERASE = 12, LABEL = 13, FONT = 15;
  const pages = [];                      // { cv, g, n }
  let data = {}, key = null, tool = "scroll", color = COLORS[0][0], hist = [], cur = null;

  const strokes = n => (data[n] ||= []);
  const save = () => { if (!key) return true; try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch (e) { return false; } };
  const snap = n => hist.push({ n, prev: strokes(n).slice() });

  // ===== Hình không gian: trả về các đoạn s [x1, y1, x2, y2, nétĐứt], cung elip a [tâmX, tâmY, rx, ry, gócĐầu, gócCuối, nétĐứt],
  //       chấm tròn d [x, y] và nhãn l [chữ, x, y, hướngX, hướngY]. V là toạ độ các điểm (điểm không có trong dirs thì không ghi nhãn) =====
  function fig(V, edges, dirs, extra = {}) {
    const s = edges.map(([a, b, d]) => [...V[a], ...V[b], d ? 1 : 0]);
    const l = Object.entries(dirs).map(([k, [dx, dy]]) => { const m = Math.hypot(dx, dy); return [k, V[k][0], V[k][1], +(dx / m).toFixed(3), +(dy / m).toFixed(3)]; });   // nhãn lệch khỏi đỉnh theo hướng (dx, dy)
    return { s, l, a: extra.a || [], d: extra.d || [] };
  }
  const TAU = 2 * Math.PI;
  const FIGS = {
    // hình lập phương ABCD.A'B'C'D': mặt trước ABB'A' là hình vuông thật, chiều sâu xiên 45° và bằng nửa cạnh; D khuất
    cube(x, y, w, h) {
      const k = 0.354, a = Math.min(w, h) / (1 + k), o = a * k, A = [x, y + a + o];
      const V = { A, B: [A[0] + a, A[1]], C: [A[0] + a + o, A[1] - o], D: [A[0] + o, A[1] - o] };
      for (const p of "ABCD") V[p + "'"] = [V[p][0], V[p][1] - a];
      return fig(V, [["A", "B"], ["B", "C"], ["C", "D", 1], ["D", "A", 1], ["A'", "B'"], ["B'", "C'"], ["C'", "D'"], ["D'", "A'"], ["A", "A'"], ["B", "B'"], ["C", "C'"], ["D", "D'", 1]],
        { A: [-1, 0.6], B: [1, 0.6], C: [1, 0.2], D: [-1, -0.35], "A'": [-1, -0.2], "B'": [0.7, 1], "C'": [1, -0.6], "D'": [-0.4, -1] });
    },
    // hình chóp tam giác S.ABC: B ở phía trước nên cạnh đáy AC khuất
    tri(x, y, w, h) {
      const V = { S: [x + 0.42 * w, y], A: [x, y + 0.74 * h], B: [x + 0.38 * w, y + h], C: [x + w, y + 0.7 * h] };
      return fig(V, [["S", "A"], ["S", "B"], ["S", "C"], ["A", "B"], ["B", "C"], ["A", "C", 1]], { S: [0, -1], A: [-1, 0], B: [0, 1], C: [1, 0] });
    },
    // hình chóp tứ giác S.ABCD như hình trong sách: B, C ở phía trước, A (sau trái) và D (sau phải); A khuất nên SA, AB, AD nét đứt
    quad(x, y, w, h) {
      const V = { S: [x + 0.498 * w, y], A: [x + 0.306 * w, y + 0.67 * h], B: [x, y + h], C: [x + 0.692 * w, y + h], D: [x + w, y + 0.67 * h] };
      return fig(V, [["B", "C"], ["C", "D"], ["S", "B"], ["S", "C"], ["S", "D"], ["S", "A", 1], ["A", "B", 1], ["A", "D", 1]],
        { S: [0, -1], A: [-1, -0.4], B: [-1, 0.5], C: [0.4, 1], D: [1, 0] });
    },
    // hình chóp cụt tứ giác đều ABCD.A'B'C'D': đáy trên là đáy dưới thu nhỏ 0,55 lần rồi nâng lên; D khuất nên DA, DC, DD' nét đứt
    frus(x, y, w, h) {
      const Cb = [0.51, 0.816], Ct = [0.585, 0.102], k = 0.55, b = { A: [0, 1], B: [0.706, 1], C: [1, 0.632], D: [0.333, 0.632] }, V = {};
      for (const p of "ABCD") { const [u, v] = b[p]; V[p] = [x + u * w, y + v * h]; V[p + "'"] = [x + (Ct[0] + k * (u - Cb[0])) * w, y + (Ct[1] + k * (v - Cb[1])) * h]; }
      return fig(V, [["A", "B"], ["B", "C"], ["C", "D", 1], ["D", "A", 1], ["A'", "B'"], ["B'", "C'"], ["C'", "D'"], ["D'", "A'"], ["A", "A'"], ["B", "B'"], ["C", "C'"], ["D", "D'", 1]],
        { A: [-1, 0.5], B: [1, 0.6], C: [1, 0.2], D: [-1, -0.3], "A'": [-1, -0.2], "B'": [1, 0.7], "C'": [1, -0.5], "D'": [-0.5, -1] });
    },
    // hình cầu tâm O bán kính R: đường xích đạo nửa sau nét đứt, nửa trước nét liền; bán kính OE nét đứt
    sph(x, y, w, h) {
      const R = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2, ry = R * 0.3;
      const V = { O: [cx, cy], E: [cx + R, cy], R: [cx + R / 2, cy] };
      return fig(V, [["O", "E", 1]], { R: [0, -1] }, { a: [[cx, cy, R, R, 0, TAU, 0], [cx, cy, R, ry, Math.PI, TAU, 1], [cx, cy, R, ry, 0, Math.PI, 0]], d: [V.O, V.E] });
    },
    // hình trụ bán kính r, chiều cao h: đáy dưới nửa sau nét đứt; trục và bán kính đáy nét đứt, có dấu vuông góc
    cyl(x, y, w, h) {
      const rx = w / 2, cx = x + rx, ry = Math.min(rx * 0.3, h * 0.18), ct = y + ry, cb = y + h - ry, m = Math.min(0.014, rx * 0.25);
      const V = { T: [cx, ct], B: [cx, cb], TR: [cx + rx, ct], BR: [cx + rx, cb], TL: [cx - rx, ct], BL: [cx - rx, cb], r: [cx + rx / 2, ct], h: [cx, (ct + cb) / 2], m1: [cx, cb - m], m2: [cx + m, cb - m], m3: [cx + m, cb] };
      return fig(V, [["TL", "BL"], ["TR", "BR"], ["T", "TR"], ["T", "B", 1], ["B", "BR", 1], ["m1", "m2"], ["m2", "m3"]], { r: [0, -1], h: [-1, 0] },
        { a: [[cx, ct, rx, ry, 0, TAU, 0], [cx, cb, rx, ry, 0, Math.PI, 0], [cx, cb, rx, ry, Math.PI, TAU, 1]] });
    },
    // lăng trụ tam giác ABC.A'B'C': đáy ABC có B ở phía trước nên cạnh đáy AC khuất, nét đứt
    pri(x, y, w, h) {
      const d = Math.min(0.2 * w, 0.4 * h), bx = x + 0.4 * w, V = { A: [x, y + h - d], C: [x + w, y + h - d], B: [bx, y + h], "A'": [x, y], "C'": [x + w, y], "B'": [bx, y + d] };
      return fig(V, [["A'", "C'"], ["A'", "B'"], ["B'", "C'"], ["A", "A'"], ["C", "C'"], ["B", "B'"], ["A", "B"], ["B", "C"], ["A", "C", 1]],
        { "A'": [-1, -0.6], "B'": [0.8, 1], "C'": [1, -0.6], A: [-1, 0.5], B: [0, 1], C: [1, 0.5] });
    },
  };

  // ===== Vẽ =====
  const pics = new Map();       // ảnh đã giải mã, theo chuỗi dữ liệu
  const picture = src => { let im = pics.get(src); if (!im) { im = new Image(); im.onload = renderAll; im.src = src; pics.set(src, im); } return im; };
  function draw(g, s, W, k) {   // k: điểm ảnh canvas trên mỗi điểm ảnh màn hình
    if (s.k === "img") {        // câu đề chụp sang bảng nháp
      const im = picture(s.src); if (im.naturalWidth) g.drawImage(im, s.x * W, s.y * W, s.w * W, s.h * W);
      g.setLineDash([]); g.strokeStyle = "#c9d2e0"; g.lineWidth = k; g.strokeRect(s.x * W, s.y * W, s.w * W, s.h * W);
      return;
    }
    if (s.k === "rect") {       // khung đang kéo của công cụ Chụp câu
      const [x0, y0] = s.a, [x1, y1] = s.b;
      g.setLineDash([6 * k, 4 * k]); g.strokeStyle = "#1d4ed8"; g.lineWidth = 1.5 * k; g.fillStyle = "rgba(29,78,216,.08)";
      g.fillRect(x0 * W, y0 * W, (x1 - x0) * W, (y1 - y0) * W); g.strokeRect(x0 * W, y0 * W, (x1 - x0) * W, (y1 - y0) * W);
      return;
    }
    g.strokeStyle = g.fillStyle = s.c; g.lineCap = g.lineJoin = "round";
    g.lineWidth = k * (s.k === "pen" ? 2.2 : 1.7);
    const seg = (x1, y1, x2, y2, d) => { g.setLineDash(d ? [6 * k, 4.5 * k] : []); g.beginPath(); g.moveTo(x1 * W, y1 * W); g.lineTo(x2 * W, y2 * W); g.stroke(); };
    if (s.k === "pen") {
      const p = s.p; g.setLineDash([]); g.beginPath(); g.moveTo(p[0][0] * W, p[0][1] * W);
      if (p.length < 3) for (const q of p.length > 1 ? p.slice(1) : [[p[0][0] + 0.0005, p[0][1]]]) g.lineTo(q[0] * W, q[1] * W);
      else { for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0] * W, p[i][1] * W, ((p[i][0] + p[i + 1][0]) / 2) * W, ((p[i][1] + p[i + 1][1]) / 2) * W); g.lineTo(p.at(-1)[0] * W, p.at(-1)[1] * W); }
      g.stroke();
    } else if (s.k === "seg") seg(...s.a, ...s.b, s.d);
    else {
      const arc = ([cx, cy, rx, ry, a0, a1, d]) => { g.setLineDash(d ? [6 * k, 4.5 * k] : []); g.beginPath(); g.ellipse(cx * W, cy * W, rx * W, ry * W, 0, a0, a1); g.stroke(); };
      const arcs = s.a || [];                             // hình cũ đã lưu trong máy chưa có cung / chấm
      for (const q of s.s) if (!q[4]) seg(...q);          // nét đứt vẽ trước, nét liền đè lên
      for (const q of arcs) if (q[6]) arc(q);
      for (const q of s.s) if (q[4]) seg(...q);
      for (const q of arcs) if (!q[6]) arc(q);
      g.setLineDash([]);
      for (const [x, y] of s.d || []) { g.beginPath(); g.arc(x * W, y * W, 2.8 * k, 0, TAU); g.fill(); } g.font = `italic ${Math.round(FONT * k)}px "Times New Roman", Times, serif`; g.textAlign = "center"; g.textBaseline = "middle";
      for (const [t, x, y, dx = 0, dy = 0] of s.l) g.fillText(t, x * W + dx * LABEL * k, y * W + dy * LABEL * k);
    }
  }
  function render(pg, extra) {
    const { cv, g } = pg, W = cv.width, k = W / (cv.clientWidth || W / 2);   // bảng nháp đang ẩn: vẽ tạm, mở ra sẽ vẽ lại
    g.clearRect(0, 0, W, cv.height);
    const a = strokes(pg.n);
    for (const s of a) if (s.k === "img") draw(g, s, W, k);      // ảnh nằm dưới, nét vẽ đè lên
    for (const s of a) if (s.k !== "img") draw(g, s, W, k);
    if (extra) draw(g, extra, W, k);
  }
  const renderAll = () => pages.forEach(pg => render(pg));
  let rz = 0; addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(renderAll); });   // xoay máy / đổi cỡ cửa sổ: giữ nét dày đúng

  // ===== Tẩy: xoá cả nét / cả hình chạm vào =====
  const dseg = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hits(s, x, y, r) {
    if (s.k === "img") return false;                                  // tẩy không xoá ảnh đề (xoá bằng Hoàn tác / Xoá hết)
    if (s.k === "pen") return s.p.some((q, i) => dseg(x, y, ...q, ...(s.p[i + 1] || q)) < r);
    if (s.k === "seg") return dseg(x, y, ...s.a, ...s.b) < r;
    const near = q => dseg(x, y, q[0], q[1], q[2], q[3]) < r;
    return s.s.some(near) || (s.a || []).some(([cx, cy, rx, ry, a0, a1]) => {     // cung elip: thử 28 đoạn nhỏ dọc cung
      let p = null;
      for (let i = 0; i <= 28; i++) { const t = a0 + ((a1 - a0) * i) / 28, q = [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; if (p && dseg(x, y, ...p, ...q) < r) return true; p = q; }
      return false;
    });
  }
  function erase(pg, x, y) {
    const a = strokes(pg.n), keep = a.filter(s => !hits(s, x, y, ERASE / (pg.cv.clientWidth || 1000)));
    if (keep.length !== a.length) { data[pg.n] = keep; render(pg); cur.changed = true; }
  }

  // ===== Chạm / chuột / bút cảm ứng =====
  const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  function shape(kind, [x0, y0], [x1, y1], cw) {   // cw: bề rộng trang trên màn hình (CSS px)
    let x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
    if (w < TAP / cw && h < TAP / cw) { w = h = Math.min(0.45, DEF / cw); x = x0 - w / 2; y = y0 - h / 2; }      // chạm một cái: hình cỡ mặc định quanh chỗ chạm
    w = Math.max(w, MIN / cw); h = Math.max(h, MIN / cw);
    return { k: "fig", c: color, ...FIGS[kind](x, y, w, h) };
  }
  function line([x0, y0], [x1, y1], dash) {
    const ang = Math.abs(Math.atan2(y1 - y0, x1 - x0)) % (Math.PI / 2);
    if (ang < 0.07) y1 = y0; else if (Math.PI / 2 - ang < 0.07) x1 = x0;               // gần ngang / dọc thì kéo thẳng hẳn
    return { k: "seg", c: color, d: dash ? 1 : 0, a: [x0, y0], b: [x1, y1] };
  }
  function preview(pg, p) {
    if (tool === "clip") return { k: "rect", a: cur.p0, b: p };
    if (tool === "line" || tool === "dash") return line(cur.p0, p, tool === "dash");
    if (FIGS[tool]) return shape(tool, cur.p0, p, pg.cv.clientWidth || 1000);
  }
  function down(pg, e) {
    if (tool === "scroll" || cur || (tool === "clip" && !pg.src)) return;    // chụp chỉ trên trang đề
    e.preventDefault(); try { pg.cv.setPointerCapture(e.pointerId); } catch (err) {}   // kéo ra ngoài trang vẫn vẽ tiếp
    const p = pos(pg.cv, e);
    snap(pg.n);
    cur = { pg, id: e.pointerId, p0: p, pen: tool === "pen" ? { k: "pen", c: color, p: [p] } : null };
    if (tool === "eraser") erase(pg, ...p);
    else if (cur.pen) render(pg, cur.pen);
  }
  function move(pg, e) {
    if (!cur || cur.pg !== pg || e.pointerId !== cur.id) return;
    const co = e.getCoalescedEvents?.(), evs = co?.length ? co : [e];      // các điểm trung gian giữa hai khung hình cho nét mượt
    if (tool === "eraser") for (const ev of evs) erase(pg, ...pos(pg.cv, ev));
    else if (cur.pen) { for (const ev of evs) cur.pen.p.push(pos(pg.cv, ev)); render(pg, cur.pen); }
    else render(pg, preview(pg, pos(pg.cv, e)));
  }
  function up(pg, e) {
    if (!cur || cur.pg !== pg || e.pointerId !== cur.id) return;
    if (tool === "clip") { const p0 = cur.p0; hist.pop(); cur = null; render(pg); return clip(pg, p0, pos(pg.cv, e)); }
    const s = cur.pen || (tool === "eraser" ? null : preview(pg, pos(pg.cv, e)));
    if (s) { if (s.k === "pen") s.p = s.p.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]); strokes(pg.n).push(s); }
    else if (!cur.changed) hist.pop();                                                // tẩy mà không trúng gì: bỏ bước hoàn tác thừa
    cur = null; render(pg); save();
  }

  function attachPage(wrap, pc, n) {
    const cv = document.createElement("canvas"); cv.className = "ink"; cv.width = pc.width; cv.height = pc.height; wrap.append(cv);
    const pg = { cv, g: cv.getContext("2d"), n, src: pc instanceof HTMLCanvasElement ? pc : null }; pages.push(pg); render(pg);
    cv.addEventListener("pointerdown", e => down(pg, e));
    cv.addEventListener("pointermove", e => move(pg, e));
    cv.addEventListener("pointerup", e => up(pg, e));
    cv.addEventListener("pointercancel", e => up(pg, e));
  }

  // ===== Đưa câu đề sang bảng nháp: chụp vùng trên trang đề, hoặc dán ảnh chụp màn hình (Ctrl+V) =====
  const BW = 2000;                                        // bề rộng canvas bảng nháp (điểm ảnh) — nét căng trên màn hình rộng toàn phần
  function clip(pg, [x0, y0], [x1, y1]) {
    const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), cw = pg.cv.clientWidth || 1000;
    if (w * cw < 24 || h * cw < 12) return;               // chạm nhầm, không phải kéo khung
    const W = pg.cv.width, sx = x * W, sy = y * W, sw = w * W, sh = h * W;
    const ow = Math.round(Math.min(sw, w * BW)), oh = Math.round((ow * sh) / sw), c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = ow; c.height = oh; g.fillStyle = "#fff"; g.fillRect(0, 0, ow, oh);
    g.drawImage(pg.src, sx, sy, sw, sh, 0, 0, ow, oh); g.drawImage(pg.cv, sx, sy, sw, sh, 0, 0, ow, oh);   // đề + nét đã vẽ trên đề
    addPicture(c.toDataURL("image/jpeg", 0.9), w, sh / sw);
  }
  function addPicture(src, w, ratio) {
    w = Math.min(0.97, w); const h = w * ratio, a = strokes(BOARD);
    let y = a.filter(s => s.k === "img").reduce((m, s) => Math.max(m, s.y + s.h + 0.02), 0.015);   // xếp ảnh mới dưới ảnh cũ
    if (y + h > 1.97) y = 0.015;                                                                     // hết tờ thì quay lên đầu
    snap(BOARD); a.push({ k: "img", src, x: 0.015, y, w, h });
    if (!save()) { data[BOARD] = hist.pop().prev; return alert("Bảng nháp hết chỗ lưu ảnh. Bấm thùng rác trên bảng nháp để xoá bớt rồi chụp lại."); }
    if (!boardOpen()) toggleBoard(toolsBox);
    tool = "pen"; syncUI();
    const pg = pages.find(p => p.n === BOARD); render(pg);
    board.querySelector(".board-body").scrollTop = Math.max(0, y * pg.cv.clientWidth - 12);
  }
  addEventListener("paste", e => {
    if (!key || e.target.closest?.("input,textarea")) return;
    const f = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith("image/"))?.getAsFile();
    if (!f) return;
    e.preventDefault();
    const im = new Image();
    im.onload = () => {
      const nw = im.naturalWidth, nh = im.naturalHeight, sc = Math.min(1, BW / nw), c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = Math.round(nw * sc); c.height = Math.round(nh * sc); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(im.src);
      addPicture(c.toDataURL("image/jpeg", 0.9), nw / (devicePixelRatio || 1) / 1000, nh / nw);   // ảnh chụp màn hình: giữ cỡ gần như lúc nhìn
    };
    im.src = URL.createObjectURL(f);
  });

  // ===== Thanh công cụ =====
  const I = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const P = d => `<path d="${d}"/>`, PD = d => `<path d="${d}" stroke-dasharray="2.2 2.2"/>`;
  const TOOLS = [
    ["pen", "Bút", I(P("M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z") + P("M14.5 6.5l3 3"))],
    ["eraser", "Tẩy (xoá cả nét chạm vào)", I(P("M7 20h13") + P("M4.6 14.6l9.9-9.9a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L11 18H8.4z") + P("M9 10.2l4.8 4.8"))],
    ["line", "Kẻ thẳng nét liền", I(P("M4 20L20 4"))],
    ["dash", "Kẻ thẳng nét đứt", I(PD("M4 20L20 4"))],
  ];
  // các hình không gian: gom vào một nút (biểu tượng hình lập phương), bấm vào mới hiện bảng chọn
  const SOLIDS = [
    ["cube", "Hình lập phương", I(P("M3 21h12V9H3zM15 21l5-5V4M15 9l5-5M3 9l5-5h12") + PD("M3 21l5-5h12M8 16V4"))],
    ["tri", "Chóp tam giác", I(P("M11 3L2 17l8 4 12-5zM11 3l-1 18") + PD("M2 17l20-1"))],
    ["quad", "Chóp tứ giác", I(P("M12 3L3 20h12l6-5zM12 3l3 17") + PD("M12 3L9 14L3 20M9 14l12 1"))],
    ["frus", "Chóp cụt tứ giác", I(P("M2 20h14l6-6M7 10h7l3-4h-7zM2 20L7 10M16 20l-2-10M22 14l-5-8") + PD("M8 14L2 20M8 14h14M8 14l2-8"))],
    ["sph", "Hình cầu", I(P("M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12a9 3 0 0 0 18 0") + PD("M3 12a9 3 0 0 1 18 0"))],
    ["cyl", "Hình trụ", I(P("M5 6a7 2.5 0 1 0 14 0a7 2.5 0 1 0-14 0M5 6v12M19 6v12M5 18a7 2.5 0 0 0 14 0") + PD("M5 18a7 2.5 0 0 1 14 0"))],
    ["pri", "Lăng trụ tam giác", I(P("M4 4h16M4 4l6 2.5L20 4M4 4v14M20 4v14M10 6.5v14M4 18l6 2.5 10-2.5") + PD("M4 18h16"))],
  ];
  // ===== Bảng nháp: tờ giấy ô li trắng toàn màn hình, dùng chung thanh công cụ (chuyển thanh vào bảng khi mở) =====
  const BOARD = "nhap";                                   // "số trang" của bảng nháp trong dữ liệu nét vẽ
  let board = null, home = null, toolsBox = null, syncUI = () => {};
  const boardOpen = () => board && !board.hidden;
  function toggleBoard(box) {
    if (!board) {
      board = document.createElement("div"); board.className = "board"; board.hidden = true;
      board.setAttribute("role", "dialog"); board.setAttribute("aria-label", "Bảng nháp");
      board.innerHTML = `<div class="board-top"></div><div class="board-body"><div class="board-pg"></div></div>`;
      document.body.append(board);
      attachPage(board.querySelector(".board-pg"), { width: BW, height: 2 * BW }, BOARD);   // tờ cao gấp đôi bề rộng, cuộn dọc được
      home = document.createComment("tools"); box.before(home);
    }
    const open = !boardOpen();
    if (open) { board.querySelector(".board-top").append(box); board.hidden = false; pages.filter(pg => pg.n === BOARD).forEach(pg => render(pg)); document.body.style.overflow = "hidden"; board.querySelector(".board-body").scrollTop = 0; if (tool === "scroll" || tool === "clip") tool = "pen"; }
    else { home.after(box); board.hidden = true; document.body.style.overflow = ""; }
  }

  function toolbar(box) {
    box.innerHTML = `<button type="button" class="wide" data-act="board" title="Mở bảng nháp trắng" aria-label="Bảng nháp">${I(P("M5 3h11l3 3v15H5zM15 3v4h4M8 11h8M8 15h5"))}<span>Nháp</span></button>`
      + `<button type="button" class="wide" data-tool="clip" title="Chụp câu sang bảng nháp: kéo khung quanh câu trên đề" aria-label="Chụp câu sang bảng nháp">${I(PD("M3 5h13v10H3z") + P("M13 19h8M18 16l3 3-3 3"))}<span>Chụp</span></button><span class="sep"></span>` + TOOLS.map(([k, t, svg]) => `<button type="button" data-tool="${k}" title="${t}" aria-label="${t}">${svg}</button>`).join("")
      + `<button type="button" data-act="solids" title="Hình không gian (lập phương, chóp, trụ, cầu…)" aria-label="Hình không gian" aria-haspopup="true" aria-expanded="false">${SOLIDS[0][2]}</button>`
      + `<span class="sep"></span>` + COLORS.map(([c, t]) => `<button type="button" class="dot" data-color="${c}" title="Màu ${t.toLowerCase()}" aria-label="Màu ${t.toLowerCase()}"><i style="background:${c}"></i></button>`).join("")
      + `<span class="sep"></span><button type="button" data-act="undo" title="Hoàn tác" aria-label="Hoàn tác">${I(P("M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"))}</button>`
      + `<button type="button" data-act="clear" title="Xoá hết nét vẽ" aria-label="Xoá hết nét vẽ">${I(P("M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"))}</button>`;
    // bảng chọn hình không gian: nằm ở body (không bị thanh công cụ che / cắt), đặt theo vị trí nút lúc mở
    const menu = document.createElement("div"), sbtn = box.querySelector('[data-act="solids"]');
    menu.className = "solids"; menu.hidden = true; menu.setAttribute("role", "menu");
    menu.innerHTML = SOLIDS.map(([k, t, svg]) => `<button type="button" role="menuitem" data-fig="${k}" title="${t}">${svg}<span>${t}</span></button>`).join("");
    document.body.append(menu);
    const closeMenu = () => { menu.hidden = true; sbtn.setAttribute("aria-expanded", "false"); };
    const openMenu = () => {
      menu.hidden = false; sbtn.setAttribute("aria-expanded", "true");
      const r = sbtn.getBoundingClientRect();
      menu.style.left = clamp(r.left, 8, innerWidth - menu.offsetWidth - 8) + "px"; menu.style.top = r.bottom + 6 + "px";
    };
    menu.addEventListener("click", e => {
      const b = e.target.closest("[data-fig]"); if (!b) return;
      tool = tool === b.dataset.fig ? "scroll" : b.dataset.fig;   // bấm lại hình đang chọn: tắt
      closeMenu(); sync();
    });
    addEventListener("pointerdown", e => { if (!menu.hidden && !menu.contains(e.target) && !sbtn.contains(e.target)) closeMenu(); });
    addEventListener("resize", closeMenu);
    const sync = () => {
      sbtn.setAttribute("aria-pressed", !!FIGS[tool]);
      menu.querySelectorAll("[data-fig]").forEach(b => b.setAttribute("aria-pressed", b.dataset.fig === tool));
      box.querySelectorAll("[data-tool]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === tool));
      box.querySelectorAll("[data-color]").forEach(b => b.setAttribute("aria-pressed", b.dataset.color === color));
      document.body.classList.toggle("drawing", tool !== "scroll");
      document.body.dataset.tool = tool;
      const bb = box.querySelector('[data-act="board"]'); bb.setAttribute("aria-pressed", boardOpen());
      bb.querySelector("span").textContent = boardOpen() ? "Đóng" : "Nháp"; bb.title = boardOpen() ? "Đóng bảng nháp, quay lại đề" : "Mở bảng nháp trắng";
    };
    toolsBox = box; syncUI = sync;
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tool) tool = tool === b.dataset.tool ? "scroll" : b.dataset.tool;   // bấm lại công cụ đang chọn: tắt, quay về cuộn trang
      if (b.dataset.color) { color = b.dataset.color; if (tool === "scroll" || tool === "eraser") tool = "pen"; }
      if (b.dataset.act === "undo") { const h = hist.pop(); if (h) { if (h.all) data = h.all; else data[h.n] = h.prev; renderAll(); save(); } }
      if (b.dataset.act === "solids") menu.hidden ? openMenu() : closeMenu();
      if (b.dataset.act === "board") { closeMenu(); toggleBoard(box); }
      if (b.dataset.act === "clear") {                    // xoá hết trên mặt đang xem: bảng nháp, hoặc các trang đề
        const onBoard = boardOpen(), mine = k => (k === BOARD) === onBoard;
        if (Object.entries(data).some(([k, a]) => mine(k) && a.length) && confirm(onBoard ? "Xoá hết nét vẽ trên bảng nháp?" : "Xoá hết nét vẽ trên đề?")) {
          hist.push({ all: data }); data = Object.fromEntries(Object.entries(data).filter(([k]) => !mine(k))); renderAll(); save();
        }
      }
      sync();
    });
    addEventListener("keydown", e => {
      if (e.target.closest?.("input,select,textarea")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); box.querySelector('[data-act="undo"]').click(); }
      if (e.key === "Escape") { if (!menu.hidden) closeMenu(); else if (boardOpen()) toggleBoard(box); else tool = "scroll"; sync(); }
    });
    sync();
  }

  window.Ve = {
    /** Gọi trước khi gắn trang: k là khoá lưu nét vẽ của học sinh cho đề này. */
    init(k, box) { key = k; try { data = JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { data = {}; } toolbar(box); },
    /** Phủ lớp vẽ lên một trang PDF đã vẽ vào canvas pc, n là số trang. */
    attach: (wrap, pc, n) => attachPage(wrap, pc, n),
    /** Nộp bài xong thì bỏ nét vẽ đã lưu. */
    forget() { if (key) try { localStorage.removeItem(key); } catch (e) {} },
  };
})();
