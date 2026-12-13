// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Xe Dâu Tây (Strawberry Convertible): đỗ ngay kế bên xe máy cày, ai cũng lái được, có thể bay lượn điệu đà
// trên không trung với vệt ruy-băng cầu vồng + cánh hoa cúc + trái tim, tiếng "ụn ụn ịn ịn" rồ ga vui tai,
// và ghế phụ chở thêm 1 bạn online ngồi ngay bên cạnh (cả dưới đất lẫn khi bay trên trời!).
export function initXeDau(E) {
  const { T, MW, MH, D, O, WW, WH, WALK, RUN, P, SHEET, sprite, flip, R, disc, tone, mk, clamp, Lobby, Online, input, free, view, kindOf } = E;
  const now = () => performance.now();
  const easeOut = v => 1 - Math.pow(1 - clamp(v, 0, 1), 3);
  const dirOf = (vx, vy) => (Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1);
  const DIRV = [[0, 1], [0, -1], [1, 0], [-1, 0]]; // 0 xuống, 1 lên, 2 phải, 3 trái

  // ===== Bãi đỗ gốc ngay cạnh xe máy cày (hàng xe phía nam ruộng rau) =====
  const PARK_Y = (MH - 8) * T - 16;
  const HOME = { x: 25.4 * T + 8, y: PARK_Y, d: 2 };
  const parkPos = { x: HOME.x, y: HOME.y, d: HOME.d };
  const FLY_ALT = 40;             // độ cao bay lượn trên không trung (bay qua mái nhà, hàng rào, ao)
  const GND_MUL = 1.55;           // tốc độ chạy dưới đất
  const FLY_MUL = 1.98;           // tốc độ bay lượn trên không

  // ===== Bảng màu Xe Dâu Tây bám sát ảnh mẫu Strawberry Shortcake =====
  const PK = "#ff99c2", PKL = "#ffc8df", PKW = "#ffe6f2", PKD = "#e05a94", PKDD = "#a83367";
  const RED = "#f03e66", REDL = "#ff6b8d", REDD = "#b52046";
  const GRN = "#5cc947", GRNL = "#96ea6d", GRND = "#328a2c";
  const LAV = "#8f6ec7", LAVD = "#5e4194", LAVL = "#b69ae6";
  const YEL = "#ffe36e", YELD = "#d9a72b", WHT = "#fffdf7", GL = "#d4f7ff";
  const SEAT = "#ffbcd8", SEATD = "#d97aa4";

  // ===== Vẽ icon quả dâu tây pixel nhỏ gọn =====
  function drawBerry(g, cx, cy, sz = 1) {
    if (sz >= 2) { // quả dâu lớn trên nắp capo (12x11)
      disc(g, REDD, cx, cy + 1, 6, 5);
      disc(g, RED, cx, cy, 5, 4);
      R(g, RED, cx - 3, cy + 3, 7, 2); R(g, RED, cx - 1, cy + 5, 3, 1);
      R(g, REDL, cx - 3, cy - 2, 3, 2);
      // cuống lá xanh 3 nhánh
      R(g, GRND, cx - 4, cy - 4, 9, 2); R(g, GRN, cx - 3, cy - 5, 7, 2);
      R(g, GRNL, cx - 1, cy - 6, 3, 2); R(g, GRNL, cx - 4, cy - 4, 2, 1); R(g, GRNL, cx + 3, cy - 4, 2, 1);
      // hạt dâu trắng
      for (const [sx, sy] of [[-2, 0], [1, -1], [3, 1], [-1, 2], [1, 3]]) R(g, WHT, cx + sx, cy + sy, 1, 1);
    } else { // quả dâu vừa trên cửa xe / cốp sau (8x8)
      disc(g, RED, cx, cy, 4, 3);
      R(g, RED, cx - 2, cy + 2, 5, 2); R(g, REDD, cx - 1, cy + 4, 3, 1);
      R(g, GRN, cx - 3, cy - 3, 7, 2); R(g, GRNL, cx - 1, cy - 4, 3, 1);
      R(g, WHT, cx - 2, cy, 1, 1); R(g, WHT, cx + 1, cy, 1, 1); R(g, WHT, cx, cy + 2, 1, 1);
    }
  }

  // ===== Sprite khung thân xe Dâu Tây (4 hướng x 3 khung bánh quay) =====
  // Tách 2 lớp: back (phần sau/ghế) & front (kính chắn gió, nắp capo, thành cửa) để vẽ 2 nhân vật ngồi NGAY TRONG khoang mui trần!
  function buildCarPart(d, f, layer) {
    return sprite(68, 56, g => {
      g.translate(0, 6);
      const wheelSide = (cx, cy) => {
        disc(g, LAVD, cx, cy, 9, 9);
        disc(g, LAV, cx, cy, 8, 8);
        // gai lốp tím nhạt quay theo f
        for (let i = 0; i < 6; i++) {
          const a = (i * 60 + f * 20) * Math.PI / 180;
          R(g, LAVL, Math.round(cx + 6.8 * Math.cos(a)) - 1, Math.round(cy + 6.8 * Math.sin(a)) - 1, 2, 2);
        }
        disc(g, GRND, cx, cy, 5, 5);
        disc(g, GRN, cx, cy, 4, 4);
        disc(g, GRNL, cx - 1, cy - 1, 2, 2);
        // chụp tâm quả dâu hồng
        disc(g, RED, cx, cy, 2, 2);
        R(g, GRNL, cx - 1, cy - 2, 2, 1);
        R(g, WHT, cx, cy, 1, 1);
      };
      const wheelFront = (x, y, h) => {
        R(g, LAVD, x, y, 8, h);
        R(g, LAV, x + 1, y, 6, h);
        for (let ty = y + (f % 3) * 2; ty < y + h - 1; ty += 4) R(g, LAVL, x + 1, ty, 6, 1);
        R(g, GRN, x + (x < 34 ? 6 : 1), y + 2, 1, h - 4);
      };

      if (d === 2) { // nhìn ngang (đầu xe quay sang phải)
        if (layer === "back") {
          // tựa ghế đôi hồng-kem + thân trong khoang lái + vô lăng tím
          R(g, PKD, 11, 18, 30, 14);
          R(g, SEATD, 14, 15, 7, 13); R(g, SEAT, 15, 16, 6, 11); R(g, PKW, 16, 16, 4, 2); // ghế sau / lưng ghế
          R(g, SEATD, 22, 16, 6, 12); R(g, SEAT, 23, 17, 5, 10);
          R(g, GRND, 35, 18, 6, 4); R(g, GRN, 35, 18, 5, 2);                               // taplo lá xanh
          R(g, LAVD, 33, 16, 3, 7); R(g, LAV, 34, 17, 2, 5);                               // vô lăng tím
          // ăng-ten trái tim/hoa cúc nhỏ phía đuôi
          R(g, PKDD, 6, 10, 1, 12);
          disc(g, RED, 6, 9, 2, 2); R(g, WHT, 5, 8, 1, 1);
        } else {
          // thân dưới hồng pastel bo tròn kiểu mui trần Strawberry Shortcake
          R(g, PK, 6, 22, 54, 15);
          R(g, PK, 4, 25, 60, 11);
          R(g, PKL, 7, 21, 11, 3); R(g, PKW, 8, 21, 9, 1);                                 // cốp sau cong
          R(g, PKL, 42, 21, 18, 4); R(g, PKW, 43, 21, 15, 1);                              // nắp capo bo tròn
          R(g, PK, 56, 24, 9, 11); R(g, PKL, 58, 25, 6, 3);                                // mũi xe
          R(g, PKD, 4, 34, 60, 3); R(g, PKDD, 6, 36, 56, 2);                               // gầm & cản dưới
          // đường gân cong cánh cửa màu hồng kem
          R(g, PKW, 18, 25, 24, 1); R(g, PKD, 18, 26, 24, 1);
          R(g, PKL, 19, 27, 22, 7);
          // quả dâu lớn vẽ bên hông cửa xe
          drawBerry(g, 29, 30, 1);
          // kính chắn gió nghiêng màu xanh trong + viền hồng + gương lá dâu xanh!
          for (let i = 0; i < 8; i++) {
            R(g, PKD, 42 - i, 14 + i, 2, 2);
            R(g, GL, 40 - i, 15 + i, 2, 1);
          }
          R(g, PKL, 42, 13, 3, 2);
          // gương chiếu hậu hình lá dâu xanh
          disc(g, GRND, 38, 20, 4, 2); disc(g, GRN, 38, 19, 3, 2); R(g, GRNL, 37, 18, 2, 1);
          // đèn pha hình quả dâu viền vàng ở đầu xe
          R(g, YELD, 58, 23, 6, 6); R(g, YEL, 59, 24, 5, 4); R(g, WHT, 60, 25, 3, 2);
          R(g, GRN, 59, 22, 4, 1);
          // đèn hậu nhỏ + ống xả hồng bóng
          R(g, YEL, 4, 23, 4, 4); R(g, RED, 4, 24, 3, 2);
          R(g, PKW, 2, 34, 4, 3); R(g, PKDD, 2, 35, 2, 1);
          // 2 bánh tím oải hương - mâm xanh lá - tâm quả dâu
          wheelSide(16, 38);
          wheelSide(51, 38);
        }
      } else if (d === 0) { // nhìn chính diện (xuống) — rõ 2 ghế song song, 2 đèn dâu, biển số vàng & quả dâu giữa capo!
        if (layer === "back") {
          R(g, SEATD, 13, 14, 19, 13); R(g, SEAT, 14, 15, 17, 11); R(g, PKW, 15, 15, 15, 2);
          R(g, SEATD, 36, 14, 19, 13); R(g, SEAT, 37, 15, 17, 11); R(g, PKW, 38, 15, 15, 2);
          R(g, PKD, 12, 19, 44, 8);
        } else {
          wheelFront(5, 31, 14); wheelFront(55, 31, 14);
          // gương chiếu hậu lá dâu 2 bên
          disc(g, GRND, 9, 21, 5, 3); disc(g, GRN, 9, 20, 4, 2); R(g, GRNL, 7, 19, 3, 1);
          disc(g, GRND, 59, 21, 5, 3); disc(g, GRN, 59, 20, 4, 2); R(g, GRNL, 58, 19, 3, 1);
          // kính chắn gió + viền hồng + taplo lá xanh
          R(g, PKD, 13, 14, 42, 2); R(g, PKL, 14, 14, 40, 1);
          R(g, PKD, 13, 14, 2, 9); R(g, PKD, 53, 14, 2, 9);
          R(g, GL, 15, 16, 38, 5); R(g, WHT, 18, 17, 9, 1); R(g, WHT, 42, 17, 6, 1);
          R(g, GRND, 14, 21, 40, 3); R(g, GRN, 15, 21, 38, 2); R(g, GRNL, 20, 21, 28, 1);
          // vô lăng bên ghế lái (trái)
          R(g, LAVD, 19, 19, 8, 3); R(g, LAV, 20, 19, 6, 2);
          // thân & nắp capo hồng pastel rộng
          R(g, PK, 9, 23, 50, 18); R(g, PK, 7, 27, 54, 13);
          R(g, PKL, 12, 23, 44, 5); R(g, PKW, 16, 24, 36, 1);
          R(g, PKD, 7, 38, 54, 3); R(g, PKDD, 10, 40, 48, 2);
          // quả dâu to nổi bật giữa nắp capo!
          drawBerry(g, 34, 29, 2);
          // lưới tản nhiệt sọc hồng ngang
          R(g, PKD, 25, 35, 18, 5);
          for (const gy of [36, 38]) R(g, PKW, 26, gy, 16, 1);
          // hai đèn pha quả dâu viền vàng sáng
          for (const lx of [10, 50]) {
            R(g, YELD, lx, 27, 8, 8); R(g, YEL, lx + 1, 28, 6, 6); R(g, WHT, lx + 2, 29, 4, 4);
            R(g, GRN, lx + 2, 26, 4, 1);
          }
          // biển số vàng có quả dâu nhỏ ở giữa cản trước
          R(g, YELD, 27, 40, 14, 5); R(g, YEL, 28, 40, 12, 4);
          R(g, RED, 33, 41, 3, 3); R(g, GRN, 33, 40, 3, 1);
          // đèn xi-nhan lá xanh nhỏ 2 bên cản
          R(g, GRNL, 14, 39, 5, 2); R(g, GRNL, 49, 39, 5, 2);
        }
      } else { // nhìn từ phía sau (lên, d === 1)
        if (layer === "back") {
          // kính chắn gió nhìn từ sau
          R(g, PKD, 13, 14, 42, 2); R(g, GL, 15, 16, 38, 4);
          disc(g, GRND, 9, 21, 5, 3); disc(g, GRN, 9, 20, 4, 2);
          disc(g, GRND, 59, 21, 5, 3); disc(g, GRN, 59, 20, 4, 2);
        } else {
          wheelFront(5, 31, 14); wheelFront(55, 31, 14);
          // tựa đầu 2 ghế trước khi nhìn từ sau
          R(g, SEATD, 14, 20, 17, 6); R(g, SEAT, 15, 21, 15, 4); R(g, PKW, 16, 21, 13, 1);
          R(g, SEATD, 37, 20, 17, 6); R(g, SEAT, 38, 21, 15, 4); R(g, PKW, 39, 21, 13, 1);
          // cốp sau hồng pastel tròn trịa + quả dâu ở giữa + đèn hậu + ống xả đôi + biển số vàng
          R(g, PK, 9, 24, 50, 17); R(g, PK, 7, 27, 54, 13);
          R(g, PKL, 12, 24, 44, 4); R(g, PKW, 16, 25, 36, 1);
          R(g, PKD, 7, 38, 54, 3); R(g, PKDD, 10, 40, 48, 2);
          drawBerry(g, 34, 31, 2);
          for (const lx of [10, 50]) {
            R(g, YELD, lx, 28, 8, 6); R(g, YEL, lx + 1, 29, 6, 4); R(g, RED, lx + 2, 30, 4, 2);
          }
          // biển số vàng + 2 ống xả tròn dễ thương
          R(g, YELD, 27, 39, 14, 5); R(g, YEL, 28, 39, 12, 4);
          R(g, RED, 33, 40, 3, 3); R(g, GRN, 33, 39, 3, 1);
          R(g, PKW, 16, 40, 4, 3); R(g, PKDD, 17, 41, 2, 1);
          R(g, PKW, 48, 40, 4, 3); R(g, PKDD, 49, 41, 2, 1);
        }
      }
    });
  }

  const carCache = new Map();
  function carPart(d, f, layer) {
    const key = `${d}|${f}|${layer}`;
    if (!carCache.has(key)) {
      const base = d === 3 ? flip(buildCarPart(2, f, layer)) : buildCarPart(d, f, layer);
      carCache.set(key, base);
    }
    return carCache.get(key);
  }

  // ===== Cắt nửa thân trên nhân vật từ PNG SHEET =====
  const tops = new Map();
  const topOf = im => {
    if (!tops.has(im)) {
      try {
        const d = im.getContext("2d").getImageData(0, 0, im.width, im.height).data;
        let y = 0;
        scan: for (; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 200) break scan;
        tops.set(im, Math.max(0, y - O));
      } catch (_) { tops.set(im, 4); }
    }
    return tops.get(im);
  };
  function drawSeatedChar(g, av, d, cx, cy, waveBob = 0) {
    if (!av) return;
    const k = kindOf(av);
    const sheet = SHEET[k] || SHEET.nane;
    const im = sheet[d]?.[0] || sheet[0][0];
    const t = topOf(im);
    const sw = im.width, sh = Math.min(im.height - (O + t), 28);
    const dw = sw / D * 0.86, dh = sh / D * 0.86;
    g.drawImage(im, 0, O + t, sw, sh, cx - dw / 2, cy - dh + 3 + waveBob, dw, dh);
  }

  // ===== Âm thanh WebAudio dùng chung chuẩn iOS Safari: tiếng "ụn ụn ịn ịn" rồ ga + còi dâu + bay =====
  let humOsc = null, humGain = null, humFilter = null;
  function getAC() { return window.LT_AUDIO?.ctx?.() || null; }
  function playRevSfx(isWave = false) {
    const ctx = getAC();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    if (!isWave) {
      // "Ụn! Ụn! Ịn! Ịn~!" — 4 nhịp rồ ga mũm mĩm dễ thương bằng sóng triangle + sawtooth qua lowpass
      const bursts = [
        { dt: 0.00, dur: 0.14, f0: 96, f1: 162, f2: 112, vol: 0.15 },   // ụn
        { dt: 0.17, dur: 0.15, f0: 102, f1: 184, f2: 118, vol: 0.16 },  // ụn
        { dt: 0.36, dur: 0.17, f0: 128, f1: 238, f2: 152, vol: 0.17 },  // ịn
        { dt: 0.56, dur: 0.24, f0: 142, f1: 295, f2: 140, vol: 0.18 },  // ịnnn~
      ];
      for (const b of bursts) {
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), flt = ctx.createBiquadFilter(), gn = ctx.createGain();
        o1.type = "sawtooth"; o2.type = "triangle";
        flt.type = "lowpass"; flt.frequency.setValueAtTime(520, t0 + b.dt); flt.Q.value = 3.2;
        o1.frequency.setValueAtTime(b.f0, t0 + b.dt);
        o1.frequency.exponentialRampToValueAtTime(b.f1, t0 + b.dt + b.dur * 0.52);
        o1.frequency.exponentialRampToValueAtTime(b.f2, t0 + b.dt + b.dur);
        o2.frequency.setValueAtTime(b.f0 * 2, t0 + b.dt);
        o2.frequency.exponentialRampToValueAtTime(b.f1 * 1.98, t0 + b.dt + b.dur * 0.52);
        o2.frequency.exponentialRampToValueAtTime(b.f2 * 2, t0 + b.dt + b.dur);
        gn.gain.setValueAtTime(0.001, t0 + b.dt);
        gn.gain.exponentialRampToValueAtTime(b.vol, t0 + b.dt + 0.025);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + b.dt + b.dur);
        o1.connect(flt); o2.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
        o1.start(t0 + b.dt); o2.start(t0 + b.dt);
        o1.stop(t0 + b.dt + b.dur + 0.02); o2.stop(t0 + b.dt + b.dur + 0.02);
      }
    }
    // Còi dâu dễ thương "bíp bíp!" ở cuối nhịp rồ ga (hoặc ngay lập tức khi ghế phụ bấm vẫy tay)
    const hornBase = isWave ? 0.0 : 0.82;
    for (const [dt, fA, fB] of [[hornBase, 698, 880], [hornBase + 0.13, 784, 1046]]) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(fA, t0 + dt);
      o.frequency.exponentialRampToValueAtTime(fB, t0 + dt + 0.08);
      gn.gain.setValueAtTime(0.001, t0 + dt);
      gn.gain.exponentialRampToValueAtTime(0.11, t0 + dt + 0.015);
      gn.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.11);
      o.connect(gn); gn.connect(ctx.destination);
      o.start(t0 + dt); o.stop(t0 + dt + 0.13);
    }
  }
  function playFlySfx(up) {
    const ctx = getAC();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    const notes = up ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [987.77, 783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator(), gn = ctx.createGain(), dt = i * 0.055;
      o.type = "sine"; o.frequency.setValueAtTime(freq, t0 + dt);
      gn.gain.setValueAtTime(0.001, t0 + dt);
      gn.gain.exponentialRampToValueAtTime(0.085, t0 + dt + 0.015);
      gn.gain.exponentialRampToValueAtTime(0.0008, t0 + dt + 0.24);
      o.connect(gn); gn.connect(ctx.destination);
      o.start(t0 + dt); o.stop(t0 + dt + 0.26);
    });
  }
  function stopHum() {
    if (humOsc) { try { humOsc.stop(); humOsc.disconnect(); } catch (_) {} humOsc = null; humGain = null; humFilter = null; }
  }
  function updateHum(moving, fast, airborne) {
    if (!moving) {
      const ac = getAC();
      if (humGain && ac) humGain.gain.setTargetAtTime(0.0005, ac.currentTime, 0.08);
      return;
    }
    const ctx = getAC();
    if (!ctx || ctx.state !== "running") return;
    if (!humOsc) {
      humOsc = ctx.createOscillator(); humFilter = ctx.createBiquadFilter(); humGain = ctx.createGain();
      humOsc.type = "triangle"; humOsc.frequency.value = 115;
      humFilter.type = "lowpass"; humFilter.frequency.value = 340;
      humGain.gain.value = 0.001;
      humOsc.connect(humFilter); humFilter.connect(humGain); humGain.connect(ctx.destination);
      humOsc.start();
    }
    const targetF = airborne ? (fast ? 220 : 180) : (fast ? 158 : 122);
    humOsc.frequency.setTargetAtTime(targetF + Math.sin(now() / 70) * 8, ctx.currentTime, 0.06);
    humGain.gain.setTargetAtTime(airborne ? 0.022 : 0.032, ctx.currentTime, 0.08);
  }
  addEventListener("blur", stopHum);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopHum(); });

  // ===== Hiệu ứng hạt (hoa cúc trắng, trái tim hồng, dâu tây, sao lấp lánh, khói hồng, vệt ruy-băng bay!) =====
  const particles = [];   // { kind, x, y, lift, vx, vy, vl, life, max, sz, col, rot, vrot }
  const ribbons = new Map(); // uid -> [{ x, y, lift, t }]
  const revFx = new Map();   // uid -> { until, wave }
  const floatTexts = [];     // { text, x, y, lift, life, max }

  function spawnBurst(x, y, lift, count = 16, mode = "fly") {
    const kinds = mode === "rev" ? ["puff", "heart", "note", "spark"] : ["daisy", "heart", "berry", "spark", "leaf"];
    const cols = ["#ff8ec7", "#ffe066", "#ff5c8a", "#9be667", "#fffdf7", "#b596ff"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (mode === "rev" ? 14 : 22) + Math.random() * 24;
      particles.push({
        kind: kinds[i % kinds.length],
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 4,
        lift: lift + (Math.random() - 0.5) * 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.55 - (mode === "rev" ? 8 : 4),
        vl: (mode === "fly" ? 12 : 16) + Math.random() * 14,
        life: 0,
        max: 0.65 + Math.random() * 0.5,
        sz: 2 + Math.random() * 1.8,
        col: cols[i % cols.length],
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 6,
      });
    }
  }
  function spawnTrailPuff(x, y, lift, d, airborne) {
    const [dx, dy] = DIRV[d];
    const bx = x - dx * 16 + (Math.random() - 0.5) * 5;
    const by = y - dy * 8 + (Math.random() - 0.5) * 3;
    particles.push({
      kind: airborne ? (Math.random() < 0.45 ? "spark" : Math.random() < 0.6 ? "heart" : "daisy") : "puff",
      x: bx, y: by, lift: lift + (airborne ? 2 : 1),
      vx: -dx * 10 + (Math.random() - 0.5) * 8,
      vy: -dy * 6 + (Math.random() - 0.5) * 5,
      vl: airborne ? 4 + Math.random() * 8 : 7 + Math.random() * 5,
      life: 0, max: airborne ? 0.72 : 0.48,
      sz: airborne ? 2.2 : 2.1,
      col: airborne ? ["#ff8ec7", "#ffe066", "#8cf0c8", "#fffdf7"][Math.floor(Math.random() * 4)] : "#ffc2dc",
      rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 4,
    });
  }

  // ===== Trạng thái cục bộ =====
  let role = null;           // null | "driver" | "passenger"
  let rideDriverUid = null;  // uid của tài xế nếu mình đang ngồi ghế phụ
  let flying = false;        // đang bật chế độ bay lượn điệu đà
  let lift = 0;              // độ cao hiện tại 0..FLY_ALT
  let bank = 0;              // độ nghiêng điệu đà khi lượn (-0.16..+0.16 rad)
  let landing = null;        // { tx, ty } đang hạ cánh mềm xuống chỗ an toàn
  let lastRevAt = 0;
  let lastLiftSync = 0;
  let lastSentLift = -1;
  let lastSentDir = -1;
  let lastPuffAt = 0;
  let nearInfo = null;       // { mode: "drive" | "ride" | "full", driverUid? }

  const myUid = () => Lobby.me?.user_id || "__me__";
  const findDriverOther = () => {
    for (const [uid, o] of Online.others) if (o.has && o.ex?.m === "dau") return { uid, o };
    return null;
  };
  const findPassengerOf = drvUid => {
    if (role === "passenger" && rideDriverUid === drvUid && Lobby.me) return { uid: myUid(), av: Lobby.me.avatar, name: Lobby.me.full_name, isMe: true };
    for (const [uid, o] of Online.others) if (o.has && o.ex?.m === "daup" && o.ex?.drv === drvUid) return { uid, av: o.av, name: o.name, o, isMe: false };
    return null;
  };
  function findSafeGround(cx, cy) {
    if (free(cx, cy)) return { x: cx, y: cy };
    for (let rad = 10; rad <= 72; rad += 8) {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const tx = clamp(cx + Math.cos(a) * rad, 24, WW - 24);
        const ty = clamp(cy + Math.sin(a) * rad, 36, WH - 20);
        if (free(tx, ty)) return { x: tx, y: ty };
      }
    }
    return { x: HOME.x, y: HOME.y + 22 };
  }
  const canDriveGround = (x, y) => {
    const hw = 9;
    return free(x - hw, y) && free(x + hw, y) && free(x, y - 3) && free(x, y + 2);
  };

  function syncDriver(force = false) {
    if (role !== "driver") return;
    const t = now(), lf = Math.round(lift);
    if (!force && lf === lastSentLift && P.dir === lastSentDir) return;
    if (!force && t - lastLiftSync < 180) return;
    lastLiftSync = t; lastSentLift = lf; lastSentDir = P.dir;
    Online.setEx({ m: "dau", lf, d: P.dir });
  }

  // ===== Thanh nút Xe Dâu (gọn gàng ở giữa đáy màn hình, đẹp trên cả điện thoại lẫn máy tính) =====
  document.body.insertAdjacentHTML("beforeend", `
<div id="dauBar" class="dau-bar" hidden aria-label="Điều khiển Xe Dâu Tây">
  <button id="dauMainBtn" class="dau-btn primary" type="button">🍓 Lái xe Dâu</button>
  <button id="dauFlyBtn" class="dau-btn fly" type="button" hidden>🪽 Bay lên</button>
  <button id="dauRevBtn" class="dau-btn rev" type="button" hidden>🔊 Rồ ga Ụn Ịn</button>
  <button id="dauExitBtn" class="dau-btn exit" type="button" hidden>🚪 Xuống</button>
</div>`);
  const barEl = document.getElementById("dauBar");
  const mainBtn = document.getElementById("dauMainBtn");
  const flyBtn = document.getElementById("dauFlyBtn");
  const revBtn = document.getElementById("dauRevBtn");
  const exitBtn = document.getElementById("dauExitBtn");
  let lastUiSig = "";

  mainBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); pressE(); });
  flyBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); toggleFly(); });
  revBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); pressRev(); });
  exitBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); exitCar(); });

  function refreshUI() {
    document.body.classList.toggle("riding-dau", !!role);
    const busy = !Lobby.me || Lobby.busy() || E.busyAction?.();
    if (busy && !role) {
      if (lastUiSig !== "off") { lastUiSig = "off"; barEl.hidden = true; }
      return;
    }
    if (role === "driver") {
      const kbd = !Lobby.isTouch;
      const sig = `drv|${flying ? 1 : 0}|${kbd ? 1 : 0}`;
      if (sig !== lastUiSig) {
        lastUiSig = sig;
        barEl.hidden = false;
        mainBtn.hidden = true;
        flyBtn.hidden = false;
        flyBtn.classList.toggle("on", flying);
        flyBtn.textContent = flying ? (kbd ? "🌸 Hạ cánh (Space)" : "🌸 Hạ cánh") : (kbd ? "🪽 Bay lượn (Space)" : "🪽 Bay lượn");
        revBtn.hidden = false;
        revBtn.textContent = kbd ? "🔊 Rồ ga Ụn Ịn (O)" : "🔊 Rồ ga";
        exitBtn.hidden = false;
        exitBtn.textContent = kbd ? "🚪 Xuống xe (I)" : "🚪 Xuống";
      }
      return;
    }
    if (role === "passenger") {
      const kbd = !Lobby.isTouch;
      const sig = `pas|${kbd ? 1 : 0}`;
      if (sig !== lastUiSig) {
        lastUiSig = sig;
        barEl.hidden = false;
        mainBtn.hidden = true;
        flyBtn.hidden = true;
        revBtn.hidden = false;
        revBtn.textContent = kbd ? "💖 Vẫy tay & Bíp (O)" : "💖 Bíp & Vẫy";
        exitBtn.hidden = false;
        exitBtn.textContent = kbd ? "🚪 Xuống xe (I)" : "🚪 Xuống";
      }
      return;
    }
    if (nearInfo) {
      const kbd = !Lobby.isTouch;
      const sig = `near|${nearInfo.mode}|${kbd ? 1 : 0}`;
      if (sig !== lastUiSig) {
        lastUiSig = sig;
        barEl.hidden = false;
        mainBtn.hidden = false;
        mainBtn.disabled = nearInfo.mode === "full";
        mainBtn.textContent = nearInfo.mode === "drive"
          ? (kbd ? "🍓 Lái xe Dâu (I)" : "🍓 Lái xe Dâu")
          : nearInfo.mode === "ride"
            ? (kbd ? "🍓 Ngồi ghế phụ (I)" : "🍓 Lên ngồi cùng")
            : "🍓 Xe Dâu đã đủ 2 người";
        flyBtn.hidden = true;
        revBtn.hidden = true;
        exitBtn.hidden = true;
      }
      return;
    }
    if (lastUiSig !== "off") { lastUiSig = "off"; barEl.hidden = true; }
  }

  // ===== Nhận sự kiện đồng bộ từ bạn bè (rồ ga, bay lên, hạ cánh, vẫy tay, đỗ xe) =====
  Online.onDau?.(ev => {
    if (!ev) return;
    const t = now();
    const isNearAudio = Math.hypot((ev.x ?? P.x) - P.x, (ev.y ?? P.y) - P.y) < 320;
    if (ev.k === "rev") {
      revFx.set(ev.from, { until: t + 950, wave: false });
      spawnBurst(ev.x, ev.y, ev.lf || 0, 14, "rev");
      floatTexts.push({ text: "ụn ụn ịn ịn~ 🍓", x: ev.x, y: ev.y - 16, lift: ev.lf || 0, life: 0, max: 1.25 });
      if (isNearAudio) playRevSfx(false);
    } else if (ev.k === "wave") {
      revFx.set(ev.from, { until: t + 700, wave: true });
      spawnBurst(ev.x, ev.y, ev.lf || 0, 10, "rev");
      floatTexts.push({ text: "bíp bíp~ 💖", x: ev.x, y: ev.y - 18, lift: ev.lf || 0, life: 0, max: 1.05 });
      if (isNearAudio) playRevSfx(true);
    } else if (ev.k === "fly") {
      spawnBurst(ev.x, ev.y, 4, 20, "fly");
      if (isNearAudio) playFlySfx(true);
    } else if (ev.k === "land") {
      spawnBurst(ev.x, ev.y, 2, 16, "fly");
      if (isNearAudio) playFlySfx(false);
    } else if (ev.k === "park") {
      parkPos.x = clamp(ev.x, 24, WW - 24);
      parkPos.y = clamp(ev.y, 36, WH - 20);
      parkPos.d = [0, 1, 2, 3].includes(ev.d) ? ev.d : 2;
    }
  });

  // ===== Hành động: Lên / Xuống / Bay / Rồ ga =====
  function enterDriver() {
    role = "driver";
    rideDriverUid = null;
    flying = false;
    lift = 0;
    bank = 0;
    landing = null;
    P.x = parkPos.x; P.y = parkPos.y; P.dir = parkPos.d; P.step = 0; P.vx = P.vy = 0;
    syncDriver(true);
    Online.dau?.("rev", { x: P.x, y: P.y, lf: 0, d: P.dir });
    refreshUI();
  }
  function enterPassenger(drvUid, drv) {
    role = "passenger";
    rideDriverUid = drvUid;
    flying = false;
    lift = drv?.ex?.lf || 0;
    P.x = drv.rx; P.y = drv.ry; P.dir = drv.dir; P.step = 0; P.vx = P.vy = 0;
    Online.setEx({ m: "daup", drv: drvUid });
    Online.dau?.("wave", { x: P.x, y: P.y, lf: Math.round(lift), d: P.dir });
    Lobby.toast(`🍓 Đã lên ngồi ghế phụ xe Dâu cùng ${drv.name || "bạn"}!`, 2400);
    refreshUI();
  }
  function exitCar() {
    if (!role) return false;
    stopHum();
    if (role === "driver") {
      if (flying || lift > 4) {
        const spot = findSafeGround(P.x, P.y);
        P.x = spot.x; P.y = spot.y;
        spawnBurst(P.x, P.y, 2, 16, "fly");
        playFlySfx(false);
      }
      parkPos.x = P.x; parkPos.y = P.y; parkPos.d = P.dir;
      Online.dau?.("park", { x: parkPos.x, y: parkPos.y, d: parkPos.d });
      role = null; flying = false; lift = 0; bank = 0; landing = null;
      Online.setEx(null);
      // đặt người lái đứng gọn ngay cạnh xe Dâu
      for (const [dx, dy] of [[0, 20], [-22, 0], [22, 0], [0, -20], [-18, 16], [18, 16]]) {
        if (free(parkPos.x + dx, parkPos.y + dy)) { P.x = parkPos.x + dx; P.y = parkPos.y + dy; break; }
      }
    } else {
      const spot = findSafeGround(P.x, P.y + 18);
      spawnBurst(spot.x, spot.y, 2, 12, "fly");
      P.x = spot.x; P.y = spot.y;
      role = null; rideDriverUid = null; lift = 0;
      Online.setEx(null);
    }
    P.vx = P.vy = 0; P.step = 0;
    refreshUI();
    return true;
  }
  function toggleFly() {
    if (role !== "driver") return false;
    if (!flying) {
      flying = true;
      landing = null;
      Online.dau?.("fly", { x: P.x, y: P.y, lf: 0, d: P.dir });
      syncDriver(true);
    } else {
      const spot = findSafeGround(P.x, P.y);
      if (Math.hypot(spot.x - P.x, spot.y - P.y) > 56) {
        Lobby.toast("🌸 Bay ra gần đường hoặc bãi cỏ trống để hạ cánh nhé!", 2200);
        return true;
      }
      flying = false;
      landing = spot;
      Online.dau?.("land", { x: spot.x, y: spot.y, lf: Math.round(lift), d: P.dir });
      syncDriver(true);
    }
    refreshUI();
    return true;
  }
  function pressRev() {
    if (!role) return false;
    const t = now();
    if (t - lastRevAt < 750) return true;
    lastRevAt = t;
    if (role === "driver") {
      Online.dau?.("rev", { x: P.x, y: P.y, lf: Math.round(lift), d: P.dir });
    } else {
      const drv = Online.others.get(rideDriverUid);
      const lf = drv?.ex?.lf || 0;
      Online.dau?.("wave", { x: P.x, y: P.y, lf: Math.round(lf), d: P.dir });
    }
    return true;
  }
  function pressE() {
    if (!Lobby.me || Lobby.busy()) return false;
    if (role) return exitCar();
    if (E.busyAction?.()) return false;
    if (!nearInfo) return false;
    if (nearInfo.mode === "drive") { enterDriver(); return true; }
    if (nearInfo.mode === "ride") {
      const drv = Online.others.get(nearInfo.driverUid);
      if (drv?.has && drv.ex?.m === "dau") { enterPassenger(nearInfo.driverUid, drv); return true; }
    }
    if (nearInfo.mode === "full") { Lobby.toast("🍓 Xe Dâu Tây đã đủ 2 người ngồi rồi!", 2000); return true; }
    return false;
  }

  // ===== Điều khiển mỗi khung hình (không bao giờ tự chạy khi thả phím!) =====
  function checkNear() {
    if (!Lobby.me || role || E.busyAction?.()) { nearInfo = null; return; }
    const rem = findDriverOther();
    if (rem) {
      const d = Math.hypot(P.x - rem.o.rx, (P.y - rem.o.ry) * 1.25);
      const lf = rem.o.ex?.lf || 0;
      if (d < 42 && lf < 16) {
        const hasPass = !!findPassengerOf(rem.uid);
        nearInfo = { mode: hasPass ? "full" : "ride", driverUid: rem.uid };
        return;
      }
      nearInfo = null;
      return;
    }
    const d = Math.hypot(P.x - parkPos.x, (P.y - parkPos.y) * 1.3);
    nearInfo = d < 36 ? { mode: "drive" } : null;
  }

  function control(dt) {
    if (!Lobby.me) {
      if (role) { role = null; rideDriverUid = null; flying = false; lift = 0; stopHum(); }
      nearInfo = null; refreshUI();
      return false;
    }
    if (role === "passenger") {
      const drv = Online.others.get(rideDriverUid);
      if (!drv?.has || drv.ex?.m !== "dau") {
        const spot = findSafeGround(P.x, P.y);
        P.x = spot.x; P.y = spot.y;
        role = null; rideDriverUid = null; lift = 0;
        Online.setEx(null);
        Lobby.toast("🍓 Tài xế đã dừng xe Dâu!", 2000);
        refreshUI();
        return false;
      }
      P.x = drv.rx; P.y = drv.ry; P.dir = drv.dir;
      P.vx = drv.vx; P.vy = drv.vy; P.run = drv.run; P.step = drv.step;
      lift = drv.ex?.lf || 0;
      refreshUI();
      return true;
    }
    if (role === "driver") {
      const inp = input();
      const targetAlt = flying ? FLY_ALT : 0;
      const rate = flying ? 64 : 72;
      if (lift < targetAlt) lift = Math.min(targetAlt, lift + rate * dt);
      else if (lift > targetAlt) lift = Math.max(targetAlt, lift - rate * dt);

      // hạ cánh trượt êm về đúng chỗ an toàn gần nhất
      if (landing && lift > 0.5) {
        const k = Math.min(1, dt * 8);
        P.x += (landing.x - P.x) * k;
        P.y += (landing.y - P.y) * k;
      } else if (lift <= 0.5) landing = null;

      const airborne = flying || lift > 4;
      const mul = airborne ? FLY_MUL : GND_MUL;
      const baseV = inp.run ? RUN : WALK;
      const sp = baseV * mul * dt;
      if (inp.moving) {
        const nx = clamp(P.x + inp.vx * sp, 22, WW - 22);
        const ny = clamp(P.y + inp.vy * sp, 32, WH - 18);
        if (airborne) {
          P.x = nx; P.y = ny;
        } else {
          if (canDriveGround(nx, P.y)) P.x = nx;
          if (canDriveGround(P.x, ny)) P.y = ny;
        }
        P.vx = inp.vx; P.vy = inp.vy; P.run = inp.run;
        P.dir = dirOf(inp.vx, inp.vy);
        P.step += dt * baseV * mul / 5.5;
        // nghiêng xe điệu đà theo hướng lượn ngang/dọc
        const targetBank = airborne ? clamp(inp.vx * 0.13 + inp.vy * 0.04, -0.15, 0.15) : 0;
        bank += (targetBank - bank) * Math.min(1, dt * 8);
      } else {
        P.vx = 0; P.vy = 0; P.step = 0;
        bank += (0 - bank) * Math.min(1, dt * 6);
      }
      parkPos.x = P.x; parkPos.y = P.y; parkPos.d = P.dir;
      syncDriver(false);
      updateHum(inp.moving, !!inp.run, airborne);
      refreshUI();
      return true;
    }
    stopHum();
    checkNear();
    refreshUI();
    return false;
  }

  // ===== Cập nhật hạt & dải ruy-băng bay =====
  function pushRibbon(uid, x, y, lf, t) {
    let arr = ribbons.get(uid);
    if (!arr) ribbons.set(uid, (arr = []));
    const last = arr[arr.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) > 2.5 || t - last.t > 55) {
      arr.push({ x, y, lf, t });
      if (arr.length > 26) arr.shift();
    }
  }
  function tick(dt, t) {
    // sinh khói hồng / hạt hoa sao & dải ruy-băng bay cho bản thân và bạn bè đang lái xe Dâu
    const activeDrivers = new Set();
    if (role === "driver" && Lobby.me) {
      const uid = myUid(); activeDrivers.add(uid);
      const moving = Math.hypot(P.vx, P.vy) > 0.15;
      if (lift > 5) pushRibbon(uid, P.x, P.y, lift + Math.sin(t / 300) * 3.2, t);
      if ((moving || lift > 5) && t - lastPuffAt > (lift > 5 ? 85 : 130)) {
        lastPuffAt = t;
        spawnTrailPuff(P.x, P.y, lift, P.dir, lift > 5);
      }
    }
    for (const [uid, o] of Online.others) {
      if (!o.has) continue;
      // neo tọa độ hành khách ngồi ghế phụ khớp tuyệt đối với tài xế (tránh lệch nhãn tên khi bay nhanh!)
      if (o.ex?.m === "daup" && o.ex?.drv) {
        if (o.ex.drv === myUid() && role === "driver") { o.x = o.rx = P.x; o.y = o.ry = P.y; o.dir = P.dir; }
        else { const d0 = Online.others.get(o.ex.drv); if (d0?.has && d0.ex?.m === "dau") { o.x = o.rx = d0.rx; o.y = o.ry = d0.ry; o.dir = d0.dir; } }
        continue;
      }
      if (o.ex?.m !== "dau") continue;
      activeDrivers.add(uid);
      const olf = o.ex.lf || 0;
      if (olf > 5) pushRibbon(uid, o.rx, o.ry, olf + Math.sin(t / 300) * 3.2, t);
      const moving = Math.hypot(o.vx, o.vy) > 0.15;
      if ((moving || olf > 5) && t - (o._dauPuff || 0) > (olf > 5 ? 95 : 145)) {
        o._dauPuff = t;
        spawnTrailPuff(o.rx, o.ry, olf, o.dir, olf > 5);
      }
    }
    // làm mờ dải ruy-băng cũ
    for (const [uid, arr] of ribbons) {
      while (arr.length && t - arr[0].t > 680) arr.shift();
      if (!arr.length && !activeDrivers.has(uid)) ribbons.delete(uid);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.lift = Math.max(0, p.lift + p.vl * dt);
      p.vx *= 0.94; p.vy *= 0.94; p.vl *= 0.93;
      p.rot += p.vrot * dt;
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life += dt; ft.y -= 10 * dt;
      if (ft.life >= ft.max) floatTexts.splice(i, 1);
    }
  }

  // ===== Vẽ hiệu ứng cánh tiên bay lượn + vệt ruy-băng cầu vồng + hạt hoa cúc & trái tim =====
  function drawWingShape(g, k, far = false) {
    const gr = g.createLinearGradient(0, -6, 17, 6);
    if (far) {
      gr.addColorStop(0, "rgba(248,225,244,.88)");
      gr.addColorStop(0.55, "rgba(232,126,184,.78)");
      gr.addColorStop(1, "rgba(155,205,248,.68)");
    } else {
      gr.addColorStop(0, "rgba(255,246,252,.94)");
      gr.addColorStop(0.55, "rgba(255,158,205,.82)");
      gr.addColorStop(1, "rgba(184,232,255,.74)");
    }
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(9, -3, 10 * k, 4.4 * k, -0.22, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(7, 3, 6.8 * k, 3.0 * k, 0.28, 0, Math.PI * 2); g.fill();
    g.strokeStyle = far ? "rgba(255,240,250,.6)" : "rgba(255,255,255,.88)";
    g.lineWidth = 0.7;
    g.beginPath(); g.ellipse(9, -3, 10 * k, 4.4 * k, -0.22, 0, Math.PI * 2); g.stroke();
  }
  function drawWings(g, cx, cy, d, t, k, layer = "back") {
    if (k <= 0.05) return;
    const flap = Math.sin(t / 105) * 0.24;
    if (d === 0 || d === 1) {
      // Chính diện / quay lưng: 2 cánh xòe đối xứng 2 bên hông xe
      if (layer !== "back") return;
      g.save();
      g.globalAlpha = clamp(k * 0.88, 0, 0.9);
      for (const side of [-1, 1]) {
        g.save();
        g.translate(cx + side * 14, cy - 11);
        g.scale(side, 1);
        g.rotate(-0.18 + flap);
        drawWingShape(g, k, false);
        g.restore();
      }
      g.restore();
      return;
    }
    // Góc nghiêng phải (d=2) hoặc trái (d=3): cả 2 cánh đều gắn ở hông giữa xe và vuốt NGƯỢC VỀ PHÍA SAU (không chĩa ra mũi xe!)
    // - layer "back": cánh bên xa nhô cao phía sau thân xe
    // - layer "front": cánh bên gần gắn ngay mép hông gần camera, vuốt ra sau lưng xe
    const backDir = d === 2 ? -1 : 1; // hướng về đuôi xe
    g.save();
    if (layer === "back") {
      g.globalAlpha = clamp(k * 0.78, 0, 0.82);
      g.translate(cx + backDir * 1, cy - 15.5);
      g.scale(backDir, 1);
      g.rotate(-0.46 + flap * 0.85);
      drawWingShape(g, k * 0.96, true);
    } else {
      g.globalAlpha = clamp(k * 0.86, 0, 0.9);
      g.translate(cx + backDir * 2.5, cy - 12.2);
      g.scale(backDir, 1);
      g.rotate(-0.14 - flap * 0.7);
      // thu nhẹ chiều rộng để cánh gần có góc nghiêng 3D tự nhiên & không che mất quả dâu trên cửa
      g.scale(0.92, 0.84 + Math.sin(t / 105) * 0.14);
      drawWingShape(g, k * 0.94, false);
    }
    g.restore();
  }

  function drawCarAt(g, x, y, d, step, drvAv, pasAv, lf, t, uid = null) {
    const { camX, camY } = view();
    const isFly = lf > 2;
    const flyK = clamp(lf / 22, 0, 1);
    const bob = isFly ? Math.sin(t / 300) * 3.2 : (step > 0 ? Math.abs(Math.sin(step * 1.4)) * 0.8 : 0);
    const rev = uid ? revFx.get(uid) : null;
    const revActive = rev && t < rev.until;
    const revHop = revActive ? Math.abs(Math.sin((rev.until - t) / 48)) * (rev.wave ? 1.4 : 2.3) : 0;
    const totalLift = lf + bob + revHop;

    // bóng mềm dưới mặt đất (thu nhỏ & mờ dần khi bay cao trên không trung!)
    const sScale = clamp(1 - lf / 95, 0.42, 1);
    const rx = (d >= 2 ? 17 : 15) * sScale, ry = 5.2 * sScale;
    g.save();
    g.fillStyle = `rgba(38,16,32,${(0.32 * sScale).toFixed(2)})`;
    g.beginPath(); g.ellipse(x - camX, y - camY - 1, rx, ry, 0, 0, 7); g.fill();
    // hào quang hồng-vàng nhẹ dưới bụng xe khi đang bay
    if (isFly) {
      g.fillStyle = `rgba(255,155,205,${(0.24 * flyK).toFixed(2)})`;
      g.beginPath(); g.ellipse(x - camX, y - camY - totalLift - 3, 19, 6, 0, 0, 7); g.fill();
    }
    g.restore();

    const f = Math.floor(step) % 3;
    const backIm = carPart(d, f, "back");
    const frontIm = carPart(d, f, "front");
    const dw = backIm.width / D, dh = backIm.height / D;
    const cx = Math.round(x * D) / D - camX;
    const cy = Math.round(y * D) / D - camY - totalLift;

    g.save();
    g.translate(cx, cy - 10);
    // nghiêng lượn điệu đà trên không trung (hoặc nhún lắc nhẹ khi rồ ga!)
    const sway = isFly ? (uid === myUid() ? bank : 0) + Math.sin(t / 460) * 0.045 : 0;
    const revTilt = revActive && !rev.wave ? Math.sin((rev.until - t) / 38) * 0.045 : 0;
    if (sway || revTilt) g.rotate(sway + revTilt);
    g.translate(0, 10);

    // cánh tiên lớp sau (chính diện/lưng: cả 2 cánh; góc nghiêng: cánh bên xa vuốt về phía sau)
    if (isFly) drawWings(g, 0, 0, d, t, flyK, "back");

    // lớp sau xe (ghế + taplo)
    g.drawImage(backIm, -dw / 2, -(backIm.height - O) / D, dw, dh);

    // 2 nhân vật ngồi ngay bên trong khoang mui trần!
    const waveBob = revActive ? Math.sin(t / 55) * 1.2 : 0;
    if (d === 0 || d === 1) {
      // Nhìn trước hoặc sau: Tài xế ngồi ghế trái (-7.2), Ghế phụ ngồi ngay bên phải (+7.2)!
      if (drvAv) drawSeatedChar(g, drvAv, d, -7.2, -12.5, waveBob);
      if (pasAv) drawSeatedChar(g, pasAv, d, 7.2, -12.5, waveBob * 1.15);
    } else if (d === 2) {
      // Quay phải: vẽ ghế phụ hơi lùi phía trong trước, rồi tài xế phía trước
      if (pasAv) drawSeatedChar(g, pasAv, 2, -6.5, -13.8, waveBob * 1.15);
      if (drvAv) drawSeatedChar(g, drvAv, 2, 1.8, -12.2, waveBob);
    } else {
      // Quay trái: đối xứng
      if (pasAv) drawSeatedChar(g, pasAv, 3, 6.5, -13.8, waveBob * 1.15);
      if (drvAv) drawSeatedChar(g, drvAv, 3, -1.8, -12.2, waveBob);
    }

    // lớp trước xe (kính chắn gió, nắp capo có quả dâu, 2 bánh tím-xanh lá)
    g.drawImage(frontIm, -dw / 2, -(frontIm.height - O) / D, dw, dh);

    // cánh tiên lớp trước (chỉ ở góc nghiêng trái/phải: cánh bên gần gắn mép hông vuốt về đuôi xe)
    if (isFly) drawWings(g, 0, 0, d, t, flyK, "front");

    // đèn pha sáng rực khi rồ ga hoặc đang bay!
    if (revActive || isFly) {
      const glowA = revActive ? 0.58 + 0.3 * Math.sin(t / 40) : 0.28 + 0.14 * Math.sin(t / 180);
      g.fillStyle = `rgba(255,244,158,${glowA.toFixed(2)})`;
      if (d === 2) { g.beginPath(); g.arc(14, -10, 4.5, 0, 7); g.fill(); }
      else if (d === 3) { g.beginPath(); g.arc(-14, -10, 4.5, 0, 7); g.fill(); }
      else if (d === 0) {
        g.beginPath(); g.arc(-11, -7, 4, 0, 7); g.fill();
        g.beginPath(); g.arc(11, -7, 4, 0, 7); g.fill();
      }
    }
    g.restore();
  }

  function drawRibbons(g, t) {
    const { camX, camY } = view();
    const bands = [
      { dy: -3, col: "rgba(255,142,199,", w: 2.2 },
      { dy: -1, col: "rgba(255,224,102,", w: 1.8 },
      { dy: 1, col: "rgba(155,234,196,", w: 1.8 },
      { dy: 3, col: "rgba(164,218,255,", w: 1.6 },
    ];
    g.save();
    g.lineCap = "round";
    for (const arr of ribbons.values()) {
      if (arr.length < 2) continue;
      for (const b of bands) {
        for (let i = 1; i < arr.length; i++) {
          const p0 = arr[i - 1], p1 = arr[i];
          const age = clamp(1 - (t - p1.t) / 680, 0, 1);
          if (age <= 0.02) continue;
          g.strokeStyle = b.col + (age * 0.55).toFixed(2) + ")";
          g.lineWidth = b.w * (0.4 + 0.6 * age);
          g.beginPath();
          g.moveTo(p0.x - camX, p0.y - camY - p0.lf - 8 + b.dy);
          g.lineTo(p1.x - camX, p1.y - camY - p1.lf - 8 + b.dy);
          g.stroke();
        }
      }
    }
    g.restore();
  }

  function drawParticles(g, onlyHigh) {
    const { camX, camY } = view();
    g.save();
    for (const p of particles) {
      const high = p.lift > 6;
      if (onlyHigh !== high) continue;
      const a = clamp(1 - p.life / p.max, 0, 1);
      const sx = p.x - camX, sy = p.y - camY - p.lift - 4;
      g.save();
      g.globalAlpha = a * 0.92;
      g.translate(sx, sy);
      if (p.kind === "puff") {
        const r = p.sz * (1 + p.life * 1.4);
        g.fillStyle = p.col;
        g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      } else if (p.kind === "heart") {
        const s = p.sz * 0.65;
        g.fillStyle = "#ff5c93";
        g.beginPath();
        g.arc(-s, -s * 0.4, s, 0, 7); g.arc(s, -s * 0.4, s, 0, 7);
        g.moveTo(-s * 1.9, -s * 0.1); g.lineTo(0, s * 2.0); g.lineTo(s * 1.9, -s * 0.1);
        g.fill();
      } else if (p.kind === "daisy") {
        g.rotate(p.rot);
        g.fillStyle = "#fffdf7";
        for (let k = 0; k < 5; k++) {
          const ang = (k * Math.PI * 2) / 5;
          g.beginPath(); g.arc(Math.cos(ang) * 1.6, Math.sin(ang) * 1.6, 1.1, 0, 7); g.fill();
        }
        g.fillStyle = "#ffe066"; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
      } else if (p.kind === "berry") {
        g.fillStyle = RED; g.beginPath(); g.arc(0, 0.5, 2.0, 0, 7); g.fill();
        g.fillStyle = GRN; g.fillRect(-1.5, -2.1, 3, 1.2);
        g.fillStyle = WHT; g.fillRect(-0.5, 0, 1, 1);
      } else if (p.kind === "leaf") {
        g.rotate(p.rot);
        g.fillStyle = GRN; g.beginPath(); g.ellipse(0, 0, 2.4, 1.2, 0, 0, 7); g.fill();
      } else if (p.kind === "note") {
        g.fillStyle = "#ff5c93";
        g.font = "bold 7px sans-serif"; g.textAlign = "center"; g.fillText("♪", 0, 2);
      } else { // spark 4 cánh
        g.fillStyle = p.col;
        g.fillRect(-2.4, -0.5, 4.8, 1); g.fillRect(-0.5, -2.4, 1, 4.8);
      }
      g.restore();
    }
    if (onlyHigh) {
      for (const ft of floatTexts) {
        const a = clamp(1 - ft.life / ft.max, 0, 1);
        g.save();
        g.globalAlpha = a;
        g.font = '700 6.5px "Be Vietnam Pro",system-ui,sans-serif';
        g.textAlign = "center";
        g.fillStyle = "rgba(84,22,52,.9)";
        g.fillText(ft.text, ft.x - camX + 0.6, ft.y - camY - ft.lift - 10 + 0.6);
        g.fillStyle = "#fff5fa";
        g.fillText(ft.text, ft.x - camX, ft.y - camY - ft.lift - 10);
        g.restore();
      }
    }
    g.restore();
  }

  // ===== Hook vẽ theo tầng độ sâu (mặt đất) & tầng trên cao (bay vượt mái nhà!) =====
  const isMyCarAirborne = () => role === "driver" && lift > 5;
  const isFriendCarAirborne = o => o?.ex?.m === "dau" && (o.ex.lf || 0) > 5;

  function hideGroundSelf() {
    return role === "passenger" || isMyCarAirborne();
  }
  function hideGroundFriend(o) {
    return o?.ex?.m === "daup" || isFriendCarAirborne(o);
  }
  function drawSelf(g, t) {
    if (role !== "driver" || isMyCarAirborne()) return false;
    const pas = findPassengerOf(myUid());
    drawCarAt(g, P.x, P.y, P.dir, P.step, Lobby.me?.avatar, pas?.av || null, lift, t, myUid());
    return true;
  }
  function drawFriend(g, uid, o, t) {
    if (o?.ex?.m !== "dau" || isFriendCarAirborne(o)) return false;
    const pas = findPassengerOf(uid);
    drawCarAt(g, o.rx, o.ry, o.dir, o.step, o.av, pas?.av || null, o.ex.lf || 0, t, uid);
    return true;
  }
  function dynExtra(g, t) {
    // chỉ vẽ xe đỗ khi CHƯA có ai đang lái xe Dâu
    if (role === "driver" || findDriverOther()) return [];
    return [{
      y: parkPos.y,
      draw: () => {
        if (nearInfo?.mode === "drive") {
          const { camX, camY } = view();
          g.save();
          g.strokeStyle = "rgba(255,148,200,.95)"; g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(parkPos.x - camX, parkPos.y - camY - 1, 20, 6.5, 0, 0, 7); g.stroke();
          g.restore();
        }
        drawCarAt(g, parkPos.x, parkPos.y, parkPos.d, 0, null, null, 0, t, null);
      },
    }];
  }
  function drawGroundFx(g) {
    drawParticles(g, false);
  }
  function drawOverlay(g, t) {
    drawRibbons(g, t);
    // vẽ xe Dâu đang bay ở tầng trên cùng (bay lướt qua trên mái nhà, hàng rào, cây cối!)
    if (role === "driver" && isMyCarAirborne()) {
      const pas = findPassengerOf(myUid());
      drawCarAt(g, P.x, P.y, P.dir, P.step, Lobby.me?.avatar, pas?.av || null, lift, t, myUid());
    }
    for (const [uid, o] of Online.others) {
      if (!o.has || !isFriendCarAirborne(o)) continue;
      const pas = findPassengerOf(uid);
      drawCarAt(g, o.rx, o.ry, o.dir, o.step, o.av, pas?.av || null, o.ex.lf || 0, t, uid);
    }
    drawParticles(g, true);
  }

  // ===== Va chạm xe đang đỗ & độ cao/độ lệch nhãn tên =====
  function parkedBlocks(x, y) {
    if (role === "driver" || findDriverOther()) return false;
    return Math.hypot(x - parkPos.x, (y - parkPos.y) * 1.3) < 14;
  }
  function tagUp(o, t = now()) {
    if (!o) {
      if (role === "driver") return Math.round(10 + lift + (lift > 2 ? Math.sin(t / 300) * 3.2 : 0));
      if (role === "passenger") {
        const drv = Online.others.get(rideDriverUid);
        const lf = drv?.ex?.lf || 0;
        return Math.round(10 + lf + (lf > 2 ? Math.sin(t / 300) * 3.2 : 0));
      }
      return 0;
    }
    if (o.ex?.m === "dau") {
      const lf = o.ex.lf || 0;
      return Math.round(10 + lf + (lf > 2 ? Math.sin(t / 300) * 3.2 : 0));
    }
    if (o.ex?.m === "daup") {
      const drv = o.ex.drv === myUid() ? { lf: lift } : { lf: Online.others.get(o.ex.drv)?.ex?.lf || 0 };
      const lf = drv.lf || 0;
      return Math.round(10 + lf + (lf > 2 ? Math.sin(t / 300) * 3.2 : 0));
    }
    return 0;
  }
  function tagOffsetX(o) {
    if (!o) {
      if (role === "passenger") return 18;
      if (role === "driver" && findPassengerOf(myUid())) return -18;
      return 0;
    }
    if (o.ex?.m === "daup") return 18;
    if (o.ex?.m === "dau") {
      for (const [uid, oo] of Online.others) if (oo === o) return findPassengerOf(uid) ? -18 : 0;
    }
    return 0;
  }

  return {
    active: () => role !== null,
    isDriving: () => role === "driver",
    isPassenger: () => role === "passenger",
    isFlying: () => role === "driver" && (flying || lift > 4),
    near: () => !!nearInfo,
    control,
    pressE,
    pressFly: toggleFly,
    pressRev,
    exit: exitCar,
    tick,
    parkedBlocks,
    hideGroundSelf,
    hideGroundFriend,
    drawSelf,
    drawFriend,
    dynExtra,
    drawGroundFx,
    drawOverlay,
    tagUp,
    tagOffsetX,
  };
}
