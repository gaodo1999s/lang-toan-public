// Lọc từ tục trong chat của làng. Thêm/bớt từ ở 3 danh sách dưới đây (gõ chữ thường).
// BadWords(text) trả về true nếu tin nhắn có từ cấm. Lọc cả lúc gửi lẫn lúc nhận.
window.BadWords = (() => {
  // 1) Cả từ, đúng dấu. Chỉ liệt kê từ có dấu nếu bản không dấu là từ bình thường (đụ/đụng, buồi/buổi, cặc/các...)
  const WITH_TONE = "lồn cặc cẹc cứt buồi bướm đụ đéo địt đít đĩ nứng dâm chịch đm đmm đcm đkm đệt dái".split(" ");
  // 2) Cả từ, gõ không dấu cũng bị chặn (chỉ từ không đụng từ thường dùng)
  const PLAIN = "lon dit ditme ditmay dumemay dmm dcm dkm vcl vkl cec cek loz fuck shit bitch".split(" ");
  // 3) Dính liền, bỏ khoảng trắng và dấu chấm: bắt kiểu "đ ị t m e", "d.i.t.m.e"
  const GLUED = "ditme ditmay ditcon dumemay concac lonma fuck bitch".split(" ");

  const one = s => s.replace(/(.)\1+/gu, "$1"), three = s => s.replace(/(.)\1{2,}/gu, "$1");   // "địttt" -> "địt"
  const plain = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  // từ có chữ đôi (dmm, ditme...) chỉ khớp nguyên dạng; từ không có chữ đôi còn khớp được khi người gõ kéo dài ("địtt")
  const mk = list => { const raw = new Set(list.map(w => w.normalize("NFC"))); return w => raw.has(w) || raw.has(three(w)) || [...raw].some(x => one(x) === x && one(w) === x); };
  const hasTone = mk(WITH_TONE), hasPlain = mk(PLAIN);

  return text => {
    const t = String(text).normalize("NFC").toLowerCase();
    const words = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (words.some(w => hasTone(w) || hasPlain(plain(w)))) return true;
    const run = one(plain(t).replace(/[^a-z]/g, ""));
    return GLUED.some(g => run.includes(one(g)));
  };
})();
