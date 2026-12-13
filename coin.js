// Đồng xu pixel 12 x 12 dùng chung (thanh trên cùng của làng, trang làm bài): window.CoinArt.url() trả về ảnh data URL.
// Ánh sáng từ trên-trái: vành sáng ở trên-trái, tối ở dưới-phải; mặt vàng sáng, rãnh dọc ở giữa; viền nâu vàng.
window.CoinArt = (() => {
  const N = 12, C = (N - 1) / 2;
  const PAL = { ink: "#7B4A12", rimL: "#FFE27A", rimD: "#C47F16", face: "#F2C94C", faceD: "#E2A92C", slot: "#C47F16", slotL: "#FFF0A8", spark: "#FFFBE0" };
  function canvas() {
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d");
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - C, y - C), lit = x + y < N - 1;
      let col = null;
      if (d > 5.9) continue;
      if (d > 4.9) col = PAL.ink;
      else if (d > 3.9) col = lit ? PAL.rimL : PAL.rimD;
      else col = x + y > N + 1 ? PAL.faceD : PAL.face;
      if (d <= 3.9 && (x === 5 || x === 6) && y >= 3 && y <= 8) col = x === 5 ? PAL.slotL : PAL.slot;   // rãnh giữa mặt xu
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = PAL.spark; g.fillRect(3, 2, 1, 1); g.fillRect(2, 3, 1, 1);                        // tia sáng trên-trái
    return c;
  }
  let u = null;
  return { N, url: () => (u ||= canvas().toDataURL()) };
})();
