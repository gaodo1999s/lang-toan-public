// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Kỹ năng sống & phương tiện trong Làng Toán, phím I (PC) / nút E (điện thoại):
//   câu cá ở ao  ·  lái xe & máy cày cày luống rau  ·  nâng ngôi nhà qua đầu như nâng tạ
// Ai mở khóa kỹ năng tương ứng đều làm được; mọi người trong làng đều thấy qua online.js (trường `e`).
// game.js gọi: control (mỗi khung hình, trả true nếu đang chiếm điều khiển), press (phím I / nút E), tick, và các hàm vẽ.
export function initTrung(E) {
  const { T, MW, MH, A, D, O, WW, WH, WALK, RUN, P, NPCS, HOME, PLOTS, solid, at, inPond, SHEET, LOOK, human, sprite, flip, R, disc, tone, mk, clamp, Lobby, Online, input, free, drawChar, view, kindOf, pressE } = E;
  const TK = Online.TK, VSPEED = Online.VSPEED || { t: 0.88, bike: 1.25, vf: 1.45, moto: 1.75, lambo: 2.15 };
  const HOUSE_UP = 27, REGROW = 15 * 60 * 1000, KIND = "nane";   // rau bị máy cày cán phải mất 15 phút mới mọc lại
  const now = () => performance.now();
  const mine = () => Lobby.me?.username === "admin";
  const canTractor = () => mine() || Lobby.can("may-cay");
  const canLift = () => mine() || Lobby.can("nang-nha");
  const canFish = () => mine() || Lobby.can("cau-ca");               // học sinh: câu cá khi đã mở kỹ năng
  const isVeh = m => m === "t" || m === "bike" || m === "vf" || m === "moto" || m === "lambo";
  const ease = v => v * v * (3 - 2 * v);
  const dirOf = (vx, vy) => (Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1);
  const DIRV = [[0, 1], [0, -1], [1, 0], [-1, 0]];   // 0 xuống, 1 lên, 2 phải, 3 trái

  // ===== máy cày: 4 hướng x 3 khung (gai lốp quay), đỏ + lốp xám đen + đèn vàng, có nhân vật ngồi lái =====
  const RED = "#c4382a", REDD = "#8e2218", REDL = "#ea6a52", TIRE = "#26262b", TIREL = "#4a4a54", RIM = "#e8c34a", GREY = "#8d9096", DK = "#14141a", YEL = "#ffe58a";
  // người lái: lấy nửa trên của sprite nhân vật đang lái (bất kỳ nhân vật nào), cắt từ đỉnh đầu thật của sprite
  const tops = new Map();
  const topOf = im => { if (!tops.has(im)) { const d = im.getContext("2d").getImageData(0, 0, im.width, im.height).data; let y = 0; scan: for (; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 200) break scan; tops.set(im, Math.max(0, y - O + 1)); } return tops.get(im); };
  function tractor(d, f, kind) {
    return sprite(60, 70, g => {
      g.translate(0, 8);
      const ph = f * 4, seat = (dx, dy) => { if (!kind) return; const im = SHEET[kind][d][0], t = topOf(im); g.drawImage(im, O, O + t - 1, 32, 35, dx, dy - 1, 32, 35); };   // không có kind: xe trống
      const tire = (cx, cy, r, rim) => {
        disc(g, TIRE, cx, cy, r, r);
        for (let i = 0; i < 12; i++) { const a = (i * 30 + ph * 7.5) * Math.PI / 180; R(g, TIREL, Math.round(cx + (r - 1) * Math.cos(a)) - 1, Math.round(cy + (r - 1) * Math.sin(a)) - 1, 2, 2); }
        disc(g, tone(RIM, -0.35), cx, cy, rim, rim); disc(g, RIM, cx - 1, cy - 1, rim - 1, rim - 1); disc(g, GREY, cx, cy, 2, 2);
      };
      const bar = (x, y0, h) => { R(g, TIRE, x, y0, 10, h); for (let y = y0 + (ph % 4); y < y0 + h; y += 4) R(g, TIREL, x, y, 10, 2); R(g, tone(TIRE, 0.25), x, y0, 1, h); };
      if (d === 2) {   // nhìn ngang, đầu xe quay sang phải
        R(g, DK, 0, 40, 14, 3); R(g, GREY, 0, 44, 6, 12); R(g, DK, 0, 55, 2, 3); R(g, DK, 3, 55, 2, 3);                                          // máy xới đất phía sau
        tire(22, 47, 14, 7);
        R(g, DK, 24, 50, 30, 3);
        R(g, RED, 30, 38, 26, 12); R(g, REDL, 30, 38, 26, 1); R(g, REDD, 30, 49, 26, 1); R(g, REDD, 36, 41, 10, 1); R(g, REDD, 36, 43, 10, 1);
        R(g, GREY, 55, 40, 2, 9); R(g, DK, 55, 42, 2, 1); R(g, DK, 55, 45, 2, 1); R(g, YEL, 55, 39, 2, 2);                                       // lưới tản nhiệt + đèn
        R(g, DK, 46, 24, 3, 14); R(g, GREY, 45, 23, 5, 2);                                                                                       // ống xả
        R(g, RED, 8, 29, 28, 4); R(g, REDL, 9, 28, 24, 1); R(g, REDD, 8, 32, 28, 1); R(g, RED, 6, 31, 4, 3);                                    // chắn bùn
        R(g, DK, 14, 27, 14, 3); R(g, DK, 14, 18, 3, 10); R(g, GREY, 19, 30, 3, 4);                                                              // ghế
        seat(3, -7);
        R(g, GREY, 36, 30, 2, 9); R(g, DK, 33, 28, 8, 2); R(g, DK, 34, 27, 6, 1);                                                                 // vô lăng
        tire(50, 54, 8, 4);
      } else {   // nhìn trước (0) hoặc sau (1)
        const back = d === 1;
        R(g, DK, 16 + (back ? 25 : 0), 26, 3, 14); R(g, GREY, 15 + (back ? 25 : 0), 25, 5, 2);                                                   // ống xả
        bar(2, 33, 28); bar(48, 33, 28);                                                                                                         // hai bánh sau
        R(g, DK, 12, 50, 36, 4);
        if (!back) {
          R(g, RED, 20, 38, 20, 20); R(g, REDL, 20, 38, 20, 1); R(g, REDD, 39, 38, 1, 20); R(g, REDD, 20, 57, 20, 1);
          R(g, GREY, 23, 46, 14, 9); for (const y of [48, 51, 54]) R(g, DK, 23, y, 14, 1);                                                      // lưới tản nhiệt
          R(g, YEL, 21, 41, 4, 3); R(g, YEL, 35, 41, 4, 3); R(g, RIM, 28, 40, 4, 2);
          bar(13, 50, 12); bar(37, 50, 12);                                                                                                      // hai bánh trước
          R(g, RED, 1, 30, 12, 4); R(g, RED, 47, 30, 12, 4); R(g, REDD, 1, 33, 12, 1); R(g, REDD, 47, 33, 12, 1);
          seat(14, 4);
          R(g, DK, 24, 37, 12, 2); R(g, DK, 25, 36, 10, 1);                                                                                      // vô lăng
        } else {
          R(g, DK, 22, 38, 16, 8); R(g, RED, 1, 30, 12, 4); R(g, RED, 47, 30, 12, 4); R(g, REDD, 1, 33, 12, 1); R(g, REDD, 47, 33, 12, 1);
          seat(14, 4);
          R(g, DK, 22, 34, 16, 4);                                                                                                               // lưng ghế
          R(g, DK, 27, 46, 6, 10); R(g, GREY, 8, 56, 44, 6); R(g, tone(GREY, 0.3), 8, 56, 44, 1);                                                // máy xới sau xe
          for (let x = 8 + (ph % 4); x < 52; x += 4) R(g, DK, x, 62, 2, 3);
        }
      }
    });
  }
  const trCache = new Map();   // "loại|hướng|khung|người lái" -> ảnh xe
  const linePx = (g, col, x0, y0, x1, y1, w = 2) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) R(g, col, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
  };
  const seatDraw = (g, d, kind, dx, dy, h = 34) => {
    if (!kind) return;
    const im = SHEET[kind][d][0], t = topOf(im);
    g.drawImage(im, O, O + t - 1, 32, h, dx, dy - 1, 32, h);
  };
  function bikeSpr(d, f, kind) {   // Xe đạp: khung xanh ngọc thể thao, bánh nan hoa quay, giỏ trước + yên da
    return sprite(54, 62, g => {
      g.translate(0, 6);
      const FR = "#27a5ad", FRD = "#176f77", FRL = "#58d4dc", SLV = "#d6dde6", SLVD = "#8b95a5", SAD = "#5c3a22";
      const wheel = (cx, cy, r) => {
        disc(g, TIRE, cx, cy, r, r); disc(g, "#39404a", cx, cy, r - 2, r - 2); disc(g, "rgba(0,0,0,0)", cx, cy, 0, 0);
        // khoét trong bằng màu vành + nan hoa xoay theo f
        disc(g, "#d8e0e8", cx, cy, r - 2, r - 2);
        g.save(); g.globalCompositeOperation = "destination-out"; disc(g, "#000", cx, cy, r - 3, r - 3); g.restore();
        for (let i = 0; i < 4; i++) {
          const a = (i * 45 + f * 15) * Math.PI / 180;
          linePx(g, SLVD, cx - Math.cos(a) * (r - 3), cy - Math.sin(a) * (r - 3), cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3), 1);
        }
        disc(g, SLV, cx, cy, 2, 2);
      };
      if (d === 2) {
        wheel(12, 46, 9); wheel(42, 46, 9);
        // khung tam giác xe đạp
        linePx(g, FR, 12, 46, 25, 46, 2); linePx(g, FR, 12, 46, 20, 34, 2);
        linePx(g, FR, 25, 46, 20, 34, 2); linePx(g, FRL, 20, 34, 37, 34, 2); linePx(g, FRD, 25, 46, 37, 34, 2);
        linePx(g, SLV, 37, 32, 42, 46, 2);                                             // phuộc trước
        R(g, SLV, 35, 25, 2, 9); R(g, DK, 34, 24, 6, 2);                               // ghi đông
        R(g, YEL, 40, 29, 3, 3);                                                       // đèn nhỏ phía trước
        R(g, SLV, 19, 29, 2, 6); R(g, SAD, 16, 27, 8, 3);                              // cọc yên + yên da
        disc(g, SLV, 25, 46, 3, 3);                                                    // đĩa xích
        seatDraw(g, d, kind, 4, -7, 37);
        R(g, DK, 34, 24, 5, 2);                                                        // tay nắm trên cùng
      } else {
        const back = d === 1;
        R(g, TIRE, 24, 36, 6, 20); R(g, TIREL, 25, 36 + (f % 3) * 2, 4, 2); R(g, SLV, 25, 39, 4, 14);
        R(g, FR, 24, 28, 6, 12); R(g, FRL, 25, 28, 2, 12);
        R(g, SLV, 16, 25, 22, 2); R(g, DK, 14, 24, 5, 3); R(g, DK, 35, 24, 5, 3);      // ghi đông rộng
        if (!back) { R(g, "#e8edf2", 24, 29, 6, 5); R(g, YEL, 25, 30, 4, 3); }         // đèn trước
        else { R(g, SAD, 23, 27, 8, 4); R(g, "#e03131", 25, 37, 4, 3); }               // yên + đèn hậu đỏ
        seatDraw(g, d, kind, 11, -3, 36);
        if (!back) R(g, DK, 15, 24, 4, 3), R(g, DK, 35, 24, 4, 3);
      }
    });
  }
  function vfSpr(d, f, kind) {     // Xe điện 2 bánh VinFast (Klara/Vento): trắng ngọc trai + chữ V xanh dương & đèn LED xanh cyan
    return sprite(58, 64, g => {
      g.translate(0, 6);
      const WH = "#f2f6fb", WHD = "#b8c5d6", WHM = "#dce5f0", VFB = "#1456cc", VFC = "#38e8ff", SEAT = "#1e222d";
      const swheel = (cx, cy, r) => {
        disc(g, TIRE, cx, cy, r, r); disc(g, "#cfd8e3", cx, cy, r - 3, r - 3);
        for (let i = 0; i < 3; i++) { const a = (i * 120 + f * 40) * Math.PI / 180; R(g, DK, Math.round(cx + 2 * Math.cos(a)), Math.round(cy + 2 * Math.sin(a)), 2, 2); }
        disc(g, VFB, cx, cy, 2, 2);
      };
      if (d === 2) {
        swheel(13, 49, 7); swheel(44, 49, 7);
        // thân sau bo tròn kiểu tay ga VinFast + dải xanh dương đặc trưng
        R(g, WH, 7, 34, 21, 13); R(g, WHD, 7, 44, 21, 3); R(g, VFB, 9, 39, 16, 2); R(g, VFC, 11, 39, 8, 1);
        R(g, "#e53935", 6, 36, 2, 4);                                                  // đèn hậu LED đỏ
        // sàn để chân phẳng + yếm trước cong thanh lịch
        R(g, SEAT, 24, 44, 14, 4); R(g, WHD, 25, 47, 13, 2);
        R(g, WH, 36, 28, 10, 19); R(g, WHM, 36, 28, 3, 19); R(g, VFB, 44, 34, 2, 8);   // yếm trước + viền xanh VinFast
        R(g, "#d8fbff", 45, 29, 3, 4); R(g, "#ffffff", 46, 30, 2, 2);                  // đèn pha LED trắng xanh
        R(g, WH, 37, 23, 6, 6); R(g, DK, 34, 23, 6, 2);                                // đầu đèn + tay lái
        R(g, SEAT, 11, 30, 18, 5); R(g, "#343b4e", 13, 30, 14, 1);                     // yên da đen
        seatDraw(g, d, kind, 5, -5, 36);
        R(g, DK, 34, 23, 5, 2);
      } else {
        const back = d === 1;
        R(g, TIRE, 25, 42, 8, 14); R(g, TIREL, 26, 44 + (f % 3) * 2, 6, 2);
        R(g, WH, 20, 30, 18, 18); R(g, WHD, 20, 45, 18, 3); R(g, WHM, 35, 30, 3, 16);
        R(g, WH, 22, 23, 14, 8); R(g, DK, 16, 24, 6, 3); R(g, DK, 36, 24, 6, 3);       // ghi đông + gương
        R(g, DK, 18, 19, 2, 5); R(g, DK, 38, 19, 2, 5); R(g, "#b8d0e8", 16, 17, 5, 3); R(g, "#b8d0e8", 37, 17, 5, 3);
        if (!back) {
          // logo chữ V đặc trưng của VinFast ở mặt nạ trước + dải LED!
          R(g, VFB, 24, 34, 10, 9); R(g, "#ffffff", 26, 35, 2, 4); R(g, "#ffffff", 30, 35, 2, 4); R(g, "#ffffff", 28, 39, 2, 3);
          R(g, VFC, 23, 31, 12, 2); R(g, "#ffffff", 26, 25, 6, 4);                     // đèn pha LED
          seatDraw(g, d, kind, 13, -3, 35);
          R(g, DK, 17, 24, 5, 3); R(g, DK, 36, 24, 5, 3);
        } else {
          seatDraw(g, d, kind, 13, -3, 35);
          R(g, SEAT, 23, 29, 12, 5);
          R(g, "#ff2e3b", 22, 35, 14, 3); R(g, "#ff99a0", 25, 36, 8, 1);               // đèn hậu LED ngang
          R(g, "#e8edf2", 25, 41, 8, 5); R(g, VFB, 26, 42, 6, 1);                      // biển số
        }
      }
    });
  }
  function motoSpr(d, f, kind) {   // Mô tô phân khối lớn: đỏ đua + đen carbon + phuộc vàng + pô chrome
    return sprite(60, 64, g => {
      g.translate(0, 6);
      const R0 = "#d92632", RD = "#8c1520", RL = "#ff5c66", CB = "#1e222e", CBL = "#3a4054", GLD = "#f2c94c", CHR = "#cfd6e0";
      const mwheel = (cx, cy, r) => {
        disc(g, TIRE, cx, cy, r, r); disc(g, "#2d3240", cx, cy, r - 3, r - 3);
        for (let i = 0; i < 4; i++) { const a = (i * 90 + f * 30) * Math.PI / 180; linePx(g, R0, cx, cy, cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3), 1); }
        disc(g, CHR, cx, cy, 2, 2);
      };
      if (d === 2) {
        mwheel(13, 47, 9); mwheel(47, 47, 9);
        // ống pô chrome vểnh thể thao + khối động cơ đen bạc
        linePx(g, CHR, 9, 44, 24, 48, 3); R(g, DK, 7, 42, 3, 3);
        R(g, CB, 21, 38, 18, 11); R(g, CBL, 23, 40, 12, 6); R(g, CHR, 25, 42, 8, 3);
        // bình xăng + dàn áo trước đỏ góc cạnh + kính chắn gió tối
        R(g, R0, 22, 30, 15, 9); R(g, RL, 24, 30, 11, 2); R(g, RD, 22, 37, 15, 2);
        R(g, R0, 35, 28, 14, 12); R(g, RL, 37, 28, 10, 2); R(g, RD, 35, 38, 12, 2);
        R(g, "#26334a", 39, 22, 8, 7); R(g, "#6fb8e8", 41, 23, 3, 3);                  // kính chắn gió
        R(g, "#fff6c4", 48, 31, 3, 4);                                                 // đèn pha LED
        linePx(g, GLD, 42, 33, 47, 47, 2);                                             // phuộc trước màu vàng
        R(g, R0, 9, 32, 13, 5); R(g, CB, 13, 33, 12, 4);                               // đuôi vuốt + yên đua
        seatDraw(g, d, kind, 7, -6, 36);
        R(g, DK, 36, 27, 5, 2);
      } else {
        const back = d === 1;
        R(g, TIRE, 24, 39, 12, 17); R(g, TIREL, 26, 41 + (f % 3) * 2, 8, 2);
        R(g, R0, 18, 28, 24, 16); R(g, RL, 20, 28, 20, 2); R(g, RD, 18, 42, 24, 2);
        R(g, GLD, 21, 36, 3, 10); R(g, GLD, 36, 36, 3, 10);
        R(g, DK, 14, 25, 8, 3); R(g, DK, 38, 25, 8, 3);
        if (!back) {
          R(g, "#26334a", 23, 21, 14, 8); R(g, "#6fb8e8", 25, 22, 4, 3);
          R(g, "#fff6c4", 20, 32, 6, 4); R(g, "#fff6c4", 34, 32, 6, 4);                // 2 đèn pha dữ dằn
          seatDraw(g, d, kind, 14, -4, 34);
        } else {
          seatDraw(g, d, kind, 14, -4, 34);
          R(g, CB, 24, 29, 12, 5); R(g, "#ff2e3b", 21, 35, 6, 3); R(g, "#ff2e3b", 33, 35, 6, 3);
          R(g, CHR, 39, 41, 4, 6);                                                     // ống pô bên phải
        }
      }
    });
  }
  function lamboSpr(d, f, kind) {  // Siêu xe Ô tô Lamborghini vàng rực, dáng mũi thấp khí động học + cánh gió carbon + đèn chữ Y
    return sprite(74, 58, g => {
      g.translate(0, 6);
      const Y0 = "#f6c915", YL = "#fff078", YD = "#bd8f06", CB = "#1a1e29", WIN = "#243550", WINL = "#6fc3e8", REDY = "#ff2e3b", LED = "#ecfeff";
      const lwheel = (cx, cy, r) => {
        disc(g, TIRE, cx, cy, r, r); disc(g, "#2a2f3d", cx, cy, r - 2, r - 2);
        for (let i = 0; i < 5; i++) { const a = (i * 72 + f * 24) * Math.PI / 180; linePx(g, "#a6b0c2", cx, cy, cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), 1); }
        R(g, Y0, cx + 1, cy - 2, 2, 3);                                                // cùm phanh vàng
      };
      if (d === 2) {
        // cánh gió carbon phía sau
        R(g, CB, 4, 25, 10, 3); R(g, CB, 8, 28, 3, 5);
        // thân siêu xe hình nêm siêu thấp, mũi nhọn vuốt tới trước
        R(g, Y0, 7, 32, 60, 12); R(g, YL, 12, 32, 48, 2); R(g, YD, 7, 42, 60, 3);
        R(g, Y0, 58, 35, 12, 9); R(g, YL, 58, 35, 10, 2); R(g, CB, 6, 44, 64, 3);      // mũi thấp + ốp gầm carbon
        // khoang lái kính vuốt chéo khí động học (nhìn thấy người lái ngồi trong!)
        R(g, CB, 18, 23, 30, 10); R(g, Y0, 20, 22, 22, 2); R(g, WIN, 22, 24, 24, 8); R(g, WINL, 38, 25, 6, 4);
        seatDraw(g, d, kind, 19, 3, 21);                                               // đầu + vai người lái trong khoang
        // trụ kính chéo đè lên nhẹ cho có chiều sâu khoang lái
        linePx(g, CB, 42, 23, 51, 32, 2); linePx(g, WINL, 41, 24, 48, 31, 1);
        // hốc gió hông đen đặc trưng Lamborghini + đèn LED trước/sau
        R(g, CB, 22, 35, 11, 6); R(g, YD, 23, 36, 2, 4);
        R(g, LED, 65, 36, 5, 3); R(g, REDY, 6, 34, 4, 3);
        lwheel(18, 45, 7); lwheel(56, 45, 7);
      } else {
        const back = d === 1;
        // hai lốp siêu rộng 2 bên
        R(g, TIRE, 12, 38, 10, 12); R(g, TIRE, 52, 38, 10, 12);
        // thân xe rộng hầm hố + mui thấp
        R(g, Y0, 12, 28, 50, 17); R(g, YL, 14, 28, 46, 2); R(g, YD, 12, 43, 50, 2);
        R(g, CB, 11, 44, 52, 4);                                                       // cản/khuếch tán gió carbon
        R(g, CB, 18, 18, 38, 12); R(g, Y0, 20, 17, 34, 2);                             // nóc xe
        R(g, WIN, 20, 19, 34, 10); R(g, WINL, 22, 20, 8, 3);
        seatDraw(g, d, kind, 21, 0, 21);                                               // người lái ngồi trong xe
        R(g, Y0, 14, 27, 46, 3);                                                       // viền nắp capo / đuôi che thân dưới
        if (!back) {
          // mặt trước Lamborghini: 2 hốc gió lớn + đèn chữ Y trắng xanh + logo bò tót vàng
          R(g, CB, 14, 37, 14, 6); R(g, CB, 46, 37, 14, 6); R(g, CB, 30, 39, 14, 4);
          R(g, LED, 14, 32, 10, 3); R(g, "#38e8ff", 15, 34, 6, 1);
          R(g, LED, 50, 32, 10, 3); R(g, "#38e8ff", 53, 34, 6, 1);
          R(g, "#2a1e10", 35, 31, 4, 4); R(g, YL, 36, 32, 2, 2);                       // logo Lamborghini
        } else {
          // đuôi Lamborghini: cánh gió carbon rộng + cụm đèn hậu chữ Y đỏ + 4 ống xả giữa
          R(g, CB, 12, 14, 50, 4); R(g, "#383f52", 14, 14, 46, 1); R(g, CB, 20, 18, 3, 5); R(g, CB, 51, 18, 3, 5);
          R(g, CB, 14, 32, 46, 6);
          R(g, REDY, 15, 33, 12, 3); R(g, "#ff99a0", 17, 34, 6, 1);
          R(g, REDY, 47, 33, 12, 3); R(g, "#ff99a0", 51, 34, 6, 1);
          for (const ex of [30, 34, 38, 42]) R(g, "#cfd6e0", ex, 44, 3, 3);            // 4 ống pô trung tâm
        }
      }
    });
  }
  const VEH_DRAW = { t: tractor, bike: bikeSpr, vf: vfSpr, moto: motoSpr, lambo: lamboSpr };
  const vehImg = (id, d, f, kind) => { const k = id + "|" + d + "|" + f + "|" + kind; if (!trCache.has(k)) trCache.set(k, d === 3 ? flip(vehImg(id, 2, f, kind)) : VEH_DRAW[id](d, f, kind)); return trCache.get(k); };

  // ===== cá câu được =====
  const FISH = [
    { n: "cá chép", c: "#e07a2e", d: "#a84f1a", w: [0.8, 3.5] }, { n: "cá rô phi", c: "#9aa7b8", d: "#5a6470", w: [0.3, 1.2] },
    { n: "cá trê", c: "#5a5662", d: "#2e2c33", w: [0.4, 2] }, { n: "cá vàng", c: "#f4c430", d: "#c8961a", w: [0.1, 0.4] }, { n: "cá lóc", c: "#76874f", d: "#46532e", w: [0.6, 2.5] },
  ];
  // mỗi loài một dáng riêng, quay đầu sang trái (mắt bên trái, đuôi bên phải); lưới 28 x 14, viền tối do sprite() thêm
  const EYEW = "#ffffff", PUPIL = "#15151a";
  const FISH_ART = [
    (g, f) => {   // cá chép: thân tròn trịa, vảy, hai râu ở miệng, đuôi chẻ
      const belly = tone(f.c, 0.45);
      disc(g, f.d, 12, 7, 11, 5); disc(g, f.c, 12, 6, 10, 4); R(g, belly, 5, 10, 14, 1);
      for (let r = 0; r < 3; r++) for (let x = 6 + (r % 2) * 2; x < 20; x += 4) R(g, f.d, x, 4 + r * 2, 1, 1);
      R(g, f.d, 8, 1, 9, 2); R(g, f.c, 9, 2, 7, 1);
      R(g, f.d, 21, 5, 3, 5); R(g, f.d, 24, 3, 3, 3); R(g, f.d, 24, 9, 3, 3); R(g, f.c, 22, 6, 2, 3); R(g, f.c, 24, 4, 2, 1); R(g, f.c, 24, 10, 2, 1);
      R(g, f.d, 9, 9, 4, 2); R(g, f.d, 0, 8, 3, 1); R(g, f.d, 0, 10, 2, 1);
      R(g, EYEW, 3, 5, 3, 3); R(g, PUPIL, 3, 6, 2, 2); R(g, PUPIL, 1, 7, 2, 1);
    },
    (g, f) => {   // cá rô phi: thân cao dẹt màu bạc, sọc ngang mờ, vây lưng có gai, mép đuôi hồng
      const bar = tone(f.c, -0.18), belly = tone(f.c, 0.5);
      disc(g, f.d, 12, 7, 10, 5); disc(g, f.c, 12, 6, 9, 4); R(g, belly, 6, 10, 12, 1);
      for (const x of [8, 12, 16]) R(g, bar, x, 3, 2, 6);
      for (let x = 6; x < 19; x += 2) R(g, f.d, x, 0, 1, 2 + (x % 4 === 0 ? 1 : 0));
      R(g, f.d, 6, 1, 13, 1);
      for (let x = 21; x < 28; x++) { const h = Math.min(5, 1 + Math.round((x - 20) * 0.8)); R(g, x < 24 ? f.c : x % 2 ? "#e88a8a" : "#f4b0b0", x, 7 - h, 1, 2 * h + 1); }
      R(g, f.d, 10, 11, 4, 2); R(g, f.d, 3, 11, 2, 2);
      R(g, "#f4c430", 3, 4, 4, 4); R(g, EYEW, 4, 5, 2, 2); R(g, PUPIL, 4, 5, 1, 2);
    },
    (g, f) => {   // cá trê: đầu bẹt to, bốn sợi râu dài, thân dài thuôn, đuôi tròn
      const belly = tone(f.c, 0.4), spot = tone(f.c, 0.25);
      disc(g, f.d, 14, 8, 11, 4); disc(g, f.c, 14, 7, 10, 3); R(g, belly, 7, 10, 14, 1);
      disc(g, f.d, 5, 8, 5, 4); disc(g, tone(f.c, 0.18), 5, 7, 4, 3);
      for (const [x, y] of [[10, 5], [14, 7], [18, 5], [12, 9], [20, 8]]) R(g, spot, x, y, 2, 1);
      R(g, f.d, 11, 2, 5, 2); R(g, f.c, 12, 3, 3, 1); R(g, f.d, 19, 3, 3, 1);
      R(g, f.d, 22, 5, 5, 6); R(g, f.c, 23, 6, 3, 4);
      for (const [x, y, w] of [[0, 4, 5], [0, 6, 3], [0, 10, 3], [0, 12, 5]]) R(g, "#a39fb0", x, y, w, 1);
      R(g, EYEW, 5, 5, 2, 2); R(g, PUPIL, 5, 5, 1, 2); R(g, PUPIL, 1, 8, 4, 1);
    },
    (g, f) => {   // cá vàng: mình tròn, mắt to, đuôi xòe như quạt lụa
      for (let x = 14; x < 28; x++) {
        const h = Math.min(6, Math.round((x - 13) * 0.55)), col = x % 3 === 0 ? "#f08a2a" : x % 3 === 1 ? "#f6b042" : "#f9c864";
        R(g, col, x, 7 - h, 1, 2 * h + 1);
      }
      for (let x = 15; x < 27; x += 3) R(g, "#f08a2a", x, 7, 1, 1);
      disc(g, f.d, 9, 7, 8, 6); disc(g, f.c, 9, 6, 7, 5); disc(g, tone(f.c, 0.5), 7, 4, 3, 1);
      R(g, f.d, 6, 0, 5, 2); R(g, "#f6b042", 7, 1, 3, 1); R(g, "#f6b042", 7, 10, 4, 2);
      R(g, EYEW, 2, 4, 4, 4); R(g, PUPIL, 2, 5, 3, 3); R(g, EYEW, 2, 5, 1, 1);
      R(g, "#f08a2a", 1, 8, 2, 1);
    },
    (g, f) => {   // cá lóc: mình dài như rắn, sọc đen dọc thân, đầu dẹt miệng rộng, vây lưng chạy dài
      const belly = tone(f.c, 0.5);
      disc(g, f.d, 14, 7, 12, 4); disc(g, f.c, 14, 6, 11, 3); R(g, belly, 6, 9, 16, 1);
      for (let x = 4; x < 24; x += 5) { R(g, f.d, x, 5, 3, 1); R(g, f.d, x + 2, 7, 3, 1); }
      R(g, f.d, 6, 2, 17, 2); R(g, f.c, 7, 3, 15, 1);
      R(g, f.d, 8, 10, 3, 2); for (let x = 24; x < 28; x++) { const h = Math.min(3, x - 23); R(g, f.d, x, 7 - h, 1, 2 * h + 1); R(g, f.c, x, 7 - h + 1, 1, 2 * h - 1); }
      R(g, tone(f.c, -0.2), 0, 5, 5, 4); R(g, PUPIL, 0, 8, 6, 1);
      R(g, "#ffe27a", 3, 4, 3, 3); R(g, PUPIL, 4, 5, 1, 2);
    },
  ];
  const fishImg = (f, i) => sprite(28, 14, g => FISH_ART[i](g, f));
  const FISH_IMG = FISH.map(fishImg);
  FISH_IMG.push(sprite(10, 12, g => { R(g, "#6a4a2a", 2, 0, 4, 8); R(g, "#6a4a2a", 2, 7, 8, 4); R(g, "#3a2814", 2, 10, 8, 1); R(g, "#9a7448", 3, 1, 1, 6); R(g, "#2a1c10", 2, 0, 4, 1); }));   // chiếc ủng rách
  const BOOT = FISH.length;

  // ===== ruộng: luống cày =====
  const plot = new Uint8Array(MW * MH), soilBed = new Uint8Array(MW * MH);
  for (const p of PLOTS) {
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) plot[at(x, y)] = 1;
    // toàn bộ thửa đất ruộng rau (gồm cả viền đất 1 ô xung quanh và khe giữa 2 luống): CHỈ máy cày được đi vào!
    for (let y = p.y - 1; y <= p.y + p.h; y++) for (let x = p.x - 1; x <= p.x + p.w; x++)
      if (x >= 0 && y >= 0 && x < MW && y < MH) soilBed[at(x, y)] = 1;
  }
  const fur = mk(WW * D, WH * D), fg = fur.getContext("2d");
  const plowT = new Map();   // ô -> lúc cày (ms); sau REGROW cây mọc lại
  function furrow(tx, ty, horiz) {
    const x = tx * A, y = ty * A;
    fg.fillStyle = "#5b3a21"; fg.fillRect(x, y, A, A);
    for (let i = 0; i < 4; i++) {
      const o = i * 8;
      fg.fillStyle = "#3b2414"; horiz ? fg.fillRect(x, y + o + 5, A, 3) : fg.fillRect(x + o + 5, y, 3, A);
      fg.fillStyle = "#82583a"; horiz ? fg.fillRect(x, y + o + 1, A, 2) : fg.fillRect(x + o + 1, y, 2, A);
    }
    fg.fillStyle = "#9a6d46"; for (let i = 0; i < 7; i++) fg.fillRect(x + ((i * 13 + tx * 7) % 28), y + ((i * 17 + ty * 5) % 28), 2, 1);
  }
  function plowAt(x, y, d) {
    const [dx, dy] = DIRV[d];
    for (const s of [0, 9]) {   // dưới bụng xe và dưới máy xới phía sau
      const tx = Math.floor((x - dx * s) / T), ty = Math.floor((y - 2 - dy * s) / T), i = at(tx, ty);
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || !plot[i] || plowT.has(i)) continue;
      plowT.set(i, now()); furrow(tx, ty, d >= 2);
    }
  }
  const skip = o => o.tile !== undefined && plowT.has(o.tile);   // cây trên ô đã cày thì biến mất

  // ===== 5 loại xe: máy cày + ô tô Lamborghini + mô tô + xe điện VinFast + xe đạp xếp thành hàng kế bên nhau =====
  const PARK_Y = (MH - 8) * T - 16;
  const VEH_META = [
    { id: "t", name: "máy cày", x: 22.6 * T + 8, y: PARK_Y, d: 2, rx: 17, br: 13, tag: 11, plow: true, owner: true },
    { id: "lambo", name: "ô tô Lamborghini", x: 19.9 * T + 8, y: PARK_Y, d: 2, rx: 19, br: 15, tag: 4, plow: false },
    { id: "moto", name: "mô tô", x: 17.3 * T + 8, y: PARK_Y, d: 2, rx: 14, br: 11, tag: 6, plow: false },
    { id: "vf", name: "xe điện VinFast", x: 15.1 * T + 8, y: PARK_Y, d: 2, rx: 13, br: 11, tag: 6, plow: false },
    { id: "bike", name: "xe đạp", x: 13.0 * T + 8, y: PARK_Y, d: 2, rx: 13, br: 10, tag: 5, plow: false },
  ];
  const VEH_BY = Object.fromEntries(VEH_META.map(v => [v.id, v]));
  const VEH = Object.fromEntries(VEH_META.map(v => [v.id, { x: v.x, y: v.y, d: v.d }]));
  const TR_HOME = VEH_BY.t, TR = VEH.t;
  // CHỈ máy cày (solidT / freeT) mới đi qua được ruộng rau (plot); 4 xe còn lại (solidV / freeV) bị chặn hoàn toàn bởi ruộng rau!
  const solidT = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= MW || ty >= MH || (solid[at(tx, ty)] && !plot[at(tx, ty)]) || !!E.extraBlock?.(x, y); };
  const freeT = (x, y) => !(solidT(x - 6, y - 2) || solidT(x + 6, y - 2) || solidT(x - 6, y) || solidT(x + 6, y) || NPCS.some(n => Math.hypot(n.x - x, (n.y - y) * 1.4) < 12));   // máy cày đi được trên luống
  const solidV = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= MW || ty >= MH || solid[at(tx, ty)] || soilBed[at(tx, ty)] || !!E.extraBlock?.(x, y); };
  const freeV = (x, y, id) => {
    const hw = id === "lambo" ? 9 : 6;
    if (solidV(x - hw, y - 2) || solidV(x + hw, y - 2) || solidV(x - hw, y) || solidV(x + hw, y)) return false;
    if (NPCS.some(n => Math.hypot(n.x - x, (n.y - y) * 1.4) < (id === "lambo" ? 13 : 11))) return false;
    for (const v of VEH_META) {
      if (v.id === id) continue;
      const p = vehPos(v.id);
      if (!p.riding && Math.hypot(x - p.x, (y - p.y) * 1.3) < v.br + 3) return false;
    }
    return true;
  };
  // vị trí từng xe đang đỗ (máy cày đồng bộ theo người lái hiện tại; xe khác hiện ở vị trí gần nhất của mình hoặc chỗ đỗ gốc)
  const friendTrung = () => { for (const o of Online.others.values()) if (o.has && o.ex?.tr) return o; return null; };
  function vehPos(id) {
    if (id === "t") {
      if (canTractor()) return { ...TR, riding: mode === "t" };
      const o = friendTrung();
      if (o?.ex.tr) return o.ex.m === "t" ? { x: o.rx, y: o.ry, d: o.dir, riding: true, o } : { x: o.ex.tr[0], y: o.ex.tr[1], d: o.ex.tr[2], riding: false };
      return { x: TR_HOME.x, y: TR_HOME.y, d: TR_HOME.d, riding: false };
    }
    return { ...VEH[id], riding: mode === id };
  }
  const parkedBlocks = (x, y) => {
    for (const v of VEH_META) {
      if (mode === v.id) continue;
      const p = vehPos(v.id);
      if (!p.riding && Math.hypot(x - p.x, (y - p.y) * 1.3) < v.br) return true;
    }
    return false;
  };

  // ===== trạng thái hành động của mình =====
  let mode = null, act = null, synced = false, F = null, L = null, reps = 0, caught = 0, snapUntil = 0;
  const liftVal = [0, 0, 0], fx = [];   // liftVal: độ cao 0..1 của từng nhà; fx: bụi, khói
  let shakeUntil = 0, shakeAmp = 0;
  const lift = i => HOUSE_UP * ease(liftVal[i]) + (liftVal[i] > 0.98 ? Math.sin(now() / 70) * 0.35 : 0);

  const sync = extra => Online.setEx({ ...(canTractor() ? { tr: [Math.round(TR.x), Math.round(TR.y), TR.d, mode === "t" ? 1 : 0] } : {}), d: P.dir, ...(mode ? { m: mode } : {}), ...extra });
  const end = () => { mode = null; F = null; L = null; sync(); };

  // ===== gợi ý + nút E (điện thoại: hiện tự động cho chiêu E của nhân vật & tương tác xe/vườn/nhà/câu cá, đa chạm pointerdown!) =====
  document.body.insertAdjacentHTML("beforeend", '<div id="trungHint" hidden aria-live="polite"></div><button id="eBtn" hidden type="button" aria-label="Hành động phím E">E</button>');
  const hintEl = document.getElementById("trungHint"), eBtn = document.getElementById("eBtn");
  const OWN_E_AVS = new Set();
  const HERO_E_ICON = {};
  let hintHTML = "";
  const setHint = (html, can) => {
    const logged = !!Lobby.me && !Lobby.busy();
    const on = !!html && logged;
    if (html !== hintHTML) { hintHTML = html; hintEl.innerHTML = html; }
    hintEl.hidden = !on;
    if (!Lobby.isTouch || !logged) { eBtn.hidden = true; eBtn.disabled = true; return; }
    const av = Lobby.me?.avatar || "";
    const hasOwnE = OWN_E_AVS.has(av);
    const worldNear = !!can || !!E.worldENear?.();
    const heroSkillE = !hasOwnE && !!HERO_E_ICON[av] && !!E.eNear?.();
    const showE = worldNear || heroSkillE;
    eBtn.hidden = !showE;
    eBtn.disabled = !showE;
    if (showE) {
      eBtn.textContent = worldNear ? "E" : (HERO_E_ICON[av] || "E");
      eBtn.classList.toggle("hero-e", !worldNear && heroSkillE);
    }
  };
  eBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (!eBtn.disabled) (pressE ? pressE() : press()); });
  const kbd = t => `${Lobby.isTouch ? "Chạm nút <kbd>E</kbd>" : "Nhấn <kbd>I</kbd>"} ${t}`;

  // ===== tìm việc có thể làm ở chỗ đang đứng =====
  function pondTarget() {
    const [dx, dy] = DIRV[P.dir];
    for (let s = 6; s <= 44; s += 4) {
      if (!inPond(Math.floor((P.x + dx * s) / T), Math.floor((P.y - 2 + dy * s) / T))) continue;
      let b = s + 10;
      while (b > s && !inPond(Math.floor((P.x + dx * b) / T), Math.floor((P.y - 2 + dy * b) / T))) b -= 2;
      return { bx: P.x + dx * b, by: P.y - 2 + dy * b };
    }
    return null;
  }
  function find() {
    let bestV = null, bestD = 30;
    for (const v of VEH_META) {
      if (v.owner && !canTractor()) continue;
      const p = vehPos(v.id);
      if (p.riding) continue;
      const dist = Math.hypot(P.x - p.x, (P.y - p.y) * 1.3);
      if (dist < bestD) { bestD = dist; bestV = v; }
    }
    if (bestV) return { k: bestV.id, text: `để lên ${bestV.name}` };
    if (canLift()) for (const [i, { cx, base }] of HOME.entries())
      if (liftVal[i] === 0 && Math.abs(P.x - (cx * T + 8)) < 46 && P.y > base * T && P.y < base * T + 36) return { k: "l", h: i, text: `để nâng nhà Toán ${10 + i} lên` };
    if (canFish()) { const w = pondTarget(); if (w) return { k: "f", ...w, text: "để câu cá" }; }
    return null;
  }

  // ===== điều khiển =====
  function control(dt) {
    if (!Lobby.me) { if (mode) end(); setHint("", false); return false; }
    if (!synced) { synced = true; sync(); }
    const inp = input(), t = now();
    P.vx = P.vy = 0;
    if (isVeh(mode)) {
      const meta = VEH_BY[mode], mul = VSPEED[mode] || 1, k = inp.run ? RUN : WALK, sp = k * mul * dt;
      const canMove = (x, y) => (meta.plow ? freeT(x, y) : freeV(x, y, mode));
      if (inp.moving) {
        const nx = P.x + inp.vx * sp, ny = P.y + inp.vy * sp;
        if (canMove(nx, P.y)) P.x = nx;
        if (canMove(P.x, ny)) P.y = ny;
        P.vx = inp.vx; P.vy = inp.vy; P.run = inp.run; P.dir = dirOf(inp.vx, inp.vy);
        P.step += dt * k * mul / 5.5;
      } else P.step = 0;
      VEH[mode].x = P.x; VEH[mode].y = P.y; VEH[mode].d = P.dir;
      if (meta.plow) plowAt(P.x, P.y, P.dir);   // CHỈ máy cày mới cán & cày được ruộng rau!
      setHint(kbd(`để xuống ${meta.name}`) + " · giữ <kbd>Shift</kbd> chạy nhanh", true);
      return true;
    }
    if (mode === "l") {
      const { base } = HOME[L.h], tx = L.tx, ty = base * T + 4;   // đứng sát chân nhà (lệch sang một bên cho khỏi trùng NPC), hai tay giơ đỡ nhà
      if (t < snapUntil) { const k = Math.min(1, dt * 14); P.x += (tx - P.x) * k; P.y += (ty - P.y) * k; }
      P.dir = 0; P.step = 0;
      if (!L.up && liftVal[L.h] <= 0) { reps++; Lobby.toast(`Bạn đã nâng nhà Toán ${10 + L.h} lần thứ ${reps}!`, 2500); end(); return false; }
      setHint(kbd(L.up ? "để hạ nhà xuống" : "để nâng lên lại"), true);
      return true;
    }
    if (mode === "f") {
      if (inp.moving) { end(); return false; }   // đi là thu cần
      P.step = 0;
      F.t += dt;
      if (F.ph === 0 && F.t > F.wait) { F.ph = 1; F.t = 0; sync({ m: "f", bx: F.bx, by: F.by, ph: 1 }); }
      else if (F.ph === 1 && F.t > F.bite) { Lobby.toast("Cá thoát mất rồi!", 2000); end(); return false; }
      else if (F.ph === 2 && F.t > 2.6) { end(); return false; }
      setHint(F.ph === 1 ? `<b>CÁ CẮN CÂU!</b> ${kbd("ngay")}` : F.ph === 2 ? "" : `Chờ cá cắn câu… ${kbd("để thu cần")}`, true);
      return true;
    }
    act = find();
    setHint(act ? kbd(act.text) : "", !!act);
    return false;
  }

  function press() {
    if (!Lobby.me || Lobby.busy()) return;
    const t = now();
    if (isVeh(mode)) {   // xuống xe: đứng cạnh xe ở chỗ trống
      const cur = VEH[mode];
      mode = null;
      for (const [dx, dy] of [[0, 22], [-22, 0], [22, 0], [0, -22], [-18, 18], [18, 18], [0, 30], [-28, 0], [28, 0]]) if (free(cur.x + dx, cur.y + dy)) { P.x = cur.x + dx; P.y = cur.y + dy; break; }
      sync(); return;
    }
    if (mode === "l") { L.up = !L.up; sync({ m: "l", h: L.h, up: L.up ? 1 : 0 }); return; }
    if (mode === "f") {
      if (F.ph === 1) {   // kéo đúng lúc
        const boot = Math.random() < 0.08, fi = boot ? BOOT : Math.floor(Math.random() * FISH.length), f = FISH[fi];
        F.fi = fi; F.ph = 2; F.t = 0;
        if (boot) Lobby.toast("Ôi! Câu được một chiếc ủng rách…", 3500);
        else { const kg = (f.w[0] + Math.random() * (f.w[1] - f.w[0])).toFixed(1).replace(".", ","); caught++; Lobby.toast(`${Lobby.me.full_name} câu được ${f.n} ${kg} kg! (con thứ ${caught})`, 4000); Lobby.questFish?.(); }
        sync({ m: "f", bx: F.bx, by: F.by, ph: 2, fi });
      } else { Lobby.toast("Chưa có cá cắn câu.", 1500); end(); }
      return;
    }
    if (!act) return;
    if (isVeh(act.k)) { mode = act.k; P.x = VEH[act.k].x; P.y = VEH[act.k].y; P.dir = VEH[act.k].d; sync(); return; }
    if (act.k === "l") { mode = "l"; L = { h: act.h, up: true, tx: HOME[act.h].cx * T + 8 + (P.x < HOME[act.h].cx * T + 8 ? -26 : 26) }; snapUntil = t + 350; sync({ m: "l", h: act.h, up: 1 }); setTimeout(() => mode === "l" && sync({ m: "l", h: L.h, up: L.up ? 1 : 0 }), 400); return; }
    if (act.k === "f") {
      mode = "f"; F = { ph: 0, t: 0, wait: 2.5 + Math.random() * 3.5, bite: 1 + Math.random() * 0.5, bx: Math.round(act.bx), by: Math.round(act.by), fi: 0, cast: t };
      sync({ m: "f", bx: F.bx, by: F.by, ph: 0 });
    }
  }

  // ===== mỗi khung hình: độ cao nhà, bụi, khói, luống cày mọc lại (sau 15 phút) =====
  let sweep = 0;
  function tick(dt, t) {
    if (Lobby.busy()) hintEl.hidden = true;   // đang mở hộp thoại / chưa đăng nhập
    const target = [0, 0, 0];
    if (mode === "l") target[L.h] = L.up ? 1 : 0;
    for (const o of Online.others.values()) {
      if (!o.ex) continue;
      if (o.ex.m === "l" && o.ex.h >= 0 && o.ex.h <= 2) target[o.ex.h] = o.ex.up ? 1 : 0;
      if (o.ex.m === "t") { plowAt(o.x, o.y, o.dir); puff(o, o.rx, o.ry, o.dir, t); }
      else if ((o.ex.m === "moto" || o.ex.m === "lambo" || o.ex.m === "vf") && Math.hypot(o.vx, o.vy) > 0.15) puffVeh(o, o.ex.m, o.rx, o.ry, o.dir, t);
    }
    if (mode === "t") puff(P, P.x, P.y, P.dir, t);
    else if ((mode === "moto" || mode === "lambo" || mode === "vf") && Math.hypot(P.vx, P.vy) > 0.15) puffVeh(P, mode, P.x, P.y, P.dir, t);
    for (let i = 0; i < 3; i++) {
      const prev = liftVal[i], v = target[i] > prev ? Math.min(target[i], prev + dt / 1.0) : Math.max(target[i], prev - dt / 0.7);
      liftVal[i] = v;
      if (prev > 0.04 && v <= 0.04 && !(prev <= 0.04)) {   // đáp xuống: bụi + rung
        const { cx, base } = HOME[i];
        for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1; fx.push({ x: cx * T + 8 + s * (30 + Math.random() * 12), y: base * T - 2, vx: s * (8 + Math.random() * 14), vy: -(3 + Math.random() * 8), life: 0, max: 0.7 + Math.random() * 0.4, r: 2 + Math.random() * 2.5, c: "205,190,160" }); }
        shakeUntil = t + 280; shakeAmp = 1;
      }
    }
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; if (p.life > p.max) fx.splice(i, 1); }
    if (t > sweep) {   // cây mọc lại sau khi cày 15 phút
      sweep = t + 1000;
      for (const [i, at0] of plowT) if (t - at0 > REGROW) { plowT.delete(i); fg.clearRect((i % MW) * A, Math.floor(i / MW) * A, A, A); }
    }
  }
  // khói ống xả máy cày
  function puff(src, x, y, d, t) {
    if (t < (src._puffT || 0)) return;
    src._puffT = t + 180;
    const sx = d === 2 ? 5.5 : d === 3 ? -5.5 : d === 0 ? -2.5 : 2.5;
    fx.push({ x: x + sx, y: y - 22, vx: (Math.random() - 0.5) * 3, vy: -9 - Math.random() * 4, life: 0, max: 1.1, r: 1.6, c: "170,170,176", grow: 2.6 });
  }
  // vệt khói / tia năng lượng nhẹ cho mô tô, Lamborghini và xe điện VinFast khi chạy
  function puffVeh(src, id, x, y, d, t) {
    if (t < (src._puffT || 0)) return;
    src._puffT = t + (id === "lambo" ? 90 : 140);
    const [dx, dy] = DIRV[d], back = id === "lambo" ? 16 : 11;
    const col = id === "vf" ? "90,232,255" : id === "lambo" ? "225,220,200" : "185,188,196";
    fx.push({ x: x - dx * back, y: y - 3 - dy * 4, vx: -dx * 6 + (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 3, life: 0, max: 0.45, r: id === "vf" ? 1.1 : 1.5, c: col, grow: 1.8 });
  }
  const shake = t => (t < shakeUntil ? { x: Math.round((Math.random() - 0.5) * 2 * shakeAmp * D) / D, y: Math.round((Math.random() - 0.5) * 2 * shakeAmp * D) / D } : { x: 0, y: 0 });
  function drawFx(g) {
    const { camX, camY } = view();
    for (const p of fx) {
      const a = 1 - p.life / p.max, r = p.r + (p.grow || 0.8) * p.life;
      g.fillStyle = `rgba(${p.c},${(a * 0.55).toFixed(2)})`;
      g.beginPath(); g.arc(p.x - camX, p.y - camY, r, 0, 7); g.fill();
    }
  }

  // ===== vẽ =====
  function shadow(g, x, y, rx) {
    const { camX, camY } = view();
    g.fillStyle = "rgba(30,20,10,.3)"; g.beginPath(); g.ellipse(x - camX, y - camY - 1, rx, rx * 0.32, 0, 0, 7); g.fill();
  }
  function drawVeh(g, id, x, y, d, step, kind) {
    const rx = VEH_BY[id]?.rx || 14;
    shadow(g, x, y, d >= 2 ? rx : Math.max(8, rx - 4));
    const im = vehImg(id, d, Math.floor(step) % 3, kind), { camX, camY } = view(), snap = v => Math.round(v * D) / D;
    g.drawImage(im, snap(x) - camX - im.width / 2 / D, snap(y) - camY - (im.height - O) / D, im.width / D, im.height / D);
  }
  function rod(g, x, y, d, bx, by, tOpen, ph, t) {   // cần câu + dây + phao
    const { camX, camY } = view(), [dx, dy] = DIRV[d];
    const hx = x + (d === 3 ? -5 : 5), hy = y - 13, tx = x + dx * 12 + (dx ? 0 : 5), ty = y - 24 + dy * 5 - (dy < 0 ? 6 : 0);
    const u = clamp(tOpen / 0.5, 0, 1);
    let px = hx + (bx - hx) * ease(u), py = ty + (by - ty) * ease(u) - Math.sin(Math.PI * u) * 12;
    if (ph === 1) py += Math.sin(t / 45) * 0.9;
    g.lineCap = "round";
    g.strokeStyle = "#4a3320"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx - camX, hy - camY); g.lineTo(tx - camX, ty - camY); g.stroke();
    g.strokeStyle = "rgba(240,240,240,.85)"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(tx - camX, ty - camY); g.quadraticCurveTo((tx + px) / 2 - camX, Math.max(ty, py) + 4 - camY, px - camX, py - camY); g.stroke();
    if (u >= 1) {   // sóng nước quanh phao
      for (const k of [0, 0.5]) { const r = ((t / 900 + k) % 1); g.strokeStyle = `rgba(255,255,255,${(0.5 * (1 - r)).toFixed(2)})`; g.lineWidth = 0.5; g.beginPath(); g.ellipse(px - camX, by - camY + 1, 2 + r * 6, 1 + r * 2.4, 0, 0, 7); g.stroke(); }
    }
    const sink = ph === 1 ? 1.2 : 0;
    g.fillStyle = "#f4f4f4"; g.beginPath(); g.arc(px - camX, py - camY + sink, 1.7, 0, 7); g.fill();
    g.fillStyle = "#d63a2a"; g.beginPath(); g.arc(px - camX, py - camY + sink - 0.6, 1.4, Math.PI, 0); g.fill();
    if (ph === 1) { g.fillStyle = "#ffd23a"; g.fillRect(x - camX - 1.5, y - camY - 50, 3, 7); g.fillRect(x - camX - 1.5, y - camY - 41, 3, 3); }   // dấu ! trên đầu
  }
  function fishPop(g, x, y, fi, bx, by, u) {   // cá bay từ phao lên trên đầu rồi nằm đó
    const { camX, camY } = view(), im = FISH_IMG[fi], k = ease(clamp(u / 0.5, 0, 1));
    const fx0 = bx + (x - bx) * k, fy0 = by + (y - 48 - by) * k - Math.sin(Math.PI * k) * 14;
    g.drawImage(im, fx0 - camX - im.width / 2 / D, fy0 - camY - im.height / 2 / D, im.width / D, im.height / D);
  }

  function drawSelf(g, t) {
    if (!Lobby.me || !mode) return false;
    if (isVeh(mode)) { drawVeh(g, mode, P.x, P.y, P.dir, P.step, kindOf(Lobby.me.avatar)); return true; }
    if (mode === "l") { const k = kindOf(Lobby.me.avatar); shadow(g, P.x, P.y, 8); drawChar(k, P.x, P.y, 0, k === KIND ? 3 : 0, 0, Lobby.wallet.worn, t); return true; }
    drawChar(kindOf(Lobby.me.avatar), P.x, P.y, P.dir, 0, 0, Lobby.wallet.worn, t);
    rod(g, P.x, P.y, P.dir, F.bx, F.by, F.cast ? (now() - F.cast) / 1000 : 1, F.ph, t);
    if (F.ph === 2) fishPop(g, P.x, P.y, F.fi, F.bx, F.by, F.t);
    return true;
  }
  function drawFriend(g, o, t) {
    if (!o.ex?.m) return false;
    const e = o.ex, d = e.d ?? o.dir, since = (t - (o.exT || t)) / 1000;
    if (isVeh(e.m)) { drawVeh(g, e.m, o.rx, o.ry, o.dir, o.step, kindOf(o.av)); return true; }
    if (e.m === "l") { const k = kindOf(o.av); shadow(g, o.rx, o.ry, 8); drawChar(k, o.rx, o.ry, 0, k === KIND ? 3 : 0, 0, o.ac, t); return true; }
    if (e.m === "f") {
      drawChar(kindOf(o.av), o.rx, o.ry, d, 0, 0, o.ac, t);
      rod(g, o.rx, o.ry, d, e.bx, e.by, e.ph === 0 ? since : 1, e.ph, t);
      if (e.ph === 2) fishPop(g, o.rx, o.ry, e.fi, e.bx, e.by, since);
      return true;
    }
    return false;
  }
  // tất cả các xe đang đỗ (máy cày, Lamborghini, mô tô, xe điện VinFast, xe đạp)
  function dynExtra(g) {
    const out = [];
    for (const v of VEH_META) {
      const p = vehPos(v.id);
      if (!p.riding) out.push({ y: p.y, draw: () => drawVeh(g, v.id, p.x, p.y, p.d, 0, null) });
    }
    return out;
  }

  // nhãn tên nhích lên cho khỏi che tay giơ cao / người lái cao hơn
  const tagUp = o => {
    const m = o ? o.ex?.m : mode;
    if (m === "l") return 11;
    return isVeh(m) ? (VEH_BY[m]?.tag || 6) : 0;
  };
  const active = () => !!Lobby.me && mode !== null;
  return { active, near: () => !!find(), control, press, tagUp, tick, fur, hasFur: () => plowT.size > 0, shake, lift, skip, freeT, freeV, parkedBlocks, drawSelf, drawFriend, dynExtra, drawFx, fishImgs: FISH_IMG, REGROW, VEH };
}
