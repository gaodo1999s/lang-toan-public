// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Vườn riêng của mỗi em (kỹ năng Trồng cây / Trồng hoa) + vườn trưng bày giữa làng (kỹ năng Trưng bày, cấp 6).
// Vườn 4 x 2 ô ở dải đất phía trên làng. Vườn riêng nằm ở chỗ số 0 (góc trái), chỉ chủ vườn thấy; vườn đã trưng bày
// nằm ở chỗ 1..5 kèm bảng "Vườn của <tên>" cho cả lớp thấy. Dữ liệu ở bảng gardens (vuon.sql), mọi thay đổi qua hàm máy chủ.
export function initVuon(E) {
  const { T, A, D, O, P, NORTH = 0, CROP, TER, SOIL, autotile, mk, R, disc, clamp, Lobby, tag, place, view, Shop } = E;
  // Vườn rộng 6 x 3 ô (18 ô trồng cây); slot 0 (vườn cá nhân) đặt rộng rãi ở góc dưới bên phải trước khung chat; slots 1..5 là sân trưng bày
  const SLOTS = [
    { x: 35, y: 28 + NORTH },
    { x: 5, y: 3 + NORTH }, { x: 14, y: 3 + NORTH }, { x: 36, y: 3 + NORTH }, { x: 45, y: 3 + NORTH }, { x: 45, y: 28 + NORTH },
  ], W = 6, H = 3;
  const CROP_NAMES = ["Cà chua", "Khoai", "Xà lách", "Atisô", "Ớt", "Dưa leo", "Bắp"];
  const FLOWERS = [["Hoa hồng đỏ", "#e0364a", "#7a1020"], ["Cúc vàng", "#f4c430", "#b9741c"], ["Hoa hồng phấn", "#f28ab2", "#a8456e"], ["Cúc trắng", "#f7f2f8", "#c9a02a"], ["Oải hương tím", "#8a6bd6", "#4a3490"], ["Hoa xanh", "#4a8fe0", "#1f4f94"]];
  const MIN = 60000;
  const itemName = it => (it[0] === "c" ? CROP_NAMES : FLOWERS.map(f => f[0]))[+it.slice(1)];
  const ripeMs = it => (it[0] === "c" ? 120 * MIN : 20 * MIN);
  const stageOf = (it, age) => (it[0] === "c" ? (age < 30 * MIN ? 0 : age < 120 * MIN ? 1 : 2) : (age < 5 * MIN ? 0 : age < 20 * MIN ? 1 : 2));

  // ===== hình: đất 8 x 5 ô (vườn 6 x 3 + viền 1 ô mỗi phía), mầm, hoa =====
  const SW = W + 2, SH = H + 2;
  const soilC = (() => { const c = mk(SW * A, SH * A), g = c.getContext("2d"), has = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH; for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) autotile(g, SOIL, 0, 0, has, x, y); return c; })();
  const sprout = (() => { const c = mk(12, 12), g = c.getContext("2d"); R(g, "#2f7a30", 5, 4, 2, 8); R(g, "#6cc04a", 2, 3, 4, 2); R(g, "#8fd868", 6, 1, 4, 2); R(g, "#3f9a3a", 3, 4, 2, 1); return c; })();
  const flowerImg = (col, mid, stage) => {
    const c = mk(20, 26), g = c.getContext("2d");
    R(g, "#2f7a30", 9, 12, 2, 14); R(g, "#4aa83c", 5, 18, 4, 2); R(g, "#4aa83c", 11, 15, 4, 2);
    if (stage === 1) { disc(g, col, 10, 10, 3, 4); R(g, "#3f9a3a", 8, 13, 4, 2); }
    else { for (const [dx, dy] of [[0, -4], [4, -1], [2, 3], [-2, 3], [-4, -1]]) disc(g, col, 10 + dx, 9 + dy, 3, 3); disc(g, mid, 10, 9, 2, 2); }
    return c;
  };
  const FIMG = FLOWERS.map(([, col, mid]) => [null, flowerImg(col, mid, 1), flowerImg(col, mid, 2)]);

  // ===== dữ liệu =====
  let own = null, shown = [], loadedFor = null, off = 0, lastShown = 0;
  const hasGarden = () => Lobby.can("trong-cay") || Lobby.can("trong-hoa");
  const nowMs = () => Date.now() + off;
  async function refreshShown() { const { data } = await Lobby.sb.rpc("displayed_gardens"); shown = data || []; lastShown = performance.now(); }
  async function load() {
    const sb = Lobby.sb, uid = Lobby.me.user_id;
    const [g, ms] = await Promise.all([sb.from("gardens").select("*").eq("user_id", uid).maybeSingle(), sb.rpc("server_ms")]);
    own = g.data || { cells: {}, display_at: null, harvested: 0 };
    if (typeof ms.data === "number") off = ms.data - Date.now();
  }
  // các vườn sẽ vẽ: { slot, label, cells, mine }
  const myGardenLabel = () => "Vườn của " + (Lobby.me?.full_name || "bạn");
  function layout() {
    const out = [], me = Lobby.me?.user_id; let mineShown = false;
    shown.forEach((g, i) => {
      const mine = g.user_id === me; mineShown ||= mine;
      out.push({ slot: i + 1, label: "Vườn của " + g.name, cells: mine && own ? own.cells : g.cells, decor: mine && own ? own.decor : g.decor, mine });
    });
    if (!mineShown && own && hasGarden()) out.push({ slot: 0, label: myGardenLabel(), cells: own.cells, decor: own.decor, mine: true });
    return out;
  }

  // ===== vẽ =====
  const tags = new Map();
  // đồ trang trí mua ở cửa hàng (shop.js): spot = [cột ô, hàng ô của đáy hình, lật ngang?] tính từ góc trên-trái của vườn 8 x 5 ô
  const decorOf = v => (v.decor || []).map(id => Shop.decor(id)).filter(Boolean);
  const spotY = (v, s) => (SLOTS[v.slot].y - 1 + s[1]) * T;
  function drawDecor(g, v, d, s) {
    const { camX, camY } = view(), im = s[2] ? d.flipped() : d.img, w = im.width / D, h = im.height / D, gx = (SLOTS[v.slot].x - 1) * T;
    const dx = (s[2] ? gx + (s[0] + 1) * T - w : gx + s[0] * T) - camX, dy = spotY(v, s) - h - camY;
    g.drawImage(im, dx, dy, w, h);
    Shop.drawDecorFx?.(g, d.id, dx, dy, w, h, performance.now());
  }
  function drawGround(g) {
    const { camX, camY } = view();
    for (const v of layout()) {
      const sl = SLOTS[v.slot], x = (sl.x - 1) * T - camX, y = (sl.y - 1) * T - camY;
      g.drawImage(soilC, x, y, SW * T, SH * T);
      g.fillStyle = "rgba(60,35,18,.22)";
      for (let c = 0; c < W * H; c++) g.fillRect(x + T + (c % W) * T + 1.5, y + T + Math.floor(c / W) * T + 1.5, T - 3, T - 3);
      for (const d of decorOf(v)) if (d.ground) for (const s of d.spots) drawDecor(g, v, d, s);
    }
  }
  function drawPlant(g, it, stage, x, y) {   // (x, y): giữa đáy ô
    const { camX, camY } = view(), k = +it.slice(1);
    if (stage === 0) { g.drawImage(sprout, x - camX - 6 / D, y - camY - 12 / D - 1, 12 / D, 12 / D); return; }
    if (it[0] === "h") { const im = FIMG[k][stage]; g.drawImage(im, x - camX - 10 / D, y - camY - 26 / D, 20 / D, 26 / D); return; }
    const c = CROP[k], s = stage === 1 ? 0.55 : 1;
    g.drawImage(c.img, x - camX - (c.fx / D) * s, y - camY - (c.fy / D) * s, (c.img.width / D) * s, (c.img.height / D) * s);
  }
  function dyn(g) {
    const out = [], t = nowMs();
    for (const v of layout()) {
      const sl = SLOTS[v.slot];
      for (const [idx, c] of Object.entries(v.cells || {})) {
        const i = +idx;
        if (i < 0 || i >= W * H) continue;
        const x = (sl.x + (i % W)) * T + 8, y = (sl.y + Math.floor(i / W) + 1) * T - 3;
        out.push({ y, draw: () => drawPlant(g, c.i, stageOf(c.i, t - c.t), x, y) });
      }
      for (const d of decorOf(v)) if (!d.ground) for (const s of d.spots) out.push({ y: spotY(v, s), draw: () => drawDecor(g, v, d, s) });
    }
    return out;
  }
  function drawLabels() {
    const used = new Set(), { camX, camY, vw, vh } = view();
    for (const v of layout()) {
      used.add(v.slot);
      let t = tags.get(v.slot);
      if (!t) tags.set(v.slot, (t = tag(v.label, "rgba(63,110,52,.9)")));
      if (t.b.textContent !== v.label) t.b.textContent = v.label;
      const sl = SLOTS[v.slot], lx = (sl.x + W / 2) * T, ly = sl.y * T - 2;
      place(t, lx, ly, lx > camX - 40 && lx < camX + vw + 40 && ly > camY - 20 && ly < camY + vh + 20);
    }
    for (const [s, t] of tags) if (!used.has(s)) t.el.hidden = true;
  }

  // ===== chăm vườn =====
  const hintEl = document.createElement("div");
  hintEl.id = "vuonHint"; hintEl.hidden = true; document.body.append(hintEl);
  function near() {
    if (Lobby.busy() || !Lobby.me) return null;
    const v = layout().find(x => x.mine);
    if (!v) return null;
    const sl = SLOTS[v.slot], x0 = sl.x * T, y0 = sl.y * T;
    if (P.x < x0 - 14 || P.x > x0 + W * T + 14 || P.y < y0 - 6 || P.y > y0 + H * T + 26) return null;
    const cx = clamp(Math.floor((P.x - x0) / T), 0, W - 1), cy = clamp(Math.floor((P.y - 8 - y0) / T), 0, H - 1);
    return { v, cell: cy * W + cx };
  }
  function press() {
    const n = near();
    if (!n) return;
    const { cell } = n, c = n.v.cells[cell], t = nowMs();
    const row = (name, sub, btn) => `<div class="exitem"><div><b>${name}</b><small>${sub}</small></div>${btn}</div>`;
    let html = "", say = "";
    if (c) {
      const age = t - c.t, ripe = age >= ripeMs(c.i), left = Math.max(1, Math.ceil((ripeMs(c.i) - age) / MIN));
      say = `Ô số ${cell + 1}: ${itemName(c.i)}`;
      html = row(itemName(c.i), ripe ? "Đã chín, thu hoạch được rồi!" : `Đang lớn, còn khoảng ${left < 60 ? left + " phút" : Math.ceil(left / 60) + " giờ"}`, ripe ? '<button class="btn go" data-a="harvest">Thu hoạch</button>' : "")
        + row("Nhổ bỏ", "Bỏ cây này để trồng cây khác", '<button class="btn" data-a="clear">Nhổ</button>');
    } else {
      say = `Ô số ${cell + 1} đang trống. Em muốn trồng gì?`;
      if (Lobby.can("trong-cay")) html += CROP_NAMES.map((n, i) => row(n, "Cây rau, chín sau 2 giờ", `<button class="btn go" data-a="plant" data-i="c${i}">Trồng</button>`)).join("");
      if (Lobby.can("trong-hoa")) html += FLOWERS.map(([n], i) => row(n, "Nở sau 20 phút", `<button class="btn go" data-a="plant" data-i="h${i}">Trồng</button>`)).join("");
    }
    if (Lobby.can("trung-bay")) {
      const on = !!own?.display_at;
      html += row("Trưng bày giữa sân", on ? "Cả lớp đang xem vườn của em" : "Đưa cả vườn ra sân kèm tên em (tối đa 5 vườn)", `<button class="btn" data-a="show" data-on="${on ? 0 : 1}">${on ? "Gỡ xuống" : "Trưng bày"}</button>`);
    }
    Lobby.showDialog(myGardenLabel(), say, html, (list, setSay) => list.onclick = async ev => {
      const b = ev.target.closest("[data-a]");
      if (!b) return;
      const sb = Lobby.sb, a = b.dataset.a;
      b.disabled = true;
      const r = a === "plant" ? await sb.rpc("garden_plant", { p_cell: cell, p_item: b.dataset.i })
        : a === "show" ? await sb.rpc("garden_display", { p_on: b.dataset.on === "1" })
        : await sb.rpc("garden_clear", { p_cell: cell, p_harvest: a === "harvest" });
      if (r.error) { b.disabled = false; return setSay(r.error.message); }
      own = r.data;
      refreshShown().catch(() => {});
      Lobby.closeDialog();
      Lobby.toast(a === "harvest" ? `Thu hoạch xong! (đã thu ${own.harvested} lần)` : a === "plant" ? "Đã trồng, nhớ quay lại chăm nhé!" : a === "show" ? (own.display_at ? "Vườn của em đã ra sân giữa làng!" : "Đã gỡ vườn khỏi sân.") : "Đã nhổ bỏ.", 3000);
    });
  }

  function tick(dt, t) {
    const id = Lobby.me?.user_id ?? null;
    if (id !== loadedFor) {
      loadedFor = id; own = null; shown = [];
      if (id && Lobby.sb) { load().catch(() => {}); refreshShown().catch(() => {}); }
    } else if (id && Lobby.sb && t - lastShown > 60000) refreshShown().catch(() => {});
    const n = near();
    const html = n ? `${Lobby.isTouch ? "Chạm nút <kbd>E</kbd>" : "Nhấn <kbd>I</kbd>"} để chăm vườn (ô số ${n.cell + 1})` : "";
    if (hintEl.dataset.h !== html) { hintEl.dataset.h = html; hintEl.innerHTML = html; }
    hintEl.hidden = !n;
  }

  return {
    dyn, drawGround, drawLabels, near, press, tick, available: () => !!Lobby.me && hasGarden(),
    ownRow: () => own,
    setOwn(row) { own = row; refreshShown().catch(() => {}); },   // cửa hàng vừa đặt/cất đồ trang trí
  };
}
