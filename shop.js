// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Cửa hàng xu + phụ kiện nhân vật (mũ, kính, áo choàng). Ví ở bảng wallet (xu.sql), mua/đeo qua hàm máy chủ shop_buy / shop_wear (shop.sql).
// Phụ kiện vẽ bằng điểm ảnh trên lưới 32 x 46 của nhân vật; mỗi nhân vật có "điểm neo" riêng (AN) cho đầu, mắt, vai.
// Hình ghép sẵn theo (nhân vật, hướng, khung, đồ đang đeo) và nhớ lại, nên khi vẽ mỗi khung hình chỉ là một lần drawImage.
import { initGear } from "./trang-bi.js?v=2";
import { itemStatChips, calcStats } from "./combat-stats.js?v=3";

export function initShop(E) {
  const { SHEET, bare, flip, mk, R, disc, outline, O, Lobby, Online } = E;
  const Gear = initGear({ R });
  const EXT = 14;                         // chừa thêm phía trên sprite cho mũ cao (nón phù thủy)
  const OUT = [26, 20, 20], INKC = "#1A1414";

  // giá phải khớp hàm shop_price ở máy chủ; up = mũ nhô lên khỏi đầu bao nhiêu ô bản đồ (để nhãn tên nhích lên)
  const ITEMS = [
    { id: "mu-len", slot: "hat", name: "Mũ len đỏ", price: 120, up: 3, desc: "Ấm áp, có bông trắng trên đỉnh" },
    { id: "mu-luoitrai", slot: "hat", name: "Mũ lưỡi trai đen", price: 160, up: 3, desc: "Đen bóng streetwear, viền neon xanh cyan" },
    { id: "mu-phuthuy", slot: "hat", name: "Mũ phù thủy", price: 200, up: 6, desc: "Vành rộng, đỉnh nón cong" },
    { id: "mu-taimeo", slot: "hat", name: "Tai nghe mèo Gaming", price: 220, up: 4, desc: "Tai nghe đen có đôi tai mèo phát sáng hồng neon" },
    { id: "mu-caoboi", slot: "hat", name: "Mũ cao bồi da nâu", price: 280, up: 4, desc: "Vành cong cực chất, đai da cài ngôi sao vàng" },
    { id: "mu-haitac", slot: "hat", name: "Mũ thuyền trưởng hải tặc", price: 350, up: 5, desc: "Mũ tam giác đen viền vàng, ấn ký đầu lâu trắng" },
    { id: "mu-vuong", slot: "hat", name: "Vương miện", price: 400, up: 3, desc: "Vàng sáng, đính ngọc xanh" },
    { id: "mu-samurai", slot: "hat", name: "Mũ Kabuto Samurai", price: 450, up: 6, desc: "Giáp mũ đen đỏ gắn sừng trăng khuyết vàng uy phong" },
    { id: "mu-haoquang", slot: "hat", name: "Vòng hào quang", price: 550, up: 5, desc: "Vòng sáng thiên thần vàng kim lơ lửng trên đầu" },
    { id: "mu-sungquy", slot: "hat", name: "Sừng Quỷ Đỏ Đen", price: 600, up: 5, desc: "Cặp sừng cong đỏ rực pha đen cực chiến" },
    { id: "kinh-tron", slot: "glasses", name: "Kính tròn", price: 100, desc: "Gọng nâu, tròng trong veo" },
    { id: "kinh-ram", slot: "glasses", name: "Kính râm", price: 150, desc: "Tối màu, ngầu như thám tử" },
    { id: "kinh-tim", slot: "glasses", name: "Kính Trái Tim Hồng", price: 240, desc: "Gọng tim hồng pastel ngọt ngào · Hiệu ứng: bay trái tim hồng lấp lánh" },
    { id: "kinh-sao", slot: "glasses", name: "Kính Ngôi Sao Vàng", price: 280, desc: "Kính ngôi sao 5 cánh rực rỡ · Hiệu ứng: tỏa tia sao vàng nhấp nháy" },
    { id: "kinh-cyber", slot: "glasses", name: "Kính Cyber Neon", price: 450, desc: "Visor tương lai xanh cyan–tím · Hiệu ứng: tia quét hologram neon" },
    { id: "kinh-luabang", slot: "glasses", name: "Kính Lửa Băng", price: 520, desc: "Tròng đỏ lửa – xanh băng đối lập · Hiệu ứng: lửa cam & tuyết xanh xoay quanh" },
    { id: "kinh-hoangkim", slot: "glasses", name: "Kính Thần Quang", price: 750, desc: "Gọng vàng cổ đại đính kim cương · Hiệu ứng: ánh lóe kim cương 4 cánh" },
    { id: "ao-hiepkhach", slot: "cape", name: "Áo choàng Hiệp Khách", price: 300, desc: "Xanh lục trầm viền bạc, cổ khăn choàng lãng khách bay gió" },
    { id: "ao-huyetnguyet", slot: "cape", name: "Áo choàng Huyết Nguyệt", price: 550, desc: "Đỏ thẫm cổ đứng quý tộc, viền vàng hoàng gia · Hiệu ứng: dơi & ánh đỏ" },
    { id: "ao-anhdao", slot: "cape", name: "Áo choàng Hoa Anh Đào", price: 650, desc: "Hồng phấn viền vàng thêu hoa đào · Hiệu ứng: cánh hoa anh đào rơi lả tả" },
    { id: "ao-nganha", slot: "cape", name: "Áo choàng Ngân Hà", price: 800, desc: "Vũ trụ xanh tím thêu trăng bạc · Hiệu ứng: ánh sao băng lấp lánh quanh thân" },
    { id: "ao-bangtuyet", slot: "cape", name: "Áo choàng Băng Tuyết", price: 950, desc: "Xanh băng pha lê viền lông tuyết · Hiệu ứng: bông tuyết & sương băng rơi" },
    { id: "ao-phuong", slot: "cape", name: "Cánh Phượng Hoàng", price: 1200, desc: "Đôi cánh lông vũ rực lửa vàng đỏ · Hiệu ứng: lông vũ lửa & tàn lửa bay lên" },
    { id: "ao-buom", slot: "cape", name: "Cánh Bướm Tiên Cầu Vồng", price: 1600, desc: "Đôi cánh bướm pha lê lấp lánh · Hiệu ứng: bay lơ lửng + bụi tiên cầu vồng" },
    { id: "ao-thienthan", slot: "cape", name: "Cánh Thiên Thần Vàng Kim", price: 2200, desc: "Đôi cánh lông vũ trắng viền vàng · Hiệu ứng: bay lơ lửng + vòng sáng & lông vũ" },
    { id: "ao-loithan", slot: "cape", name: "Áo choàng Lôi Thần", price: 2500, desc: "Bay lơ lửng trên không · Hiệu ứng: sét xanh chớp giật & vòng năng lượng" },
    { id: "giap-bac", slot: "armor", name: "Giáp Kỵ Sĩ Bạc", price: 500, desc: "Ngực bạc bóng, huy hiệu kim cương vàng · Hiệu ứng: ánh thép lóe sáng" },
    { id: "giap-den", slot: "armor", name: "Giáp Bóng Đêm", price: 550, desc: "Giáp da đen đinh tán tím huyền bí · Hiệu ứng: làn khói tím ma thuật" },
    { id: "giap-rung", slot: "armor", name: "Giáp Lá Rừng Xanh", price: 600, desc: "Giáp lục bảo vai nhọn hình lá · Hiệu ứng: lá xanh phát sáng bay nhẹ" },
    { id: "giap-rong", slot: "armor", name: "Giáp Vảy Rồng Lửa", price: 1100, desc: "Vảy rồng đỏ thẫm viền vàng · Hiệu ứng: vòng lửa rồng & tia lửa cam bốc cháy" },
    { id: "giap-bang", slot: "armor", name: "Giáp Pha Lê Băng", price: 1250, desc: "Giáp pha lê xanh băng trong suốt · Hiệu ứng: mảnh băng xoay quanh bảo vệ" },
    { id: "giap-hoangkim", slot: "armor", name: "Giáp Thánh Kỵ Sĩ", price: 1800, desc: "Giáp vàng ròng bạch kim ấn ký mặt trời · Hiệu ứng: vòng khiên ánh sáng vàng" },
    { id: "kiem-bac", slot: "weapon", name: "Kiếm Bạc Kỵ Sĩ", price: 400, desc: "Lưỡi thép sáng, chắn kiếm vàng · Hiệu ứng: tia thép lóe sắc bén" },
    { id: "kiem-ngoc", slot: "weapon", name: "Kiếm Pha Lê Ngọc", price: 550, desc: "Lưỡi pha lê xanh ngọc · Hiệu ứng: hạt ánh sáng ngọc bích tỏa ra" },
    { id: "kiem-doi", slot: "weapon", name: "Song Kiếm Phong Ảnh", price: 750, desc: "Hai lưỡi cong mảnh cầm hai tay · Hiệu ứng: vệt gió bạc xoáy nhẹ" },
    { id: "kiem-lua", slot: "weapon", name: "Kiếm Hỏa Long", price: 900, desc: "Lưỡi kiếm cháy rực đỏ cam · Hiệu ứng: ngọn lửa & tàn lửa bay bập bùng" },
    { id: "kiem-bang", slot: "weapon", name: "Kiếm Băng Sương", price: 950, desc: "Lưỡi băng xanh sắc lạnh · Hiệu ứng: sương lạnh & tinh thể tuyết lấp lánh" },
    { id: "kiem-set", slot: "weapon", name: "Kiếm Lôi Đình", price: 1300, desc: "Lưỡi điện quang xanh tím · Hiệu ứng: tia sét chớp giật dọc thân kiếm" },
    { id: "kiem-anhsang", slot: "weapon", name: "Thánh Kiếm Bình Minh", price: 1900, desc: "Đại kiếm vàng–trắng thánh khiết · Hiệu ứng: hào quang vàng & sao sáng 4 cánh" },
    { id: "rao", slot: "decor", name: "Hàng rào gỗ", price: 80, desc: "Chạy dọc mép trước vườn" },
    { id: "den", slot: "decor", name: "Đèn lồng", price: 100, desc: "Hai cây đèn ở hai góc sau vườn · Hiệu ứng: ánh đèn ấm lung linh" },
    { id: "bunhin", slot: "decor", name: "Bù nhìn", price: 200, desc: "Đứng canh cạnh luống rau" },
    { id: "ao-nho", slot: "decor", name: "Ao nhỏ", price: 300, desc: "Có sen và cỏ lác bên bờ · Hiệu ứng: mặt nước lấp lánh" },
    { id: "cay-anhdao", slot: "decor", name: "Cây Hoa Anh Đào", price: 450, desc: "Cây anh đào rực hồng góc vườn · Hiệu ứng: cánh hoa anh đào rơi liên tục" },
    { id: "dai-phun", slot: "decor", name: "Đài Phun Nước", price: 550, desc: "Đài đá cẩm thạch cổ điển · Hiệu ứng: tia nước phun lên & sóng gợn lấp lánh" },
    { id: "cong-hoa", slot: "decor", name: "Cổng Vòm Hoa Hồng", price: 650, desc: "Cổng gỗ phủ hoa hồng & dây leo · Hiệu ứng: đom đóm vàng & cánh hoa bay" },
    { id: "pha-le", slot: "decor", name: "Trụ Pha Lê Ma Thuật", price: 850, desc: "Tinh thể tím–xanh trên bệ đá cổ · Hiệu ứng: pha lê lơ lửng phát sáng rực rỡ" },
  ];
  const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const SLOTS = [
    ["hat", "Mũ"], ["glasses", "Kính"], ["cape", "Áo choàng"], ["armor", "Áo giáp"], ["weapon", "Kiếm"], ["decor", "Trang trí"],
    ["shirt", "Áo"], ["pants", "Quần"], ["skirt", "Váy"], ["shoes", "Giày"], ["outfit", "Bộ"],
  ];
  const SOON_SLOTS = ["shirt", "pants", "skirt", "shoes", "outfit"];   // 5 tab thời trang mới để Coming Soon

  // ===== điểm neo theo nhân vật (tọa độ sprite, hướng nhìn xuống) =====
  // hat: [giữa, hàng đáy mũ, bề rộng, xê sang phải khi nhìn ngang (mặc định 1)]   eye: [mắt trái, mắt phải, hàng mắt, rộng tròng, cao tròng]   sEye: [x mắt, y mắt] khi nhìn ngang
  // cape: [hàng vai, độ dài, nửa bề rộng]   bob: có nhún theo bước chân (đầu lên 1 điểm ở khung 1 và 2)   dx: lắc ngang theo bước (Toto)
  const HUM = { hat: [16, 6, 16], eye: [12, 19, 14.5, 6, 5], sEye: [20.5, 14.5], cape: [22, 18, 9], gear: 1 };   // gear: mặc được giáp + kiếm (cùng dáng với human() ở game.js)
  const AN = {
    n10: HUM, n11: HUM, n12: HUM,
    nane: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    ichika: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    shiho: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    honami: { hat: [17, 4, 16], eye: [12.5, 20.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    nene: { hat: [16, 6, 16], eye: [11.5, 19.5, 15.5, 6, 5], sEye: [22, 15.5], cape: [23, 17, 9] },
    kai: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    kaito: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    riku: { hat: [16, 4, 16], eye: [11.5, 19.5, 14.5, 6, 5], sEye: [22, 14.5], cape: [22, 18, 9] },
    nova: { hat: [16, 5, 16], eye: [11.5, 19.5, 16.5, 6, 5], sEye: [22, 16.5], cape: [24, 16, 9] },
  };

  // ===== mũ: vẽ lên canvas riêng (đáy mũ nằm ở hàng by), rồi thêm viền tối 1 điểm =====
  const HAT = {
    "mu-len": (g, cx, by, w) => {
      const h = w / 2, C = "#D9383A", D = "#A32426", L = "#F26A6C", W = "#F4F4F4", WD = "#C9CED6";
      disc(g, C, cx, by - 5, h, 5);                                                   // chỏm tròn
      R(g, D, cx + h - 3, by - 8, 3, 5); R(g, L, cx - h + 2, by - 8, 3, 1); R(g, L, cx - h + 1, by - 7, 1, 2);
      R(g, W, cx - h - 1, by - 3, w + 2, 3);                                          // gấu mũ có gân dọc
      for (let x = cx - h; x < cx + h; x += 2) R(g, WD, x, by - 2, 1, 2);
      disc(g, W, cx, by - 11, 2, 2); R(g, WD, cx + 1, by - 10, 1, 2);               // bông trên đỉnh
    },
    "mu-phuthuy": (g, cx, by, w) => {
      const h = w / 2, P = "#6B3FA0", D = "#472A70", L = "#8F63C8", G = "#E5B94C";
      disc(g, D, cx, by - 1, h + 5, 2); disc(g, P, cx, by - 2, h + 4, 1);            // vành rộng
      for (let i = 0; i < 12; i++) {                                                    // thân nón hẹp dần, đỉnh cong sang phải
        const hw = Math.max(1, Math.round((h - 1) * (1 - i / 13))), bend = i > 7 ? Math.floor((i - 7) / 2) : 0, y = by - 3 - i;
        R(g, i === 1 || i === 2 ? G : P, cx - hw + bend, y, 2 * hw + 1, 1);
        if (i !== 1 && i !== 2) R(g, D, cx + hw - 1 + bend, y, 2, 1);
        if (i > 2 && i < 9) R(g, L, cx - hw + bend, y, 1, 1);
      }
      R(g, "#FFF6B0", cx - 2, by - 9, 1, 1); R(g, "#FFF6B0", cx + 1, by - 6, 1, 1);   // vì sao nhỏ
    },
    "mu-vuong": (g, cx, by, w) => {
      const bw = w - 2, x0 = cx - Math.floor(bw / 2), G = "#F2C94C", D = "#C98A1C", L = "#FFE27A";
      for (const [mx, n] of [[x0 + 1, 4], [x0 + Math.floor(bw / 2), 6], [x0 + bw - 2, 4]])
        for (let i = 0; i < n; i++) { const wd = i < n - 2 ? 3 : 1; R(g, G, mx - Math.floor(wd / 2), by - 4 - i, wd, 1); }
      R(g, G, x0, by - 3, bw, 3); R(g, D, x0, by - 1, bw, 1); R(g, L, x0 + 1, by - 3, bw - 2, 1);
      R(g, "#2B7FD9", cx - 1, by - 3, 2, 2); R(g, "#D9383A", x0 + 1, by - 2, 1, 1); R(g, "#D9383A", x0 + bw - 2, by - 2, 1, 1);
      for (const [mx, n] of [[x0 + 1, 4], [x0 + Math.floor(bw / 2), 6], [x0 + bw - 2, 4]]) R(g, "#FFFFFF", mx, by - 3 - n, 1, 1);   // ngọc trai trên đỉnh
    },
    "mu-luoitrai": (g, cx, by, w) => {
      const h = w / 2, B = "#232530", L = "#45495C", D = "#14151C", C = "#22D3EE", CL = "#A5F3FC";
      disc(g, B, cx, by - 4, h, 4); R(g, L, cx - h + 2, by - 7, w - 5, 1); R(g, D, cx + h - 3, by - 6, 3, 4);
      R(g, C, cx - h, by - 3, w, 1); R(g, CL, cx - 2, by - 6, 4, 2);                   // vạch neon + logo
      R(g, D, cx - h - 1, by - 2, w + 5, 2); R(g, B, cx - h, by - 2, w + 3, 1);       // lưỡi trai nhô sang phải
      R(g, C, cx + h, by - 2, 3, 1);
    },
    "mu-taimeo": (g, cx, by, w) => {
      const h = w / 2, B = "#242632", L = "#4A4E64", P = "#FF5CA8", PL = "#FFB8DC";
      // vòng chụp đầu ôm đỉnh
      for (let x = -h; x <= h; x++) { const y = by - 3 - Math.round(Math.sqrt(Math.max(0, 1 - (x / (h + 0.5)) ** 2)) * 3.5); R(g, B, cx + x, y, 1, 2); if (x < 2) R(g, L, cx + x, y, 1, 1); }
      // hai tai mèo nhọn phát sáng hồng neon
      for (const s of [-1, 1]) {
        const ex = cx + s * Math.round(h * 0.6);
        for (let i = 0; i < 6; i++) { const tw = Math.max(1, 5 - i); R(g, B, ex - Math.floor(tw / 2), by - 6 - i, tw, 1); }
        R(g, P, ex - 1, by - 8, 3, 2); R(g, PL, ex, by - 9, 1, 2);
      }
      // 2 chụp tai bên má có vòng LED hồng
      R(g, B, cx - h - 1, by - 3, 3, 5); R(g, P, cx - h, by - 2, 1, 3);
      R(g, B, cx + h - 1, by - 3, 3, 5); R(g, P, cx + h, by - 2, 1, 3);
    },
    "mu-caoboi": (g, cx, by, w) => {
      const h = w / 2, C = "#8B572A", L = "#B87A42", D = "#5A3516", B = "#3B2210", G = "#F2C94C";
      // vành cong vểnh 2 đầu
      R(g, D, cx - h - 4, by - 2, w + 8, 2); R(g, C, cx - h - 3, by - 3, w + 6, 1);
      R(g, C, cx - h - 5, by - 4, 3, 2); R(g, C, cx + h + 2, by - 4, 3, 2);
      R(g, L, cx - h - 4, by - 4, 2, 1); R(g, L, cx + h + 2, by - 4, 2, 1);
      // thân mũ lõm nhẹ ở giữa
      R(g, C, cx - h + 1, by - 8, w - 2, 5); R(g, L, cx - h + 2, by - 8, 4, 2); R(g, D, cx + h - 4, by - 8, 3, 5);
      R(g, C, cx - h + 2, by - 9, 4, 1); R(g, C, cx + h - 6, by - 9, 4, 1);
      R(g, B, cx - h + 1, by - 4, w - 2, 2); R(g, G, cx - 1, by - 4, 2, 2);           // đai da + sao vàng
    },
    "mu-haitac": (g, cx, by, w) => {
      const h = w / 2, B = "#1D1E28", L = "#383B4E", G = "#E8B944", GL = "#FFF0A0", W = "#F5F5FA";
      // mũ tam giác thuyền trưởng rộng uy quyền
      for (let i = 0; i < 8; i++) {
        const hw = h + 4 - Math.floor(i * 0.45);
        R(g, B, cx - hw, by - 2 - i, hw * 2, 1);
        if (i === 7 || i === 6) R(g, G, cx - hw, by - 2 - i, hw * 2, 1);
      }
      R(g, G, cx - h - 4, by - 2, w + 8, 1); R(g, GL, cx - h, by - 9, w, 1);
      R(g, L, cx - h, by - 7, 4, 4);
      // đầu lâu trắng mini ở chính giữa
      R(g, W, cx - 2, by - 7, 4, 3); R(g, B, cx - 1, by - 6, 1, 1); R(g, B, cx + 1, by - 6, 1, 1);
      R(g, W, cx - 3, by - 4, 6, 1); R(g, B, cx - 1, by - 4, 2, 1);
    },
    "mu-samurai": (g, cx, by, w) => {
      const h = w / 2, B = "#20222E", L = "#44485E", R1 = "#C0282C", R2 = "#8E1A1E", G = "#F2C94C", GL = "#FFF2A8";
      // vành giáp cổ 2 bên + vòm mũ đen viền đỏ
      R(g, R2, cx - h - 3, by - 2, w + 6, 2); R(g, R1, cx - h - 2, by - 3, w + 4, 1);
      disc(g, B, cx, by - 5, h, 5); R(g, L, cx - h + 2, by - 8, 4, 2);
      R(g, R1, cx - h, by - 4, w, 1); R(g, G, cx - 1, by - 5, 2, 2);                  // khóa giữa
      // sừng trăng khuyết vàng (kuwagata) vươn cao 2 bên!
      for (let i = 0; i < 7; i++) {
        const dx = 2 + i, dy = 5 + Math.floor(i * 1.15);
        R(g, G, cx - dx - 1, by - dy, 2, 2); R(g, G, cx + dx - 1, by - dy, 2, 2);
        if (i >= 3) { R(g, GL, cx - dx - 1, by - dy, 1, 1); R(g, GL, cx + dx, by - dy, 1, 1); }
      }
    },
    "mu-haoquang": (g, cx, by, w) => {
      const G = "#F5C838", GL = "#FFF8B8", GD = "#C88B14";
      // vòng hào quang vàng kim lơ lửng phát sáng trên đỉnh đầu
      const y = by - 9;
      R(g, GD, cx - 6, y + 1, 12, 2); R(g, G, cx - 7, y, 14, 2);
      R(g, GL, cx - 5, y - 1, 10, 1); R(g, GL, cx - 6, y, 4, 1);
      // rỗng ở giữa để ra đúng hình chiếc vòng
      g.clearRect(cx - 4, y, 8, 1);
      R(g, GL, cx - 8, y - 2, 1, 1); R(g, GL, cx + 7, y - 2, 1, 1); R(g, GL, cx, y - 3, 1, 1);   // tia sáng nhỏ
    },
    "mu-sungquy": (g, cx, by, w) => {
      const h = w / 2, D = "#241620", R1 = "#B81D2C", R2 = "#EE3B44", FL = "#FFA630";
      // cặp sừng quỷ uốn cong 2 bên đỉnh đầu
      for (const s of [-1, 1]) {
        const bx = cx + s * Math.round(h * 0.55);
        R(g, D, bx - 1, by - 4, 3, 3);
        R(g, R1, bx + s * 1 - 1, by - 7, 3, 3);
        R(g, R2, bx + s * 2 - 1, by - 10, 2, 3);
        R(g, R2, bx + s * 1, by - 12, 2, 2);
        R(g, FL, bx + s * 1, by - 13, 1, 1);                                           // đầu sừng ánh lửa
      }
    },
  };
  const hatCache = new Map();
  function hatImg(id, w) {
    const k = id + w;
    if (!hatCache.has(k)) { const c = mk(52, 34), g = c.getContext("2d"); HAT[id](g, 26, 28, w); hatCache.set(k, outline(c, OUT)); }
    return hatCache.get(k);
  }

  // ===== kính (7 mẫu): vẽ thẳng lên sprite, mỗi mẫu có màu gọng & dáng tròng đặc trưng =====
  const FR = "#5C3A21", LENS = "rgba(214,238,255,.6)";
  const GLASS_FRAME = { "kinh-tron": FR, "kinh-ram": INKC, "kinh-tim": "#EC4899", "kinh-sao": "#D97706", "kinh-cyber": "#1E293B", "kinh-luabang": "#334155", "kinh-hoangkim": "#EAB308" };
  function lens(g, id, cx, cy, lw, lh, isRight = false) {
    const x0 = Math.round(cx - lw / 2), y0 = Math.round(cy - lh / 2);
    if (id === "kinh-tron") {
      R(g, LENS, x0 + 1, y0 + 1, lw - 2, lh - 2);
      R(g, FR, x0 + 1, y0, lw - 2, 1); R(g, FR, x0 + 1, y0 + lh - 1, lw - 2, 1); R(g, FR, x0, y0 + 1, 1, lh - 2); R(g, FR, x0 + lw - 1, y0 + 1, 1, lh - 2);
      R(g, "#FFFFFF", x0 + 1, y0 + 1, 1, 1);
    } else if (id === "kinh-tim") {
      // tròng trái tim hồng pastel viền hồng đậm
      R(g, "#EC4899", x0, y0, 2, 2); R(g, "#EC4899", x0 + lw - 2, y0, 2, 2);
      R(g, "#F472B6", x0, y0 + 1, lw, Math.max(2, lh - 2));
      R(g, "#EC4899", x0 + 1, y0 + lh - 2, lw - 2, 1); R(g, "#BE185D", x0 + Math.floor(lw / 2) - 1, y0 + lh - 1, 2, 1);
      R(g, "#FFE4F1", x0 + 1, y0 + 1, 1, 1);
    } else if (id === "kinh-sao") {
      // kính ngôi sao vàng rực 5 cánh
      R(g, "#B45309", x0 + Math.floor(lw / 2) - 1, y0 - 1, 2, 1);
      R(g, "#FACC15", x0, y0 + 1, lw, 2); R(g, "#FDE047", x0 + 1, y0, lw - 2, lh - 1);
      R(g, "#F59E0B", x0, y0 + lh - 2, 2, 2); R(g, "#F59E0B", x0 + lw - 2, y0 + lh - 2, 2, 2);
      R(g, "#FFFFFF", x0 + 1, y0 + 1, 1, 1);
    } else if (id === "kinh-cyber") {
      R(g, "#0F172A", x0, y0, lw, lh);
      R(g, "#22D3EE", x0, y0 + 1, lw, lh - 2); R(g, "#A855F7", x0 + 1, y0 + lh - 2, lw - 2, 1);
      R(g, "#ECFEFF", x0 + 1, y0 + 1, 2, 1);
    } else if (id === "kinh-luabang") {
      const c1 = isRight ? "#38BDF8" : "#F97316", c2 = isRight ? "#0284C7" : "#DC2626", hi = isRight ? "#E0F2FE" : "#FEF08A";
      R(g, "#1E293B", x0, y0, lw, lh); R(g, c2, x0 + 1, y0 + 1, lw - 2, lh - 2);
      R(g, c1, x0 + 1, y0 + 1, Math.max(2, lw - 3), Math.max(1, lh - 3)); R(g, hi, x0 + 1, y0 + 1, 1, 1);
    } else if (id === "kinh-hoangkim") {
      R(g, "rgba(254,249,195,.72)", x0 + 1, y0 + 1, lw - 2, lh - 2);
      R(g, "#CA8A04", x0 + 1, y0, lw - 2, 1); R(g, "#EAB308", x0 + 1, y0 + lh - 1, lw - 2, 1);
      R(g, "#EAB308", x0, y0 + 1, 1, lh - 2); R(g, "#EAB308", x0 + lw - 1, y0 + 1, 1, lh - 2);
      R(g, "#FFFFFF", x0 + 1, y0 + 1, 2, 1); R(g, "#38BDF8", x0 + lw - 1, y0, 1, 1);
    } else {
      R(g, INKC, x0, y0, lw, 1); R(g, INKC, x0, y0 + 1, lw, lh - 2); R(g, INKC, x0 + 1, y0 + lh - 1, lw - 2, 1);
      R(g, "#7B8CB0", x0 + 1, y0 + 1, 2, 1); R(g, "#4A5878", x0 + 1, y0 + 2, 1, 1);
    }
    return [x0, y0];
  }
  function glassesFront(g, id, a, X, Y, by) {
    const [lx, rx, ey, lw, lh] = a.eye, c = GLASS_FRAME[id] || INKC;
    if (id === "kinh-cyber") {
      // kính visor nguyên thanh ngang liền mạch cực chiến!
      const x1 = Math.round(X + lx - lw / 2), x2 = Math.round(X + rx + lw / 2), y0 = Math.round(Y + ey + by - lh / 2);
      const w = x2 - x1;
      R(g, "#0F172A", x1, y0, w, lh);
      R(g, "#06B6D4", x1 + 1, y0 + 1, w - 2, lh - 2);
      R(g, "#A855F7", x1 + 1, y0 + lh - 2, w - 2, 1);
      R(g, "#ECFEFF", x1 + 2, y0 + 1, Math.max(4, Math.floor(w * 0.4)), 1);
      R(g, "#F472B6", x2 - 4, y0 + 1, 2, 1);
      return;
    }
    const [x1, y1] = lens(g, id, X + lx, Y + ey + by, lw, lh, false), [x2] = lens(g, id, X + rx, Y + ey + by, lw, lh, true);
    R(g, c, x1 + lw, y1 + 1, x2 - x1 - lw, 1);                      // cầu kính giữa hai tròng
    R(g, c, x1 - 1, y1 + 1, 1, 1); R(g, c, x2 + lw, y1 + 1, 1, 1); // gọng ôm ra tai
  }
  function glassesSide(g, id, a, X, Y, by) {
    const [ex, ey] = a.sEye, lw = a.eye[3] - 1, lh = a.eye[4], c = GLASS_FRAME[id] || INKC;
    const [x0, y0] = lens(g, id, X + ex, Y + ey + by, lw, lh, true);
    R(g, c, x0 - 5, y0 + 1, 5, 1);                                     // gọng kính kéo ra sau tai
    if (id === "kinh-cyber") R(g, "#22D3EE", x0 - 4, y0 + 1, 3, 1);
  }

  // ===== áo choàng & cánh: vẽ lên canvas riêng có viền tối 1px sắc nét; nhìn từ sau phủ lên lưng, nhìn trước/bên xòe phía sau thân =====
  const PADX = 10;                                       // chừa thêm hai bên sprite (56 x 64) cho áo choàng rộng & đôi cánh không bị cắt
  function pxArc(g, col, x0, y0, x1, y1, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) R(g, col, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, 1);
  }
  function drawPhoenixWing(g, cx, sy, side, len) {       // 1 bên cánh lông vũ phượng hoàng sắc nét, vươn nhọn nhiều tầng lông
    const G0 = "#FFF8C4", G1 = "#FFCA28", O1 = "#FF7414", R1 = "#D62424", R2 = "#82121E";
    const s = side;
    // trục cánh trên vươn cong cao nhọn kiểu cánh phượng hoàng RPG (không bầu tròn)
    for (let t = 0; t <= 20; t++) {
      const x = cx + s * (3 + t);
      const arch = t < 8 ? Math.round(-t * 1.15) : Math.round(-9 + (t - 8) * 0.55);
      const thick = t < 4 ? 5 : t < 11 ? 6 : t < 16 ? 4 : Math.max(1, 21 - t);
      for (let d = 0; d < thick; d++) {
        const y = sy + 2 + arch + d;
        const col = d === 0 ? (t < 11 ? G0 : G1) : d < 2 ? G1 : d < 4 ? O1 : R1;
        R(g, col, x, y, 1, 1);
      }
    }
    // 5 lông vũ dài xòe hình quạt có khe tách rõ ràng, đầu lông ánh lửa nhọn
    const feathers = [
      [13, -4, 23, -5, 2],
      [12, -1, 23, 0, 2],
      [11, 2, 21, 5, 2],
      [9, 5, 18, 10, 2],
      [7, 8, 14, Math.min(15, len - 1), 2],
    ];
    for (const [x0, y0, x1, y1, w] of feathers) {
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = Math.round(cx + s * (x0 + (x1 - x0) * u));
        const py = Math.round(sy + y0 + (y1 - y0) * u);
        const col = u < 0.28 ? G0 : u < 0.52 ? G1 : u < 0.78 ? O1 : u < 0.94 ? R1 : R2;
        R(g, col, px, py, u > 0.8 ? 1 : w, u > 0.85 ? 1 : 2);
      }
    }
    // hàng lông phủ tầng giữa sắc nét
    for (let t = 3; t <= 13; t++) {
      const x = cx + s * (2 + t), y = sy + 1 - Math.round(Math.sin(t / 13 * Math.PI) * 3);
      R(g, t < 8 ? G0 : G1, x, y, 1, 2);
      R(g, O1, x, y + 2, 1, 2);
    }
  }
  function drawStormWing(g, cx, sy, side, len) {         // cánh năng lượng sét lôi thần xòe sắc nhọn hai bên
    const B1 = "#1D3566", C1 = "#22C8F0", C2 = "#7CF2FF", W1 = "#ECFEFF", G1 = "#F5C838";
    const s = side;
    // 3 lưỡi cánh năng lượng vươn nhọn
    const blades = [
      [4, 0, 21, -7, 17, -1],
      [6, 4, 22, 1, 16, 6],
      [6, 8, 18, Math.min(13, len - 2), 11, Math.min(14, len - 1)],
    ];
    for (const [x0, y0, xt, yt, xb, yb] of blades) {
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const ux = Math.round(cx + s * (x0 + (xt - x0) * t)), uy = Math.round(sy + y0 + (yt - y0) * t);
        const lx = Math.round(cx + s * (x0 + (xb - x0) * t)), ly = Math.round(sy + y0 + (yb - y0) * t);
        const yMin = Math.min(uy, ly), yMax = Math.max(uy, ly);
        for (let y = yMin; y <= yMax; y++) {
          const mid = Math.abs(y - (yMin + yMax) / 2) <= 0.7;
          R(g, t > 0.72 || mid ? W1 : t > 0.35 ? C2 : C1, Math.round((ux + lx) / 2), y, 2, 1);
        }
      }
    }
    R(g, B1, cx + s * 6, sy + 1, 3, 5);
    R(g, G1, cx + s * 7, sy + 1, 2, 2); R(g, W1, cx + s * 9, sy - 1, 1, 1);
  }
  const CAPE_ART = {
    "ao-hiepkhach"(g, dir, len, half) {
      const cx = 28, sy = 14, C = "#266D52", L = "#449E78", D = "#154332", DD = "#0D2B20", S = "#D6E2EE", SD = "#8EA1B5", G = "#F2C94C";
      if (dir === 2) {
        // nhìn ngang: áo choàng bay lượn ra sau (về bên trái)
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(6 + t * 11 + Math.sin(t * 2.6) * 2), front = Math.round(2 - t * 4);
          if (i > len - 3 && i % 2 === 0) { R(g, C, cx - back, sy + i, Math.max(3, front + back - 3), 1); continue; }
          R(g, C, cx - back, sy + i, Math.max(3, front + back), 1);
          R(g, D, cx - back, sy + i, 2, 1);
          R(g, L, cx + front - 2, sy + i, 2, 1);
          if (i === len - 1 || i === len) R(g, S, cx - back + 1, sy + i, Math.max(2, front + back - 2), 1);
        }
        // mũ trùm gập sau gáy
        disc(g, C, cx - 4, sy, 4, 3); R(g, L, cx - 6, sy - 2, 4, 1); R(g, D, cx - 7, sy + 1, 5, 1);
        return;
      }
      // trước (0) hoặc sau (1): dáng chữ A thanh thoát + đuôi én xẻ chữ V
      for (let i = 0; i < len + 2; i++) {
        const t = i / (len + 1), hw = Math.round(half + 1 + t * 5.2);
        const vGap = i > len - 4 ? (i - (len - 4)) * 2 : 0;   // xẻ chữ V ở gấu áo
        for (let x = cx - hw; x <= cx + hw; x++) {
          if (vGap > 0 && Math.abs(x - cx) < vGap) continue;
          const edge = Math.abs(x - cx) >= hw - 1, fold = (x === cx - 4 || x === cx + 3 || (dir === 1 && x === cx)) && i > 3;
          let col = C;
          if (edge) col = x > cx ? SD : S;
          else if (i >= len - 1 || (vGap > 0 && Math.abs(x - cx) === vGap)) col = S;
          else if (fold) col = D;
          else if (x < cx - hw + 3 && i < len - 2) col = L;
          else if (x > cx + hw - 4) col = D;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      // cổ khăn/mũ trùm gập sau vai
      if (dir === 1) {
        disc(g, D, cx, sy + 2, half + 1, 3); disc(g, C, cx, sy + 1, half, 2);
        R(g, L, cx - half + 2, sy - 1, half * 2 - 4, 1);
        // huy hiệu mũi tên bạc sau lưng
        pxArc(g, S, cx - 3, sy + 8, cx, sy + 5); pxArc(g, S, cx + 3, sy + 8, cx, sy + 5);
        R(g, G, cx, sy + 8, 1, 3);
      } else {
        R(g, DD, cx - half, sy - 1, half * 2, 3); R(g, C, cx - half + 1, sy - 2, half * 2 - 2, 2);
      }
    },
    "ao-huyetnguyet"(g, dir, len, half) {
      const cx = 28, sy = 14, C = "#A81C2C", L = "#D93244", D = "#68101C", IN = "#360A14", G = "#EBB93F", GL = "#FFF0A0", GD = "#A67618";
      if (dir === 2) {
        // cổ đứng cao quý tộc ngả nhẹ ra sau
        for (let j = 0; j < 7; j++) { R(g, j < 2 ? G : D, cx - 3 - Math.floor(j * 0.7), sy - j, 5, 1); R(g, L, cx - 1 - Math.floor(j * 0.5), sy - j, 2, 1); }
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(6 + t * 12), front = Math.round(2 - t * 4);
          const wave = Math.round(Math.sin(i * 1.1) * 1);
          R(g, C, cx - back + wave, sy + i, Math.max(3, front + back), 1);
          R(g, IN, cx - back + wave, sy + i, 2, 1);
          R(g, i === len + 1 ? G : L, cx + front - 2, sy + i, 2, 1);
        }
        R(g, G, cx - 17, sy + len + 1, 12, 1);
        return;
      }
      // cổ đứng cao xòe uy quyền (nhô lên trên vai 6px!)
      for (let j = 1; j <= 6; j++) {
        const cw = half - 2 + Math.round(j * 0.85);
        R(g, dir === 0 ? L : D, cx - cw, sy - j, cw * 2 + 1, 1);
        if (dir === 0) R(g, IN, cx - cw + 2, sy - j, (cw - 2) * 2 + 1, 1);
        R(g, j === 6 ? GL : G, cx - cw, sy - j, 1, 1); R(g, j === 6 ? GL : G, cx + cw, sy - j, 1, 1);
        if (j === 6) R(g, G, cx - cw, sy - j, cw * 2 + 1, 1);
      }
      // thân áo xòe rộng + gấu cánh dơi 5 mũi nhọn viền vàng
      for (let i = 0; i < len + 3; i++) {
        const t = i / (len + 2), hw = Math.round(half + 1 + t * 5.8);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const dx = Math.abs(x - cx);
          // tạo đường gấu uốn lượn 5 mũi kiểu cánh dơi ở 4 hàng cuối
          const u = dx / Math.max(1, hw);
          const maxRow = len + (u < 0.16 ? 2 : u < 0.45 ? 0 : u < 0.72 ? 2 : u < 0.88 ? 0 : 2);
          if (i > maxRow) continue;
          const isHem = i === maxRow, isEdge = dx >= hw - 1;
          let col = dir === 0 ? (dx < hw - 3 ? IN : C) : C;
          if (isEdge || isHem) col = x > cx ? GD : G;
          else if (dir === 1 && (dx === 4 || dx === 9) && i > 2) col = D;
          else if (dir === 1 && x < cx - hw + 4) col = L;
          else if (dir === 1 && x > cx + hw - 4) col = D;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      if (dir === 1) {
        // vai viền vàng + biểu tượng trăng khuyết huyết nguyệt sau lưng
        R(g, G, cx - half, sy, half * 2 + 1, 1); R(g, GL, cx - half + 2, sy, half * 2 - 4, 1);
        disc(g, G, cx, sy + 7, 3, 3); disc(g, C, cx + 1, sy + 7, 2, 2);
        R(g, "#FF4B6E", cx + 1, sy + 7, 1, 1); R(g, GL, cx - 2, sy + 6, 1, 2);
      }
    },
    "ao-nganha"(g, dir, len, half) {
      const cx = 28, sy = 14, N0 = "#161844", N1 = "#292770", N2 = "#5434A2", N3 = "#8B44C4", N4 = "#C06CE8";
      const S1 = "#CBD5EC", S2 = "#F4F8FF", CY = "#7BE8FF", ST = "#FFF6B8";
      if (dir === 2) {
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(6 + t * 12), front = Math.round(2 - t * 3);
          const col = t < 0.28 ? N0 : t < 0.56 ? N1 : t < 0.82 ? N2 : N3;
          R(g, col, cx - back, sy + i, Math.max(3, front + back), 1);
          R(g, S1, cx - back, sy + i, 1, 1);
          if (i >= len) R(g, t > 0.9 ? N4 : S1, cx - back + 1, sy + i, Math.max(2, front + back - 1), 1);
        }
        for (const [dx, dy, c] of [[-7, 4, ST], [-11, 9, CY], [-8, 13, S2], [-14, 15, ST], [-5, 11, CY]]) R(g, c, cx + dx, sy + Math.min(dy, len), 1, 1);
        return;
      }
      // thân áo vũ trụ chuyển sắc 4 tầng tím lam + ánh sao
      for (let i = 0; i < len + 3; i++) {
        const t = i / (len + 2), hw = Math.round(half + 1 + t * 6.2);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const dx = Math.abs(x - cx);
          const wave = Math.round(Math.sin(x * 0.65) * 1);
          if (i > len + 1 + wave) continue;
          const isHem = i === len + 1 + wave, isEdge = dx >= hw - 1;
          let col = t < 0.25 ? N0 : t < 0.54 ? N1 : t < 0.8 ? N2 : N3;
          if (isEdge) col = x < cx ? S2 : S1;
          else if (isHem) col = dx % 3 === 0 ? CY : N4;
          else if (dir === 1 && (dx === 5 || dx === 10) && i > 3) col = N0;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      // dải sao lấp lánh trên thân áo
      const stars = [[-8, 5, S2], [7, 4, CY], [-11, 11, ST], [10, 10, S2], [-6, 15, CY], [8, 16, ST], [-13, 17, S2], [12, 17, CY], [-2, 13, ST], [3, 15, S2]];
      for (const [dx, dy, c] of stars) if (dy <= len) R(g, c, cx + dx, sy + dy, 1, 1);
      // vai áo choàng ngân hà viền bạc + mặt trăng bạc sau lưng
      if (dir === 1) {
        R(g, S2, cx - half, sy, half * 2 + 1, 1); R(g, N0, cx - half + 1, sy + 1, half * 2 - 1, 2);
        disc(g, S2, cx - 1, sy + 7, 3, 3); disc(g, N1, cx + 1, sy + 6, 2, 3);
        R(g, ST, cx + 2, sy + 6, 1, 1); R(g, CY, cx + 2, sy + 5, 1, 1); R(g, CY, cx + 2, sy + 7, 1, 1); R(g, CY, cx + 1, sy + 6, 1, 1); R(g, CY, cx + 3, sy + 6, 1, 1);
      } else {
        R(g, S1, cx - half - 1, sy - 1, half * 2 + 3, 1);
      }
    },
    "ao-phuong"(g, dir, len, half) {
      const cx = 28, sy = 14, G0 = "#FFF5B0", G1 = "#FFCA28", O1 = "#FF7A1A", R1 = "#D92B2B", R2 = "#8C1622";
      if (dir === 2) {
        drawPhoenixWing(g, cx + 1, sy, -1, len);
        R(g, G1, cx - 1, sy + 2, 3, 4); R(g, G0, cx, sy + 2, 1, 2);
        return;
      }
      drawPhoenixWing(g, cx, sy, -1, len);
      drawPhoenixWing(g, cx, sy, 1, len);
      // khớp cánh rực lửa giữa lưng
      R(g, R2, cx - 4, sy + 1, 9, 5); R(g, R1, cx - 3, sy + 1, 7, 4); R(g, O1, cx - 2, sy + 2, 5, 3);
      R(g, G1, cx - 1, sy + 2, 3, 3); R(g, G0, cx, sy + 2, 1, 2);
      if (dir === 1) { R(g, G1, cx - 1, sy + 6, 3, 3); R(g, O1, cx, sy + 9, 1, 2); }
    },
    "ao-loithan"(g, dir, len, half) {
      const cx = 28, sy = 14, B0 = "#10172B", B1 = "#1B2E5C", B2 = "#2A4A8C", C1 = "#22C8F0", C2 = "#7CF2FF", W1 = "#ECFEFF", G1 = "#F5C838", GL = "#FFF2A8";
      if (dir === 2) {
        drawStormWing(g, cx + 1, sy, -1, len);
        // cổ nhọn lôi thần + áo choàng bão tố bay ra sau
        for (let j = 0; j < 6; j++) R(g, j > 3 ? G1 : B1, cx - 2 - Math.floor(j * 0.6), sy - j, 4, 1);
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(5 + t * 11), front = Math.round(2 - t * 3);
          const jag = i > len - 3 ? ((i * 3) % 3) : 0;
          R(g, i > len - 2 ? C1 : B1, cx - back + jag, sy + i, Math.max(3, front + back - jag), 1);
          R(g, B0, cx - back + jag, sy + i, 2, 1);
          if (i >= len) R(g, C2, cx - back + jag, sy + i, Math.max(2, front + back - jag), 1);
        }
        return;
      }
      // đôi cánh sét năng lượng xòe hai bên sau áo choàng!
      drawStormWing(g, cx, sy, -1, len);
      drawStormWing(g, cx, sy, 1, len);
      // cổ đứng nhọn viền vàng-xanh lôi thần
      for (let j = 1; j <= 5; j++) {
        const cw = half - 2 + Math.round(j * 0.8);
        R(g, B1, cx - cw, sy - j, cw * 2 + 1, 1);
        R(g, j === 5 ? GL : G1, cx - cw, sy - j, 1, 1); R(g, j === 5 ? GL : G1, cx + cw, sy - j, 1, 1);
        if (j >= 4) { R(g, C2, cx - cw + 1, sy - j, 1, 1); R(g, C2, cx + cw - 1, sy - j, 1, 1); }
      }
      // thân áo choàng đế vương bão tố gấu xé tia sét phát sáng cyan
      for (let i = 0; i < len + 3; i++) {
        const t = i / (len + 2), hw = Math.round(half + t * 4.5);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const dx = Math.abs(x - cx);
          const jag = ((dx * 5 + 3) % 4) === 0 ? 2 : ((dx * 3) % 3) === 0 ? 1 : -1;
          if (i > len + jag) continue;
          const isHem = i >= len + jag - 1, isEdge = dx >= hw - 1;
          let col = B1;
          if (isHem) col = i === len + jag ? W1 : C1;
          else if (isEdge) col = i < 6 ? G1 : C1;
          else if (dir === 1 && (dx === 4 || dx === 8) && i > 2) col = B0;
          else if (dir === 1 && x < cx - hw + 3) col = B2;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      // dấu ấn tia sét vàng-xanh phát sáng sau lưng
      if (dir === 1) {
        R(g, G1, cx - half + 1, sy, half * 2 - 1, 1); R(g, GL, cx - 3, sy, 7, 1);
        const bolt = [[1, 3], [0, 4], [-1, 5], [-2, 6], [-1, 6], [0, 6], [1, 6], [2, 6], [1, 7], [0, 8], [-1, 9], [-2, 10]];
        for (const [bx, by] of bolt) { R(g, C2, cx + bx - 1, sy + by, 3, 1); R(g, G1, cx + bx, sy + by, 1, 1); }
        R(g, W1, cx, sy + 6, 1, 1); R(g, GL, cx + 1, sy + 3, 1, 1);
      }
    },
    "ao-anhdao"(g, dir, len, half) {
      const cx = 28, sy = 14, P0 = "#FFF0F6", P1 = "#F9A8D4", P2 = "#EC4899", P3 = "#BE185D", G = "#FDE047";
      if (dir === 2) {
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(6 + t * 11 + Math.sin(t * 2.5) * 2), front = Math.round(2 - t * 3);
          R(g, t < 0.3 ? P0 : t < 0.72 ? P1 : P2, cx - back, sy + i, Math.max(3, front + back), 1);
          R(g, P3, cx - back, sy + i, 1, 1);
          if (i >= len) R(g, G, cx - back + 1, sy + i, Math.max(2, front + back - 1), 1);
        }
        R(g, P0, cx - 9, sy + 7, 2, 2); R(g, G, cx - 9, sy + 8, 1, 1);
        return;
      }
      for (let i = 0; i < len + 2; i++) {
        const t = i / (len + 1), hw = Math.round(half + 1 + t * 5.6);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const dx = Math.abs(x - cx), wave = Math.round(Math.cos(dx * 0.65) * 1);
          if (i > len + 1 + wave) continue;
          const isHem = i === len + 1 + wave, isEdge = dx >= hw - 1;
          let col = t < 0.25 ? P0 : t < 0.7 ? P1 : P2;
          if (isEdge) col = P0;
          else if (isHem) col = G;
          else if (dir === 1 && (dx === 4 || dx === 9) && i > 3) col = P2;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      if (dir === 1) {
        // hoa anh đào 5 cánh thêu giữa lưng
        for (const [bx, by] of [[0, 7], [-6, 12], [6, 11]]) {
          R(g, P0, cx + bx - 1, sy + by, 3, 1); R(g, P0, cx + bx, sy + by - 1, 1, 3); R(g, G, cx + bx, sy + by, 1, 1);
        }
      }
    },
    "ao-bangtuyet"(g, dir, len, half) {
      const cx = 28, sy = 14, I0 = "#ECFEFF", I1 = "#7DD3FC", I2 = "#0284C7", I3 = "#1E3A8A", W = "#FFFFFF";
      if (dir === 2) {
        for (let i = 0; i < len + 2; i++) {
          const t = i / (len + 1), back = Math.round(6 + t * 12), front = Math.round(2 - t * 3);
          R(g, t < 0.25 ? I1 : t < 0.7 ? I2 : I3, cx - back, sy + i, Math.max(3, front + back), 1);
          if (i < 3) R(g, W, cx - back, sy + i, Math.max(3, front + back), 1);
          if (i >= len) R(g, I0, cx - back, sy + i, Math.max(3, front + back), 1);
        }
        return;
      }
      // cổ lông tuyết trắng dày ấm
      R(g, W, cx - half - 1, sy - 1, half * 2 + 3, 3); R(g, I0, cx - half, sy + 1, half * 2 + 1, 1);
      for (let i = 2; i < len + 3; i++) {
        const t = i / (len + 2), hw = Math.round(half + 1 + t * 5.8);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const dx = Math.abs(x - cx), jag = (dx % 4 === 0) ? 2 : 0;
          if (i > len + jag) continue;
          const isHem = i >= len + jag - 1, isEdge = dx >= hw - 1;
          let col = t < 0.45 ? I2 : I3;
          if (isHem) col = W;
          else if (isEdge) col = I1;
          else if (dir === 1 && dx < 4 && i > 4 && i < 12) col = I1;
          R(g, col, x, sy + i, 1, 1);
        }
      }
      if (dir === 1) {
        // bông tuyết 6 cánh trắng sau lưng
        R(g, W, cx, sy + 5, 1, 7); R(g, W, cx - 3, sy + 8, 7, 1);
        R(g, I0, cx - 2, sy + 6, 1, 1); R(g, I0, cx + 2, sy + 6, 1, 1); R(g, I0, cx - 2, sy + 10, 1, 1); R(g, I0, cx + 2, sy + 10, 1, 1);
      }
    },
    "ao-buom"(g, dir, len, half) {
      const cx = 28, sy = 14;
      const drawBfly = side => {
        // cánh trên bướm tiên cầu vồng (hồng - tím - xanh ngọc)
        disc(g, "#A855F7", cx + side * 12, sy - 1, 9, 6);
        disc(g, "#F472B6", cx + side * 11, sy - 2, 7, 5);
        disc(g, "#67E8F9", cx + side * 13, sy - 3, 4, 3);
        R(g, "#FFFFFF", cx + side * 14, sy - 4, 2, 2);
        R(g, "#FEF08A", cx + side * 9, sy, 2, 1);
        // cánh dưới nhỏ duyên dáng
        disc(g, "#818CF8", cx + side * 9, sy + 8, 6, 5);
        disc(g, "#F9A8D4", cx + side * 9, sy + 7, 4, 3);
        R(g, "#FFFFFF", cx + side * 10, sy + 9, 2, 1);
      };
      if (dir === 2) { drawBfly(-1); return; }
      drawBfly(-1); drawBfly(1);
      R(g, "#FDE047", cx - 1, sy + 1, 3, 7); R(g, "#FFFFFF", cx, sy + 2, 1, 4);
    },
    "ao-thienthan"(g, dir, len, half) {
      const cx = 28, sy = 14;
      const drawAngel = side => {
        const s = side;
        for (let t = 0; t <= 20; t++) {
          const x = cx + s * (3 + t);
          const arch = t < 9 ? Math.round(-t * 1.1) : Math.round(-10 + (t - 9) * 0.65);
          const thick = t < 5 ? 5 : t < 12 ? 6 : t < 17 ? 4 : Math.max(1, 21 - t);
          for (let d = 0; d < thick; d++) {
            const y = sy + 2 + arch + d;
            R(g, d === 0 ? "#FDE047" : d < 3 ? "#FFFFFF" : d < 5 ? "#E0F2FE" : "#BAE6FD", x, y, 1, 1);
          }
        }
        const feathers = [[13, -4, 23, -5], [12, -1, 23, 0], [11, 2, 21, 5], [9, 5, 18, 10], [7, 8, 14, Math.min(16, len)]];
        for (const [x0, y0, x1, y1] of feathers) {
          for (let i = 0; i <= 12; i++) {
            const u = i / 12;
            const px = Math.round(cx + s * (x0 + (x1 - x0) * u)), py = Math.round(sy + y0 + (y1 - y0) * u);
            R(g, u < 0.65 ? "#FFFFFF" : u < 0.88 ? "#E0F2FE" : "#FDE047", px, py, u > 0.82 ? 1 : 2, u > 0.85 ? 1 : 2);
          }
        }
      };
      if (dir === 2) { drawAngel(-1); return; }
      drawAngel(-1); drawAngel(1);
      R(g, "#FDE047", cx - 3, sy + 1, 7, 4); R(g, "#FFFFFF", cx - 2, sy + 2, 5, 2);
    },
  };
  const capeCache = new Map();
  function capeImg(id, dir, len, half) {
    const k = id + "|" + dir + "|" + len + "|" + half;
    if (!capeCache.has(k)) {
      const c = mk(56, 48), g = c.getContext("2d");
      CAPE_ART[id](g, dir, len, half);
      capeCache.set(k, outline(c, OUT));
    }
    return capeCache.get(k);
  }
  const capeFrontCache = new Map();
  function capeFrontImg(id) {                            // cổ áo / khóa cài tinh gọn phía trước ngực (có viền sắc nét, không đè tay)
    if (capeFrontCache.has(id)) return capeFrontCache.get(id);
    const c = mk(32, 16), g = c.getContext("2d"), cx = 16, sy = 6;
    if (id === "ao-hiepkhach") {
      R(g, "#266D52", cx - 5, sy, 10, 3); R(g, "#449E78", cx - 4, sy, 8, 1); R(g, "#154332", cx - 4, sy + 2, 8, 1);
      R(g, "#5A3921", cx - 1, sy + 1, 3, 2); R(g, "#F2C94C", cx, sy + 1, 1, 1);
    } else if (id === "ao-huyetnguyet") {
      R(g, "#EBB93F", cx - 5, sy, 2, 2); R(g, "#EBB93F", cx + 3, sy, 2, 2);
      R(g, "#EBB93F", cx - 3, sy + 1, 6, 1); R(g, "#FFF0A0", cx - 1, sy + 1, 2, 2); R(g, "#FF3B66", cx, sy + 1, 1, 1);
    } else if (id === "ao-nganha") {
      R(g, "#292770", cx - 5, sy, 10, 2); R(g, "#CBD5EC", cx - 5, sy + 2, 10, 1);
      R(g, "#7BE8FF", cx - 1, sy + 1, 2, 2); R(g, "#FFF8D6", cx, sy + 1, 1, 1);
    } else if (id === "ao-phuong") {
      R(g, "#FF7A1A", cx - 2, sy + 1, 4, 2); R(g, "#FFCA28", cx - 1, sy, 2, 3); R(g, "#FFF5B0", cx, sy + 1, 1, 1);
    } else if (id === "ao-anhdao") {
      R(g, "#F9A8D4", cx - 5, sy, 10, 2); R(g, "#FFF0F6", cx - 4, sy, 8, 1); R(g, "#FDE047", cx - 1, sy + 1, 2, 2);
    } else if (id === "ao-bangtuyet") {
      R(g, "#FFFFFF", cx - 5, sy, 10, 3); R(g, "#7DD3FC", cx - 1, sy + 1, 2, 2);
    } else if (id === "ao-buom") {
      R(g, "#F472B6", cx - 2, sy + 1, 4, 2); R(g, "#67E8F9", cx - 1, sy, 2, 3);
    } else if (id === "ao-thienthan") {
      R(g, "#FDE047", cx - 3, sy, 6, 2); R(g, "#FFFFFF", cx - 1, sy + 1, 2, 2);
    } else if (id === "ao-loithan") {
      R(g, "#1B2E5C", cx - 5, sy, 10, 2); R(g, "#F5C838", cx - 5, sy, 2, 2); R(g, "#F5C838", cx + 3, sy, 2, 2);
      R(g, "#38E8FF", cx - 2, sy + 1, 4, 2); R(g, "#ECFEFF", cx - 1, sy + 1, 2, 1);
    }
    const oc = outline(c, OUT);
    capeFrontCache.set(id, oc);
    return oc;
  }
  function drawCapeBack(g, id, a, X, Y, dir) {
    const [top, len, half] = a.cape, im = capeImg(id, dir, len, half);
    g.drawImage(im, Math.round(X + (a.cx ?? 16) - 28), Math.round(Y + top - 14));
  }
  function drawCapeFront(g, id, a, X, Y) {
    const [top] = a.cape, im = capeFrontImg(id);
    g.drawImage(im, Math.round(X + (a.cx ?? 16) - 16), Math.round(Y + top - 5));
  }

  // ===== đồ trang trí vườn: 2 điểm ảnh = 1 đơn vị bản đồ, đặt theo ô của vườn 6 x 4 ô (4 x 2 ô trồng cây nằm giữa, viền 1 ô quanh) =====
  const W1 = "#B98B53", W2 = "#D9B07A", W3 = "#8A5A2B", W4 = "#5E3B1B", DINK = [42, 29, 23];
  const DECOR_ART = {
    rao() {                                                          // 8 đoạn liền nhau khớp mép trước vườn 8 x 5 ô
      const c = mk(256, 32), g = c.getContext("2d");
      for (const y of [10, 19]) { R(g, W1, 0, y, 256, 4); R(g, W2, 0, y, 256, 1); R(g, W3, 0, y + 3, 256, 1); }
      for (let i = 0; i < 8; i++) {
        const x = 13 + 32 * i;
        R(g, W1, x, 6, 6, 22); R(g, W2, x, 6, 1, 21); R(g, W3, x + 4, 5, 2, 23); R(g, W1, x + 1, 4, 4, 2); R(g, W2, x + 1, 4, 1, 2); R(g, W1, x + 2, 3, 2, 1);
        R(g, W4, x + 2, 12, 1, 1); R(g, W4, x + 2, 21, 1, 1);        // đinh
      }
      outline(c, DINK); R(c.getContext("2d"), "rgba(30,20,10,.22)", 0, 29, 256, 2);
      return c;
    },
    den() {                                                          // cột gỗ, tay móc, đèn giấy đỏ cam có quầng sáng
      const c = mk(40, 56), g = c.getContext("2d");
      R(g, W3, 4, 14, 5, 38); R(g, W1, 4, 14, 2, 38); R(g, "#7B7B86", 1, 51, 11, 4); R(g, "#A8A8B4", 1, 51, 11, 1);
      R(g, W3, 4, 10, 22, 3); R(g, W1, 4, 10, 22, 1); R(g, W4, 24, 12, 2, 3); R(g, "#3A2A1A", 23, 13, 1, 5);
      R(g, W4, 19, 17, 9, 2); disc(g, "#C9402A", 23, 25, 5, 6); disc(g, "#E8553A", 22, 25, 4, 5); R(g, "#FF9A3C", 21, 21, 3, 8); R(g, "#FFE08A", 21, 23, 2, 4);
      R(g, W4, 19, 31, 9, 2); R(g, "#C0392B", 23, 33, 1, 4);
      outline(c, DINK);
      const gg = c.getContext("2d"); disc(gg, "rgba(255,214,120,.13)", 23, 25, 15, 15); disc(gg, "rgba(255,226,150,.16)", 23, 25, 10, 10);
      return c;
    },
    bunhin() {                                                       // cọc + áo ca-rô vá, đầu bao tải thêu mặt, mũ rơm, chú quạ đậu tay
      const c = mk(32, 64), g = c.getContext("2d");
      R(g, W3, 14, 24, 4, 38); R(g, W1, 14, 24, 2, 38); R(g, W3, 2, 27, 28, 3); R(g, W1, 2, 27, 28, 1);
      R(g, "#4E77B5", 8, 25, 16, 19); R(g, "#3A5C94", 20, 25, 4, 19);
      for (const y of [30, 37]) R(g, "#6F97D2", 8, y, 16, 1);
      for (const x of [12, 17]) R(g, "#6F97D2", x, 25, 1, 19);
      R(g, "#E8C14A", 10, 33, 5, 5); R(g, "#C79A3B", 10, 37, 5, 1); R(g, "#7A5A1A", 10, 33, 5, 1); R(g, "#7A5A1A", 12, 34, 1, 3);
      R(g, "#8A6A3D", 9, 44, 6, 14); R(g, "#8A6A3D", 17, 44, 6, 14); R(g, "#6B4F2A", 13, 44, 4, 6); R(g, "#6B4F2A", 12, 44, 3, 14); R(g, "#C79A3B", 19, 50, 3, 3);
      R(g, "#E9C46A", 0, 25, 4, 7); R(g, "#C79A3B", 1, 28, 1, 4); R(g, "#E9C46A", 28, 25, 4, 7); R(g, "#C79A3B", 30, 28, 1, 4);
      R(g, "#E9C46A", 7, 58, 8, 4); R(g, "#E9C46A", 17, 58, 8, 4); R(g, "#C79A3B", 9, 60, 1, 2); R(g, "#C79A3B", 20, 60, 1, 2);
      R(g, "#E9C46A", 12, 22, 8, 4);
      disc(g, "#D9B97A", 16, 15, 8, 8); R(g, "#B99655", 21, 9, 3, 12);
      for (const [x, y] of [[11, 12], [19, 12]]) { R(g, "#2A1D17", x, y, 1, 1); R(g, "#2A1D17", x + 2, y, 1, 1); R(g, "#2A1D17", x + 1, y + 1, 1, 1); R(g, "#2A1D17", x, y + 2, 1, 1); R(g, "#2A1D17", x + 2, y + 2, 1, 1); }
      for (const x of [11, 13, 15, 17, 19, 21]) R(g, "#2A1D17", x, 20 - (x > 12 && x < 20 ? 0 : 1), 1, 1);
      R(g, "#B99655", 15, 14, 2, 3);
      disc(g, "#C79A3B", 16, 8, 13, 2); disc(g, "#E9C46A", 16, 7, 12, 2); R(g, "#E9C46A", 9, 0, 14, 7); R(g, "#C79A3B", 20, 0, 3, 7); R(g, "#C0392B", 9, 5, 14, 2); R(g, "#FFE9A0", 11, 1, 5, 1);
      R(g, "#23232B", 22, 21, 7, 5); R(g, "#23232B", 26, 19, 3, 3); R(g, "#F2A93B", 29, 20, 2, 1); R(g, "#E8E8F0", 27, 20, 1, 1); R(g, "#23232B", 24, 26, 1, 1); R(g, "#23232B", 26, 26, 1, 1);
      return outline(c, DINK);
    },
    "ao-nho"() {                                                     // ao hình bầu dục: bờ bùn, nước ba tầng màu, lá sen, hoa sen, cỏ lác
      const c = mk(32, 64), g = c.getContext("2d");
      disc(g, "#6B4A2B", 16, 33, 15, 29); disc(g, "#2F78B0", 16, 33, 13, 27); disc(g, "#3F8FC8", 16, 32, 12, 25); disc(g, "#4DA3D9", 15, 30, 10, 22);
      for (const [x, y, w] of [[9, 14, 7], [17, 20, 5], [8, 30, 5], [18, 38, 6], [11, 50, 7]]) { R(g, "#8CD3F0", x, y, w, 1); R(g, "#BDE7F8", x + 1, y, Math.max(1, w - 4), 1); }
      disc(g, "#2E7A32", 12, 42, 5, 3); disc(g, "#3F9A3A", 11, 41, 4, 2); R(g, "#4DA3D9", 12, 40, 5, 1); R(g, "#6FCF5E", 8, 41, 2, 1);
      disc(g, "#2E7A32", 20, 22, 4, 2); disc(g, "#3F9A3A", 19, 21, 3, 1);
      disc(g, "#E96A9A", 18, 27, 3, 2); R(g, "#F9A8C8", 17, 25, 3, 2); R(g, "#FFE08A", 18, 26, 1, 1); R(g, "#F9A8C8", 15, 27, 1, 2);
      for (const [x, h] of [[5, 14], [8, 18], [24, 12]]) { R(g, "#3A7D2C", x, 6 + (18 - h), 1, h); R(g, "#7A4A26", x - 1, 4 + (18 - h), 3, 5); R(g, "#9A6A3C", x - 1, 4 + (18 - h), 1, 4); }
      return outline(c, DINK);
    },
    "cay-anhdao"() {                                                 // cây hoa anh đào hồng rực
      const c = mk(48, 64), g = c.getContext("2d");
      R(g, "#5C3A21", 21, 34, 6, 26); R(g, "#7A4E2D", 22, 34, 3, 25); R(g, "#422714", 25, 34, 2, 26);
      R(g, "#5C3A21", 16, 32, 8, 3); R(g, "#5C3A21", 25, 30, 8, 3);
      disc(g, "#DB2777", 24, 22, 18, 13); disc(g, "#F472B6", 22, 20, 16, 11);
      disc(g, "#FBCFE8", 19, 17, 11, 8); disc(g, "#F9A8D4", 31, 20, 9, 7);
      for (const [x, y] of [[14, 15], [22, 12], [29, 16], [18, 24], [33, 22], [11, 22]]) { R(g, "#FFF0F6", x, y, 2, 2); R(g, "#FDE047", x + 1, y + 1, 1, 1); }
      return outline(c, DINK);
    },
    "dai-phun"() {                                                   // đài phun nước đá cẩm thạch cổ điển
      const c = mk(40, 48), g = c.getContext("2d");
      disc(g, "#64748B", 20, 38, 17, 8); disc(g, "#CBD5E1", 20, 36, 16, 7);
      disc(g, "#0284C7", 20, 36, 13, 5); disc(g, "#38BDF8", 20, 35, 11, 4);
      R(g, "#94A3B8", 17, 18, 6, 18); R(g, "#E2E8F0", 18, 18, 3, 17);
      disc(g, "#CBD5E1", 20, 22, 9, 4); disc(g, "#38BDF8", 20, 22, 7, 2);
      disc(g, "#F1F5F9", 20, 14, 4, 3);
      R(g, "#BAE6FD", 19, 7, 2, 7); R(g, "#FFFFFF", 19, 6, 2, 2);
      return outline(c, DINK);
    },
    "cong-hoa"() {                                                   // cổng vòm gỗ phủ hoa hồng & dây leo
      const c = mk(64, 56), g = c.getContext("2d");
      R(g, W3, 6, 18, 6, 36); R(g, W1, 7, 18, 3, 36); R(g, W3, 52, 18, 6, 36); R(g, W1, 53, 18, 3, 36);
      for (let x = 6; x <= 57; x++) {
        const u = (x - 32) / 26, y = Math.round(6 + u * u * 14);
        R(g, W3, x, y, 1, 6); R(g, W1, x, y, 1, 3);
        if (x % 3 === 0) { R(g, "#22C55E", x - 1, y - 1, 3, 3); R(g, "#15803D", x, y + 2, 2, 2); }
      }
      for (const [rx, ry] of [[10, 16], [18, 9], [26, 6], [36, 6], [45, 9], [53, 16], [8, 30], [54, 32]]) {
        disc(g, "#E11D48", rx, ry, 3, 2); R(g, "#FB7185", rx - 1, ry - 1, 2, 2); R(g, "#FFE4E6", rx - 1, ry - 1, 1, 1);
      }
      return outline(c, DINK);
    },
    "pha-le"() {                                                     // trụ pha lê ma thuật lơ lửng trên bệ đá cổ
      const c = mk(36, 56), g = c.getContext("2d");
      disc(g, "#475569", 18, 48, 12, 5); disc(g, "#94A3B8", 18, 45, 10, 4); R(g, "#64748B", 10, 38, 16, 8);
      R(g, "#38BDF8", 13, 41, 10, 2);
      // tinh thể pha lê tím-cyan nhọn 2 đầu
      for (let i = 0; i < 12; i++) {
        const hw = i < 6 ? i + 1 : 12 - i;
        R(g, "#7C3AED", 18 - hw, 10 + i * 2, hw * 2, 2);
        R(g, "#C084FC", 18 - hw + 1, 10 + i * 2, Math.max(1, hw), 2);
        R(g, "#67E8F9", 18 - Math.max(1, Math.floor(hw / 2)), 10 + i * 2, 2, 2);
      }
      R(g, "#FFFFFF", 17, 15, 2, 5);
      return outline(c, DINK);
    },
  };
  // spots: [cột ô, hàng ô tính từ mép trên vườn 8 x 5 tới đáy hình, lật ngang?]; ground: nằm sát đất, người đi đè lên
  const DECOR = {
    rao: { spots: [[0, 5]] },
    den: { spots: [[0, 1, false], [7, 1, true]] },
    bunhin: { spots: [[7, 4]] },
    "ao-nho": { spots: [[0, 4]], ground: true },
    "cay-anhdao": { spots: [[7, 2]] },
    "dai-phun": { spots: [[3.4, 1.3]] },
    "cong-hoa": { spots: [[3, 5.1]] },
    "pha-le": { spots: [[0, 2]] },
  };
  const decorImgs = {};
  const decor = id => {
    if (!DECOR[id]) return null;
    const im = (decorImgs[id] ||= [DECOR_ART[id](), null]);
    return { ...DECOR[id], id, img: im[0], flipped: () => (im[1] ||= flip(im[0])) };
  };

  // đồ tự có của từng nhân vật (h mũ, c áo choàng, g kính): đeo đồ cùng loại ở cửa hàng thì bỏ đồ này đi cho khỏi chồng lên nhau
  const OWN = { n10: "g", n11: "g", n12: "g" };

  // ===== ghép nhân vật + đồ đang đeo =====
  const cache = new Map();
  const wornKey = w => (w ? (w.hat || "") + "|" + (w.glasses || "") + "|" + (w.cape || "") + "|" + (w.armor || "") + "|" + (w.weapon || "") : "||||");
  const has = (w, slot) => w && w[slot] && ITEM[w[slot]] && ITEM[w[slot]].slot === slot;
  function look(kind, dir, frame, w) {
    const a = AN[kind] || HUM, arm = has(w, "armor") ? w.armor : "", wp = has(w, "weapon") ? w.weapon : "";
    if (!has(w, "hat") && !has(w, "glasses") && !has(w, "cape") && !arm && !wp) return SHEET[kind][dir][frame];
    const key = kind + "|" + dir + "|" + frame + "|" + wornKey({ ...w, armor: arm, weapon: wp });
    let c = cache.get(key);
    if (c) return c;
    const src = dir === 3 ? 2 : dir, own = OWN[kind] || "";
    const strip = { hat: has(w, "hat") && own.includes("h"), cape: has(w, "cape") && own.includes("c"), glasses: has(w, "glasses") && own.includes("g") };
    const base = strip.hat || strip.cape || strip.glasses ? bare(kind, src, frame, strip) : SHEET[kind][src][frame];
    c = mk(base.width + PADX * 2, base.height + EXT);
    const g = c.getContext("2d"), X = O + PADX, Y = O + EXT, by = a.bob && frame ? -1 : 0, bx = a.dx ? (frame === 1 ? -1 : frame === 2 ? 1 : 0) : 0;
    if (has(w, "cape") && src !== 1 && a.capeOver !== src) drawCapeBack(g, w.cape, a, X + bx, Y, src);
    g.drawImage(base, PADX, EXT);
    if (arm) Gear.armor(g, arm, X + bx, Y, src, a);
    if (has(w, "cape")) { if (src === 1 || a.capeOver === src) drawCapeBack(g, w.cape, a, X + bx, Y, src); else if (src === 0) drawCapeFront(g, w.cape, a, X + bx, Y); }
    if (wp) Gear.weapon(g, wp, X + bx, Y, src, frame, a);
    if (has(w, "glasses") && src !== 1) (src === 2 ? glassesSide : glassesFront)(g, w.glasses, a, X + bx, Y, by);
    if (has(w, "hat")) { const [hx, hy, hw, hs = 1] = a.hat, im = hatImg(w.hat, hw); g.drawImage(im, Math.round(X + bx + hx + (src === 2 ? hs : 0) - 26), Math.round(Y + hy + by - 28)); }
    if (dir === 3) c = flip(c);
    cache.set(key, c);
    return c;
  }
  const tagUp = w => (has(w, "hat") ? ITEM[w.hat].up : 0);   // ô bản đồ: nhãn tên nhích lên khỏi mũ
  const isFlying = w => has(w, "cape") && (w.cape === "ao-loithan" || w.cape === "ao-thienthan" || w.cape === "ao-buom");

  // ===== Hiệu ứng động thời gian thực cho Kính, Áo choàng/Cánh, Áo giáp & Kiếm =====
  function drawEffects(g, x, y, lift, w, t, camX, camY) {
    if (!w) return;
    const sx = Math.round(x) - camX, sy = Math.round(y) - camY, topY = sy - lift;
    const star4 = (px, py, col, r = 2) => { g.fillStyle = col; g.fillRect(px - r, py - 0.5, r * 2, 1); g.fillRect(px - 0.5, py - r, 1, r * 2); };
    g.save();
    // 1. Hiệu ứng Kính
    const gl = w.glasses;
    if (gl === "kinh-tim") {
      for (let i = 0; i < 3; i++) {
        const ph = (t / 1300 + i * 0.34) % 1, hx = sx + Math.sin(ph * 5 + i * 2) * 8, hy = topY - 17 - ph * 11;
        g.globalAlpha = 1 - ph; g.fillStyle = i % 2 ? "#f472b6" : "#fb7185";
        g.fillRect(hx - 1, hy, 3, 1.5); g.fillRect(hx, hy + 1, 1.2, 1);
      }
    } else if (gl === "kinh-sao") {
      for (let i = 0; i < 3; i++) {
        const ph = (t / 900 + i * 0.33) % 1, ang = t / 500 + i * 2.1;
        g.globalAlpha = Math.sin(ph * Math.PI);
        star4(sx + Math.cos(ang) * 9, topY - 19 + Math.sin(ang) * 3, i % 2 ? "#fde047" : "#ffffff", 1.8);
      }
    } else if (gl === "kinh-cyber") {
      const scan = ((t / 650) % 1) * 14 - 7;
      g.globalAlpha = 0.72; g.fillStyle = "#22d3ee"; g.fillRect(sx - 7, topY - 17, 14, 0.9);
      g.fillStyle = "#ecfeff"; g.fillRect(sx + scan - 1.5, topY - 17.5, 3, 1.8);
      g.fillStyle = "rgba(168,85,247,.55)"; g.fillRect(sx - 6, topY - 16, 12, 0.7);
    } else if (gl === "kinh-luabang") {
      const a = t / 420;
      g.globalAlpha = 0.9;
      g.fillStyle = "#ff6b1a"; g.beginPath(); g.arc(sx - 7 + Math.cos(a) * 2, topY - 18 + Math.sin(a) * 2.5, 1.3, 0, 7); g.fill();
      g.fillStyle = "#38e8ff"; g.beginPath(); g.arc(sx + 7 - Math.cos(a) * 2, topY - 18 - Math.sin(a) * 2.5, 1.3, 0, 7); g.fill();
    } else if (gl === "kinh-hoangkim") {
      const fl = Math.pow(Math.max(0, Math.sin(t / 280)), 3);
      if (fl > 0.1) { g.globalAlpha = fl; star4(sx + 5, topY - 18, "#ffffff", 2.8); star4(sx - 5, topY - 16, "#fde047", 1.8); }
    }
    // 2. Hiệu ứng Áo choàng & Cánh
    const cp = w.cape;
    if (cp === "ao-huyetnguyet") {
      for (let i = 0; i < 4; i++) {
        const ph = (t / 1100 + i * 0.25) % 1, px = sx + Math.sin(ph * 6 + i) * 9, py = topY - 4 - ph * 18;
        g.globalAlpha = (1 - ph) * 0.85; g.fillStyle = i % 2 ? "#f43f5e" : "#fbbf24"; g.fillRect(px, py, 1.2, 1.2);
      }
    } else if (cp === "ao-anhdao") {
      for (let i = 0; i < 5; i++) {
        const ph = (t / 1500 + i * 0.21) % 1, px = sx + Math.sin(ph * 5 + i * 1.5) * 11, py = topY - 22 + ph * 22;
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.9; g.fillStyle = i % 2 ? "#fbcfe8" : "#f472b6"; g.fillRect(px, py, 1.6, 1.1);
      }
    } else if (cp === "ao-nganha") {
      for (let i = 0; i < 5; i++) {
        const ang = t / 520 + i * 1.26, r = 9 + (i % 2) * 3;
        g.globalAlpha = 0.55 + 0.4 * Math.sin(t / 240 + i);
        star4(sx + Math.cos(ang) * r, topY - 12 + Math.sin(ang) * 4, i % 2 ? "#7be8ff" : "#fff6b8", 1.5);
      }
    } else if (cp === "ao-bangtuyet") {
      g.globalAlpha = 0.35; g.strokeStyle = "#7dd3fc"; g.lineWidth = 0.9;
      g.beginPath(); g.ellipse(sx, sy - 1, 8, 2.5, 0, 0, 7); g.stroke();
      for (let i = 0; i < 5; i++) {
        const ph = (t / 1350 + i * 0.22) % 1, px = sx + Math.cos(ph * 4 + i * 2) * 10, py = topY - 24 + ph * 23;
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.92; star4(px, py, i % 2 ? "#ffffff" : "#7dd3fc", 1.4);
      }
    } else if (cp === "ao-phuong") {
      for (let i = 0; i < 6; i++) {
        const ph = (t / 850 + i * 0.17) % 1, px = sx + Math.sin(t / 260 + i * 1.6) * 11, py = topY - 3 - ph * 22;
        g.globalAlpha = (1 - ph) * 0.95; g.fillStyle = i % 3 === 0 ? "#fff5b0" : i % 3 === 1 ? "#ff9a1a" : "#ef4444";
        g.fillRect(px, py, 1.5, 1.8);
      }
    } else if (cp === "ao-buom") {
      const pulse = 0.55 + 0.45 * Math.sin(t / 220);
      g.globalAlpha = 0.42 * pulse; g.strokeStyle = "#f472b6"; g.lineWidth = 1;
      g.beginPath(); g.ellipse(sx, sy - 1, 7.5 + pulse, 2.4, 0, 0, 7); g.stroke();
      const cols = ["#f472b6", "#fde047", "#67e8f9", "#c084fc"];
      for (let i = 0; i < 6; i++) {
        const ph = (t / 1000 + i * 0.17) % 1, px = sx + Math.cos(t / 380 + i * 1.1) * 11, py = topY - 4 - ph * 22;
        g.globalAlpha = Math.sin(ph * Math.PI); star4(px, py, cols[i % 4], 1.5);
      }
    } else if (cp === "ao-thienthan") {
      const pulse = 0.6 + 0.4 * Math.sin(t / 240);
      g.globalAlpha = 0.55 * pulse; g.strokeStyle = "#fde047"; g.lineWidth = 1.1;
      g.beginPath(); g.ellipse(sx, sy - 1, 8.5 + pulse, 2.7, 0, 0, 7); g.stroke();
      g.fillStyle = "rgba(254,249,195,.26)"; g.beginPath(); g.ellipse(sx, sy - 1, 6, 1.9, 0, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) {
        const ph = (t / 1400 + i * 0.2) % 1, px = sx + Math.sin(ph * 4.5 + i * 1.7) * 12, py = topY - 22 + ph * 22;
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.92; g.fillStyle = i % 2 ? "#ffffff" : "#fef08a"; g.fillRect(px, py, 2.2, 1.1);
      }
    }
    // 3. Hiệu ứng Áo giáp
    const ar = w.armor;
    if (ar === "giap-bac") {
      const fl = Math.pow(Math.max(0, Math.sin(t / 480)), 4);
      if (fl > 0.1) { g.globalAlpha = fl; star4(sx - 2, topY - 10, "#ffffff", 2); }
    } else if (ar === "giap-den") {
      for (let i = 0; i < 4; i++) {
        const ph = (t / 1050 + i * 0.25) % 1, px = sx + Math.sin(ph * 5 + i) * 7, py = topY - 5 - ph * 14;
        g.globalAlpha = (1 - ph) * 0.65; g.fillStyle = i % 2 ? "#a855f7" : "#4c1d95"; g.fillRect(px, py, 1.6, 1.6);
      }
    } else if (ar === "giap-rung") {
      for (let i = 0; i < 3; i++) {
        const a = t / 600 + i * 2.1; g.globalAlpha = 0.85; g.fillStyle = i % 2 ? "#4ade80" : "#bbf7d0";
        g.fillRect(sx + Math.cos(a) * 8, topY - 9 + Math.sin(a) * 3, 1.6, 1.1);
      }
    } else if (ar === "giap-rong") {
      g.globalAlpha = 0.55; g.strokeStyle = "#f97316"; g.lineWidth = 1;
      g.beginPath(); g.ellipse(sx, sy - 1, 7.5 + Math.sin(t / 180), 2.3, 0, 0, 7); g.stroke();
      for (let i = 0; i < 4; i++) {
        const ph = (t / 700 + i * 0.25) % 1; g.globalAlpha = 1 - ph;
        g.fillStyle = i % 2 ? "#fef08a" : "#ef4444"; g.fillRect(sx + Math.sin(i * 2 + ph * 6) * 7, topY - 4 - ph * 15, 1.4, 1.6);
      }
    } else if (ar === "giap-bang") {
      for (let i = 0; i < 4; i++) {
        const a = t / 540 + i * 1.57; g.globalAlpha = 0.9;
        star4(sx + Math.cos(a) * 8.5, topY - 9 + Math.sin(a) * 3.2, i % 2 ? "#ecfeff" : "#38bdf8", 1.6);
      }
    } else if (ar === "giap-hoangkim") {
      const p = 0.5 + 0.5 * Math.sin(t / 260);
      g.globalAlpha = 0.48 + 0.25 * p; g.strokeStyle = "#fde047"; g.lineWidth = 1;
      g.beginPath(); g.ellipse(sx, topY - 10, 9.5, 11.5, 0, 0, 7); g.stroke();
      star4(sx + Math.cos(t / 400) * 9, topY - 10 + Math.sin(t / 400) * 9, "#ffffff", 2);
    }
    // 4. Hiệu ứng Kiếm
    const wp = w.weapon;
    if (wp === "kiem-bac" || wp === "kiem-ngoc" || wp === "kiem-doi") {
      const col = wp === "kiem-ngoc" ? "#38e8ff" : "#ffffff";
      const fl = Math.pow(Math.max(0, Math.sin(t / 380 + 1)), 3);
      if (fl > 0.1) { g.globalAlpha = fl; star4(sx - 6, topY - 5, col, 1.9); if (wp === "kiem-doi") star4(sx + 6, topY - 5, col, 1.9); }
    } else if (wp === "kiem-lua") {
      for (let i = 0; i < 4; i++) {
        const ph = (t / 580 + i * 0.25) % 1; g.globalAlpha = 1 - ph;
        g.fillStyle = i % 2 ? "#fde047" : "#f97316"; g.fillRect(sx - 6 + Math.sin(ph * 7 + i) * 2.5, topY - 3 - ph * 10, 1.5, 1.5);
      }
    } else if (wp === "kiem-bang") {
      for (let i = 0; i < 4; i++) {
        const ph = (t / 820 + i * 0.25) % 1; g.globalAlpha = 1 - ph;
        star4(sx - 6 + Math.cos(ph * 5 + i) * 3, topY - 4 - ph * 9, i % 2 ? "#ffffff" : "#7dd3fc", 1.4);
      }
    } else if (wp === "kiem-set") {
      const step = Math.floor(t / 90);
      g.globalAlpha = 0.9; g.strokeStyle = "#38e8ff"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx - 6, topY - 9); g.lineTo(sx - 8 + ((step * 3) % 4), topY - 5); g.lineTo(sx - 5, topY - 1); g.stroke();
      star4(sx - 6, topY - 5, "#ffffff", 1.7);
    } else if (wp === "kiem-anhsang") {
      const a = t / 360;
      g.globalAlpha = 0.85; star4(sx - 6, topY - 6, "#fde047", 2.6); star4(sx - 6, topY - 6, "#ffffff", 1.4);
      g.fillStyle = "#fffbeb"; g.fillRect(sx - 6 + Math.cos(a) * 4, topY - 6 + Math.sin(a) * 4, 1.2, 1.2);
    }
    g.restore();
  }

  // ===== Hiệu ứng động cho Đồ trang trí vườn =====
  function drawDecorFx(g, id, x, y, w, h, t) {
    g.save();
    if (id === "cay-anhdao") {
      for (let i = 0; i < 6; i++) {
        const ph = (t / 2200 + i * 0.17) % 1;
        const px = x + w * 0.2 + ((i * 7 + Math.sin(ph * 5 + i) * 5) % (w * 0.7));
        const py = y + h * 0.28 + ph * h * 0.72;
        g.globalAlpha = Math.sin(ph * Math.PI) * 0.9; g.fillStyle = i % 2 ? "#fbcfe8" : "#f472b6";
        g.fillRect(px, py, 1.5, 1.1);
      }
    } else if (id === "dai-phun") {
      for (let i = 0; i < 6; i++) {
        const ph = (t / 700 + i * 0.17) % 1, side = i % 2 ? 1 : -1;
        const px = x + w * 0.5 + side * ph * 7, py = y + h * 0.18 - Math.sin(ph * Math.PI) * 5 + ph * 8;
        g.globalAlpha = 1 - ph * 0.6; g.fillStyle = i % 2 ? "#ffffff" : "#7dd3fc"; g.fillRect(px, py, 1.3, 1.3);
      }
      const r = ((t / 900) % 1);
      g.globalAlpha = (1 - r) * 0.55; g.strokeStyle = "#e0f2fe"; g.lineWidth = 0.6;
      g.beginPath(); g.ellipse(x + w * 0.5, y + h * 0.75, 2 + r * 6, 0.8 + r * 2, 0, 0, 7); g.stroke();
    } else if (id === "cong-hoa") {
      for (let i = 0; i < 4; i++) {
        const ph = (t / 1500 + i * 0.25) % 1;
        const px = x + w * (0.2 + 0.6 * ((i * 0.31 + ph * 0.2) % 1)) + Math.sin(t / 400 + i) * 3;
        const py = y + h * 0.22 + Math.cos(t / 460 + i * 1.4) * 5;
        g.globalAlpha = 0.45 + 0.5 * Math.sin(t / 300 + i * 2); g.fillStyle = i % 2 ? "#fde047" : "#fb7185";
        g.fillRect(px, py, 1.4, 1.4);
      }
    } else if (id === "pha-le") {
      const pulse = 0.55 + 0.45 * Math.sin(t / 320);
      g.globalAlpha = 0.35 * pulse; g.fillStyle = "#c084fc";
      g.beginPath(); g.arc(x + w * 0.5, y + h * 0.38, 7 + pulse * 2, 0, 7); g.fill();
      for (let i = 0; i < 4; i++) {
        const ph = (t / 1200 + i * 0.25) % 1;
        g.globalAlpha = 1 - ph; g.fillStyle = i % 2 ? "#67e8f9" : "#f0abfc";
        g.fillRect(x + w * 0.5 + Math.sin(ph * 6 + i * 1.8) * 6, y + h * 0.52 - ph * 14, 1.3, 1.3);
      }
    }
    g.restore();
  }

  // ===== hình nhỏ trong cửa hàng =====
  const icons = new Map();
  function decorIcon(id) {                                          // hình thu nhỏ mượt 48 x 48 (hình trang trí lớn hơn nhiều so với mũ, kính)
    const im = decor(id).img, sw = id === "rao" ? 64 : im.width, sh = im.height, k = Math.min(44 / sw, 44 / sh), w = Math.round(sw * k), h = Math.round(sh * k);
    const c = mk(48, 48), g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(im, 0, 0, sw, sh, Math.floor((48 - w) / 2), Math.floor((48 - h) / 2), w, h);
    return c.toDataURL();
  }
  function capeIcon(id) {                                           // cắt sát hình áo choàng / đôi cánh đã viền rồi canh giữa khung 48 x 48 sắc nét
    const im = capeImg(id, 1, 18, 9), sw = im.width, sh = im.height;
    const d = im.getContext("2d").getImageData(0, 0, sw, sh).data;
    let x0 = sw, y0 = sh, x1 = 0, y1 = 0;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, scale = Math.min(44 / w, 44 / h), dw = Math.round(w * scale), dh = Math.round(h * scale);
    const out = mk(48, 48), og = out.getContext("2d");
    og.imageSmoothingEnabled = false;
    og.drawImage(im, x0, y0, w, h, Math.floor((48 - dw) / 2), Math.floor((48 - dh) / 2), dw, dh);
    if (id === "ao-loithan") {
      // tia sét nhỏ phát sáng ở góc biểu tượng Lôi Thần
      for (const [bx, by] of [[7, 6], [6, 8], [8, 10], [7, 12], [40, 6], [41, 8], [39, 10], [40, 12]]) {
        R(og, "#38E8FF", bx - 1, by, 3, 2); R(og, "#FFFFFF", bx, by, 1, 2);
      }
    }
    return out.toDataURL();
  }
  function icon(id) {
    if (icons.has(id)) return icons.get(id);
    const it = ITEM[id];
    if (it.slot === "decor") { const u = decorIcon(id); icons.set(id, u); return u; }
    if (it.slot === "cape") { const u = capeIcon(id); icons.set(id, u); return u; }
    const c = mk(30, 30), g = c.getContext("2d");
    if (it.slot === "hat") HAT[id](g, 15, 22, 12);
    else if (it.slot === "glasses") { const a = { eye: [8, 22, 15, 8, 7] }; glassesFront(g, id, a, 0, 0, 0); }
    else if (it.slot === "armor") Gear.armor(g, id, 0, -14, 0);
    else if (it.slot === "weapon") Gear.weaponIcon(g, id);
    const oc = it.slot === "glasses" ? c : outline(c, OUT);
    // cắt sát hình rồi canh giữa trong khung 24 x 24
    const d = oc.getContext("2d").getImageData(0, 0, 30, 30).data; let x0 = 30, y0 = 30, x1 = 0, y1 = 0;
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if (d[(y * 30 + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const out = mk(24, 24), og = out.getContext("2d"), w = x1 - x0 + 1, h = y1 - y0 + 1;
    og.drawImage(oc, x0, y0, w, h, Math.floor((24 - w) / 2), Math.floor((24 - h) / 2), w, h);
    const u = out.toDataURL(); icons.set(id, u);
    return u;
  }
  const mineKind = () => E.kindOf(Lobby.me?.avatar);
  const previewURL = w => {
    const c = mk(56, 68), g = c.getContext("2d"), im = look(mineKind(), 0, 0, w), fly = isFlying(w);
    const dx = Math.floor((56 - im.width) / 2), dy = 66 - im.height - (fly ? 5 : 0);
    if (fly) {
      const c1 = w.cape === "ao-thienthan" ? "rgba(253,224,71,.38)" : w.cape === "ao-buom" ? "rgba(244,114,182,.38)" : "rgba(56,232,255,.35)";
      const c2 = w.cape === "ao-thienthan" ? "rgba(255,251,235,.7)" : w.cape === "ao-buom" ? "rgba(251,207,232,.7)" : "rgba(216,251,255,.65)";
      disc(g, c1, 28, 63, 13, 3);
      disc(g, c2, 28, 63, 8, 2);
    }
    g.drawImage(im, dx, dy);
    if (w?.cape === "ao-loithan") {
      for (const pts of [[[9, 26], [6, 33], [11, 36], [7, 45], [10, 52]], [[46, 24], [50, 31], [45, 35], [49, 44], [46, 51]]]) {
        for (let i = 0; i < pts.length - 1; i++) {
          pxArc(g, "#38E8FF", pts[i][0] - 1, pts[i][1], pts[i + 1][0] - 1, pts[i + 1][1], 2);
          pxArc(g, "#FFFFFF", pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 1);
        }
      }
      for (const [sx, sy] of [[12, 20], [43, 18], [8, 49], [48, 48], [28, 13]]) R(g, "#D8FBFF", sx, sy, 1, 1);
    }
    // vẽ xem trước hiệu ứng động của Kính / Cánh / Giáp / Kiếm ngay trong phòng thử đồ!
    g.save();
    g.scale(2, 2);
    drawEffects(g, 14, 32, fly ? 3 : 0, w, performance.now(), 0, 0);
    g.restore();
    return c.toDataURL();
  };

  // ===== cửa hàng phong cách RPG Pixel Art (chia 6 tab: Mũ, Kính, Áo choàng, Áo giáp, Kiếm, Trang trí) =====
  const coin = (n = 14) => `<img class="coin" src="${window.CoinArt?.url() || ""}" alt="" width="${n}" height="${n}">`;
  const SLOT_IC = { hat: "🎩", glasses: "👓", cape: "🧣", armor: "🛡️", weapon: "⚔️", decor: "🌿", shirt: "👕", pants: "👖", skirt: "👗", shoes: "👟", outfit: "🎭" };
  const tierOf = p => (p >= 1000 ? "legend" : p >= 500 ? "epic" : p >= 220 ? "rare" : "common");
  const tierName = { common: "Phổ thông", rare: "Hiếm", epic: "Sử thi", legend: "Huyền thoại" };
  const fmtNum = n => Number(n || 0).toLocaleString("vi-VN");
  const state = { try: null, tab: "hat" };
  function open() {
    if (!Lobby.me) return;
    const draw = (list, setSay, msg, popBurst = false) => {
      const w = Lobby.wallet, view = { ...w.worn }, placed = E.garden.own()?.decor || [];
      if (state.try) view[ITEM[state.try].slot] = state.try;
      const slot = state.tab, label = SLOTS.find(s => s[0] === slot)?.[1] || "Mũ";
      const dlgTitle = document.getElementById("dlgTitle");
      if (dlgTitle) {
        dlgTitle.innerHTML = `<div class="shop-hero"><div class="shop-hero-in"><span class="shop-ribbon">🏪 CỬA HÀNG LÀNG TOÁN</span><span class="shop-wallet-pill" title="Xu của em"><img class="coin coin-spin" src="${window.CoinArt?.url() || ""}" alt="" width="20" height="20"><b>${fmtNum(w.coins)}</b><small>xu</small></span></div></div>`;
      }
      setSay(msg || "Làm bài đạt điểm cao và làm nhiệm vụ tuần để có thêm xu nhé!");
      const tabsHtml = `<div class="shop-tabs" role="tablist">${SLOTS.map(([id, lb]) => {
        const listItems = ITEMS.filter(i => i.slot === id);
        const ownedCnt = listItems.filter(i => w.owned.includes(i.id)).length;
        const badge = SOON_SLOTS.includes(id) ? "" : `<em>${ownedCnt}/${listItems.length}</em>`;
        return `<button type="button" role="tab" aria-selected="${id === slot}" data-a="tab" data-id="${id}"><span>${SLOT_IC[id] || ""} ${lb}</span>${badge}</button>`;
      }).join("")}</div>`;

      const tryItem = state.try ? ITEM[state.try] : null;
      const tryBar = tryItem
        ? `<div class="shop-trybar"><span>✨ Đang thử: <b>${tryItem.name}</b></span><button type="button" data-a="untry">Bỏ thử</button></div>`
        : `<div class="shop-trybar idle"><span>👤 Phòng thử đồ trực tiếp</span></div>`;
      const baseSt = calcStats({ avatar: Lobby.me.avatar, level: Lobby.progress?.level || 1, worn: w.worn });
      const viewSt = tryItem ? calcStats({ avatar: Lobby.me.avatar, level: Lobby.progress?.level || 1, worn: view }) : baseSt;
      const statCell = (ic, lb, key, sfx = "") => {
        const v = Math.round(viewSt[key]), d = Math.round(viewSt[key] - baseSt[key]);
        const dHtml = d > 0 ? `<em class="up">+${d}${sfx}</em>` : d < 0 ? `<em class="dn">${d}${sfx}</em>` : "";
        return `<div class="cbt-shop-st"><span>${ic} ${lb}</span><b>${fmtNum(v)}${sfx}${dHtml}</b></div>`;
      };
      const cpDelta = viewSt.cp - baseSt.cp;
      const statsPanel = `<div class="cbt-shop-box">
        <div class="cbt-shop-cp"><span>⚡ Lực chiến</span><b>${fmtNum(viewSt.cp)}${cpDelta > 0 ? `<em class="up">+${fmtNum(cpDelta)}</em>` : cpDelta < 0 ? `<em class="dn">${fmtNum(cpDelta)}</em>` : ""}</b></div>
        <div class="cbt-shop-grid">
          ${statCell("❤️", "HP", "hp")}${statCell("💠", "Ki", "ki")}
          ${statCell("⚔️", "Công", "atk")}${statCell("🛡️", "Giáp", "def")}
          ${statCell("💥", "Crit", "crit", "%")}${statCell("🍃", "Né", "eva")}
        </div>
      </div>`;
      const wornChips = [["hat", "Mũ"], ["glasses", "Kính"], ["cape", "Choàng"], ["armor", "Giáp"], ["weapon", "Kiếm"]].map(([k, lb]) => {
        const it = w.worn[k] ? ITEM[w.worn[k]] : null;
        return `<div class="shop-worn-chip${it ? " on" : ""}"><span>${SLOT_IC[k]} ${lb}</span><b>${it ? it.name : "Trống"}</b></div>`;
      }).join("");

      const bodyHtml = SOON_SLOTS.includes(slot)
        ? `<div class="shop-soon"><span class="shop-soon-tag">⏳ COMING SOON</span><b>${SLOT_IC[slot]} ${label} đang được rèn chế</b><p>Chờ cập nhật bộ ảnh ${label.toLowerCase()} pixel cực chất trong bản tới nhé!</p></div>`
        : (slot === "decor" ? `<p class="shop-note">🌿 Đặt trong vườn riêng của em (cần kỹ năng Trồng cây hoặc Trồng hoa). Đồ trang trí làm đẹp vườn, không cộng chỉ số chiến đấu.</p>` : "")
          + `<div class="shop-grid">` + ITEMS.filter(i => i.slot === slot).map(i => {
            const own = w.owned.includes(i.id), isDecor = slot === "decor", on = isDecor ? placed.includes(i.id) : w.worn[slot] === i.id;
            const trying = state.try === i.id, tier = tierOf(i.price);
            const chips = itemStatChips(i.id);
            const statsRow = chips.length ? `<div class="cbt-stat-chips">${chips.map(c => `<span class="cbt-chip tone-${c.tone}">${c.text}</span>`).join("")}</div>` : "";
            const btn = own
              ? (isDecor ? (on ? `<button class="shop-btn off" data-a="unplace" data-id="${i.id}">Cất đi</button>` : `<button class="shop-btn go" data-a="place" data-id="${i.id}">Đặt vườn</button>`)
                : on ? `<button class="shop-btn off" data-a="off" data-slot="${slot}">Tháo ra</button>` : `<button class="shop-btn go" data-a="wear" data-id="${i.id}">Đeo ngay</button>`)
              : (isDecor ? "" : `<button class="shop-btn try${trying ? " on" : ""}" data-a="try" data-id="${i.id}">${trying ? "Đang thử" : "Thử"}</button>`)
                + `<button class="shop-btn buy" data-a="buy" data-id="${i.id}"${w.coins < i.price ? " disabled" : ""}>Mua</button>`;
            const status = on
              ? `<span class="shop-st on">${isDecor ? "✓ Trong vườn" : "★ Đang đeo"}</span>`
              : own ? `<span class="shop-st own">✓ Đã sở hữu</span>`
              : `<span class="shop-price">${coin(14)}<b>${fmtNum(i.price)}</b></span>`;
            return `<div class="shop-card tier-${tier}${on ? " equipped" : ""}${trying ? " trying" : ""}">
              <div class="shop-ico"><img src="${icon(i.id)}" alt="" width="40" height="40"></div>
              <div class="shop-info">
                <div class="shop-top"><b>${i.name}</b><span class="shop-tier">${tierName[tier]}</span></div>
                <p>${i.desc}</p>
                ${statsRow}
                <div class="shop-foot">${status}<div class="shop-acts">${btn}</div></div>
              </div>
            </div>`;
          }).join("") + `</div>`;

      list.innerHTML = `<div class="shop-layout">
        <aside class="shop-stage">
          <div class="shop-pedestal">
            <img src="${previewURL(view)}" alt="Nhân vật của em" width="98" height="120">
            <span class="shop-burst${popBurst ? " pop" : ""}"></span>
          </div>
          ${tryBar}
          ${statsPanel}
          <div class="shop-worn">${wornChips}</div>
        </aside>
        <section class="shop-main">${tabsHtml}${bodyHtml}</section>
      </div>`;
    };
    Lobby.showDialog("Cửa hàng", "", "", (list, setSay) => {
      document.getElementById("dlg")?.querySelector(".dlgbox")?.classList.add("rpg-shop");
      state.try = null; state.tab = "hat"; draw(list, setSay);
      list.onclick = async ev => {
        const b = ev.target.closest("[data-a]");
        if (!b || b.disabled) return;
        const a = b.dataset.a, id = b.dataset.id, sb = Lobby.sb;
        if (a === "tab") { state.tab = id; return draw(list, setSay); }
        if (a === "untry") { state.try = null; return draw(list, setSay); }
        if (a === "try") { state.try = state.try === id ? null : id; return draw(list, setSay); }
        b.disabled = true;
        if (a === "place" || a === "unplace") {                          // đồ trang trí: ghi vào vườn, không phải ví
          const r = await sb.rpc("shop_place", { p_item: id, p_on: a === "place" });
          if (r.error) return draw(list, setSay, r.error.message);
          E.garden.set(r.data);
          return draw(list, setSay, a === "place" ? `Đã đặt ${ITEM[id].name} vào vườn!` : `Đã cất ${ITEM[id].name}.`, a === "place");
        }
        const r = a === "buy" ? await sb.rpc("shop_buy", { p_item: id }) : await sb.rpc("shop_wear", { p_slot: a === "off" ? b.dataset.slot : ITEM[id].slot, p_item: a === "off" ? null : id });
        if (r.error) { draw(list, setSay, r.error.message); return; }
        Lobby.setWallet(r.data);
        Online.setMeta({ ac: r.data.worn });
        if (a === "buy") state.try = null;
        draw(list, setSay, a === "buy" ? `🎉 Đã mua ${ITEM[id].name}! ${ITEM[id].slot === "decor" ? "Bấm Đặt vườn để bày ra nhé." : "Bấm Đeo ngay để mặc vào nhé."}` : undefined, a === "buy" || a === "wear");
      };
    });
  }

  return { look, tagUp, isFlying, drawEffects, drawDecorFx, open, decor, ITEMS, ITEM, icon };
}
