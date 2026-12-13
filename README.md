# Làng Toán — Public Reference Edition

> **Tác giả gốc:** Hữu Trung (**HTRUNG**)  
> **Dự án gốc trực tuyến:** [https://lang-toan.vercel.app](https://lang-toan.vercel.app)  
> **Giấy phép:** MIT License (bắt buộc giữ nguyên ghi công tác giả — xem [LICENSE](LICENSE) và [NOTICE](NOTICE))

**Làng Toán** là nền tảng học tập & thi trắc nghiệm/tự luận Toán THPT kết hợp thế giới mở **2D Pixel-Art RPG** chạy trực tiếp trên trình duyệt (PC Windows, Android và iOS Safari).

Phiên bản **Public Reference Edition** này đã được đóng gói sạch để chia sẻ giảng dạy, học tập và tham khảo kiến trúc:
- Loại bỏ toàn bộ khóa/URL cơ sở dữ liệu thật và ẩn danh mọi thông tin tài khoản cá nhân.
- Loại bỏ toàn bộ nhân vật, hình ảnh và âm thanh bản quyền bên thứ ba; chỉ giữ lại **9 nhân vật pixel học sinh cơ bản** (`nane`, `ichika`, `shiho`, `honami`, `nene`, `kai`, `kaito`, `riku`, `nova`) cùng **3 NPC Toán 10 / 11 / 12**.
- Giữ nguyên **100% kiến trúc lõi**, giao diện làng 56×56 ô, hệ thống làm đề PDF, chấm điểm tự động, cửa hàng trang bị & chỉ số RPG, thách đấu PvP toàn map, nhiệm vụ ngày/tuần, huy hiệu, vườn/nhà cá nhân, hồ bơi lướt ván, khu thể thao và trang quản trị giáo viên.

---

## Tính năng chính

- **Thế giới mở 2D Pixel-Art (`56×56` ô):** Di chuyển bằng `WASD` / phím mũi tên / joystick đa chạm trên điện thoại; 3 NPC Toán 10–12 + 3 Bảng Vinh Danh; 6 thửa ruộng; Khu Thể Thao & Nghỉ Dưỡng (Sân bóng rổ, bóng chuyền cát, cầu lông BWF, hồ bơi lướt ván); Vườn cá nhân trồng cây/hoa theo giờ thực; Nhà riêng; Ao câu cá và hệ thống xe cộ + Xe Dâu Tây có ghế phụ.
- **Làm đề PDF & Chấm điểm (`lam-bai/`):** Hỗ trợ đề Phần I (A–D), Phần II (Đúng/Sai), Phần III (Trả lời ngắn) và Tự luận nộp ảnh; đồng hồ đếm ngược; bảng nháp vẽ hình học không gian (`lam-bai/ve.js`); tự động cộng điểm, cấp độ, xu và vinh danh toàn làng khi đạt `10/10`.
- **Cửa hàng, Chỉ số RPG & PvP (`shop.js`, `combat-stats.js`, `combat.js`):** 5 nhóm trang bị có chỉ số & hiệu ứng (`Mũ`, `Kính`, `Áo choàng`, `Áo giáp`, `Kiếm`) + tab `Trang trí` vườn + 5 tab thời trang `Coming soon`; công thức sát thương 5 bước và thách đấu tự do toàn map.
- **Nhiệm vụ & Huy hiệu (`lobby.js`, `nhiem-vu.sql`, `huy-hieu.sql`):** 5 nhiệm vụ ngày + 10 nhiệm vụ tuần, 4 huy hiệu pixel động và chuỗi ngày học.
- **Quản trị giáo viên (`admin.html`, `admin.js`):** Tạo đề theo năm/tháng/khối, sửa đáp án, tải PDF đề, chấm trực tiếp trên ảnh bài nộp và xuất CSV.

---

## Cấu trúc thư mục

| Tệp / Thư mục | Vai trò |
|---|---|
| `index.html`, `style.css`, `bg.svg`, `manifest.json` | Giao diện trang chính, style đồng bộ PC / Android / iOS Safari |
| `game.js` | Engine bản đồ 56×56, camera, vòng lặp render, xử lý phím PC & Unikey Telex |
| `lobby.js` | Đăng nhập/đăng ký, HUD, menu 7 nút, danh sách đề, BXH, nhiệm vụ, huy hiệu |
| `online.js`, `cam-tu.js` | Kênh Realtime `lang-toan`, đồng bộ vị trí, chat làng & lọc từ ngữ |
| `shop.js`, `trang-bi.js`, `coin.js` | Cửa hàng, phòng thử đồ, trang bị giáp/kiếm, hiệu ứng mặc đồ |
| `combat-stats.js`, `combat.js` | Hệ thống chỉ số RPG, thách đấu PvP toàn bản đồ & kết bạn |
| `khu-the-thao.js`, `ho-boi.js` | Khu Thể Thao & Hồ Bơi lướt ván |
| `vuon.js`, `nha.js`, `trung.js`, `xe-dau.js` | Vườn cá nhân, nhà riêng, kỹ năng sống (câu cá/xe/nâng nhà), Xe Dâu Tây |
| `motion.js`, `audio.js`, `ky-nang.js` | Hoạt ảnh bước chạy/bụi, quản lý âm thanh WebAudio chuẩn iOS Safari, ô kỹ năng |
| `lam-bai/index.html`, `lam-bai/ve.js`, `student.js` | Trang làm bài kiểm tra PDF, bảng nháp hình học và nộp bài |
| `admin.html`, `admin.js` | Cổng quản trị giáo viên (tạo đề, quản lý học sinh, chấm tự luận) |
| `config.example.js`, `config.js` | Mẫu cấu hình kết nối Supabase (đã thay thế bằng giá trị mẫu an toàn) |
| `*.sql`, `supabase/functions/dang-ky/` | Schema & RPC PostgreSQL cho Supabase |
| `assets/chars/`, `assets/badges/`, `assets/lpc/`, `assets/ui/` | Sprite nhân vật gốc, huy hiệu, UI và tileset LPC |

---

## Hướng dẫn chạy thử & tự triển khai (Self-host)

### 1. Chạy xem trước giao diện trên máy (không cần backend)
```bash
npx serve .
# hoặc: python -m http.server 8000
```
Mở `http://localhost:8000` (hoặc `?touch=1` để thử giao diện điện thoại).

### 2. Tự kết nối Supabase của riêng bạn
1. Tạo một dự án mới trên [Supabase](https://supabase.com).
2. Mở `config.js` (hoặc copy từ `config.example.js`) và điền `url` cùng `key` (Publishable / Anon key) của dự án Supabase mới.
3. Chạy các script SQL trong SQL Editor theo thứ tự:
   - `schema.sql` → `realtime.sql` → `cap-do.sql` → `thoi-gian-lam-bai.sql` → `bai-lam-anh.sql`
   - `xu.sql` → `shop.sql` → `cua-hang-giap.sql`
   - `nhiem-vu.sql` → `huy-hieu.sql` → `bang-vinh-danh.sql`
   - `vuon.sql` → `nha.sql` → `ket-ban.sql` → `dung-thu.sql` → `de-cu.sql`
4. Deploy Edge Function `supabase/functions/dang-ky/index.ts`.

---

## Bản quyền & Ghi công (Copyright & Attribution)

- **Mã nguồn & Kiến trúc Làng Toán:** © 2026 **Hữu Trung (HTRUNG)** — Dự án gốc tại [https://lang-toan.vercel.app](https://lang-toan.vercel.app). Phát hành theo giấy phép **MIT License** ([LICENSE](LICENSE)) kèm lưu ý ghi công tại [NOTICE](NOTICE).
- **Tileset nông trại & địa hình (`assets/lpc/`):** Bộ **Liberated Pixel Cup (LPC)** trên OpenGameArt (giấy phép kép CC-BY-SA 3.0 / GNU GPL 3.0) — xem chi tiết danh sách tác giả trong [`assets/lpc/CREDITS.txt`](assets/lpc/CREDITS.txt).
