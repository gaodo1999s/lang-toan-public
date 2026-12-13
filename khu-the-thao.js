// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Khu Thể Thao & Nghỉ Dưỡng phía sau Làng Toán (khu-the-thao.js):
// Mở rộng phía bắc (y = 0..20, trước ranh giới làng cũ) gồm:
//  1. 🏀 Sân Bóng Rổ (x = 4..17, y = 3..10)
//  2. 🏐 Sân Bóng Chuyền bãi cát (x = 20..35, y = 3..10)
//  3. 🏸 Sân Cầu Lông chuẩn BWF (x = 38..51, y = 3..10)
//  4. 🏊 Hồ Bơi Nghỉ Dưỡng có nước lấp lánh, phao bơi, dù bãi biển & ghế tắm nắng (x = 4..20, y = 13..19)
//  5. ⛲ Công viên Đài Phun Nước & Quầy Giải Khát (x = 36..51, y = 13..19)
// Toàn bộ mặt sân đều rộng rãi, đi lại tự do (kể cả khi Thách đấu PvP toàn map!).

export function initKhuTheThao(E) {
  const { T, A, D, MW, MH, NORTH, solid, path, taken, at, box, mk, R, disc, tone, put, putTile, lights, view } = E;

  // ===== 1. Đường đi & Quảng trường kết nối làng cũ lên Khu Thể Thao =====
  // Hai đại lộ song song đi vòng hai bên nhà Toán 11 (nhà Toán 11 ở x=26..30, y=26..29)
  box(path, 22, 11, 2, 18);   // Đại lộ Tây: từ sân trung tâm trái lên thẳng đại lộ thể thao
  box(path, 33, 11, 2, 18);   // Đại lộ Đông: từ sân trung tâm phải lên thẳng đại lộ thể thao
  box(path, 22, 19, 13, 2);   // Quảng trường cổng chào phía sau nhà Toán 11
  box(path, 27, 11, 3, 9);    // Trục giữa nối quảng trường lên đại lộ thể thao (giữa Hồ Bơi và Công Viên)
  box(path, 4, 11, 48, 2);    // Đại lộ Thể Thao ngang nối cả 3 sân & khu nghỉ dưỡng

  // Đánh dấu vùng đất của 5 khu công trình để cỏ/hoa/cây ngẫu nhiên không mọc đè lên
  const BB = { x0: 4, y0: 3, w: 14, h: 8 };    // Sân Bóng Rổ
  const VB = { x0: 20, y0: 3, w: 16, h: 8 };   // Sân Bóng Chuyền
  const BM = { x0: 38, y0: 3, w: 14, h: 8 };   // Sân Cầu Lông
  const PL = { x0: 4, y0: 13, w: 17, h: 7 };   // Khu Hồ Bơi (đá lát deck)
  const PW = { x0: 6, y0: 14, w: 13, h: 5 };   // Mặt nước Hồ Bơi (nhân vật đi bộ xuống bơi tự do mặc đồ bơi!)
  const PK = { x0: 36, y0: 13, w: 16, h: 7 };  // Công viên Đài Phun Nước & Quầy nước

  for (const r of [BB, VB, BM, PL, PK]) box(taken, r.x0 - 1, r.y0 - 1, r.w + 2, r.h + 2);
  // Mở hoàn toàn mặt nước Hồ Bơi (PW) cho nhân vật xuống bơi tự do (xe cộ vẫn bị chặn ngoài hồ bởi HoBoi.blocksVeh)!

  // ===== 2. Vẽ mặt sân & sàn công trình trực tiếp lên canvas nền ground (độ phân giải 2× = 32px/ô) =====
  function paintGround(g) {
    // --- 2A. Sân Bóng Rổ (Terracotta + Sơn Xanh Hoàng Gia) ---
    {
      const x = BB.x0 * A, y = BB.y0 * A, w = BB.w * A, h = BB.h * A;
      // Viền bê tông sáng xung quanh sân
      R(g, "#64748b", x - 4, y - 4, w + 8, h + 8);
      R(g, "#94a3b8", x - 2, y - 2, w + 4, h + 4);
      // Viền ngoài xanh đậm + mặt sân cam đất ấm
      R(g, "#1e3a8a", x, y, w, h);
      const pad = 16;
      const cx0 = x + pad, cy0 = y + pad, cw = w - pad * 2, ch = h - pad * 2;
      R(g, "#c96a38", cx0, cy0, cw, ch);
      // Vân lát sân nhẹ
      g.fillStyle = "rgba(255,235,205,.08)";
      for (let py = cy0; py < cy0 + ch; py += 12) g.fillRect(cx0, py, cw, 5);
      // 2 khu vực sơn xanh (Paint / Key)
      const kw = 80, kh = 84, ky = cy0 + Math.round((ch - kh) / 2);
      R(g, "#2563eb", cx0, ky, kw, kh);
      R(g, "#2563eb", cx0 + cw - kw, ky, kw, kh);
      // Vạch sơn trắng sắc nét
      g.save();
      g.strokeStyle = "#f8fafc";
      g.lineWidth = 3;
      g.strokeRect(cx0, cy0, cw, ch);
      // Vạch giữa sân + vòng tròn giao bóng
      const midX = cx0 + cw / 2, midY = cy0 + ch / 2;
      g.beginPath(); g.moveTo(midX, cy0); g.lineTo(midX, cy0 + ch); g.stroke();
      g.fillStyle = "#1d4ed8";
      g.beginPath(); g.arc(midX, midY, 30, 0, Math.PI * 2); g.fill(); g.stroke();
      // Ngôi sao vàng ở tâm sân
      g.fillStyle = "#fde047";
      g.beginPath(); g.arc(midX, midY, 8, 0, Math.PI * 2); g.fill();
      // Vùng ném phạt & vòng bán nguyệt
      g.strokeRect(cx0, ky, kw, kh);
      g.strokeRect(cx0 + cw - kw, ky, kw, kh);
      g.beginPath(); g.arc(cx0 + kw, midY, 26, -Math.PI / 2, Math.PI / 2); g.stroke();
      g.beginPath(); g.arc(cx0 + cw - kw, midY, 26, Math.PI / 2, -Math.PI / 2); g.stroke();
      // Vòng cung 3 điểm hai bên
      g.beginPath(); g.arc(cx0 + 14, midY, 92, -Math.PI * 0.41, Math.PI * 0.41); g.stroke();
      g.beginPath(); g.arc(cx0 + cw - 14, midY, 92, Math.PI * 0.59, Math.PI * 1.41); g.stroke();
      g.restore();
    }

    // --- 2B. Sân Bóng Chuyền Bãi Cát Vàng ---
    {
      const x = VB.x0 * A, y = VB.y0 * A, w = VB.w * A, h = VB.h * A;
      // Khung viền gỗ nâu bao quanh hố cát
      R(g, "#5c3b1e", x - 5, y - 5, w + 10, h + 10);
      R(g, "#8c5d32", x - 3, y - 3, w + 6, h + 6);
      // Cát vàng ấm có gợn cát pixel
      R(g, "#efd08c", x, y, w, h);
      R(g, "#e4bf74", x, y, w, 6);
      R(g, "#d8b062", x, y + h - 5, w, 5);
      for (let sy = y + 8; sy < y + h - 8; sy += 14) {
        for (let sx = x + 10 + ((sy * 7) % 18); sx < x + w - 16; sx += 34) {
          R(g, "#f7dfa6", sx, sy, 12, 2);
          R(g, "#dfb868", sx + 4, sy + 2, 10, 2);
        }
      }
      // Đường biên sân màu xanh dương & vạch tấn công 3m trắng
      const pad = 22, cx0 = x + pad, cy0 = y + pad, cw = w - pad * 2, ch = h - pad * 2;
      g.save();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 3;
      g.strokeRect(cx0, cy0, cw, ch);
      g.strokeStyle = "#2563eb";
      g.lineWidth = 1.5;
      g.strokeRect(cx0 - 2, cy0 - 2, cw + 4, ch + 4);
      const midX = cx0 + cw / 2;
      g.strokeStyle = "rgba(255,255,255,.85)";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(midX, cy0); g.lineTo(midX, cy0 + ch);
      g.moveTo(midX - 72, cy0); g.lineTo(midX - 72, cy0 + ch);
      g.moveTo(midX + 72, cy0); g.lineTo(midX + 72, cy0 + ch);
      g.stroke();
      g.restore();
    }

    // --- 2C. Sân Cầu Lông chuẩn BWF (Xanh Ngọc Lục Bảo) ---
    {
      const x = BM.x0 * A, y = BM.y0 * A, w = BM.w * A, h = BM.h * A;
      // Nền ngoài xanh đá đậm
      R(g, "#1e293b", x - 4, y - 4, w + 8, h + 8);
      R(g, "#0f5132", x, y, w, h);
      const pad = 18, cx0 = x + pad, cy0 = y + pad, cw = w - pad * 2, ch = h - pad * 2;
      R(g, "#15803d", cx0, cy0, cw, ch);
      // Vân thảm chống trượt nhẹ
      g.fillStyle = "rgba(187,247,208,.07)";
      for (let py = cy0; py < cy0 + ch; py += 16) g.fillRect(cx0, py, cw, 6);
      // Hệ vạch cầu lông đôi/đơn sắc nét
      g.save();
      g.strokeStyle = "#f8fafc";
      g.lineWidth = 2.5;
      g.strokeRect(cx0, cy0, cw, ch);
      const midX = cx0 + cw / 2, midY = cy0 + ch / 2;
      const inY = 18, inX = 24, srvX = 56;
      g.beginPath();
      // Biên đơn dọc trên/dưới
      g.moveTo(cx0, cy0 + inY); g.lineTo(cx0 + cw, cy0 + inY);
      g.moveTo(cx0, cy0 + ch - inY); g.lineTo(cx0 + cw, cy0 + ch - inY);
      // Biên giao cầu cuối sân đôi
      g.moveTo(cx0 + inX, cy0); g.lineTo(cx0 + inX, cy0 + ch);
      g.moveTo(cx0 + cw - inX, cy0); g.lineTo(cx0 + cw - inX, cy0 + ch);
      // Vạch giao cầu gần lưới
      g.moveTo(midX - srvX, cy0); g.lineTo(midX - srvX, cy0 + ch);
      g.moveTo(midX + srvX, cy0); g.lineTo(midX + srvX, cy0 + ch);
      // Đường giữa hai bên sân giao cầu
      g.moveTo(cx0, midY); g.lineTo(midX - srvX, midY);
      g.moveTo(midX + srvX, midY); g.lineTo(cx0 + cw, midY);
      g.stroke();
      g.restore();
    }

    // --- 2D. Hồ Bơi Nghỉ Dưỡng (Sàn đá kem + Hồ nước xanh ngọc lam 3 làn bơi) ---
    {
      const dx = PL.x0 * A, dy = PL.y0 * A, dw = PL.w * A, dh = PL.h * A;
      // Sàn đá travertine lát gạch ô vuông quanh hồ bơi
      R(g, "#94846a", dx - 3, dy - 3, dw + 6, dh + 6);
      R(g, "#ede3cd", dx, dy, dw, dh);
      g.fillStyle = "rgba(148,132,106,.22)";
      for (let tx = dx; tx < dx + dw; tx += 16) g.fillRect(tx, dy, 1, dh);
      for (let ty = dy; ty < dy + dh; ty += 16) g.fillRect(dx, ty, dw, 1);

      // Bờ thành hồ đá trắng bo viền xanh
      const wx = PW.x0 * A, wy = PW.y0 * A, ww = PW.w * A, wh = PW.h * A;
      R(g, "#cbd5e1", wx - 6, wy - 6, ww + 12, wh + 12);
      R(g, "#f8fafc", wx - 4, wy - 4, ww + 8, wh + 8);
      // Lòng hồ gradient xanh ngọc mát lạnh
      const grad = g.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, "#0284c7");
      grad.addColorStop(0.18, "#0ea5e9");
      grad.addColorStop(0.65, "#22d3ee");
      grad.addColorStop(1, "#06b6d4");
      g.fillStyle = grad;
      g.fillRect(wx, wy, ww, wh);
      // Bóng tường thành trên dưới nước
      R(g, "rgba(7,89,133,.52)", wx, wy, ww, 10);
      R(g, "rgba(186,230,253,.35)", wx, wy + 10, ww, 3);
      // Gạch ốp đáy hồ mờ
      g.fillStyle = "rgba(255,255,255,.1)";
      for (let gx = wx + 16; gx < wx + ww; gx += 16) g.fillRect(gx, wy + 10, 1, wh - 10);
      for (let gy = wy + 24; gy < wy + wh; gy += 16) g.fillRect(wx, gy, ww, 1);
      // 3 làn bơi với vạch T xanh đậm hai đầu + dây phao phân làn đỏ-trắng
      const laneH = wh / 3;
      for (let i = 0; i < 3; i++) {
        const ly = Math.round(wy + laneH * (i + 0.5));
        R(g, "rgba(12,74,110,.55)", wx + 22, ly - 2, ww - 44, 4);
        R(g, "rgba(12,74,110,.55)", wx + 22, ly - 10, 4, 20);
        R(g, "rgba(12,74,110,.55)", wx + ww - 26, ly - 10, 4, 20);
      }
      for (let i = 1; i <= 2; i++) {
        const ry = Math.round(wy + laneH * i);
        for (let bx = wx + 4; bx < wx + ww - 6; bx += 10) {
          R(g, ((bx - wx) / 10) % 2 === 0 ? "#ef4444" : "#f8fafc", bx, ry - 2, 7, 4);
        }
      }
      // 2 cầu thang inox xuống hồ ở bờ trên
      for (const lx of [wx + 32, wx + ww - 54]) {
        R(g, "#64748b", lx, wy - 8, 3, 22); R(g, "#e2e8f0", lx + 1, wy - 8, 1, 22);
        R(g, "#64748b", lx + 16, wy - 8, 3, 22); R(g, "#e2e8f0", lx + 17, wy - 8, 1, 22);
        for (const sy of [wy + 2, wy + 8]) R(g, "#cbd5e1", lx + 2, sy, 15, 2);
      }
    }

    // --- 2E. Công viên Đài Phun Nước & Quầy Giải Khát (Sân lát gạch công viên) ---
    {
      const x = PK.x0 * A, y = PK.y0 * A, w = PK.w * A, h = PK.h * A;
      R(g, "#7c7365", x - 3, y - 3, w + 6, h + 6);
      R(g, "#dfd7c5", x, y, w, h);
      // Ô gạch lát công viên đan xen ấm áp
      for (let gy = y; gy < y + h; gy += 16) {
        for (let gx = x; gx < x + w; gx += 16) {
          if (((gx / 16 + gy / 16) | 0) % 2 === 0) R(g, "rgba(180,168,146,.26)", gx, gy, 16, 16);
        }
      }
      // Bồn hoa xanh 4 góc công viên
      for (const [fx, fy] of [[x + 8, y + 8], [x + w - 40, y + 8], [x + 8, y + h - 32], [x + w - 40, y + h - 32]]) {
        R(g, "#5c3b1e", fx, fy, 32, 24);
        R(g, "#2f855a", fx + 3, fy + 3, 26, 18);
        for (let i = 0; i < 6; i++) {
          R(g, ["#f43f5e", "#facc15", "#f472b6", "#38bdf8"][i % 4], fx + 6 + (i % 3) * 8, fy + 6 + Math.floor(i / 3) * 8, 4, 4);
        }
      }
    }
  }

  // ===== 3. Sprite công trình & vật thể 3D pixel-art xếp theo chiều sâu y =====
  // Trụ rổ bóng rổ (left / right)
  const makeHoop = side => {
    const c = mk(56, 92), g = c.getContext("2d");
    const L = side === "left";
    const px = L ? 14 : 36;
    // Bóng & đế sắt
    disc(g, "rgba(15,23,42,.3)", px + 3, 86, 10, 4);
    R(g, "#1e293b", px - 3, 76, 12, 10); R(g, "#475569", px - 1, 77, 8, 7);
    // Trụ cột đứng + cần vươn ngang
    R(g, "#0f172a", px, 16, 6, 64); R(g, "#64748b", px + 1, 16, 2, 62);
    if (L) {
      R(g, "#1e293b", px + 4, 24, 16, 5);
      // Bảng rổ kính viền đỏ + ô vuông mục tiêu
      R(g, "#1e293b", px + 17, 10, 6, 30); R(g, "#e2e8f0", px + 18, 11, 4, 28);
      R(g, "#dc2626", px + 21, 18, 2, 12);
      // Vành rổ cam + lưới trắng
      R(g, "#ea580c", px + 23, 29, 13, 3); R(g, "#fb923c", px + 23, 29, 13, 1);
      g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.moveTo(px + 24 + i * 3, 32); g.lineTo(px + 26 + i * 2.2, 43); g.stroke();
      }
      g.beginPath(); g.moveTo(px + 25, 36); g.lineTo(px + 34, 36); g.moveTo(px + 26, 40); g.lineTo(px + 33, 40); g.stroke();
    } else {
      R(g, "#1e293b", px - 14, 24, 16, 5);
      R(g, "#1e293b", px - 17, 10, 6, 30); R(g, "#e2e8f0", px - 16, 11, 4, 28);
      R(g, "#dc2626", px - 17, 18, 2, 12);
      R(g, "#ea580c", px - 30, 29, 13, 3); R(g, "#fb923c", px - 30, 29, 13, 1);
      g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.moveTo(px - 29 + i * 3, 32); g.lineTo(px - 27 + i * 2.2, 43); g.stroke();
      }
      g.beginPath(); g.moveTo(px - 28, 36); g.lineTo(px - 19, 36); g.moveTo(px - 27, 40); g.lineTo(px - 20, 40); g.stroke();
    }
    return { img: c, fx: L ? 17 : 39, fy: 86 };
  };

  // Lưới dọc cho Sân Bóng Chuyền / Sân Cầu Lông (kéo từ y0 đến y1)
  const makeVertNet = (heightPx, postCol, tapeCol, meshAlpha) => {
    const c = mk(28, heightPx + 42), g = c.getContext("2d");
    const cx = 14;
    // Bóng lưới trên mặt sân
    R(g, "rgba(15,23,42,.18)", cx + 3, 28, 6, heightPx);
    // Dây lưới trắng đan mắt cáo đứng dọc
    R(g, `rgba(255,255,255,${meshAlpha})`, cx - 2, 14, 5, heightPx);
    R(g, tapeCol, cx - 3, 10, 6, heightPx);
    for (let y = 14; y < 14 + heightPx; y += 8) R(g, "rgba(30,41,59,.35)", cx - 2, y, 5, 1);
    // Cột trên & cột dưới
    for (const py of [8, 8 + heightPx]) {
      disc(g, "rgba(15,23,42,.28)", cx, py + 24, 6, 2.5);
      R(g, "#1e293b", cx - 3, py, 6, 25);
      R(g, postCol, cx - 2, py + 1, 4, 23);
      R(g, "#fde047", cx - 2, py + 1, 4, 4);
    }
    return { img: c, fx: 14, fy: 32 + heightPx };
  };

  // Dù bãi biển sọc màu + Ghế tắm nắng gỗ
  const makeUmbrella = (colA, colB) => {
    const c = mk(56, 62), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.24)", 28, 56, 18, 6);
    R(g, "#64748b", 26, 26, 4, 30); R(g, "#e2e8f0", 27, 26, 1, 30);
    // Tán dù 8 múi pixel
    disc(g, "#1e293b", 28, 22, 23, 16);
    disc(g, colA, 28, 21, 21, 14);
    for (let a = 0; a < 4; a++) {
      g.save();
      g.translate(28, 21);
      g.beginPath();
      g.moveTo(0, 0);
      g.ellipse(0, 0, 21, 14, 0, a * Math.PI / 2, a * Math.PI / 2 + Math.PI / 4);
      g.closePath();
      g.fillStyle = colB;
      g.fill();
      g.restore();
    }
    disc(g, "#fde047", 28, 17, 3, 2);
    return { img: c, fx: 28, fy: 56 };
  };

  const makeLounger = towelCol => {
    const c = mk(42, 24), g = c.getContext("2d");
    R(g, "rgba(15,23,42,.2)", 3, 19, 36, 4);
    R(g, "#7c4a21", 2, 6, 38, 14); R(g, "#b0713b", 4, 8, 34, 10);
    R(g, towelCol, 6, 9, 26, 8); R(g, "#ffffff", 6, 9, 7, 8); // gối trắng + khăn tắm
    return { img: c, fx: 21, fy: 20 };
  };

  // Cây dừa nhiệt đới quanh Hồ Bơi & Sân Bóng Chuyền
  const palmTree = (() => {
    const c = mk(88, 116), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.24)", 44, 110, 16, 5);
    // Thân dừa cong nhẹ có đốt
    for (let i = 0; i < 14; i++) {
      const tx = Math.round(42 - Math.sin(i / 14 * 1.4) * 5), ty = 104 - i * 5;
      R(g, "#5c3b1e", tx, ty, 8, 6);
      R(g, i % 2 ? "#8c5d32" : "#a16e3d", tx + 1, ty, 5, 4);
    }
    // Trùm dừa & tán lá xanh nhiệt đới xòe 6 nhánh
    const topX = 39, topY = 36;
    const fronds = [[-28, -6], [-24, 12], [-12, -20], [14, -20], [28, -4], [24, 14]];
    for (const [fx, fy] of fronds) {
      g.strokeStyle = "#166534"; g.lineWidth = 7; g.lineCap = "round";
      g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo(topX + fx * 0.55, topY + fy * 0.4 - 10, topX + fx, topY + fy); g.stroke();
      g.strokeStyle = "#22c55e"; g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo(topX + fx * 0.55, topY + fy * 0.4 - 11, topX + fx, topY + fy - 1); g.stroke();
    }
    for (const [cx, cy] of [[-4, 4], [2, 5], [-1, 1]]) { disc(g, "#451a03", topX + cx, topY + cy, 4, 4); disc(g, "#78350f", topX + cx - 1, topY + cy - 1, 2, 2); }
    return { img: c, fx: 44, fy: 110 };
  })();

  // Ghế băng gỗ công viên / sân thể thao
  const benchImg = (() => {
    const c = mk(58, 30), g = c.getContext("2d");
    R(g, "rgba(15,23,42,.22)", 4, 24, 50, 4);
    for (const lx of [8, 46]) { R(g, "#334155", lx, 14, 4, 12); }
    R(g, "#5c3b1e", 3, 4, 52, 10); R(g, "#9a6636", 5, 5, 48, 3); R(g, "#b57c46", 5, 9, 48, 3);
    R(g, "#5c3b1e", 2, 15, 54, 7); R(g, "#b57c46", 4, 16, 50, 4);
    return { img: c, fx: 29, fy: 26 };
  })();

  // Đài phun nước đá tròn (phần đế tĩnh; tia nước vẽ động trong drawAnimated!)
  const fountainImg = (() => {
    const c = mk(96, 86), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.24)", 48, 66, 44, 18);
    disc(g, "#64748b", 48, 60, 42, 18);
    disc(g, "#cbd5e1", 48, 56, 40, 16);
    disc(g, "#94a3b8", 48, 55, 34, 13);
    disc(g, "#0ea5e9", 48, 56, 32, 12);
    disc(g, "#38bdf8", 48, 55, 26, 9);
    // Cột giữa + chậu tầng 2
    R(g, "#64748b", 42, 28, 12, 28); R(g, "#cbd5e1", 44, 28, 6, 26);
    disc(g, "#64748b", 48, 30, 18, 7); disc(g, "#e2e8f0", 48, 28, 16, 6);
    disc(g, "#38bdf8", 48, 28, 12, 4);
    R(g, "#94a3b8", 45, 16, 6, 12); disc(g, "#f1f5f9", 48, 16, 5, 3);
    return { img: c, fx: 48, fy: 66 };
  })();

  // Quầy Nước Giải Khát mái sọc đỏ-trắng siêu xinh
  const cafeImg = (() => {
    const c = mk(112, 92), g = c.getContext("2d");
    R(g, "rgba(15,23,42,.24)", 6, 82, 100, 8);
    // Quầy gỗ + cột chống
    R(g, "#451a03", 10, 50, 92, 34); R(g, "#92400e", 13, 52, 86, 30);
    R(g, "#d97706", 13, 52, 86, 5); // mặt bàn quầy
    for (let sx = 18; sx < 94; sx += 12) R(g, "#78350f", sx, 59, 2, 22);
    for (const px of [14, 92]) { R(g, "#451a03", px, 22, 6, 32); R(g, "#b45309", px + 1, 22, 3, 30); }
    // Ly nước cam, trà sữa & bình đá trên quầy
    R(g, "#fde047", 28, 43, 7, 9); R(g, "#fb923c", 29, 45, 5, 6); R(g, "#ef4444", 31, 39, 1, 5);
    R(g, "#fbcfe8", 46, 43, 8, 9); R(g, "#f472b6", 47, 45, 6, 6); R(g, "#1e293b", 49, 39, 1, 5);
    R(g, "#bae6fd", 68, 42, 10, 10); R(g, "#38bdf8", 70, 44, 6, 7);
    // Mái hiên sọc san hô - trắng
    for (let i = 0; i < 8; i++) {
      R(g, i % 2 === 0 ? "#ef4444" : "#fffbeb", 8 + i * 12, 8, 12, 22);
      R(g, i % 2 === 0 ? "#b91c1c" : "#fde68a", 8 + i * 12, 27, 12, 4);
    }
    R(g, "#451a03", 6, 6, 100, 3);
    // Bảng nhỏ chữ CAFÉ / NƯỚC
    R(g, "#1e293b", 32, 1, 48, 11); R(g, "#fbbf24", 33, 2, 46, 9);
    R(g, "#451a03", 35, 4, 42, 5);
    return { img: c, fx: 56, fy: 84 };
  })();

  // Đèn công viên cổ điển (phát sáng dịu)
  const lampImg = (() => {
    const c = mk(24, 72), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.26)", 12, 68, 6, 2.5);
    R(g, "#1e293b", 10, 22, 4, 46); R(g, "#475569", 11, 22, 1, 45);
    R(g, "#1e293b", 8, 62, 8, 6);
    R(g, "#0f172a", 6, 8, 12, 15); R(g, "#fef08a", 8, 10, 8, 11); R(g, "#ffffff", 10, 12, 4, 6);
    R(g, "#1e293b", 4, 6, 16, 3); R(g, "#1e293b", 10, 3, 4, 3);
    return { img: c, fx: 12, fy: 68 };
  })();

  // Bảng gỗ chỉ tên khu vực (gọn đẹp kiểu biển công viên)
  const makeSign = (label, bg) => {
    const c = mk(116, 44), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.24)", 58, 41, 10, 3);
    R(g, "#451a03", 55, 22, 6, 19); R(g, "#8c5d32", 56, 22, 3, 18);
    R(g, "#451a03", 4, 3, 108, 22); R(g, bg, 6, 5, 104, 18); R(g, "rgba(255,255,255,.22)", 6, 5, 104, 2);
    g.font = '800 12px "Be Vietnam Pro", system-ui, sans-serif';
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#fffbeb";
    g.fillText(label, 58, 14.5);
    return { img: c, fx: 58, fy: 41 };
  };

  // Quả bóng nhỏ đặt trên sân (bóng rổ, bóng chuyền, cầu lông)
  const makeBall = (c1, c2, stripe) => {
    const c = mk(18, 18), g = c.getContext("2d");
    disc(g, "rgba(15,23,42,.28)", 9, 15, 6, 2.2);
    disc(g, "#1e293b", 9, 9, 6.5, 6.5);
    disc(g, c1, 9, 9, 5.5, 5.5);
    disc(g, c2, 7.5, 7.5, 2.5, 2.5);
    R(g, stripe, 4, 9, 10, 1); R(g, stripe, 9, 4, 1, 10);
    return { img: c, fx: 9, fy: 15 };
  };

  // ===== 4. Đặt toàn bộ vật thể vào statics & solid =====
  function placeProps() {
    // Bóng Rổ: 2 trụ rổ (chỉ gốc trụ bị chặn, cả mặt sân chạy tự do) + ghế + biển + bóng
    const hoopL = makeHoop("left"), hoopR = makeHoop("right");
    put(hoopL, (BB.x0 + 0.5) * T, (BB.y0 + 4.2) * T);
    put(hoopR, (BB.x0 + BB.w - 0.5) * T, (BB.y0 + 4.2) * T);
    solid[at(BB.x0, BB.y0 + 3)] = solid[at(BB.x0, BB.y0 + 4)] = 1;
    solid[at(BB.x0 + BB.w - 1, BB.y0 + 3)] = solid[at(BB.x0 + BB.w - 1, BB.y0 + 4)] = 1;
    put(makeBall("#ea580c", "#fb923c", "#431407"), (BB.x0 + 7) * T, (BB.y0 + 4.5) * T);
    put(benchImg, (BB.x0 + 4) * T, (BB.y0 - 0.1) * T);
    put(benchImg, (BB.x0 + 10) * T, (BB.y0 - 0.1) * T);
    putTile(makeSign("🏀 BÓNG RỔ", "#c2410c"), BB.x0 + 1, BB.y0 + BB.h, false);

    // Bóng Chuyền: lưới dọc chính giữa (chỉ 2 chân cột là vật cản) + bóng chuyền + ghế + biển
    const vbNet = makeVertNet((VB.h - 1.2) * A, "#2563eb", "#ffffff", 0.34);
    put(vbNet, (VB.x0 + VB.w / 2) * T, (VB.y0 + VB.h - 0.4) * T);
    solid[at(VB.x0 + 8, VB.y0)] = solid[at(VB.x0 + 8, VB.y0 + VB.h - 1)] = 1;
    put(makeBall("#facc15", "#3b82f6", "#ffffff"), (VB.x0 + 5.5) * T, (VB.y0 + 4.8) * T);
    put(benchImg, (VB.x0 + 4.5) * T, (VB.y0 - 0.1) * T);
    put(benchImg, (VB.x0 + 11.5) * T, (VB.y0 - 0.1) * T);
    putTile(makeSign("🏐 BÓNG CHUYỀN", "#1d4ed8"), VB.x0 + 2, VB.y0 + VB.h, false);

    // Cầu Lông: lưới dọc giữa + ghế + biển
    const bmNet = makeVertNet((BM.h - 1.2) * A, "#0f172a", "#f8fafc", 0.24);
    put(bmNet, (BM.x0 + BM.w / 2) * T, (BM.y0 + BM.h - 0.4) * T);
    solid[at(BM.x0 + 7, BM.y0)] = solid[at(BM.x0 + 7, BM.y0 + BM.h - 1)] = 1;
    put(benchImg, (BM.x0 + 4) * T, (BM.y0 - 0.1) * T);
    put(benchImg, (BM.x0 + 10) * T, (BM.y0 - 0.1) * T);
    putTile(makeSign("🏸 CẦU LÔNG", "#15803d"), BM.x0 + 1, BM.y0 + BM.h, false);

    // Hồ Bơi: dù bãi biển, ghế tắm nắng, cây dừa nhiệt đới & biển tên
    const umbRed = makeUmbrella("#ef4444", "#fffbeb");
    const umbSky = makeUmbrella("#0284c7", "#fffbeb");
    putTile(umbRed, 5, 13); putTile(umbSky, 19, 13);
    putTile(umbSky, 5, 19); putTile(umbRed, 19, 19);
    put(makeLounger("#f43f5e"), 9.5 * T, 13.7 * T);
    put(makeLounger("#38bdf8"), 12.5 * T, 13.7 * T);
    put(makeLounger("#facc15"), 15.5 * T, 13.7 * T);
    put(makeLounger("#34d399"), 10.5 * T, 19.7 * T);
    put(makeLounger("#f472b6"), 14.5 * T, 19.7 * T);
    putTile(palmTree, 3, 13); putTile(palmTree, 3, 19);
    putTile(palmTree, 19, 2); putTile(palmTree, 36, 2);
    putTile(makeSign("🏊 HỒ BƠI", "#0369a1"), 19, 12, false);

    // Công viên Đài Phun Nước & Quầy Giải Khát
    const fx = PK.x0 + 6, fy = PK.y0 + 4;
    put(fountainImg, (fx + 0.5) * T, (fy + 0.5) * T);
    box(solid, fx - 1, fy - 1, 3, 2);
    // Quầy nước giải khát góc trên phải công viên
    put(cafeImg, (PK.x0 + 12.5) * T, (PK.y0 + 2.6) * T);
    box(solid, PK.x0 + 11, PK.y0 + 1, 3, 2);
    // Ghế công viên quanh đài phun nước
    put(benchImg, (PK.x0 + 3) * T, (PK.y0 + 6.4) * T);
    put(benchImg, (PK.x0 + 10) * T, (PK.y0 + 6.4) * T);
    putTile(makeSign("⛲ CÔNG VIÊN", "#7c3aed"), PK.x0 + 1, PK.y0 - 1, false);

    // Đèn công viên dọc Đại lộ Thể Thao & Cổng Chào phía sau làng
    const lampSpots = [
      [18, 11], [26, 11], [30, 11], [37, 11],
      [25, 19], [31, 19], [35, 16], [21, 16],
    ];
    for (const [lx, ly] of lampSpots) {
      putTile(lampImg, lx, ly);
      lights.push({ x: lx * T + 8, y: ly * T - 12, r: 28, a: 0.36, ph: lx * 3 + ly });
    }
    putTile(makeSign("🏟️ KHU THỂ THAO", "#b45309"), 28, 20, false);
  }

  // ===== 5. Hiệu ứng nước động: lấp lánh Hồ Bơi (dưới nhân vật) & tia nước Đài Phun Nước (trên đài đá) =====
  function drawWater(g, t) {
    const { camX, camY, vw, vh } = view();
    const px = PW.x0 * T - camX, py = PW.y0 * T - camY, pw = PW.w * T, ph = PW.h * T;
    if (px + pw <= -20 || px >= vw + 20 || py + ph <= -20 || py >= vh + 20) return;
    g.save();
    // Sóng sáng dịu trôi ngang mặt nước
    g.fillStyle = "rgba(255,255,255,.32)";
    for (let i = 0; i < 14; i++) {
      const rx = px + ((i * 37 + t * 0.018 * (i % 2 ? 1 : -0.7)) % (pw - 18) + (pw - 18)) % (pw - 18) + 6;
      const ry = py + 10 + ((i * 19) % (ph - 18));
      const len = 6 + Math.sin(t / 420 + i) * 3;
      g.fillRect(rx, ry, len, 1.4);
    }
    // Phao bơi vòng donut màu hồng-trắng dập dềnh nhẹ ở làn trái
    const fx = px + pw * 0.24 + Math.sin(t / 1100) * 4;
    const fy = py + ph * 0.56 + Math.cos(t / 850) * 1.8;
    g.fillStyle = "rgba(7,89,133,.32)";
    g.beginPath(); g.ellipse(fx, fy + 2, 8.5, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#fb7185"; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(fx, fy, 6.5, 4.2, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#fff1f2"; g.lineWidth = 1.2;
    g.setLineDash([3, 4]);
    g.beginPath(); g.ellipse(fx, fy, 6.5, 4.2, 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  function drawFountain(g, t) {
    const { camX, camY, vw, vh } = view();
    const fcx = (PK.x0 + 6.5) * T - camX, fcy = (PK.y0 + 4.0) * T - camY;
    if (fcx <= -60 || fcx >= vw + 60 || fcy <= -60 || fcy >= vh + 60) return;
    g.save();
    // Vòng sóng lan trên mặt bể
    const ringU = (t % 1200) / 1200;
    g.strokeStyle = `rgba(224,242,254,${(0.65 * (1 - ringU)).toFixed(2)})`;
    g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(fcx, fcy + 2, 6 + ringU * 10, 2.6 + ringU * 4.2, 0, 0, Math.PI * 2); g.stroke();
    // 4 tia nước phun cong từ chóp đài phun nước xuống bể
    const topY = fcy - 22;
    for (const dir of [-1, 1]) {
      for (const spread of [9, 14]) {
        g.strokeStyle = "rgba(186,230,253,.88)";
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(fcx, topY);
        g.quadraticCurveTo(fcx + dir * spread * 0.6, topY - 7 - Math.sin(t / 220) * 1.4, fcx + dir * spread, fcy + 1);
        g.stroke();
      }
    }
    // Giọt nước lấp lánh bật lên đỉnh vòi
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 5; i++) {
      const u = ((t / 460 + i * 0.2) % 1);
      const dx = Math.sin(i * 2.4) * 5 * u;
      const dy = -10 * u + 12 * u * u;
      g.globalAlpha = 1 - u;
      g.fillRect(fcx + dx - 0.8, topY + dy - 0.8, 1.8, 1.8);
    }
    g.restore();
  }

  return { paintGround, placeProps, drawWater, drawFountain, PW };
}
