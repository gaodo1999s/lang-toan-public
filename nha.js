// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Ngôi nhà riêng của mỗi tài khoản học sinh: nằm ngay khu cỏ phía dưới hàng 5 chiếc xe (giống Vườn riêng).
// Mỗi tài khoản thấy ngôi nhà mang tên mình ("Nhà của <tên>"), có thể nhấn E trước cửa để đổi màu mái ngói,
// đổi kiểu tường và viết lời chào riêng trước cửa (lưu vào bảng public.houses trên Supabase).
export function initNha(E) {
  const { T, A, D, MH = 36, P, BASE, mk, R, disc, Lobby, tag, place, view } = E;
  // Vị trí nhà riêng: nằm gọn trong bãi cỏ rộng ngay dưới hàng xe (PARK_Y = (MH-8)*T-16) và phía trên hàng rào (y = (MH-3)*T)
  const POS = { x: 19 * T + 8, y: (MH - 5) * T + 14 };
  const ROOFS = {
    do:    { name: "Đỏ ngói",    pal: ["#c04836", "#e67658", "#822a1e"] },
    xanh:  { name: "Xanh dương", pal: ["#336ba8", "#5e9ad8", "#1d4575"] },
    tim:   { name: "Tím mộng",   pal: ["#7b5ea7", "#a68ad0", "#4e3a70"] },
    ngoc:  { name: "Xanh ngọc",  pal: ["#2e8f82", "#5ec2b2", "#1c5e56"] },
    hong:  { name: "Hồng phấn",  pal: ["#d4628c", "#f294b8", "#94365a"] },
    vang:  { name: "Vàng nắng",  pal: ["#cf9528", "#f2c356", "#8c5f12"] },
  };
  const WALLS = {
    go:    { name: "Gỗ ấm",      c1: "#b57d4a", c2: "#cfa06c", c3: "#87572c", trim: "#59371b" },
    kem:   { name: "Tường kem",  c1: "#e6d8be", c2: "#f5ebd6", c3: "#c4b292", trim: "#7a5434" },
    da:    { name: "Đá xám",     c1: "#9ea2aa", c2: "#bec3cc", c3: "#737882", trim: "#474a52" },
    trang: { name: "Gỗ trắng",   c1: "#edf0f5", c2: "#ffffff", c3: "#c8d0dc", trim: "#58667a" },
  };

  // ===== Vẽ ngôi nhà riêng pixel-art ấm cúng (144 x 124 px = 72 x 62 đơn vị bản đồ) =====
  const imgCache = new Map();
  function houseImg(roofId, wallId) {
    const k = roofId + "|" + wallId;
    if (imgCache.has(k)) return imgCache.get(k);
    const [base, light, dark] = (ROOFS[roofId] || ROOFS.do).pal;
    const wl = WALLS[wallId] || WALLS.go;
    const W = 144, H = 124, c = mk(W, H), g = c.getContext("2d");

    // Bóng nền nhẹ & bậc thềm đá trước cửa
    R(g, "rgba(20,15,8,.24)", 8, 118, W - 16, 5);
    R(g, "#66625d", 10, 114, W - 20, 7);
    for (let x = 10; x < W - 10; x += 10) { R(g, "#948e86", x + 1, 115, 8, 3); R(g, "#7d7770", x + 5, 118, 7, 2); }
    R(g, "#b0a99f", 58, 118, 28, 5); R(g, "#d4cdc2", 60, 118, 24, 2);   // bậc thềm lát đá

    // Tường nhà theo kiểu đã chọn (gỗ ngang / tường kem / đá xám / gỗ trắng)
    R(g, wl.c1, 12, 68, W - 24, 47);
    if (wallId === "go" || wallId === "trang") {
      for (let y = 70; y < 114; y += 6) { R(g, wl.c2, 12, y, W - 24, 1); R(g, wl.c3, 12, y + 4, W - 24, 1); }
    } else if (wallId === "da") {
      for (let r = 0; r < 6; r++) for (let x = 12 + (r % 2) * 8; x < W - 18; x += 16) {
        R(g, wl.c2, x + 1, 69 + r * 7, 13, 5); R(g, wl.c3, x, 74 + r * 7, 15, 1);
      }
    } else {
      R(g, wl.c2, 14, 70, W - 28, 6); R(g, wl.c3, 12, 110, W - 24, 5);
    }
    // Trụ gỗ 2 góc nhà
    R(g, "#3d2614", 10, 68, 6, 48); R(g, wl.trim, 11, 68, 4, 47);
    R(g, "#3d2614", W - 16, 68, 6, 48); R(g, wl.trim, W - 15, 68, 4, 47);

    // Cửa gỗ chính giữa (có mái hiên nhỏ + tay nắm vàng)
    R(g, "#2a1a10", 58, 80, 28, 36); R(g, "#6b4022", 60, 82, 24, 33); R(g, "#8c5731", 62, 84, 9, 13); R(g, "#8c5731", 73, 84, 9, 13);
    R(g, "#8c5731", 62, 100, 9, 13); R(g, "#8c5731", 73, 100, 9, 13);
    R(g, "#f4c842", 80, 98, 3, 3); R(g, "#fff0a0", 80, 98, 1, 1);
    R(g, "#3a2414", 56, 78, 32, 3);

    // Hai cửa sổ phát sáng ấm áp + bồn hoa đầy màu sắc
    for (const wx of [22, 96]) {
      R(g, "#3d2614", wx, 78, 26, 26); R(g, "#ffe6a0", wx + 2, 80, 22, 22); R(g, "#ffd06b", wx + 2, 92, 22, 10);
      R(g, "#6b4423", wx + 12, 80, 2, 22); R(g, "#6b4423", wx + 2, 90, 22, 2);
      R(g, "#fff6d6", wx + 4, 82, 4, 4);                                             // ánh phản chiếu cửa kính
      R(g, "#5a3a22", wx - 2, 104, 30, 6); R(g, "#7a5230", wx - 2, 104, 30, 2);      // bồn hoa gỗ
      for (let i = 0; i < 5; i++) {
        R(g, "#3a8f38", wx + i * 5, 100, 4, 4);
        R(g, ["#ff5c7a", "#ffd447", "#7ce8ff", "#ff9640", "#f7f2f8"][i], wx + 1 + i * 5, 99, 2, 2);
      }
    }

    // Mái ngói dốc nhiều lớp theo màu roofId
    for (let r = 0; r <= 7; r++) {
      const y = 12 + r * 8, ins = Math.round(22 - r * 2.6), x0 = ins, x1 = W - ins;
      g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, 8); g.clip();
      R(g, base, x0, y, x1 - x0, 8);
      for (let sx = x0 - 12 + (r % 2) * 6; sx < x1; sx += 12) {
        R(g, light, sx + 1, y, 10, 1); R(g, dark, sx, y + 1, 1, 6); R(g, light, sx + 2, y + 2, 1, 3);
      }
      R(g, dark, x0, y + 6, x1 - x0, 2);
      g.restore();
      R(g, "#2a1c14", x0 - 2, y, 2, 8); R(g, "#2a1c14", x1, y, 2, 8);
    }
    R(g, "#2a1c14", 18, 6, W - 36, 7); R(g, dark, 20, 7, W - 40, 4); R(g, light, 20, 7, W - 40, 1);   // nóc mái
    R(g, "#2a1c14", 2, 74, W - 4, 4); R(g, dark, 4, 72, W - 8, 3); R(g, "rgba(20,10,5,.28)", 12, 78, W - 24, 4);
    // Cửa sổ tròn áp mái + ống khói gạch nhỏ
    disc(g, "#2a1c14", W / 2, 42, 10, 10); disc(g, "#e0c88e", W / 2, 42, 8, 8); disc(g, "#ffe6a0", W / 2, 42, 6, 6);
    R(g, "#8c5731", W / 2 - 1, 36, 2, 12); R(g, "#8c5731", W / 2 - 6, 41, 12, 2);
    if (BASE) g.drawImage(BASE, 199, 299, 22, 45, W - 38, 2, 18, 36);
    imgCache.set(k, c);
    return c;
  }

  // ===== Dữ liệu nhà riêng theo từng tài khoản =====
  let row = { roof: "do", wall: "go", sign: "" }, loadedFor = null;
  const label = () => "Nhà của " + (Lobby.me?.full_name || "bạn");
  async function load() {
    const uid = Lobby.me?.user_id;
    if (!uid || !Lobby.sb) return;
    const { data } = await Lobby.sb.from("houses").select("*").eq("user_id", uid).maybeSingle();
    row = data ? { roof: data.roof || "do", wall: data.wall || "go", sign: data.sign || "" } : { roof: "do", wall: "go", sign: "" };
  }

  // ===== Khói ống khói nhẹ + nhãn "Nhà của <tên>" + gợi ý phím E =====
  const smoke = [];
  let smokeT = 0;
  const houseTag = tag("", "rgba(176,78,42,.92)");
  const hintEl = document.createElement("div");
  hintEl.id = "nhaHint"; hintEl.hidden = true; document.body.append(hintEl);

  // Vùng va chạm phần tường nhà (để đi vòng sau nhà & tới sát cửa trước thoải mái)
  const blocks = (x, y) => !!Lobby.me && x > POS.x - 32 && x < POS.x + 32 && y > POS.y - 36 && y < POS.y - 2;
  const near = () => {
    if (!Lobby.me || Lobby.busy()) return false;
    return Math.abs(P.x - POS.x) < 34 && P.y >= POS.y - 8 && P.y <= POS.y + 24;
  };

  function press() {
    if (!near()) return false;
    const state = { roof: row.roof, wall: row.wall, sign: row.sign };
    const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const render = (list, setSay, msg) => {
      const pv = houseImg(state.roof, state.wall).toDataURL();
      setSay(msg || (state.sign ? `“${state.sign}”` : "Ngôi nhà riêng của em trong Làng Toán! Em có thể đổi màu mái, tường và ghi bảng tên trước cửa."));
      list.innerHTML =
        `<div class="shoppv"><img src="${pv}" alt="${esc(label())}" width="180" height="155" style="background:linear-gradient(#cfe9b8,#8ec26d);padding:8px 14px"></div>`
        + `<h3 class="shophd">Màu mái ngói</h3><div class="nhapick">${Object.entries(ROOFS).map(([id, r]) =>
          `<button class="btn${state.roof === id ? " go" : ""}" data-roof="${id}"><i class="nhasw" style="background:${r.pal[0]}"></i>${r.name}</button>`).join("")}</div>`
        + `<h3 class="shophd">Kiểu tường nhà</h3><div class="nhapick">${Object.entries(WALLS).map(([id, w]) =>
          `<button class="btn${state.wall === id ? " go" : ""}" data-wall="${id}"><i class="nhasw" style="background:${w.c1}"></i>${w.name}</button>`).join("")}</div>`
        + `<h3 class="shophd">Bảng chào trước cửa</h3><div class="nhasign"><input id="nhaSignIn" maxlength="60" placeholder="vd: Chào mừng đến nhà mình!" value="${esc(state.sign)}"><button class="btn go" data-save="1">Lưu nhà</button></div>`;
    };
    Lobby.showDialog(label(), "", "", (list, setSay) => {
      render(list, setSay);
      list.onclick = async ev => {
        const br = ev.target.closest("[data-roof]");
        if (br) { state.roof = br.dataset.roof; state.sign = document.getElementById("nhaSignIn")?.value ?? state.sign; return render(list, setSay); }
        const bw = ev.target.closest("[data-wall]");
        if (bw) { state.wall = bw.dataset.wall; state.sign = document.getElementById("nhaSignIn")?.value ?? state.sign; return render(list, setSay); }
        const bs = ev.target.closest("[data-save]");
        if (!bs) return;
        const sign = (document.getElementById("nhaSignIn")?.value || "").trim().slice(0, 60);
        if (window.BadWords?.(sign)) return setSay("Lời chào có từ chưa phù hợp, em sửa lại nhé.");
        bs.disabled = true;
        const { data, error } = await Lobby.sb.rpc("house_save", { p_roof: state.roof, p_wall: state.wall, p_sign: sign });
        if (error) { bs.disabled = false; return setSay(error.message); }
        row = { roof: data.roof, wall: data.wall, sign: data.sign || "" };
        Lobby.closeDialog();
        Lobby.toast(`Đã lưu trang trí ${label()}!`, 2800);
      };
    });
    return true;
  }

  function tick(dt, t) {
    const uid = Lobby.me?.user_id ?? null;
    if (uid !== loadedFor) {
      loadedFor = uid; row = { roof: "do", wall: "go", sign: "" };
      if (uid) load().catch(() => {});
    }
    if (Lobby.me && t > smokeT) {
      smokeT = t + 650;
      smoke.push({ x: POS.x + 21, y: POS.y - 61, vx: 3 + Math.random() * 3, vy: -7 - Math.random() * 3, life: 0, max: 1.5, r: 1.8 });
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i]; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life >= s.max) smoke.splice(i, 1);
    }
    const show = near();
    const html = show ? `${Lobby.isTouch ? "Chạm nút <kbd>E</kbd>" : "Nhấn <kbd>I</kbd>"} để vào / trang trí <b>${label()}</b>` : "";
    if (hintEl.dataset.h !== html) { hintEl.dataset.h = html; hintEl.innerHTML = html; }
    hintEl.hidden = !show;
  }

  function dyn(g) {
    if (!Lobby.me) return [];
    const im = houseImg(row.roof, row.wall), { camX, camY } = view();
    return [{
      y: POS.y,
      draw: () => {
        g.drawImage(im, POS.x - im.width / 2 / D - camX, POS.y - (im.height - 2) / D - camY, im.width / D, im.height / D);
        for (const s of smoke) {
          const a = (1 - s.life / s.max) * 0.42;
          g.fillStyle = `rgba(245,245,250,${a.toFixed(2)})`;
          g.beginPath(); g.arc(s.x - camX, s.y - camY, s.r + s.life * 2.2, 0, 7); g.fill();
        }
      },
    }];
  }

  function drawLabels() {
    if (!Lobby.me) { houseTag.el.hidden = true; return; }
    const { camX, camY, vw, vh } = view();
    const lb = label();
    if (houseTag.b.textContent !== lb) houseTag.b.textContent = lb;
    if (houseTag.u.textContent !== row.sign) { houseTag.u.textContent = row.sign; houseTag.u.hidden = !row.sign; }
    const lx = POS.x, ly = POS.y + 4;
    place(houseTag, lx, ly, lx > camX - 40 && lx < camX + vw + 40 && ly > camY - 20 && ly < camY + vh + 20);
  }

  const lights = () => (Lobby.me ? [
    { x: POS.x - 19, y: POS.y - 16, r: 14, a: 0.28, ph: 11 },
    { x: POS.x + 19, y: POS.y - 16, r: 14, a: 0.28, ph: 17 },
  ] : []);

  return { POS, dyn, tick, drawLabels, blocks, near, press, lights };
}
