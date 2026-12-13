// Bộ quản lý âm thanh dùng chung cho toàn bộ Làng Toán (chuẩn hóa đặc biệt cho iOS Safari & Android):
// - Dùng DUY NHẤT 1 AudioContext cho cả game (tránh giới hạn 4 AudioContext của iOS Safari).
// - Tự động mở khóa (unlock) ngay lần chạm/nhấp đầu tiên (touchstart/touchend/pointerdown/click/keydown) bằng silent buffer + resume().
// - Đặt navigator.audioSession.type = "playback" (iOS 17+) để âm thanh game vẫn phát kể cả khi gạt cần gạt Im Lặng bên hông iPhone.
// - Phát toàn bộ file .mp3 qua WebAudio decodeAudioData + AudioBufferSourceNode để KHÔNG BAO GIỜ bị iOS Safari chặn autoplay!
window.LT_AUDIO = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let shared = null;
  let unlocked = false;
  const bufCache = new Map();     // url -> Promise<AudioBuffer | null>
  const playing = new Map();      // key -> { src, gain, gen }
  let seq = 0;

  function setSessionPlayback() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch (_) {}
  }

  function ctx() {
    if (!AC) return null;
    setSessionPlayback();
    if (!shared) {
      try { shared = new AC(); } catch (_) { return null; }
      try {
        shared.onstatechange = () => {
          if (shared && shared.state === "running") unlocked = true;
        };
      } catch (_) {}
    }
    if (shared.state === "suspended" || shared.state === "interrupted") {
      try {
        const p = shared.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}
    }
    return shared;
  }

  function unlock() {
    setSessionPlayback();
    const c = ctx();
    if (!c) return;
    if (c.state !== "running") {
      try {
        const p = c.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_) {}
    }
    if (!unlocked) {
      try {
        const buf = c.createBuffer(1, 1, Math.max(8000, c.sampleRate || 22050));
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
        if (c.state === "running") unlocked = true;
      } catch (_) {}
    }
  }

  // Mở khóa sớm nhất có thể trên mọi tương tác người dùng (kể cả touchstart/touchend trên iOS Safari!)
  for (const ev of ["touchstart", "touchend", "pointerdown", "mousedown", "click", "keydown"]) {
    addEventListener(ev, unlock, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && shared && shared.state !== "running") {
      try { shared.resume().catch(() => {}); } catch (_) {}
    }
  });

  function decodeCompat(c, arrBuf) {
    return new Promise(resolve => {
      try {
        const p = c.decodeAudioData(arrBuf, buf => resolve(buf), () => resolve(null));
        if (p && typeof p.then === "function") p.then(resolve, () => resolve(null));
      } catch (_) {
        resolve(null);
      }
    });
  }

  function loadBuffer(url) {
    if (!url) return Promise.resolve(null);
    const cached = bufCache.get(url);
    if (cached) return cached;
    const prom = (async () => {
      const c = ctx();
      if (!c) return null;
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const ab = await res.arrayBuffer();
        return await decodeCompat(c, ab);
      } catch (_) {
        return null;
      }
    })().then(buf => {
      if (!buf) bufCache.delete(url);
      return buf;
    });
    bufCache.set(url, prom);
    return prom;
  }

  function stop(key) {
    if (!key) return;
    const cur = playing.get(key);
    playing.delete(key);
    if (!cur) return;
    try { cur.src?.stop(0); } catch (_) {}
    try { cur.src?.disconnect(); cur.gain?.disconnect(); } catch (_) {}
    try { cur.el?.pause(); if (cur.el) cur.el.currentTime = 0; } catch (_) {}
  }

  function playUrl(url, opts = {}) {
    const vol = Math.max(0, Math.min(1, opts.volume ?? 0.9));
    const key = opts.key || null;
    const loop = !!opts.loop;
    const gen = ++seq;
    if (key) {
      stop(key);
      playing.set(key, { gen });
    }
    const c = ctx();
    if (!c) return;
    loadBuffer(url).then(buf => {
      if (key && playing.get(key)?.gen !== gen) return;
      if (buf && c) {
        if (c.state === "suspended" || c.state === "interrupted") {
          try { c.resume().catch(() => {}); } catch (_) {}
        }
        try {
          const src = c.createBufferSource();
          const gain = c.createGain();
          src.buffer = buf;
          src.loop = loop;
          gain.gain.setValueAtTime(vol, c.currentTime);
          src.connect(gain);
          gain.connect(c.destination);
          if (key) playing.set(key, { src, gain, gen });
          src.onended = () => {
            if (key && playing.get(key)?.gen === gen) playing.delete(key);
            try { src.disconnect(); gain.disconnect(); } catch (_) {}
          };
          src.start(0);
          return;
        } catch (_) {}
      }
      // Dự phòng nếu trình duyệt không decodeAudioData được
      try {
        const el = new Audio(url);
        el.volume = vol;
        el.loop = loop;
        if (key) playing.set(key, { el, gen });
        el.addEventListener("ended", () => { if (key && playing.get(key)?.gen === gen) playing.delete(key); }, { once: true });
        const p = el.play();
        if (p && typeof p.catch === "function") p.catch(() => { if (key && playing.get(key)?.gen === gen) playing.delete(key); });
      } catch (_) {}
    });
  }

  function preload(url) {
    if (url && !bufCache.has(url)) loadBuffer(url);
  }

  return { ctx, unlock, playUrl, stop, preload };
})();
