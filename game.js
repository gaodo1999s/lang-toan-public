// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Làng Toán (pixel art, nhìn từ trên xuống): đi bằng W A S D / phím mũi tên / cần điều khiển, đến gần NPC Toán 10, 11, 12
// rồi nhấn F. Đăng nhập, hộp thoại NPC và cần điều khiển nằm ở lobby.js.
//
// Nhẹ cho điện thoại: cả cảnh vẽ vào một canvas cỡ màn hình rồi trình duyệt phóng to nguyên số lần, mỗi khung hình chỉ
// tốn vài trăm lần drawImage. Nền (cỏ, lối đất, luống, ao) vẽ sẵn một lần; cây, rau, đồ đạc cắt từ tileset LPC
// (CC-BY-SA 3.0 / GPL 3.0, assets/lpc/CREDITS.txt); nhà, giếng và nhân vật vẽ bằng code.
import { initTrung } from "./trung.js?v=12";
import { initXeDau } from "./xe-dau.js?v=7";
import { initMotion } from "./motion.js?v=2";
import { initVuon } from "./vuon.js?v=5";
import { initShop } from "./shop.js?v=10";
import { initNha } from "./nha.js?v=4";
import { initKyNang } from "./ky-nang.js?v=46";
import { initCombat } from "./combat.js?v=14";
import { initKhuTheThao } from "./khu-the-thao.js?v=2";
import { initHoBoi } from "./ho-boi.js?v=4";
const $ = i => document.getElementById(i);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const T = 16, NORTH = 20, MW = 56, MH = 36 + NORTH;   // ô 16 điểm ảnh; mở rộng thêm 20 hàng phía bắc cho Khu Thể Thao & Hồ Bơi (56 x 56 ô)
const CX = 28;                            // cột giữa bản đồ
const WW = MW * T, WH = MH * T;
const WALK = 85, RUN = 125, TALK = 30;     // điểm ảnh / giây
const O = 2;                              // lề quanh mỗi sprite để chừa chỗ cho nét viền

// ===== Công cụ vẽ =====
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
// hình elip bằng điểm ảnh (mép răng cưa đúng kiểu pixel art)
const disc = (g, col, cx, cy, rx, ry) => {
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))) + 0.5); g.fillRect(cx - w, cy + y, 2 * w + 1, 1); }
};
// nét viền tối quanh phần đặc của sprite
function outline(c, rgb) {
  const g = c.getContext("2d"), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), s = d.data, out = new Uint8ClampedArray(s);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 200;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (s[i + 3] > 40 || !(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue;
    out[i] = rgb[0]; out[i + 1] = rgb[1]; out[i + 2] = rgb[2]; out[i + 3] = 255;
  }
  d.data.set(out); g.putImageData(d, 0, 0);
  return c;
}
const INK = [42, 29, 23];
/** Sprite w x h (tọa độ vẽ từ 0,0) trong canvas có lề O; fn(g) vẽ lên. */
function sprite(w, h, fn, ol = true) {
  const c = mk(w + 2 * O, h + 2 * O), g = c.getContext("2d");
  g.translate(O, O); fn(g); g.setTransform(1, 0, 0, 1, 0, 0);
  return ol ? outline(c, INK) : c;
}
const flip = c => { const f = mk(c.width, c.height), g = f.getContext("2d"); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; };

// ===== Nhân vật (32 x 46 điểm ảnh, dày gấp đôi lưới như tileset LPC; chân ở đáy; hướng 0 xuống, 1 lên, 2 phải; khung 0 đứng, 1 và 2 bước) =====
// sáng (k > 0) hoặc tối (k < 0) một màu #rrggbb
const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255); return "#" + [16, 8, 0].map(s => f((n >> s) & 255).toString(16).padStart(2, "0")).join(""); };
const EYE = "#2b1d14", BLUSH = "#f2a3a0", LIP = "#a8524a", FRAME = "#34343c", LENS = "#e4f2f6";
function human(g, o, dir, f) {
  const up = dir === 1, side = dir === 2, k = o.skin, kD = tone(k, -0.16);
  const hL = tone(o.hair, 0.3), hD = tone(o.hair, -0.35), tD = tone(o.top, -0.22), tL = tone(o.top, 0.25), pD = tone(o.pants, -0.3);
  // đồ sau lưng (áo choàng, ống đựng giấy): nhìn từ trước / bên thì vẽ trước thân, nhìn từ sau thì vẽ đè lên thân
  const back = () => {
    if (o.cape) {
      const cD = tone(o.cape, -0.28), cL = tone(o.cape, 0.2);
      if (up) { R(g, o.cape, 7, 22, 18, 19); R(g, cL, 8, 22, 16, 1); for (const x of [11, 16, 21]) R(g, cD, x, 25, 1, 16); R(g, cD, 7, 40, 18, 1); }
      else if (side) { R(g, o.cape, 6, 22, 7, 18); R(g, cD, 6, 31, 2, 9); R(g, cL, 7, 22, 5, 1); }
      else { R(g, cD, 4, 23, 4, 16); R(g, cD, 24, 23, 4, 16); }
    }
    o.back2?.(g, dir, f);
    if (o.tube) {
      const C = "#b9a25a", B = "#8a7638";
      if (up) { R(g, C, 19, 18, 4, 18); R(g, B, 19, 23, 4, 1); R(g, B, 19, 31, 4, 1); R(g, "#e9d9a0", 19, 18, 4, 1); }
      else if (side) { R(g, C, 7, 18, 4, 17); R(g, B, 7, 25, 4, 1); R(g, "#e9d9a0", 7, 18, 4, 1); }
      else { R(g, C, 24, 17, 4, 7); R(g, "#e9d9a0", 24, 17, 4, 1); }
    }
  };
  if (!up) back();
  // chân
  const leg = (x, h) => { R(g, o.pants, x, 36, 5, h); R(g, pD, x + 3, 36, 2, h); R(g, o.shoes, x - 1, 36 + h, 6, 3); R(g, tone(o.shoes, 0.35), x, 36 + h, 3, 1); R(g, tone(o.shoes, -0.3), x - 1, 38 + h, 6, 1); };
  if (side) { const a = f === 1 ? 3 : f === 2 ? -3 : 0; leg(13 - a, 7); leg(14 + a, 7); }
  else { leg(10, f === 1 ? 5 : 7); leg(17, f === 2 ? 5 : 7); }
  // thân
  const bx = side ? 11 : 9, bw = side ? 11 : 14, bh = o.long ? 18 : 14;
  R(g, o.top, bx, 22, bw, bh); R(g, tD, bx + bw - 3, 22, 3, bh); R(g, tL, bx + 1, 22, bw - 4, 1);
  if (o.long) {
    R(g, tD, bx, 22 + bh - 1, bw, 1);
    if ((o.tie || o.open) && !side && !up) {   // áo khoác dài mở: sơ mi + cà vạt ở giữa, hai ve áo
      R(g, o.shirt, 12, 22, 8, 16); R(g, tone(o.shirt, -0.25), 12, 22, 1, 16); R(g, tD, 11, 22, 1, 16); R(g, tD, 20, 22, 1, 16);
      if (o.tie) { R(g, o.tie, 15, 24, 2, 9); R(g, tone(o.tie, -0.3), 16, 24, 1, 9); R(g, o.tie, 14, 33, 4, 3); R(g, tone(o.tie, -0.3), 16, 33, 2, 3); }
    } else if (!side && !up) { R(g, tD, 15, 25, 2, bh - 3); R(g, "#e8d9a8", 15, 28, 2, 2); R(g, "#e8d9a8", 15, 33, 2, 2); }   // nẹp + cúc áo
  } else R(g, tone(o.pants, -0.45), bx, 34, bw, 2);                                                                     // thắt lưng
  if (!up && !side) { R(g, k, 14, 22, 4, 2); R(g, k, 15, 24, 2, 1); }                                                   // cổ áo
  // tay
  const arm = (x, y) => { R(g, o.top, x, y, 4, 10); R(g, tD, x + 2, y, 2, 10); R(g, k, x, y + 10, 4, 3); R(g, kD, x + 2, y + 11, 2, 2); };
  if (side) arm(15 + (f === 1 ? 2 : f === 2 ? -2 : 0), 23);
  else if (o.lift && f === 3 && !up) {   // dáng nâng nhà qua đầu: hai tay thẳng đứng
    for (const x of [3, 25]) { R(g, o.top, x, 5, 4, 19); R(g, tD, x + 2, 5, 2, 19); R(g, k, x, 1, 4, 5); R(g, kD, x + 2, 2, 2, 4); }
    R(g, o.top, 3, 21, 9, 4); R(g, o.top, 20, 21, 9, 4);
  } else { arm(5, 23 + (f === 2 ? 1 : 0)); arm(23, 23 + (f === 1 ? 1 : 0)); }
  if (up) back();
  // đầu
  R(g, kD, 14, 20, 4, 3);
  const hx = side ? 9 : 8;
  R(g, k, hx + 1, 5, 14, 17); R(g, k, hx, 7, 16, 13);
  if (up) {
    R(g, o.hair, 8, 3, 16, 18); R(g, o.hair, 7, 5, 18, 13); R(g, o.hair, 9, 2, 14, 1);
    R(g, hD, 12, 9, 1, 10); R(g, hD, 19, 10, 1, 9); R(g, hD, 8, 20, 16, 1); R(g, hL, 11, 4, 8, 1); R(g, hL, 10, 5, 2, 2);
    R(g, k, 6, 12, 2, 5); R(g, k, 24, 12, 2, 5);
  } else if (side) {
    R(g, kD, 10, 20, 13, 2);
    R(g, o.hair, 9, 3, 15, 6); R(g, o.hair, 10, 2, 12, 1); R(g, o.hair, 8, 5, 7, 14); R(g, o.hair, 20, 8, 5, 2); R(g, o.hair, 15, 8, 3, 1);
    R(g, hL, 12, 3, 7, 1); R(g, hD, 8, 17, 7, 2);
    R(g, k, 13, 12, 3, 5); R(g, kD, 14, 13, 1, 3);                                                                       // tai
    if (o.glasses) {
      R(g, LENS, 19, 13, 4, 4); R(g, EYE, 20, 14, 2, 3); R(g, o.iris, 20, 16, 2, 1); R(g, "#fff", 20, 14, 1, 1);
      R(g, FRAME, 18, 12, 6, 1); R(g, FRAME, 18, 17, 6, 1); R(g, FRAME, 18, 12, 1, 6); R(g, FRAME, 23, 12, 1, 6); R(g, FRAME, 14, 13, 4, 1);
    } else { R(g, EYE, 20, 13, 2, 4); R(g, o.iris, 20, 15, 2, 2); R(g, "#fff", 20, 13, 1, 1); }
    R(g, hD, 19, 11, 4, 1); R(g, k, 25, 15, 1, 2); R(g, BLUSH, 21, 18, 2, 1); R(g, LIP, 23, 19, 2, 1);
  } else {
    R(g, kD, 22, 9, 2, 11); R(g, kD, 10, 21, 12, 1);
    R(g, o.hair, 8, 3, 16, 6); R(g, o.hair, 9, 2, 14, 1); R(g, o.hair, 7, 5, 2, 10); R(g, o.hair, 23, 5, 2, 10);
    R(g, o.hair, 9, 9, 5, 2); R(g, o.hair, 15, 9, 2, 1); R(g, o.hair, 18, 9, 5, 2); R(g, o.hair, 9, 11, 2, 1); R(g, o.hair, 21, 11, 2, 1);
    R(g, hL, 11, 3, 7, 1); R(g, hL, 10, 4, 2, 1); R(g, hD, 7, 12, 2, 3); R(g, hD, 23, 12, 2, 3);
    R(g, k, 6, 12, 2, 5); R(g, kD, 7, 13, 1, 3); R(g, k, 24, 12, 2, 5); R(g, kD, 24, 13, 1, 3);                           // tai
    if (o.glasses) {   // kính: tròng sáng, mắt nhỏ hơn để không thành kính râm
      for (const ex of [10, 17]) {
        R(g, LENS, ex + 1, 13, 3, 4); R(g, EYE, ex + 1, 14, 2, 3); R(g, o.iris, ex + 1, 16, 2, 1); R(g, "#fff", ex + 1, 14, 1, 1);
        R(g, FRAME, ex, 12, 5, 1); R(g, FRAME, ex, 17, 5, 1); R(g, FRAME, ex, 12, 1, 6); R(g, FRAME, ex + 4, 12, 1, 6);
      }
      R(g, FRAME, 15, 14, 2, 1);
    } else for (const ex of [11, 18]) { R(g, EYE, ex, 13, 3, 4); R(g, o.iris, ex, 15, 3, 2); R(g, "#fff", ex, 13, 1, 1); }
    R(g, hD, 10, 11, 4, 1); R(g, hD, 18, 11, 4, 1);
    R(g, BLUSH, 9, 18, 2, 1); R(g, BLUSH, 21, 18, 2, 1); R(g, LIP, 15, 19, 2, 1);
  }
  // mắt chìm trong bóng vành mũ: chỉ còn hai vệt sáng
  if (o.shade && !up) {
    const S = tone(k, -0.62);
    if (side) { R(g, S, 12, 10, 12, 7); R(g, "#eceff4", 20, 14, 2, 1); } else { R(g, S, 9, 10, 14, 7); R(g, "#eceff4", 11, 14, 3, 1); R(g, "#eceff4", 18, 14, 3, 1); }
  }
  // râu: ria mép "stache", râu dê "goatee", râu dài "full"
  if (o.beard && !up) {
    const B = o.beard, Bd = tone(B, -0.3), t = o.bt;
    if (side) {
      R(g, B, 20, 17, 5, 2); R(g, Bd, 20, 18, 5, 1);
      if (t !== "stache") { R(g, B, 17, 20, 7, 3); R(g, Bd, 17, 22, 7, 1); }
      if (t === "full") { R(g, B, 16, 22, 8, 5); R(g, Bd, 16, 26, 8, 1); R(g, B, 14, 18, 3, 4); }
    } else {
      R(g, B, 11, 17, 10, 2); R(g, Bd, 11, 18, 10, 1); R(g, k, 15, 19, 2, 1);   // ria mép chừa miệng
      if (t !== "stache") { R(g, B, 12, 20, 8, 3); R(g, Bd, 12, 22, 8, 1); }
      if (t === "goatee") { R(g, B, 13, 23, 6, 2); R(g, Bd, 14, 24, 4, 1); }
      if (t === "full") { R(g, B, 9, 15, 3, 7); R(g, B, 20, 15, 3, 7); R(g, B, 10, 22, 12, 4); R(g, B, 12, 26, 8, 3); R(g, Bd, 13, 28, 6, 1); R(g, Bd, 10, 25, 12, 1); }
    }
  }
  if (o.hat === "black" || o.hat === "wide" || o.hat === "bowler") {
    const H = o.hatC, Dk = o.hatD, Lt = tone(H, 0.4), cx = side ? 17 : 16, rx = o.hat === "wide" ? 17 : o.hat === "bowler" ? 12 : 14;
    disc(g, Dk, cx, 9, rx, 3); disc(g, H, cx, 8, rx - 1, 2); R(g, Lt, cx - rx + 4, 7, 5, 1);                       // vành
    if (o.hat === "bowler") { disc(g, Dk, cx, 5, 9, 6); disc(g, H, cx - 1, 4, 8, 5); R(g, Lt, cx - 6, 0, 5, 1); }
    else {
      R(g, Dk, cx - 8, 0, 16, 9); R(g, H, cx - 8, 0, 13, 9); R(g, H, cx - 7, -1, 14, 1); R(g, Lt, cx - 6, 0, 4, 1);
      R(g, Dk, cx - 1, 0, 2, 3); R(g, tone(H, 0.15), cx - 4, 1, 1, 2); R(g, tone(H, 0.15), cx + 3, 1, 1, 2);        // khía trên đỉnh mũ phớt
    }
    R(g, o.band, cx - 8, 6, 16, 2); R(g, tone(o.band, -0.35), cx - 8, 7, 16, 1);
    if (o.buckle && !up) R(g, o.buckle, cx - 1 + (side ? 4 : 0), 6, 3, 2);
  }
  if (o.hat === "straw") {
    const C = o.hatC, Dk = o.hatD, cx = side ? 17 : 16;
    disc(g, Dk, cx, 9, 14, 3); disc(g, C, cx, 8, 13, 2);
    R(g, C, cx - 7, 1, 14, 7); R(g, C, cx - 6, 0, 12, 1); R(g, Dk, cx + 4, 1, 3, 7);
    R(g, "#c0392b", cx - 7, 5, 14, 2); R(g, "#8e2a20", cx - 7, 6, 14, 1); R(g, tone(C, 0.35), cx - 5, 1, 6, 1);
    for (let i = -11; i <= 11; i += 4) R(g, Dk, cx + i, 9, 2, 1);
  }
  if (o.hat === "turban") {
    const C = o.hatC, Dk = o.hatD, x0 = side ? 8 : 7;
    R(g, C, x0, 2, 18, 8); R(g, C, x0 + 1, 1, 16, 1); R(g, C, x0 + 2, 0, 14, 1);
    R(g, Dk, x0, 4, 18, 1); R(g, Dk, x0 + 1, 7, 16, 1); R(g, tone(C, 0.3), x0 + 3, 1, 8, 1);
    if (dir === 0) { R(g, "#e0a526", 15, 4, 3, 3); R(g, "#fff3b0", 15, 4, 1, 1); }
    else if (side) { R(g, C, 5, 8, 4, 7); R(g, Dk, 5, 12, 4, 1); }
    else R(g, Dk, 14, 6, 4, 4);
  }
  o.post?.(g, dir, f);
}
const SK = { skin: "#f2c7a0" };
const LOOK = {
  n10: { ...SK, hair: "#5a3a22", iris: "#5a3a22", top: "#2f9e8f", pants: "#1f6f65", shoes: "#2a2a2a", long: true, glasses: true },
  n11: { ...SK, hair: "#2b2b2b", iris: "#3a3a4a", top: "#7b5ea7", pants: "#56407a", shoes: "#2a2a2a", long: true, glasses: true },
  n12: { ...SK, hair: "#a8a8a8", iris: "#4a4a4a", top: "#c0392b", pants: "#8e2a20", shoes: "#2a2a2a", long: true, glasses: true },
};

// strip = { hat, cape, glasses }: đồ tự có của nhân vật cần bỏ vì em đang đeo đồ cùng loại mua ở cửa hàng (shop.js)
const bareLook = (o, s) => (s ? { ...o, ...(s.hat ? { hat: null, shade: false } : {}), ...(s.cape ? { cape: null } : {}), ...(s.glasses ? { glasses: false } : {}) } : o);
const KINDS = {};
const SHEET = {}, SHEET_NOHAT = {};
const mkFrame = (k, d, f, s) => sprite(32, 46, g => KINDS[k](g, d, f, s), true);
const bareCache = new Map();   // khung hình đã bỏ đồ tự có (mũ/áo choàng/kính), làm khi cần
const bare = (k, d, f, s) => { if (s?.hat && SHEET_NOHAT[k]) return SHEET_NOHAT[k][d][f]; if (!KINDS[k]) return SHEET[k][d][f]; const key = [k, d, f, s.hat ? "h" : "", s.cape ? "c" : "", s.glasses ? "g" : ""].join("|"); if (!bareCache.has(key)) bareCache.set(key, mkFrame(k, d, f, s)); return bareCache.get(key); };
for (const k in KINDS) {
  SHEET[k] = [0, 1, 2].map(d => [0, 1, 2].map(f => mkFrame(k, d, f)));
  SHEET[k][3] = SHEET[k][2].map(flip);
}
// Nhân vật & NPC dùng ảnh sprite sheet PNG (3 hàng [xuống, lên, phải] x 3..4 khung, mỗi khung 36 x 50; trái tự lật từ phải)
const PNG_CHARS = {
  n10: "assets/chars/n10.png?v=2", n11: "assets/chars/n11.png?v=2", n12: "assets/chars/n12.png?v=3",
  nane: "assets/chars/nane.png", ichika: "assets/chars/ichika.png", shiho: "assets/chars/shiho.png", honami: "assets/chars/honami.png", nene: "assets/chars/nene.png",
  kai: "assets/chars/kai.png", kaito: "assets/chars/kaito.png", riku: "assets/chars/riku.png", nova: "assets/chars/nova.png",
};
const PNG_NOHAT = {};
const AVATAR = { nane: "nane", ichika: "ichika", shiho: "shiho", honami: "honami", nene: "nene", kai: "kai", kaito: "kaito", riku: "riku", nova: "nova" };
const cut = (img, x, y, w, h) => { const c = mk(w, h); c.getContext("2d").drawImage(img, x, y, w, h, 0, 0, w, h); return c; };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Không tải được " + src)); i.src = src; });

// ===== Tileset LPC (Liberated Pixel Cup, CC-BY-SA 3.0 / GPL 3.0, xem assets/lpc/CREDITS.txt): ô 32 điểm ảnh =====
// Ảnh LPC dày gấp đôi lưới bản đồ: một ô bản đồ 16 đơn vị = một ô LPC 32 điểm ảnh, canvas vẽ D điểm ảnh cho mỗi đơn vị.
const A = 32, D = A / T;
const load = n => loadImg("assets/lpc/" + n);
const slicePng = img => { const ch = Math.round(img.height / 3), cw = ch > 52 ? Math.round(img.width / 3) : 36, cols = Math.max(3, Math.round(img.width / cw)), s = [0, 1, 2].map(d => Array.from({ length: cols }, (_, f) => cut(img, f * cw, d * ch, cw, ch))); s[3] = s[2].map(flip); return s; };
const [[TER, BASE, PLANT, FARM, SOIL, FENCE], pngImgs, noHatImgs] = await Promise.all([
  Promise.all(["terrain.png", "base.png", "plants.png", "farm.png", "soil.png", "fence.png"].map(load)),
  Promise.all(Object.entries(PNG_CHARS).map(async ([k, src]) => [k, await loadImg(src)])),
  Promise.all(Object.entries(PNG_NOHAT).map(async ([k, src]) => [k, await loadImg(src)])),
]);
for (const [k, img] of pngImgs) SHEET[k] = slicePng(img);
for (const [k, img] of noHatImgs) SHEET_NOHAT[k] = slicePng(img);
window.AVATAR_ICONS = Object.fromEntries(Object.entries(AVATAR).map(([id, k]) => [id, SHEET[k][0][0].toDataURL()]));
if (Lobby.me?.avatar && window.AVATAR_ICONS[Lobby.me.avatar] && $("avBtn")) $("avBtn").innerHTML = `<img src="${window.AVATAR_ICONS[Lobby.me.avatar]}" alt="">`;
const cell = (g, img, c, r, x, y) => g.drawImage(img, c * A, r * A, A, A, x, y, A, A);
const pick = a => a[Math.floor(rnd() * a.length)];
// ô viền kiểu LPC: khối 3 x 6 ô ở (bx, by) gồm ô lõm góc (hàng 0-1), viền 3 x 3 (hàng 2-4), ô đầy (hàng 5)
function autotile(g, img, bx, by, has, x, y) {
  const n = has(x, y - 1), s = has(x, y + 1), w = has(x - 1, y), e = has(x + 1, y);
  let c, r;
  if (!n || !s || !w || !e) { c = bx + (!w ? 0 : !e ? 2 : 1); r = by + (!n ? 2 : !s ? 4 : 3); }
  else if (!has(x + 1, y + 1)) [c, r] = [bx + 1, by];
  else if (!has(x - 1, y + 1)) [c, r] = [bx + 2, by];
  else if (!has(x + 1, y - 1)) [c, r] = [bx + 1, by + 1];
  else if (!has(x - 1, y - 1)) [c, r] = [bx + 2, by + 1];
  else [c, r] = rnd() < 0.7 ? [bx + 1, by + 3] : [bx + Math.floor(rnd() * 3), by + 5];
  cell(g, img, c, r, x * A, y * A);
}

// cây, bụi, đồ trang trí cắt từ tileset (toạ độ điểm ảnh trong ảnh gốc)
const pine = cx => { const c = mk(96, 124), g = c.getContext("2d"); g.drawImage(TER, 816, 608, 64, 42, 16, 82, 64, 42); g.drawImage(TER, cx, 480, 96, 96, 0, 0, 96, 96); return c; };
const TREES = [
  { img: pine(768), fx: 48, fy: 118 }, { img: pine(864), fx: 48, fy: 118 },
  { img: cut(TER, 929, 902, 95, 117), fx: 47, fy: 112 },
];
const BUSHES = [{ img: cut(TER, 769, 384, 94, 80), fx: 47, fy: 74 }, { img: cut(TER, 865, 400, 94, 80), fx: 47, fy: 74 }];
const SMALLTREE = { img: cut(TER, 880, 899, 47, 122), fx: 23, fy: 118 };
const DECO = {
  wood: { img: cut(FARM, 2, 0, 62, 64), fx: 31, fy: 62 }, sacks: { img: cut(FARM, 96, 65, 64, 63), fx: 32, fy: 61 },
  crates: { img: cut(FARM, 256, 292, 224, 60), fx: 112, fy: 58 }, hay: { img: cut(TER, 0, 911, 96, 81), fx: 48, fy: 78 },
  bale: { img: cut(TER, 0, 848, 32, 47), fx: 16, fy: 45 }, barrels: { img: cut(BASE, 608, 514, 48, 61), fx: 24, fy: 59 },
  barrel: { img: cut(BASE, 578, 458, 28, 38), fx: 14, fy: 36 }, bucket: { img: cut(BASE, 518, 469, 20, 11), fx: 10, fy: 10 },
  torch: { img: cut(BASE, 904, 708, 16, 56), fx: 8, fy: 55 }, stump: { img: cut(TER, 391, 395, 50, 41), fx: 25, fy: 38 },
  cattail: { img: cut(TER, 836, 929, 24, 53), fx: 12, fy: 52 }, mush: { img: cut(TER, 834, 994, 28, 28), fx: 14, fy: 26 },
  rock: { img: cut(TER, 674, 675, 28, 27), fx: 14, fy: 25 },
};
// cây trồng chín (ảnh 32 x 64, hàng 6-7 của plants.png): cột 0 cà chua, 1 khoai, 2 xà lách, 3 atisô, 4 ớt, 5 dưa leo, 6 bắp
const CROP = [0, 1, 2, 3, 4, 5, 6].map(i => ({ img: cut(PLANT, i * A, 6 * A, A, 2 * A), fx: 16, fy: 60 }));

// nhà gỗ mái ngói (vẽ bằng code, cửa / cửa sổ / ống khói / ván tường lấy từ LPC): 176 x 160 điểm ảnh, tường rộng đúng 5 ô
function house([base, light, dark]) {
  const W = 176, H = 160, c = mk(W, H), g = c.getContext("2d");
  for (let y = 90; y < 154; y += A) for (let x = 8; x < 168; x += A) g.drawImage(BASE, 17 * A, 20 * A, Math.min(A, 168 - x), A, x, y, Math.min(A, 168 - x), A);
  R(g, "#4a2e1a", 8, 90, 6, 64); R(g, "#4a2e1a", 162, 90, 6, 64); R(g, "#6b4423", 9, 90, 2, 64); R(g, "#6b4423", 163, 90, 2, 64);
  R(g, "#5f5a56", 4, 152, 168, 8); for (let x = 4; x < 172; x += 10) { R(g, "#8d8780", x + 1, 153, 8, 3); R(g, "#7a746e", x + 6, 157, 8, 2); }
  g.drawImage(BASE, 96, 288, 32, 48, 72, 106, 32, 48);                          // cửa gỗ
  R(g, "#3a2414", 70, 104, 36, 2);
  for (const wx of [24, 120]) {                                                    // cửa sổ + bồn hoa
    g.drawImage(BASE, 256, 298, 32, 44, wx, 102, 32, 44);
    R(g, "#5a3a22", wx - 3, 144, 38, 7); R(g, "#7a5230", wx - 3, 144, 38, 2);
    for (let i = 0; i < 7; i++) { R(g, "#3f8f3a", wx - 1 + i * 5, 140, 4, 4); R(g, ["#e8506a", "#f5d34a", "#f7f2f8"][i % 3], wx + i * 5, 139, 2, 2); }
  }
  // mái ngói: hàng ngói 8 điểm ảnh, so le, hẹp dần lên nóc
  for (let r = 0; r <= 10; r++) {
    const y = 10 + r * 8, ins = Math.round(26 - r * 2.3), x0 = ins, x1 = W - ins;
    g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, 8); g.clip();
    R(g, base, x0, y, x1 - x0, 8);
    for (let sx = x0 - 12 + (r % 2) * 6; sx < x1; sx += 12) { R(g, light, sx + 1, y, 10, 1); R(g, dark, sx, y + 1, 1, 6); R(g, light, sx + 2, y + 2, 1, 3); }
    R(g, dark, x0, y + 6, x1 - x0, 2);
    g.restore();
    R(g, "#2a1c14", x0 - 2, y, 2, 8); R(g, "#2a1c14", x1, y, 2, 8);
  }
  R(g, "#2a1c14", 22, 4, W - 44, 7); R(g, dark, 24, 5, W - 48, 4); R(g, light, 24, 5, W - 48, 1);   // nóc
  R(g, "#2a1c14", 0, 98, W, 4); R(g, dark, 2, 96, W - 4, 3); R(g, "rgba(20,10,5,.3)", 8, 102, 160, 4); // mái hiên + bóng
  disc(g, "#2a1c14", 88, 50, 12, 12); disc(g, "#d8c08a", 88, 50, 10, 10); disc(g, "#2c4a66", 88, 50, 7, 7); // cửa sổ áp mái
  R(g, "#d8c08a", 87, 43, 2, 15); R(g, "#d8c08a", 81, 49, 15, 2); R(g, "#6f9fc0", 83, 45, 3, 3);
  g.drawImage(BASE, 199, 299, 22, 45, 130, 0, 22, 45);                         // ống khói
  return c;
}
// giếng đá mái ngói, vẽ bằng code (64 x 92)
const wellImg = (() => {
  const c = mk(64, 92), g = c.getContext("2d");
  disc(g, "rgba(20,30,10,.25)", 33, 86, 30, 6);
  disc(g, "#4f4b48", 32, 82, 27, 8); R(g, "#4f4b48", 5, 56, 54, 26);
  for (let r = 0; r < 4; r++) for (let x = 5 + (r % 2) * 7 - 7; x < 59; x += 14) { const sx = Math.max(5, x), ex = Math.min(59, x + 13); if (ex > sx) { R(g, "#8d8780", sx, 57 + r * 7, ex - sx, 6); R(g, "#a9a39c", sx, 57 + r * 7, ex - sx, 1); } }
  R(g, "rgba(0,0,0,.22)", 44, 56, 15, 28);
  disc(g, "#6f6a64", 32, 56, 28, 9); disc(g, "#b9b3aa", 32, 55, 27, 8); disc(g, "#3a3633", 32, 56, 21, 6); disc(g, "#2a5468", 32, 57, 19, 4); R(g, "#5f97b0", 24, 56, 8, 1);
  for (const px of [8, 51]) { R(g, "#3a2414", px - 1, 16, 7, 42); R(g, "#7a5230", px, 16, 5, 41); R(g, "#94683c", px, 16, 1, 41); }
  R(g, "#3a2414", 9, 26, 47, 6); R(g, "#8a5a30", 10, 27, 45, 4); R(g, "#d8c08a", 31, 31, 2, 12);
  R(g, "#3a2414", 26, 42, 12, 10); R(g, "#8a5a30", 27, 43, 10, 8); R(g, "#5f5a56", 27, 45, 10, 1); R(g, "#5f5a56", 27, 49, 10, 1);
  for (let r = 0; r < 9; r++) { const half = 9 + Math.round(r * 2.6), y = 1 + r * 2; R(g, "#2a1c14", 32 - half - 1, y, half * 2 + 2, 2); R(g, r % 2 ? "#a8452f" : "#c65a3e", 32 - half, y, half * 2, 2); }
  R(g, "#2a1c14", 4, 19, 56, 2); R(g, "#7f3020", 5, 18, 54, 1);
  return c;
})();

// ===== Bản đồ nông trại: 3 nhà xếp hình chữ U quanh ruộng, lối đất, ao, ô vật cản, mặt đất vẽ sẵn =====
const solid = new Uint8Array(MW * MH), path = new Uint8Array(MW * MH), taken = new Uint8Array(MW * MH);
const at = (x, y) => y * MW + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const box = (arr, x0, y0, w, h, v = 1) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inMap(x, y)) arr[at(x, y)] = v; };
// nhà: cột giữa (ô) và hàng ngay dưới chân nhà; khối 10 bên trái, 11 dời xa lên phía trên, 12 bên phải (dịch xuống NORTH = 20 nhường phía sau cho Khu Thể Thao & Hồ Bơi)
const HOME = [{ cx: 8, base: 18 + NORTH }, { cx: CX, base: 10 + NORTH }, { cx: MW - 8, base: 18 + NORTH }];
const FENCE_Y = MH - 3;                                                  // hàng rào dưới bên trái (bên phải để thoáng cho Vườn riêng)
const POND = { x0: 4, y0: 24 + NORTH, w: 7, h: 5 };
// Khôi phục đủ 6 thửa ruộng rau củ (3 hàng x 2 bên trục giữa) vì Thách đấu PvP đã mở tự do toàn bản đồ!
const PLOTS = [14, 19, CX + 5, CX + 10].flatMap((x, i) => [[x, 9 + NORTH, i + 8], [x, 15 + NORTH, i], [x, 22 + NORTH, i + 4]]).map(([x, y, k]) => ({ x, y, w: 4, h: 3, crop: [2, 0, 6, 4, 1, 5, 3, 2, 0, 6, 5, 4][k] }));
box(path, CX - 1, HOME[1].base, 3, MH - HOME[1].base);                   // lối giữa từ cổng lên nhà khối 11
box(path, HOME[0].cx - 1, 19 + NORTH, HOME[2].cx - HOME[0].cx + 3, 2);   // lối ngang nối nhà khối 10 và 12
box(path, CX - 3, 19 + NORTH, 7, 3);                                     // quảng trường nhỏ ngay ngã tư trung tâm
// 2 khu đất trung tâm rộng (12 x 6 ô) hai bên nhà Toán 11 nối thẳng lên 2 đại lộ Khu Thể Thao
box(path, 12, 8 + NORTH, 12, 6); box(path, 24, 11 + NORTH, 3, 2);        // khu đất trung tâm trái + lối nối trục giữa
box(path, 32, 8 + NORTH, 12, 6); box(path, 30, 11 + NORTH, 2, 2);        // khu đất trung tâm phải + lối nối trục giữa
box(path, CX + 2, 29 + NORTH, 4, 2);                                     // lối dẫn sang khu Vườn riêng ở góc dưới phải
for (const { cx, base } of HOME) box(path, cx - 2, base, 5, 2);          // sân trước cửa
const isPath = (x, y) => inMap(x, y) && path[at(x, y)];
const inPond = (x, y) => x >= POND.x0 && y >= POND.y0 && x < POND.x0 + POND.w && y < POND.y0 + POND.h;
box(solid, POND.x0, POND.y0, POND.w, POND.h); box(taken, POND.x0 - 1, POND.y0 - 1, POND.w + 2, POND.h + 2);
// đất cày rộng hơn luống một ô mỗi phía (mép ô LPC có viền cỏ), các luống cạnh nhau liền thành một thửa
const soil = new Uint8Array(MW * MH);
for (const p of PLOTS) { box(solid, p.x, p.y, p.w, p.h); box(soil, p.x - 1, p.y - 1, p.w + 2, p.h + 2); box(taken, p.x - 1, p.y - 2, p.w + 2, p.h + 3); }
for (const { cx, base } of HOME) { box(solid, cx - 2, base - 4, 5, 4); box(taken, cx - 3, base - 5, 7, 5); }
const statics = [];        // {y (chân), x, top, w, h, img}: đơn vị bản đồ, vẽ theo thứ tự y
const lights = [];         // {x, y, r, a, ph}: quầng sáng cộng thêm
/** Đặt ảnh LPC (điểm ảnh dày gấp D) sao cho điểm (fx, fy) trong ảnh nằm ở (x, y) trên bản đồ. */
function put({ img, fx, fy }, x, y) { statics.push({ y, x: x - fx / D, top: y - fy / D, w: img.width / D, h: img.height / D, img }); }
// đặt chân vật ở giữa đáy ô (tx, ty); block: ô đó thành vật cản
const putTile = (o, tx, ty, block = true) => { put(o, tx * T + 8, (ty + 1) * T - 1); if (block) solid[at(tx, ty)] = 1; taken[at(tx, ty)] = 1; };
const putTree = (tx, ty, o) => { if (!inMap(tx, ty) || taken[at(tx, ty)] || solid[at(tx, ty)]) return; putTile(o || (rnd() < 0.8 ? pick(TREES) : pick(BUSHES)), tx, ty); };
// Khu Thể Thao & Hồ Bơi mở rộng phía sau bản đồ (y = 0..20)
const KhuTheThao = initKhuTheThao({ T, A, D, MW, MH, NORTH, solid, path, taken, at, box, mk, R, disc, tone, put, putTile, lights, view: () => ({ camX, camY, vw, vh }) });
for (let i = 0; i < MW * MH; i++) if (path[i]) taken[i] = 1;

const ground = (() => {
  const c = mk(WW * D, WH * D), g = c.getContext("2d");
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const r = rnd(), flower = !taken[at(x, y)] && y > 3 && y < MH - 3 && x > 2 && x < MW - 3 && rnd() < 0.07;
    cell(g, TER, 21 + Math.floor(r * 3), flower ? 11 : 5, x * A, y * A);
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (isPath(x, y)) autotile(g, TER, 15, 0, isPath, x, y);
  const isSoil = (x, y) => inMap(x, y) && soil[at(x, y)];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (isSoil(x, y)) autotile(g, SOIL, 0, 0, isSoil, x, y);
  for (let y = POND.y0; y < POND.y0 + POND.h; y++) for (let x = POND.x0; x < POND.x0 + POND.w; x++) {
    const has = (a, b) => inPond(a, b);
    if (has(x, y - 1) && has(x, y + 1) && has(x - 1, y) && has(x + 1, y)) cell(g, TER, 7, 12, x * A, y * A); else autotile(g, TER, 6, 9, has, x, y);
  }
  g.drawImage(TER, 192, 960, 96, 62, (POND.x0 + 2) * A, (POND.y0 + 1.5) * A, 96, 62);   // lá sen
  KhuTheThao.paintGround(g);
  return c;
})();

// ===== Xếp vật lên bản đồ =====
KhuTheThao.placeProps();

const PAL = [["#3f8f86", "#6cc0b2", "#24605a"], ["#7b5ea7", "#a68ad0", "#4e3a70"], ["#c0503b", "#e8805f", "#84301f"]];
for (const [i, { cx, base }] of HOME.entries()) {
  put({ img: house(PAL[i]), fx: 88, fy: 159 }, cx * T + 8, base * T); statics[statics.length - 1].house = i;   // house: nhà có thể nâng được khi mở kỹ năng
  for (const wx of [-24, 24]) lights.push({ x: cx * T + 8 + wx, y: base * T - 18, r: 16, a: 0.3, ph: i + wx, house: i });
}
for (const p of PLOTS) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { put(CROP[p.crop], x * T + 8, (y + 1) * T - 1); statics[statics.length - 1].tile = at(x, y); }   // tile: máy cày cày tới thì cây biến mất
// đồ quanh nhà (dọn gọn, giữ rộng 2 đại lộ dẫn lên Khu Thể Thao & khu vườn góc dưới phải)
putTile(DECO.wood, 4, 17 + NORTH); putTile(DECO.barrels, 11, 17 + NORTH); putTile(DECO.bucket, 11, 18 + NORTH, false);
putTile(DECO.sacks, 25, 7 + NORTH); putTile(DECO.bale, 31, 7 + NORTH);
putTile(DECO.barrel, MW - 11, 17 + NORTH); putTile(DECO.bale, MW - 4, 17 + NORTH);
putTile({ img: wellImg, fx: 32, fy: 84 }, MW - 8, 24 + NORTH); solid[at(MW - 9, 24 + NORTH)] = solid[at(MW - 7, 24 + NORTH)] = 1;
for (const [x, y] of [[2, 12 + NORTH], [MW - 3, 12 + NORTH]]) putTile(TREES[2], x, y);
putTile(SMALLTREE, 12, 28 + NORTH);
for (const [x, y] of [[3, 25 + NORTH], [11, 27 + NORTH], [11, 24 + NORTH]]) putTile(DECO.cattail, x, y, false);
for (const [x, y, k] of [[13, 31 + NORTH, "mush"], [MW - 4, 21 + NORTH, "mush"]]) putTile(DECO[k], x, y, false);
// hàng rào dưới chỉ đặt bên trái cổng (bên phải để trống rộng cho khu Vườn cá nhân, không chắn tầm nhìn)
for (let x = 3; x <= CX - 3; x++) {
  const end = x === 3 ? 0 : x === CX - 3 ? 2 : 1;
  putTile({ img: cut(FENCE, end * A, 0, A, A), fx: 16, fy: 30 }, x, FENCE_Y);
}
for (const x of [CX - 2, CX + 2]) { putTile(DECO.torch, x, FENCE_Y); lights.push({ x: x * T + 8, y: (FENCE_Y + 1) * T - 26, r: 28, a: 0.45, ph: x }); }
// rừng viền thưa gọn quanh cả khu thể thao mới & làng cũ (bỏ cây chắn ở góc dưới phải)
for (let x = 0; x < MW; x += 3) putTree(x, 1);
for (let x = 2; x <= CX - 4; x += 3) putTree(x, MH - 1, pick(BUSHES));
for (let y = 4; y < MH - 2; y += 3) { putTree(y % 2, y); if (y < 23 + NORTH) putTree(MW - 1 - (y % 2), y); }
// ===== Cột điện gỗ & đường dây điện trên không =====
const POLE_H = 62;   // chiều cao từ gốc cột lên thanh ngang mắc dây điện (đơn vị bản đồ)
const poleImg = (() => {
  const c = mk(36, 148), g = c.getContext("2d");
  // bóng chân cột + đế bê tông xám
  disc(g, "rgba(20,30,10,.26)", 18, 144, 9, 3);
  R(g, "#5e6268", 13, 134, 10, 11); R(g, "#8c929c", 14, 134, 4, 10); R(g, "#3d4046", 21, 134, 2, 11);
  // thân cột gỗ cao
  R(g, "#3e2614", 14, 10, 8, 126); R(g, "#6e4728", 15, 10, 6, 125); R(g, "#8f613b", 15, 10, 2, 125); R(g, "#4f311a", 19, 10, 2, 125);
  R(g, "#4f311a", 14, 8, 8, 3);
  // 2 thanh xà ngang + thanh chéo sắt + sứ cách điện trắng
  for (const y of [20, 32]) {
    R(g, "#3e2614", 3, y, 30, 5); R(g, "#7a4f2d", 4, y + 1, 28, 3); R(g, "#9c6d45", 4, y + 1, 28, 1);
    for (const ix of [5, 10, 24, 29]) { R(g, "#2a3442", ix, y - 4, 3, 4); R(g, "#e8f4fc", ix, y - 4, 2, 3); R(g, "#9bd0eb", ix + 2, y - 3, 1, 2); }
  }
  R(g, "#4c525c", 9, 25, 2, 8); R(g, "#4c525c", 25, 25, 2, 8);   // thanh giằng kim loại
  return c;
})();
const POLES = [
  { tx: 12, ty: 21 + NORTH }, { tx: 25, ty: 21 + NORTH }, { tx: 31, ty: 21 + NORTH }, { tx: 44, ty: 21 + NORTH },
  { tx: 25, ty: 13 + NORTH }, { tx: 31, ty: 13 + NORTH },
  { tx: 25, ty: 30 + NORTH }, { tx: 31, ty: 30 + NORTH },   // hai trụ phía nam, hai bên con đường xuống cổng
].map(p => ({ ...p, x: p.tx * T + 8, y: (p.ty + 1) * T - 2 }));
for (const p of POLES) { put({ img: poleImg, fx: 18, fy: 145 }, p.x, p.y); solid[at(p.tx, p.ty)] = 1; taken[at(p.tx, p.ty)] = 1; }
const WIRES = [
  { a: 0, b: 1, sag: 9 }, { a: 1, b: 2, sag: 7 }, { a: 2, b: 3, sag: 9 },   // đường dây dọc trục ngang giữa làng
  { a: 1, b: 4, sag: 4 }, { a: 2, b: 5, sag: 4 }, { a: 4, b: 5, sag: 7 },   // nhánh bắc qua ngã tư & trước nhà Toán 11
  { a: 1, b: 6, sag: 5 }, { a: 2, b: 7, sag: 5 }, { a: 6, b: 7, sag: 7 },   // nhánh nam xuống hai trụ mới
];
function drawPowerLines(g) {
  g.save();
  for (const w of WIRES) {
    const a = POLES[w.a], b = POLES[w.b];
    const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    // 2 sợi dây điện song song võng nhẹ qua 2 sứ cách điện trên xà cột
    for (const off of horiz ? [-3, 3] : [-5, 5]) {
      const x0 = a.x + (horiz ? 0 : off) - camX, y0 = a.y - POLE_H + (horiz ? off : 0) - camY;
      const x1 = b.x + (horiz ? 0 : off) - camX, y1 = b.y - POLE_H + (horiz ? off : 0) - camY;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + w.sag * 2;
      g.strokeStyle = "rgba(18,22,30,.85)"; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
      g.strokeStyle = "rgba(140,165,195,.25)"; g.lineWidth = 0.5;
      g.beginPath(); g.moveTo(x0, y0 - 0.4); g.quadraticCurveTo(mx, my - 0.4, x1, y1 - 0.4); g.stroke();
    }
  }
  g.restore();
}

box(solid, 0, 0, 2, MH); box(solid, MW - 2, 0, 2, 24 + NORTH); box(solid, MW - 1, 24 + NORTH, 1, MH - 24 - NORTH); box(solid, 0, 0, MW, 2);   // không đi lọt ra ngoài bản đồ
statics.sort((a, b) => a.y - b.y);

// NPC đứng trước cửa mỗi nhà
const NPCS = HOME.map(({ cx, base }, i) => ({ grade: 10 + i, name: "Toán " + (10 + i), x: cx * T + 8, y: (base + 1.7) * T, kind: "n" + (10 + i), col: ["#2f9e8f", "#7b5ea7", "#c0392b"][i] }));
// 3 bảng vinh danh Top BXH đặt ngay cạnh mỗi NPC Toán 10, 11, 12; đứng gần bấm F để xem Top 5 BXH theo ngày (lobby.js openBoard)
const BOARDS = HOME.map(({ cx, base }, i) => ({
  board: true,
  grade: 10 + i,
  name: "Top BXH Toán " + (10 + i),
  short: "🏆 BXH " + (10 + i),
  x: cx * T + 8 + 30,
  y: (base + 1.15) * T,
}));
const BOARD_IMG = sprite(32, 40, g => {
  const W1 = "#B98B53", W2 = "#D9B07A", W3 = "#8A5A2B", W4 = "#5E3B1B", GD = "#F2C94C", GL = "#FFF0A8", GK = "#C98A1C";
  R(g, W3, 4, 22, 4, 18); R(g, W1, 4, 22, 2, 18); R(g, W3, 24, 22, 4, 18); R(g, W1, 24, 22, 2, 18);           // hai cột
  R(g, W4, 1, 6, 30, 20); R(g, W1, 2, 7, 28, 18); R(g, W2, 2, 7, 28, 1); R(g, W3, 2, 24, 28, 1);              // mặt bảng
  for (const y of [12, 18]) { R(g, W3, 2, y, 28, 1); R(g, W2, 2, y + 1, 28, 1); }                                // khe ván
  R(g, "#A5452E", 0, 2, 32, 5); R(g, "#C9573A", 0, 2, 32, 1); R(g, "#7A2F20", 0, 6, 32, 1);                      // mái ngói
  for (const x of [5, 11, 17, 23, 29]) R(g, "#7A2F20", x, 3, 1, 3);
  R(g, GD, 15, 9, 2, 3); R(g, GD, 11, 12, 10, 2); R(g, GD, 12, 14, 8, 2); R(g, GD, 13, 16, 6, 2); R(g, GD, 12, 18, 3, 2); R(g, GD, 17, 18, 3, 2);   // ngôi sao
  R(g, GL, 15, 10, 1, 2); R(g, GL, 12, 12, 3, 1); R(g, GK, 13, 17, 6, 1); R(g, GK, 12, 19, 3, 1); R(g, GK, 17, 19, 3, 1);
  R(g, W4, 5, 21, 6, 1); R(g, W4, 21, 21, 6, 1);
});
const P = { x: CX * T + 8, y: (29 + NORTH) * T, dir: 1, step: 0, vx: 0, vy: 0, run: 0 };
const keys = new Set();
let near = null;
// ===== Nhảy (K / Space) & Lướt Shunpo (L) trên PC =====
const JUMP_MS = 550, JUMP_H = {};
let jumpAt = -1e9;
const jumpLift = (at0, kind, t) => { const u = (t - at0) / JUMP_MS; return u > 0 && u < 1 ? (JUMP_H[kind] || 11) * 4 * u * (1 - u) : 0; };
const DASH_MS = 160, DASH_CD = 950, DASH_DIST = 66;
let dashSt = null, lastDashAt = -1e9;
const dashTrail = [];
const charFrame = (kind, step) => Motion.strideFrame(kind, step);
// phím I / nút E: tương tác (nhà / vườn / xe / câu cá)
function pressE() {
  if (Lobby.busy() || Combat.isCountdown()) return;
  if (XeDau.active()) { XeDau.pressE(); return; }
  if (!Trung.active() && XeDau.near() && XeDau.pressE()) return;
  if (!Trung.active() && Nha.near() && Nha.press()) return;
  if (Vuon.near()) { Vuon.press(); return; }
  Trung.press();
}
function pressQ() {
  if (Lobby.busy() || Combat.isCountdown()) return;
  if (XeDau.active()) { if (XeDau.isDriving()) XeDau.pressFly(); }
}
function pressR() {
  if (Lobby.busy() || Combat.isCountdown()) return;
  if (XeDau.active()) { XeDau.pressRev(); }
}
function pressC() {}
function jump() {
  const t = performance.now();
  if (Lobby.busy() || Combat.isCountdown()) return;
  if (XeDau.active()) { if (XeDau.isDriving()) XeDau.pressFly(); return; }
  if (Trung.active() || t - jumpAt < JUMP_MS) return;
  jumpAt = t; Online.jump();
}
function dash() {
  const t = performance.now();
  if (t - lastDashAt < DASH_CD || (dashSt && t < dashSt.end)) return;
  if (Lobby.busy() || Combat.isCountdown() || Combat.isStunned() || Trung.active() || XeDau.active()) return;
  const inp = readInput();
  let dx = 0, dy = 0;
  if (inp.moving) {
    const len = Math.hypot(inp.vx, inp.vy) || 1;
    dx = inp.vx / len; dy = inp.vy / len;
    P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 2 : 3) : (dy > 0 ? 0 : 1);
  } else {
    dx = P.dir === 2 ? 1 : P.dir === 3 ? -1 : 0;
    dy = P.dir === 0 ? 1 : P.dir === 1 ? -1 : 0;
  }
  lastDashAt = t;
  dashSt = { start: t, end: t + DASH_MS, dx, dy, speed: DASH_DIST / (DASH_MS / 1000) };
  for (let i = 0; i < 6; i++) {
    dashTrail.push({
      kind: i < 3 ? "dust" : "line",
      x: P.x - dx * (3 + i * 4) + (Math.random() - 0.5) * 6,
      y: P.y - 2 - dy * 2 - (i < 3 ? 0 : 4 + (i % 3) * 5),
      vx: -dx * (14 + Math.random() * 14), vy: -4 - Math.random() * 6,
      dx: dx || (P.dir === 3 ? -1 : 1),
      r: 2.2 + Math.random() * 2.2,
      start: t + i * 18, life: 240 + Math.random() * 90,
    });
  }
}
const Shop = initShop({ SHEET, bare, flip, mk, R, disc, outline, O, Lobby, Online, kindOf: av => AVATAR[av] || "nane", garden: { own: () => Vuon.ownRow(), set: r => Vuon.setOwn(r) } });
const Motion = initMotion({ D, O, clamp, view: () => ({ camX, camY, vw, vh }), JUMP_MS });
window.Shop = Shop;   // nút Cửa hàng ở thanh trên cùng (lobby.js) gọi Shop.open()
const Vuon = initVuon({ T, A, D, O, P, NORTH, CROP, TER, SOIL, autotile, mk, R, disc, clamp, Lobby, tag, place, Shop, view: () => ({ camX, camY, vw, vh }) });
const Nha = initNha({ T, A, D, MH, P, BASE, mk, R, disc, Lobby, tag, place, view: () => ({ camX, camY, vw, vh }) });
const HoBoi = initHoBoi({ T, D, P, Lobby, Online, clamp, view: () => ({ camX, camY, vw, vh }), PW: KhuTheThao.PW });
const Trung = initTrung({
  T, MW, MH, A, D, O, WW, WH, WALK, RUN, P, NPCS, HOME, PLOTS, solid, at, inPond, SHEET, LOOK, human, sprite, flip, R, disc, tone, mk, clamp, Lobby, Online, INK, outline,
  pressE: () => pressE(), eAvail: () => Vuon.available(),
  worldENear: () => !!Vuon.near() || Nha.near(),
  eNear: () => XeDau.near() || !!Vuon.near() || Nha.near(),
  extraBlock: (x, y) => Nha.blocks(x, y) || XeDau.parkedBlocks(x, y) || HoBoi.blocksVeh(x, y),
  kindOf: av => AVATAR[av] || "nane", input: () => readInput(), free: (x, y) => free(x, y), drawChar: (...a) => drawChar(...a), view: () => ({ camX, camY, vw, vh }),
});
const XeDau = initXeDau({
  T, MW, MH, D, O, WW, WH, WALK, RUN, P, SHEET, sprite, flip, R, disc, tone, mk, clamp, Lobby, Online,
  kindOf: av => AVATAR[av] || "nane", input: () => readInput(), free: (x, y) => free(x, y), view: () => ({ camX, camY, vw, vh }),
  busyAction: () => Trung.active(),
});
initKyNang({ Lobby });   // ô kỹ năng trong thanh tài khoản (ẩn nếu nhân vật chưa có bộ kỹ năng riêng)

// ===== Màn hình, quầng sáng, đom đóm =====
const cv = $("game"), ctx = cv.getContext("2d");
let S = 3, vw = 0, vh = 0, shade = null, camX = 0, camY = 0;
let lastW = 0, lastH = 0, lastDpr = 0;
function viewportSize() {
  const de = document.documentElement;
  const cw = de?.clientWidth || 0, ch = de?.clientHeight || 0;
  const vv = window.visualViewport;
  const zoomed = !!(vv && vv.scale > 1.02);
  const w = zoomed ? Math.max(cw, innerWidth) : (cw || innerWidth);
  const h = zoomed ? Math.max(ch, innerHeight) : (ch || innerHeight);
  return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
}
function resize(force = false) {
  // giữ mức phóng to sắc nét (2x-3x) theo layout viewport thực (tránh co nhỏ kẹt góc trái trên iOS Safari khi pinch/double-tap zoom)
  const [W, H] = viewportSize();
  S = Math.max(2, Math.min(3, Math.round(W / 640)));
  vw = Math.ceil(W / S); vh = Math.ceil(H / S);
  const rawDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const area = (vw * S) * (vh * S);
  const dpr = area * rawDpr * rawDpr > 2400000 ? Math.max(1, Math.min(rawDpr, 1.5)) : rawDpr;
  if (!force && W === lastW && H === lastH && dpr === lastDpr) return;
  lastW = W; lastH = H; lastDpr = dpr;
  const R = S * dpr;
  cv.width = Math.round(vw * R); cv.height = Math.round(vh * R);
  cv.style.cssText = `position:fixed;left:0;top:0;width:${vw * S}px;height:${vh * S}px;min-width:100%;min-height:100%;touch-action:none`;
  ctx.setTransform(R, 0, 0, R, 0, 0); ctx.imageSmoothingEnabled = false;   // giữ sắc nét pixel art
  // lớp tối mép nhẹ (vignette) dùng alpha source-over thay vì multiply toàn màn hình: ấm mắt y hệt nhưng nhẹ GPU gấp nhiều lần!
  shade = mk(vw, vh);
  const g = shade.getContext("2d"), gr = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.28, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.64);
  gr.addColorStop(0, "rgba(255,244,214,0.04)");
  gr.addColorStop(0.55, "rgba(38,26,16,0.03)");
  gr.addColorStop(1, "rgba(36,24,18,0.22)");
  g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
}
addEventListener("resize", () => resize());
addEventListener("orientationchange", () => { resize(true); setTimeout(() => resize(true), 150); setTimeout(() => resize(true), 420); });
addEventListener("pageshow", () => resize(true));
window.visualViewport?.addEventListener("resize", () => {
  if ((window.visualViewport.scale || 1) <= 1.03) {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    resize();
  }
});
window.visualViewport?.addEventListener("scroll", () => {
  if ((window.visualViewport.scale || 1) <= 1.03 && (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
});
resize(true);
const Combat = initCombat({
  T, D, WW, WH, P, Lobby, Online, Shop,
  view: () => ({ camX, camY, vw, vh, S }),
});
Combat.setHooks({
  isMonster: () => false,
  isWar: () => false,
  isAction: () => false,
  hasMugenForm: () => false,
  isGuarding: () => false,
  isChargingKi: () => false,
  busyNonCombat: () => Trung.active() || XeDau.active(),
  exitModes: () => {
    if (Trung.active()) Trung.press();
    if (XeDau.active()) XeDau.pressE();
  },
  onBasicAttack: () => {},
});
const glow = (() => { const c = mk(64, 64), g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,214,120,.9)"); r.addColorStop(0.4, "rgba(255,170,70,.35)"); r.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();
const elecGlow = (() => { const c = mk(64, 64), g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(180,248,255,.85)"); r.addColorStop(0.45, "rgba(40,210,255,.36)"); r.addColorStop(1, "rgba(30,140,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();
const SHADOW = (() => { const c = mk(12, 4), g = c.getContext("2d"); R(g, "rgba(30,20,10,.3)", 2, 0, 8, 4); R(g, "rgba(30,20,10,.3)", 0, 1, 12, 2); return c; })();
const flies = Array.from({ length: 14 }, () => ({ x: (3 + rnd() * (MW - 6)) * T, y: (6 + rnd() * (MH - 9)) * T, ph: rnd() * 6.28 }));
const sparkles = Array.from({ length: 16 }, () => ({ x: (POND.x0 + 0.8 + rnd() * (POND.w - 1.6)) * T, y: (POND.y0 + 0.8 + rnd() * (POND.h - 1.6)) * T, ph: rnd() * 6.28 }));

// nhãn tên + dấu ! / ✓ là HTML nằm trên canvas, chữ luôn nét (CSS .npc-tag)
function tag(text, bg) {
  const el = document.createElement("div");
  el.className = "npc-tag"; el.hidden = true;
  el.innerHTML = `<u class="say" hidden></u><i hidden></i><b style="background:${bg}"></b>`;
  el.querySelector("b").textContent = text;
  document.body.append(el);
  return { el, i: el.querySelector("i"), b: el.querySelector("b"), u: el.querySelector("u"), last: "", pos: "" };
}
const setSay = (t, s) => { if (t.u.textContent !== s) { t.u.textContent = s; t.u.hidden = !s; } };   // bóng chữ chat trên đầu
// tên người chơi hai dòng: họ tên, rồi Lv.N
const setName = (t, name, lv, st = 0) => { const k = name + "|" + lv + "|" + st; if (t.nk === k) return; t.nk = k; t.b.textContent = name; const s = document.createElement("span"); s.className = "lv"; s.textContent = "Lv." + lv + (st > 0 ? " 🔥" + st : ""); t.b.append(s); };
const tags = NPCS.map(n => tag(n.name, n.col)), boardTags = BOARDS.map(b => tag(b.short, "linear-gradient(135deg,#92400e,#d97706)")), meTag = tag("", "rgba(29,35,48,.78)");
const friendTags = new Map();   // uid -> nhãn tên của bạn đang online
function place(t, x, y, show) {
  t.el.hidden = !show;
  if (!show) return;
  const p = `translate(${Math.round((x - camX) * S)}px,${Math.round((y - camY) * S)}px) translate(-50%,-100%)`;
  if (p !== t.pos) t.el.style.transform = t.pos = p;
}

// ===== Vẽ =====
const capeLift = (worn, t) => (Shop.isFlying(worn) ? 4.5 + Math.sin(t / 280) * 1.8 : 0);
function drawLightningFx(x, y, lift, t) {
  const sx = Math.round(x) - camX, sy = Math.round(y) - camY, pulse = 0.6 + 0.4 * Math.sin(t / 150);
  // vòng năng lượng lơ lửng phát sáng trên mặt đất dưới chân nhân vật đang bay
  ctx.save();
  ctx.strokeStyle = `rgba(56,232,255,${(0.55 + 0.3 * pulse).toFixed(2)})`;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(sx, sy - 1, 7.5 + pulse * 1.2, 2.6 + pulse * 0.4, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = `rgba(180,248,255,${(0.25 + 0.18 * pulse).toFixed(2)})`;
  ctx.beginPath(); ctx.ellipse(sx, sy - 1, 5.2, 1.7, 0, 0, 7); ctx.fill();
  // tia sét pixel chớp giật theo từng nhịp 85ms quanh áo choàng & đôi cánh
  const step = Math.floor(t / 85);
  const hash = n => { const v = Math.sin(n * 127.1 + step * 311.7) * 43758.5453; return v - Math.floor(v); };
  const drawBolt = (bx, by, len, dirX, seed) => {
    const pts = [[bx, by]];
    let cx = bx, cy = by;
    for (let i = 1; i <= 4; i++) {
      cx += dirX * (1.2 + hash(seed + i * 3) * 2.2) + (hash(seed + i * 7) - 0.5) * 4.5;
      cy += len / 4 + (hash(seed + i * 11) - 0.5) * 1.4;
      pts.push([cx, cy]);
    }
    ctx.lineCap = "square";
    ctx.strokeStyle = "rgba(56,232,255,.88)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.6;
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  };
  const topY = sy - lift - 20;
  drawBolt(sx - 8 + (hash(1) - 0.5) * 3, topY + hash(2) * 5, 13, -0.4, 10);
  drawBolt(sx + 8 + (hash(3) - 0.5) * 3, topY + hash(4) * 5, 13, 0.4, 30);
  if (hash(5) > 0.32) drawBolt(sx + (hash(6) - 0.5) * 12, sy - lift - 6, 7, (hash(7) - 0.5) * 0.8, 50);
  // các hạt tia lửa điện bay lên quanh người
  for (let i = 0; i < 5; i++) {
    const ph = ((t / 650 + i * 0.21) % 1), ang = t / 420 + i * 1.26;
    const fx = sx + Math.cos(ang) * (8 + (i % 2) * 3), fy = sy - lift - ph * 22;
    ctx.fillStyle = i % 2 ? "#ffffff" : "#5cf0ff";
    ctx.fillRect(Math.round(fx * D) / D, Math.round(fy * D) / D, 1, 1);
  }
  ctx.restore();
}
function drawChar(kind, x, y, dir, frame, lift = 0, worn = null, t = 0, animId = null) {   // worn: đồ đang đeo {hat, glasses, cape, armor, weapon}
  const fly = Shop.isFlying(worn);
  const im = Shop.look(kind, dir, frame, worn);
  Motion.drawAnimated(ctx, im, x, y, lift, animId, fly);
  if (worn?.cape === "ao-loithan") drawLightningFx(x, y, lift, t);
  if (worn) Shop.drawEffects?.(ctx, x, y, lift, worn, t, camX, camY);
}
function draw(t) {
  const g = ctx;
  const px = v => Math.round(v * D) / D;   // camera bám theo điểm ảnh của canvas
  camX = WW <= vw ? px((WW - vw) / 2) : clamp(px(P.x - vw / 2), 0, WW - vw);
  camY = WH <= vh ? px((WH - vh) / 2) : clamp(px(P.y - 12 - vh / 2), 0, WH - vh);
  g.fillStyle = "#2f5e2a"; g.fillRect(0, 0, vw, vh);
  const sh = Trung.shake(t), cbs = Combat.shake(t); camX += sh.x + cbs.x; camY += sh.y + cbs.y;   // rung màn hình
  // Cắt vẽ đúng vùng bản đồ nhìn thấy trong khung camera (tiết kiệm băng thông GPU đáng kể thay vì vẽ toàn bộ 896x896 mỗi frame)
  const gx0 = Math.max(0, Math.floor(camX)), gy0 = Math.max(0, Math.floor(camY));
  const gx1 = Math.min(WW, Math.ceil(camX + vw)), gy1 = Math.min(WH, Math.ceil(camY + vh));
  const gw = gx1 - gx0, gh = gy1 - gy0;
  if (gw > 0 && gh > 0) {
    g.drawImage(ground, gx0 * D, gy0 * D, gw * D, gh * D, gx0 - camX, gy0 - camY, gw, gh);
    KhuTheThao.drawWater(g, t);                              // mặt nước Hồ Bơi lấp lánh, phao bơi & bóng bãi biển dập dềnh!
    if (Trung.hasFur()) g.drawImage(Trung.fur, gx0 * D, gy0 * D, gw * D, gh * D, gx0 - camX, gy0 - camY, gw, gh); // chỉ vẽ lớp đất cày khi có luống đã cày
  } else {
    KhuTheThao.drawWater(g, t);
    HoBoi.drawWaterFx(g, t);
  }
  Vuon.drawGround(g);                                        // đất vườn riêng / vườn trưng bày
  Combat.drawGround(g, t);                                   // vòng mục tiêu nhấp đúp & dấu hiệu đấu toàn bản đồ!
  for (const s of sparkles) { const a = Math.sin(t / 600 + s.ph); if (a > 0.55) { g.fillStyle = "#e8f8ff"; g.fillRect(Math.round(s.x) - camX, Math.round(s.y) - camY, 2, 0.5); } }

  const me = AVATAR[Lobby.me?.avatar] || "nane", frame = charFrame(me, P.step);
  const dyn = NPCS.map((n, idx) => ({ y: n.y, draw: () => {
    if (n === near) { g.strokeStyle = "rgba(255,240,150,.95)"; g.lineWidth = 1; g.beginPath(); g.ellipse(n.x - camX, n.y - camY - 1, 11, 4, 0, 0, 7); g.stroke(); }
    drawChar(n.kind, n.x, n.y, 0, 0, 0, null, t, "npc_" + idx);
  } }));
  for (const b of BOARDS) dyn.push({ y: b.y, draw: () => {
    if (near === b) { g.strokeStyle = "rgba(255,240,150,.95)"; g.lineWidth = 1; g.beginPath(); g.ellipse(b.x - camX, b.y - camY - 1, 15, 4, 0, 0, 7); g.stroke(); }
    g.drawImage(SHADOW, Math.round(b.x) - camX - 6, Math.round(b.y) - camY - 3);
    g.drawImage(BOARD_IMG, Math.round(b.x * D) / D - camX - BOARD_IMG.width / 2 / D, Math.round(b.y * D) / D - camY - (BOARD_IMG.height - O) / D, BOARD_IMG.width / D, BOARD_IMG.height / D);
  } });
  const meCapeLift = capeLift(Lobby.wallet.worn, t);
  const meSurfBusy = XeDau.active() || Trung.active();
  const meSurfLift = HoBoi.boardLift(P.x, P.y, "__me__", t, meSurfBusy);
  const meLift = meCapeLift + meSurfLift + jumpLift(jumpAt, me, t);
  if (!XeDau.hideGroundSelf()) dyn.push({ y: P.y, draw: () => { HoBoi.drawBoardUnder(g, Lobby.me?.avatar, P.x, P.y, P.dir, P.vx, P.vy, P.run, "__me__", t, meSurfBusy); const sf = meSurfLift ? 0 : frame; return XeDau.drawSelf(g, t) || Trung.drawSelf(g, t) || drawChar(me, P.x, P.y, P.dir, sf, meLift, Lobby.wallet.worn, t, "__me__"); } });
  // Viewport culling: chỉ dựng & vẽ người chơi online đang nằm trong khung nhìn camera
  const visFriends = [];
  for (const [uid, o] of Online.others) {
    if (!o.has || !o.name) continue;
    const inView = o.rx > camX - 96 && o.rx < camX + vw + 96 && o.ry > camY - 64 && o.ry < camY + vh + 150;
    if (!inView) continue;
    visFriends.push([uid, o]);
    if (XeDau.hideGroundFriend(o)) continue;
    const kind = AVATAR[o.av] || "nane";
    const fCapeLift = capeLift(o.ac, t);
    const fSurfBusy = !!o.ex?.m;
    const fSurfLift = HoBoi.boardLift(o.rx, o.ry, uid, t, fSurfBusy);
    const fLift = fCapeLift + fSurfLift + jumpLift(o.jumpAt ?? -1e9, kind, t);
    dyn.push({ y: o.ry, draw: () => { HoBoi.drawBoardUnder(g, o.av, o.rx, o.ry, o.dir, o.vx, o.vy, o.run, uid, t, fSurfBusy); const fsf = fSurfLift ? 0 : charFrame(kind, o.step); return XeDau.drawFriend(g, uid, o, t) || Trung.drawFriend(g, o, t) || drawChar(kind, o.rx, o.ry, o.dir, fsf, fLift, o.ac, t, uid); } });
  }
  dyn.push(...Trung.dynExtra(g, t), ...XeDau.dynExtra(g, t), ...Vuon.dyn(g), ...Nha.dyn(g));   // xe đỗ, Xe Dâu đang đỗ, cây hoa trong vườn, nhà riêng
  dyn.sort((a, b) => a.y - b.y);
  let di = 0;
  for (const o of statics) {
    while (di < dyn.length && dyn[di].y <= o.y) dyn[di++].draw();
    const up = o.house === undefined ? 0 : Trung.lift(o.house);   // nhà đang được nâng lên
    if (o.x > camX + vw || o.x + o.w < camX || o.top - up > camY + vh || o.top + o.h - up < camY || Trung.skip(o)) continue;
    g.drawImage(o.img, o.x - camX, o.top - up - camY, o.w, o.h);
  }
  while (di < dyn.length) dyn[di++].draw();
  KhuTheThao.drawFountain(g, t); // tia nước phun cong & giọt sáng trên đỉnh Đài Phun Nước công viên
  HoBoi.drawOverlay(g, t);       // giọt nước bắn tung tóe trên mặt hồ bơi
  Trung.drawFx(g);          // bụi, khói xe
  Motion.drawDust(g);       // bụi đất bước chạy / phanh / tiếp đất nhảy của nhân vật tự thiết kế
  if (dashTrail.length) {
    const dtNow = performance.now();
    g.save();
    for (let i = dashTrail.length - 1; i >= 0; i--) {
      const tr = dashTrail[i];
      if (dtNow < tr.start) continue;
      const u = (dtNow - tr.start) / tr.life;
      if (u >= 1) { dashTrail.splice(i, 1); continue; }
      const px = tr.x + tr.vx * (u * 0.25) - camX, py = tr.y + tr.vy * (u * 0.25) - camY;
      g.globalAlpha = (1 - u) * 0.78;
      if (tr.kind === "dust") {
        g.fillStyle = "rgba(218,198,158,0.88)";
        g.beginPath(); g.arc(px, py, tr.r * (1 + u * 0.5), 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = i % 2 ? "#0f172a" : "#64748b";
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(px - tr.dx * 10, py); g.lineTo(px + tr.dx * 8, py); g.stroke();
      }
    }
    g.restore();
  }
  XeDau.drawGroundFx(g);    // khói hồng, trái tim, hoa cúc dưới mặt đất
  drawPowerLines(g);        // dây điện giăng ngang qua các cột điện trên không
  XeDau.drawOverlay(g, t);  // Xe Dâu Tây bay lượn điệu đà trên không trung (cả tài xế lẫn ghế phụ) + ruy-băng cầu vồng!
  Combat.drawOverlay(g, t); // vệt chém kiếm, thanh HP/Ki mini trên đầu đấu thủ & số sát thương/Chí mạng/Né bay nổi!

  // ánh sáng: phủ lớp tối mép vignette nhẹ (source-over nhanh hơn multiply 4-6 lần), rồi cộng quầng đèn / cửa sổ, đom đóm và hào quang Lôi Thần
  g.drawImage(shade, 0, 0);
  g.globalCompositeOperation = "lighter";
  const drawLight = l => {
    const ly = l.y - (l.house === undefined ? 0 : Trung.lift(l.house));
    if (l.x + l.r < camX || l.x - l.r > camX + vw || ly + l.r < camY || ly - l.r > camY + vh) return;
    g.globalAlpha = l.a * (0.88 + 0.12 * Math.sin(t / 260 + l.ph * 2)); g.drawImage(glow, l.x - l.r - camX, ly - l.r - camY, l.r * 2, l.r * 2);
  };
  for (const l of lights) drawLight(l);
  for (const l of Nha.lights()) drawLight(l);
  const meK = Shop.isFlying(Lobby.wallet.worn) ? 1 : 0;
  if (Lobby.me && meK > 0) {
    const r = (24 + Math.sin(t / 130) * 3) * (0.5 + 0.5 * meK);
    g.globalAlpha = (0.42 + 0.16 * Math.sin(t / 95)) * meK;
    g.drawImage(elecGlow, P.x - r - camX, P.y - meLift - 12 - r - camY, r * 2, r * 2);
  }
  for (const [, o] of visFriends) {
    const fk = Shop.isFlying(o.ac) ? 1 : 0;
    if (fk <= 0) continue;
    const r = (24 + Math.sin(t / 130) * 3) * (0.5 + 0.5 * fk), fl = capeLift(o.ac, t);
    g.globalAlpha = (0.42 + 0.16 * Math.sin(t / 95)) * fk;
    g.drawImage(elecGlow, o.rx - r - camX, o.ry - fl - 12 - r - camY, r * 2, r * 2);
  }
  for (const f of flies) {
    const x = f.x + Math.sin(t / 900 + f.ph) * 8 - camX, y = f.y + Math.cos(t / 1100 + f.ph * 1.3) * 5 - camY;
    if (x < -8 || y < -8 || x > vw + 8 || y > vh + 8) continue;
    g.globalAlpha = 0.5 * Math.max(0, Math.sin(t / 500 + f.ph * 3)); g.drawImage(glow, x - 5, y - 5, 10, 10);
    g.fillStyle = "#fff6b0"; g.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";

  // nhãn HTML
  NPCS.forEach((n, i) => {
    const tg = tags[i], on = n.x > camX - 20 && n.x < camX + vw + 20 && n.y > camY && n.y < camY + vh + 30;
    place(tg, n.x, n.y - 27, on);
    const mark = Lobby.mark(n.grade) ?? "";
    if (mark !== tg.last) { tg.last = mark; tg.i.hidden = !mark; tg.i.className = mark; tg.i.textContent = mark === "todo" ? "!" : "✓"; }
  });
  BOARDS.forEach((b, i) => {
    const on = b.x > camX - 24 && b.x < camX + vw + 24 && b.y > camY && b.y < camY + vh + 34;
    place(boardTags[i], b.x, b.y - 29, on);
  });
  const tallUp = k => { const h = SHEET[k]?.[0]?.[0]?.height || 50; return h > 52 ? Math.round((h - 50) / D) : 0; };
  if (Lobby.me) { const dauUp = XeDau.tagUp(undefined, t); setName(meTag, Lobby.me.full_name, Lobby.progress.level, Lobby.stats.streak); setSay(meTag, Online.mine.say); place(meTag, P.x + XeDau.tagOffsetX(), P.y - 27 - dauUp - (dauUp ? 0 : tallUp(me) + Trung.tagUp() + Shop.tagUp(Lobby.wallet.worn) + meCapeLift + jumpLift(jumpAt, me, t)), true); } else meTag.el.hidden = true;
  const live = new Set();
  for (const [u, o] of Online.others) {
    if (!o.has || !o.name) continue;
    live.add(u);
    const inTagView = o.rx > camX - 90 && o.rx < camX + vw + 90 && o.ry > camY - 20 && o.ry < camY + vh + 180;
    let tg = friendTags.get(u);
    if (!inTagView) {
      if (tg && !tg.el.hidden) tg.el.hidden = true;
      continue;
    }
    if (!tg) friendTags.set(u, (tg = tag(o.name, "rgba(29,35,48,.78)")));
    setName(tg, o.name, o.lv ?? 1, o.st ?? 0, Combat.isFriend(u));
    setSay(tg, o.say);
    const fk = AVATAR[o.av] || "nane", dauUp = XeDau.tagUp(o, t);
    place(tg, o.rx + XeDau.tagOffsetX(o), o.ry - 27 - dauUp - (dauUp ? 0 : tallUp(fk) + Trung.tagUp(o) + Shop.tagUp(o.ac) + capeLift(o.ac, t) + jumpLift(o.jumpAt ?? -1e9, fk, t)), true);
  }
  for (const [u, tg] of friendTags) if (!live.has(u)) { tg.el.remove(); friendTags.delete(u); }
  Vuon.drawLabels();
  Nha.drawLabels();
}

// ===== Di chuyển =====
const blocked = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= MW || ty >= MH || solid[at(tx, ty)] || Nha.blocks(x, y); };
const free = (x, y) => !(Combat?.arenaBlocksOutsider(x, y) || blocked(x - 4, y - 2) || blocked(x + 4, y - 2) || blocked(x - 4, y) || blocked(x + 4, y) || BOARDS.some(b => Math.abs(b.x - x) < 11 && Math.abs(b.y - y) < 4) || NPCS.some(n => Math.hypot(n.x - x, (n.y - y) * 1.4) < 9) || Trung.parkedBlocks(x, y) || XeDau.parkedBlocks(x, y));
// phím / cần điều khiển -> hướng đi (vx, vy dài tối đa 1), moving: đang đẩy đủ mạnh, run: giữ Shift
// Hỗ trợ SOCD (Last-Input-Priority): khi đảo hướng nhanh A↔D hoặc W↔S mà 2 phím chồng nhau vài chục ms, ưu tiên phím nhấn sau cùng thay vì 1-1=0 gây khựng!
function readInput() {
  const k = c => keys.has(c);
  const r = k("ArrowRight") || k("KeyD"), l = k("ArrowLeft") || k("KeyA");
  const dn = k("ArrowDown") || k("KeyS"), up = k("ArrowUp") || k("KeyW");
  const kx = (r && l) ? (dirTime.ArrowRight >= dirTime.ArrowLeft ? 1 : -1) : (r ? 1 : l ? -1 : 0);
  const ky = (dn && up) ? (dirTime.ArrowDown >= dirTime.ArrowUp ? 1 : -1) : (dn ? 1 : up ? -1 : 0);
  let vx = kx + Lobby.joy.x;
  let vy = ky + Lobby.joy.y;
  const len = Math.hypot(vx, vy);
  if (len > 1) { vx /= len; vy /= len; }
  const shiftOn = k("ShiftLeft") || k("ShiftRight") || performance.now() < shiftGraceUntil;
  return { vx, vy, moving: len > 0.15, run: shiftOn || Lobby.joy.run ? 1 : 0 };
}
function update(dt) {
  if (Combat.control()) { const th = $("trungHint"); if (th) th.hidden = true; near = null; Lobby.setNear(null); return; }
  if (XeDau.control(dt)) { const th = $("trungHint"); if (th) th.hidden = true; near = null; Lobby.setNear(null); return; }   // đang lái hoặc ngồi ghế phụ Xe Dâu Tây (chạy & bay lượn điệu đà!)
  if (Trung.control(dt)) { near = null; Lobby.setNear(null); return; }   // đang lái xe / câu cá / nâng nhà
  if (dashSt) {
    const dtNow = performance.now();
    if (dtNow < dashSt.end) {
      const nx = P.x + dashSt.dx * dashSt.speed * dt, ny = P.y + dashSt.dy * dashSt.speed * dt;
      if (free(nx, P.y)) P.x = nx;
      if (free(P.x, ny)) P.y = ny;
      P.vx = dashSt.dx; P.vy = dashSt.dy; P.run = 1; P.step += dt * 16;
      near = null; Lobby.setNear(null);
      return;
    }
    dashSt = null;
  }
  const { vx, vy, moving, run } = readInput();
  if (moving) {
    P.vx = vx; P.vy = vy; P.run = run;   // Online gửi đi để bạn bè đi theo
    const sp = (P.run ? RUN : WALK) * HoBoi.speedMul(P.x, P.y, P.run) * dt;
    const nx = P.x + vx * sp, ny = P.y + vy * sp;
    if (free(nx, P.y)) P.x = nx;
    if (free(P.x, ny)) P.y = ny;
    P.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 3) : vy > 0 ? 0 : 1;
    P.step += dt * (sp / dt) / 5.5;
  } else { P.step = 0; P.vx = P.vy = 0; }
  let best = null, bd = TALK;
  for (const n of NPCS) { const d = Math.hypot(n.x - P.x, n.y - P.y); if (d < bd) { bd = d; best = n; } }
  for (const b of BOARDS) { const d = Math.hypot(b.x - P.x, (b.y - P.y) * 1.2); if (d < bd) { bd = d; best = b; } }
  near = best;
  Lobby.setNear(near);
}

let last = performance.now(), lastErrLog = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  try {
    sweepTelex(t);
    if (!Lobby.busy()) update(dt); else P.vx = P.vy = 0;
    Trung.tick(dt, t); XeDau.tick(dt, t); Vuon.tick(dt, t); Nha.tick(dt, t); Combat.tick(dt, t);
    Online.update(dt, (x, y, o) => (o?.ex?.m === "t" ? Trung.freeT(x, y) : ((o?.ex?.m === "dau" && (o.ex.lf || 0) > 4) || o?.ex?.m === "daup") ? true : free(x, y)), t); Online.tick(P, t);
    const meAv = Lobby.me?.avatar, meKind = AVATAR[meAv] || "nane", meOnVeh = XeDau.active() || Trung.active();
    HoBoi.tick(dt, t, meOnVeh);
    const fMotion = [];
    for (const [uid, o] of Online.others) {
      if (!o.has || !o.name) continue;
      if (o.rx < camX - 110 || o.rx > camX + vw + 110 || o.ry < camY - 80 || o.ry > camY + vh + 160) continue; // chỉ tính bụi & độ nghiêng cho người trong vùng camera
      const onV = ["t", "bike", "vf", "moto", "lambo", "dau", "daup"].includes(o.ex?.m) || HoBoi.inPool(o.rx, o.ry);
      fMotion.push([uid, { x: o.rx, y: o.ry, vx: o.vx, vy: o.vy, dir: o.dir, step: o.step, run: o.run, jumpAt: o.jumpAt ?? -1e9, kind: AVATAR[o.av] || "nane", isNpc: onV }]);
    }
    Motion.tick(dt, t, Lobby.me ? { x: P.x, y: P.y, vx: P.vx, vy: P.vy, dir: P.dir, step: P.step, run: P.run, jumpAt, kind: meKind, isNpc: meOnVeh || HoBoi.inPool(P.x, P.y) } : null, fMotion, NPCS);
    const [curW, curH] = viewportSize();
    if (curW !== lastW || curH !== lastH) resize();
    draw(t);
  } catch (err) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (t - lastErrLog > 2000) { lastErrLog = t; console.error("Làng Toán frame error:", err); }
  }
}
requestAnimationFrame(frame);

// ===== Bàn phím PC: quy đổi ngầm W/A/S/D -> phím mũi tên (Lên/Trái/Xuống/Phải), SOCD ưu tiên phím mới & giải mã mượt Unikey/EVKey/Windows Telex =====
// Khi bấm vào ô chat hoặc ô nhập liệu bất kỳ (inInput), trả lại bàn phím tiếng Việt hoàn toàn bình thường.
const TO_ARROW = { KeyW: "ArrowUp", KeyS: "ArrowDown", KeyA: "ArrowLeft", KeyD: "ArrowRight" };
const DIRS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const MOVE = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
const CODE_BY_KC = { 87: "KeyW", 65: "KeyA", 83: "KeyS", 68: "KeyD", 38: "ArrowUp", 40: "ArrowDown", 37: "ArrowLeft", 39: "ArrowRight", 16: "ShiftLeft" };
const canonMove = c => (c ? (TO_ARROW[c] || c) : null);
const inInput = el => !!el?.closest?.("input,select,textarea,[contenteditable]");
const dirTime = { ArrowUp: 0, ArrowDown: 0, ArrowLeft: 0, ArrowRight: 0 };
let shiftGraceUntil = 0;

// Bộ đệm mô phỏng từ đang gõ của Unikey/EVKey để so sánh ký tự TRƯỚC và SAU khi Unikey gửi Backspace + chữ có dấu.
// Sửa dứt điểm lỗi bấm W khi đang có dấu sắc (vd: á + w -> ắ) bị hiểu nhầm thành S (đi xuống)!
let telexBuf = [], poppedBurst = [], popIdx = 0, lastBsAt = 0, lastCharAt = 0;
function resetTelexBuf() { telexBuf = []; poppedBurst = []; popIdx = 0; lastBsAt = 0; }
function charMarks(ch) {
  if (!ch) return { base: "", acute: false, horn: false, circum: false, dot: false, dbar: false };
  if (/^[đĐ]$/.test(ch)) return { base: "d", acute: false, horn: false, circum: false, dot: false, dbar: true };
  const n = ch.normalize("NFD").toLowerCase();
  return {
    base: n[0] || "",
    acute: n.includes("\u0301"),                            // sắc -> phím S
    horn: n.includes("\u031b") || n.includes("\u0306"),     // móc ư/ơ hoặc trăng ă -> phím W
    circum: n.includes("\u0302"),                           // mũ â/ê/ô -> phím A/O
    dot: n.includes("\u0323"),                              // nặng -> phím J
    dbar: false,
  };
}
function diffTelexChar(prevCh, ch) {
  const a = charMarks(prevCh), b = charMarks(ch);
  // Ưu tiên kiểm tra chính xác dấu nào vừa ĐỔI giữa ký tự bị Unikey xóa (prevCh) và ký tự mới (ch)
  if (a.base && a.base === b.base) {
    if (a.horn !== b.horn) return "ArrowUp";                // a->ă, á->ắ, ắ->á, u->ư, ú->ứ, ứ->ú => chắc chắn vừa bấm W!
    if (a.acute !== b.acute) return "ArrowDown";            // a->á, ă->ắ, ư->ứ, á->a => chắc chắn vừa bấm S!
    if (a.dot !== b.dot) return "KeyJ";                     // a->ạ, o->ọ => chắc chắn vừa bấm J!
    if (a.dbar !== b.dbar) return "ArrowRight";             // d->đ, đ->d => chắc chắn vừa bấm D!
    if (a.circum !== b.circum) return b.base === "o" ? "KeyO" : b.base === "a" ? "ArrowLeft" : null;
    return "SAME";                                          // Unikey chỉ bơm lại đuôi từ không đổi (vd: 'a' trong ứ+a) -> bỏ qua!
  }
  // Không có prevCh tương ứng (gõ mới hoặc chuyển từ chuỗi khác): ưu tiên dấu móc/trăng W trước nếu là ư/ơ/ă mới
  if (b.dbar) return "ArrowRight";
  if (b.horn && !b.acute) return "ArrowUp";
  if (b.acute && !b.horn) return "ArrowDown";
  if (b.horn && b.acute) return "ArrowUp";
  if (b.dot) return "KeyJ";
  if (b.circum) return b.base === "o" ? "KeyO" : b.base === "a" ? "ArrowLeft" : null;
  return { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight", u: "KeyU", i: "KeyI", o: "KeyO", p: "KeyP", j: "KeyJ", k: "KeyK", l: "KeyL" }[ch.toLowerCase()] || null;
}

const telexHeld = new Map();     // mã mũi tên suy từ Telex -> { until, reps }
const releasedAt = new Map();    // mã mũi tên vừa nhả -> timestamp (chặn gói VK_PACKET trễ cùng frame)
const countMoveDirs = () => DIRS.reduce((n, d) => n + (keys.has(d) ? 1 : 0), 0);

function clearKeys() { keys.clear(); telexHeld.clear(); shiftGraceUntil = 0; resetTelexBuf(); }
// Khi người chơi đang giữ W/A/S/D (Unikey Telex) rồi bấm phím chiêu (Q/E/R/C/Space), Windows ngừng gửi repeat cho phím hướng đang giữ -> giữ phím Telex sống đến khi có keyup vật lý!
function keepTelexAlive() { for (const st of telexHeld.values()) st.until = Infinity; }
function sweepTelex(now) {
  if (!telexHeld.size) return;
  // Khi đang giữ >= 2 phím hướng (đi chéo W+D, A+S...), Windows chỉ lặp phím sau cùng nên TUYỆT ĐỐI không tự xóa phím Telex đang giữ (keyup vật lý sẽ xóa ngay khi nhả tay!)
  if (countMoveDirs() >= 2) return;
  for (const [c, st] of telexHeld) if (now > st.until) { keys.delete(c); telexHeld.delete(c); }
}
// Bấm vào khung game thì bỏ chọn ô chat để đi lại ngay; bấm vào ô chat thì nhả sạch phím đi để gõ tiếng Việt bình thường
cv.addEventListener("pointerdown", () => {
  if (inInput(document.activeElement)) document.activeElement.blur();
  resetTelexBuf();
  cv.focus({ preventScroll: true });
});
addEventListener("focusin", e => { if (inInput(e.target)) clearKeys(); });
addEventListener("keydown", e => {
  if (Lobby.busy() || inInput(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const now = performance.now();
  if (now - lastCharAt > 1500) resetTelexBuf();
  // Theo dõi Backspace do Unikey/EVKey tự bơm trước khi chèn ký tự có dấu
  if (e.code === "Backspace" || e.key === "Backspace") {
    if (now - lastBsAt > 60) { poppedBurst = []; popIdx = 0; }
    lastBsAt = now;
    if (keys.has("ShiftLeft") || keys.has("ShiftRight") || e.shiftKey) shiftGraceUntil = now + 80;
    if (telexBuf.length) poppedBurst.unshift(telexBuf.pop());
    e.preventDefault();
    return;
  }
  const rawPhys = MOVE.includes(e.code) ? e.code : (e.code === "" ? null : CODE_BY_KC[e.keyCode] || null);
  if (e.code === "KeyU" || (e.code !== "" && e.keyCode === 85)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) pressQ(); e.preventDefault(); return;
  }
  if (e.code === "KeyI" || (e.code !== "" && e.keyCode === 73)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) pressE(); e.preventDefault(); return;
  }
  if (e.code === "KeyO" || (e.code !== "" && e.keyCode === 79)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) pressR(); e.preventDefault(); return;
  }
  if (e.code === "KeyP" || (e.code !== "" && e.keyCode === 80)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) pressC(); e.preventDefault(); return;
  }
  if (e.code === "KeyK" || (e.code !== "" && e.keyCode === 75)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) jump(); e.preventDefault(); return;
  }
  if (e.code === "KeyL" || (e.code !== "" && e.keyCode === 76)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    if (!e.repeat) dash(); e.preventDefault(); return;
  }
  if (e.code === "KeyJ" || (e.code !== "" && e.keyCode === 74)) {
    keepTelexAlive();
    if (e.key?.length === 1) { telexBuf.push(e.key); lastCharAt = now; }
    return;
  }
  if (e.code === "Space" || e.keyCode === 32) {
    keepTelexAlive();
    resetTelexBuf();
    if (!e.repeat) jump(); e.preventDefault(); return;
  }
  if (rawPhys) {
    const c = canonMove(rawPhys);
    if (document.activeElement && document.activeElement.tagName === "BUTTON") document.activeElement.blur();
    if (rawPhys.startsWith("Arrow")) resetTelexBuf();
    else if (e.key?.length === 1) { telexBuf.push(e.key); if (telexBuf.length > 16) telexBuf.shift(); lastCharAt = now; }
    if (e.shiftKey && rawPhys !== "ShiftLeft" && rawPhys !== "ShiftRight") shiftGraceUntil = Math.max(shiftGraceUntil, now + 60);
    if (DIRS.includes(c) && (!keys.has(c) || !e.repeat)) dirTime[c] = now;
    keys.add(c); telexHeld.delete(c);
    e.preventDefault();
    return;
  }
  // Xử lý chữ đã ghép từ Unikey/EVKey (VK_PACKET: e.code === "" hoặc e.key === "Process")
  const ch = e.key?.length === 1 ? e.key : "";
  if (!ch) return;
  if (e.shiftKey) shiftGraceUntil = Math.max(shiftGraceUntil, now + 80);
  const inBurst = (now - lastBsAt < 70) && popIdx < poppedBurst.length;
  const prevCh = inBurst ? poppedBurst[popIdx++] : null;
  telexBuf.push(ch); if (telexBuf.length > 16) telexBuf.shift();
  lastCharAt = now;

  const c = diffTelexChar(prevCh, ch);
  if (!c || c === "SAME") { e.preventDefault(); return; }
  if (c === "KeyU") { keepTelexAlive(); if (!e.repeat) pressQ(); e.preventDefault(); return; }
  if (c === "KeyI") { keepTelexAlive(); if (!e.repeat) pressE(); e.preventDefault(); return; }
  if (c === "KeyO") { keepTelexAlive(); if (!e.repeat) pressR(); e.preventDefault(); return; }
  if (c === "KeyP") { keepTelexAlive(); if (!e.repeat) pressC(); e.preventDefault(); return; }
  if (c === "KeyK") { keepTelexAlive(); if (!e.repeat) jump(); e.preventDefault(); return; }
  if (c === "KeyL") { keepTelexAlive(); if (!e.repeat) dash(); e.preventDefault(); return; }
  if (c === "KeyJ") { keepTelexAlive(); if (!e.repeat) Combat.basicAttack?.(); e.preventDefault(); return; }
  // Chỉ chặn gói VK_PACKET trễ cực ngắn (<14ms sau keyup) khi KHÔNG có Backspace burst (Backspace chứng minh người dùng vừa bấm phím mới)
  if (!inBurst && now - (releasedAt.get(c) || 0) < 14) { e.preventDefault(); return; }
  if (DIRS.includes(c) && !keys.has(c)) dirTime[c] = now;
  const prev = telexHeld.get(c), reps = prev ? prev.reps + 1 : 0;
  // Giữ 1250ms ở lần đầu để vượt xa mọi mức Windows Repeat Delay (250–1000ms), và 420ms khi đang lặp; dừng tức thì ngay khi keyup vật lý xảy ra
  telexHeld.set(c, { until: now + (reps ? 420 : 1250), reps });
  keys.add(c);
  e.preventDefault();
});
// Nhả ngay khi phím vật lý nhả (Unikey chặn keydown nhưng vẫn để keyup vật lý đi qua)
addEventListener("keyup", e => {
  if (inInput(e.target)) return;
  const raw = MOVE.includes(e.code) ? e.code : (e.code ? CODE_BY_KC[e.keyCode] : null);
  const c = canonMove(raw);
  if (!c) return;
  const now = performance.now();
  // Chống Unikey nhả Shift giả trong vài ms lúc đang bơm Backspace/chữ hoa (Á, Ă, Đ) làm giật tốc độ chạy
  if ((c === "ShiftLeft" || c === "ShiftRight") && now - lastBsAt < 45) shiftGraceUntil = Math.max(shiftGraceUntil, now + 80);
  keys.delete(c); telexHeld.delete(c); releasedAt.set(c, now);
});
addEventListener("blur", clearKeys);
document.addEventListener("visibilitychange", () => { if (document.hidden) clearKeys(); });

Lobby.start({ base: "" });
if (location.search.includes("debug")) window.__lt = { P, NPCS, keys, update, draw, SHEET, Trung, XeDau, Online, Vuon, Combat, HoBoi, KhuTheThao }; // để kiểm thử tự động
