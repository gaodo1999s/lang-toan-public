// Ô kỹ năng (#skillOrb) cho mọi nhân vật có kỹ năng riêng: nằm trong thanh tài khoản, ngay sau ô nhân vật.
// Bấm vào mở danh sách, mỗi kỹ năng một hàng (hộp thoại dùng chung Lobby.showDialog). Nhân vật chưa có kỹ năng riêng thì ẩn ô này.
// Thêm nhân vật mới: thêm một mục vào SKILLS (key = id nhân vật trong lobby.js). desc/btn dạng [máy tính, điện thoại] nếu khác nhau.
export function initKyNang({ Lobby }) {
  const SKILLS = {};

  const ORB_SVG = '<svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true"><defs><linearGradient id="orbRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--r1)"/><stop offset=".55" style="stop-color:var(--r2)"/><stop offset="1" style="stop-color:var(--r3)"/></linearGradient><radialGradient id="orbDisc" cx=".46" cy=".34" r=".78"><stop offset="0" stop-color="#fffbd0"/><stop offset=".38" stop-color="#ffec55"/><stop offset=".78" stop-color="#fbd12a"/><stop offset="1" stop-color="#f2a21c"/></radialGradient><linearGradient id="orbFlame" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#6a3a14"/><stop offset=".45" stop-color="#a8501a"/><stop offset="1" stop-color="#ee6a14"/></linearGradient><radialGradient id="orbGlow" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="var(--r1)" stop-opacity=".55"/><stop offset="1" stop-color="var(--r1)" stop-opacity="0"/></radialGradient><path id="orbStud" d="M0 4.2 L3.2 -1.6 L0 -3.4 L-3.2 -1.6Z"/><path id="orbSpark" d="M0 -8 L1.6 -1.6 L8 0 L1.6 1.6 L0 8 L-1.6 1.6 L-8 0 L-1.6 -1.6Z"/></defs><circle cx="50" cy="50" r="50" fill="url(#orbGlow)"/><circle cx="50" cy="50" r="44" fill="none" stroke="url(#orbRing)" stroke-width="7.5"/><circle cx="50" cy="50" r="47.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><circle cx="50" cy="50" r="40.6" fill="none" stroke="var(--r3)" stroke-opacity=".7" stroke-width="1"/><circle cx="50" cy="50" r="38" fill="none" stroke="#4d5236" stroke-width="3"/><circle cx="50" cy="50" r="35.6" fill="none" stroke="#9aa05e" stroke-width=".8"/><circle cx="50" cy="50" r="34" fill="none" stroke="#f1f4d6" stroke-width="2.4"/><circle cx="50" cy="50" r="31.2" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.4"/><circle cx="50" cy="50" r="29.4" fill="url(#orbDisc)"/><ellipse cx="50" cy="29" rx="19" ry="7" fill="#fff" fill-opacity=".38"/><g fill="#f6e68e" stroke="#4d5236" stroke-width=".8" stroke-linejoin="round"><use href="#orbStud" transform="translate(27.2 27.2) rotate(-45)"/><use href="#orbStud" transform="translate(72.8 27.2) rotate(45)"/><use href="#orbStud" transform="translate(27.2 72.8) rotate(-135)"/><use href="#orbStud" transform="translate(72.8 72.8) rotate(135)"/></g><rect x="48.4" y="9.6" width="3.2" height="4.2" rx=".8" fill="#3a3d28"/><path d="M50 83.4 L51.8 87.2 L56 87.6 L52.8 90.4 L53.8 94.5 L50 92.3 L46.2 94.5 L47.2 90.4 L44 87.6 L48.2 87.2Z" fill="#ffe83a" stroke="#a87e0c" stroke-width=".8" stroke-linejoin="round"/><g transform="translate(50 50) scale(1.14) translate(-48.5 -51.5)"><path d="M41 67 C34.5 63 33 56.5 36 50.5 L36.2 43.5 L39.6 38.4 L42.6 46.4 L49.4 38.2 L52 48 L64 36.8 L58.4 48.6 L63 52.4 L57.2 54.6 L61.8 61 L52 58.2 L49.4 64.6 L44.2 60.2 Z" fill="url(#orbFlame)" stroke="#5a2e0e" stroke-opacity=".55" stroke-width=".7" stroke-linejoin="round"/><path d="M37.4 53.4 C37.2 60 41 64.4 46.8 64.8 L44.6 60 L40.6 57Z" fill="#ff8a1e" fill-opacity=".9"/><path d="M40.6 59.4 L42.2 54.6 L44.6 57.6 L47 52.4 L48.6 57.4 L53.4 55.6 L50.4 59.8 L54.2 62.4 L48.6 62 L46.6 66.2 L44.2 62 L39.8 63.4Z" fill="#ffd23a" stroke="#d2561a" stroke-width=".5" stroke-linejoin="round"/><path d="M44 59.2 L45.4 57 L47 59.4 L49.4 59 L47.6 61.2 L46 62.4 L45 60.8Z" fill="#fff3a8"/></g><use href="#orbSpark" x="5.6" y="50" fill="#fff"/><use href="#orbSpark" x="94.4" y="50" fill="#fff"/></svg>';
  document.body.insertAdjacentHTML("beforeend", '<button id="skillOrb" hidden type="button" aria-label="Kỹ năng của nhân vật" title="Kỹ năng">' + ORB_SVG + '</button>');
  const orb = document.getElementById("skillOrb");
  const seenKey = av => `skill-orb-v1-${av}`;
  const pick = (v, touch) => (Array.isArray(v) ? v[touch ? 1 : 0] : v);

  function open() {
    const av = Lobby.me?.avatar, sk = SKILLS[av];
    if (!sk || Lobby.busy()) return;
    try { localStorage.setItem(seenKey(av), "1"); } catch {}
    orb.classList.remove("new");
    const t = Lobby.isTouch, [c1, c2, c3] = sk.ring;
    const renderBody = () => `<div class="hero-sk-list">${sk.rows().map(k => {
      const iconHtml = k.img
        ? `<span class="skic has-img" style="--skg:${c2}" aria-hidden="true"><img class="skic-img" src="${k.img}" alt="" width="54" height="54" decoding="async"></span>`
        : `<span class="skic" style="background:linear-gradient(135deg,${c1},${c2});border-color:${c3}" aria-hidden="true">${k.ic || ""}</span>`;
      const rightHtml = `<span class="keychip">${t ? k.btn : k.key}</span>`;
      return `<div class="exitem">${iconHtml}<div><b>${k.name}</b><small>${pick(k.desc, t)}</small></div>${rightHtml}</div>`;
    }).join("")}</div>`;

    const sayTxt = t ? "Bấm đúng nút ghi bên phải để dùng kỹ năng." : "Bấm đúng phím ghi bên phải để dùng kỹ năng (J: Đánh · K/Space: Nhảy · L: Lướt).";
    Lobby.showDialog(sk.title, sayTxt, renderBody(), listEl => {
      const box = listEl.closest(".dlgbox");
      box?.classList.add("rpg-skills");
      const titleEl = document.getElementById("dlgTitle");
      if (titleEl) {
        titleEl.innerHTML = `<div class="skl-hero hero-sk-banner" style="--hs1:${c1};--hs2:${c2};--hs3:${c3}"><div class="skl-hero-in"><div class="skl-ribbon">⚡ ${sk.title}</div></div></div>`;
      }
    });
  }
  orb.addEventListener("click", open);

  let shown = null;
  function sync() {
    const av = Lobby.me?.avatar, sk = av && SKILLS[av];
    const on = !!sk && !Lobby.busy();
    orb.hidden = !on;
    if (!on) return;
    const avBtn = document.getElementById("avBtn");   // đứng ngay sau ô nhân vật trong thanh tài khoản
    if (avBtn && avBtn.nextElementSibling !== orb) avBtn.after(orb);
    if (shown !== av) {
      shown = av;
      sk.ring.forEach((c, i) => orb.style.setProperty("--r" + (i + 1), c));
      sk.rows().forEach(k => { if (k.img) { const im = new Image(); im.src = k.img; } });
      let seen = false;
      try { seen = !!localStorage.getItem(seenKey(av)); } catch {}
      orb.classList.toggle("new", !seen);   // chưa mở lần nào thì nhấp nháy cho học sinh để ý
    }
  }
  setInterval(sync, 150);
  return { sync };
}
