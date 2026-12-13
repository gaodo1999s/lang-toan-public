// © 2026 Hữu Trung (HTRUNG) — Dự án gốc Làng Toán (https://lang-toan.vercel.app) | MIT License
// Hệ thống Chỉ số RPG 7 thuộc tính, Trang bị Cửa hàng & Công thức Sát thương 5 bước cho Làng Toán.
// Dùng chung cho cửa hàng (shop.js), bảng so sánh chỉ số và đấu trường thách đấu PvP (combat.js).

export const ARCHETYPES = {
  bruiser:   { id: "bruiser",   name: "Đấu sĩ",    col: "#f97316", hp: 1140, ki: 100, kiRegen: 11.5, atk: 108, def: 40, crit: 11, cdmg: 150, acc: 102, eva: 10 },
  mage:      { id: "mage",      name: "Pháp sư",   col: "#c084fc", hp:  970, ki: 130, kiRegen: 14.5, atk: 114, def: 32, crit: 12, cdmg: 162, acc: 106, eva: 11 },
  assassin:  { id: "assassin",  name: "Sát thủ",   col: "#38bdf8", hp: 1000, ki: 110, kiRegen: 12.5, atk: 110, def: 33, crit: 17, cdmg: 158, acc: 114, eva: 20 },
  tank:      { id: "tank",      name: "Đỡ đòn",    col: "#34d399", hp: 1300, ki: 105, kiRegen: 11.5, atk:  98, def: 52, crit:  9, cdmg: 148, acc: 100, eva:  8 },
  trickster: { id: "trickster", name: "Linh hoạt", col: "#f472b6", hp: 1060, ki: 120, kiRegen: 13.5, atk: 103, def: 37, crit: 12, cdmg: 152, acc: 108, eva: 16 },
};

export const AVATAR_ROLE = {
  // Đấu sĩ cận chiến
  kai: "bruiser", riku: "bruiser",
  // Pháp sư tầm xa
  shiho: "mage", nene: "mage",
  // Sát thủ tốc độ
  kaito: "assassin", nova: "assassin",
  // Đỡ đòn
  honami: "tank",
  // Linh hoạt / Hỗ trợ
  nane: "trickster", ichika: "trickster",
};

// Cân bằng chỉ số cho toàn bộ 39 trang bị mặc được trong Cửa hàng (5 ô: Mũ, Kính, Áo choàng, Áo giáp, Kiếm).
// Đồ trang trí vườn (decor) không cộng chỉ số để giữ công bằng.
export const ITEM_STATS = {
  // 1. Mũ (10 mẫu) — thiên hướng +HP, +KI, +DEF nhẹ
  "mu-len":       { hp: 45,  ki: 6 },
  "mu-luoitrai":  { hp: 55,  acc: 5, eva: 4 },
  "mu-phuthuy":   { hp: 40,  ki: 16, atk: 4 },
  "mu-taimeo":    { hp: 70,  ki: 10, crit: 3 },
  "mu-caoboi":    { hp: 85,  acc: 10, crit: 4 },
  "mu-haitac":    { hp: 105, atk: 8, def: 6 },
  "mu-vuong":     { hp: 120, ki: 18, def: 8 },
  "mu-samurai":   { hp: 140, atk: 10, def: 12 },
  "mu-haoquang":  { hp: 175, ki: 26, def: 14 },
  "mu-sungquy":   { hp: 150, atk: 16, crit: 6 },

  // 2. Kính (7 mẫu) — thiên hướng +ACC (Chính xác), +CRIT%, +CDMG%
  "kinh-tron":     { acc: 8,  crit: 2 },
  "kinh-ram":      { acc: 10, eva: 4, crit: 2 },
  "kinh-tim":      { acc: 12, hp: 60, crit: 4 },
  "kinh-sao":      { acc: 15, crit: 5, cdmg: 6 },
  "kinh-cyber":    { acc: 24, crit: 6, cdmg: 8 },
  "kinh-luabang":  { acc: 22, atk: 10, crit: 8 },
  "kinh-hoangkim": { acc: 32, crit: 10, cdmg: 15 },

  // 3. Áo choàng & Cánh (9 mẫu) — thiên hướng +EVA (Né tránh), +KI, +Hồi Ki/s
  "ao-hiepkhach":   { ki: 10, eva: 8 },
  "ao-huyetnguyet": { ki: 16, eva: 10, atk: 8 },
  "ao-anhdao":      { ki: 20, eva: 12, hp: 90 },
  "ao-nganha":      { ki: 28, kiRegen: 2.0, eva: 14 },
  "ao-bangtuyet":   { ki: 26, eva: 16, def: 12 },
  "ao-phuong":      { ki: 32, kiRegen: 2.5, eva: 18, atk: 10 },
  "ao-buom":        { ki: 38, kiRegen: 3.0, eva: 24 },
  "ao-thienthan":   { ki: 44, kiRegen: 3.5, eva: 22, hp: 160 },
  "ao-loithan":     { ki: 50, kiRegen: 4.0, eva: 26, atk: 14 },

  // 4. Áo giáp (6 mẫu) — thiên hướng +HP lớn, +DEF lớn
  "giap-bac":      { hp: 140, def: 18 },
  "giap-den":      { hp: 130, def: 15, eva: 8 },
  "giap-rung":     { hp: 180, def: 20, kiRegen: 1.5 },
  "giap-rong":     { hp: 260, def: 30, atk: 12 },
  "giap-bang":     { hp: 300, def: 36, ki: 12 },
  "giap-hoangkim": { hp: 380, def: 46, acc: 10 },

  // 5. Kiếm (7 mẫu) — thiên hướng +ATK lớn, +CRIT%, +CDMG%
  "kiem-bac":     { atk: 14, crit: 3 },
  "kiem-ngoc":    { atk: 18, ki: 12, crit: 4 },
  "kiem-doi":     { atk: 22, eva: 8, crit: 7 },
  "kiem-lua":     { atk: 28, crit: 6, cdmg: 12 },
  "kiem-bang":    { atk: 26, acc: 12, crit: 8 },
  "kiem-set":     { atk: 34, crit: 10, cdmg: 16 },
  "kiem-anhsang": { atk: 42, crit: 12, cdmg: 22 },
};

export const STAT_META = [
  ["hp",      "Máu (HP)",      "❤️", "hp",   v => Math.round(v)],
  ["ki",      "Ki (MP)",       "💠", "ki",   v => Math.round(v)],
  ["kiRegen", "Hồi Ki/giây",   "⚡", "ki",   v => "+" + Number(v).toFixed(1).replace(".0", "") + "/s"],
  ["atk",     "Tấn công",      "⚔️", "atk",  v => Math.round(v)],
  ["def",     "Giáp thủ",      "🛡️", "def",  v => Math.round(v)],
  ["crit",    "Chí mạng",      "💥", "crit", v => Math.round(v) + "%"],
  ["cdmg",    "ST Chí mạng",   "🔥", "cdmg", v => Math.round(v) + "%"],
  ["acc",     "Chính xác",     "🎯", "acc",  v => Math.round(v)],
  ["eva",     "Né tránh",      "🍃", "eva",  v => Math.round(v)],
];

const CHIP_LABELS = {
  hp:      v => [`+${v} Máu`, "hp"],
  ki:      v => [`+${v} Ki`, "ki"],
  kiRegen: v => [`+${String(v).replace(".", ",")} Ki/s`, "ki"],
  atk:     v => [`+${v} Công`, "atk"],
  def:     v => [`+${v} Giáp`, "def"],
  crit:    v => [`+${v}% Chí mạng`, "crit"],
  cdmg:    v => [`+${v}% ST Chí mạng`, "cdmg"],
  acc:     v => [`+${v} Chính xác`, "acc"],
  eva:     v => [`+${v} Né tránh`, "eva"],
};

export function itemStatChips(itemId) {
  const st = ITEM_STATS[itemId];
  if (!st) return [];
  const out = [];
  for (const [k, fn] of Object.entries(CHIP_LABELS)) {
    if (st[k]) {
      const [text, tone] = fn(st[k]);
      out.push({ key: k, val: st[k], text, tone });
    }
  }
  return out;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function roleOf(avatar) {
  return ARCHETYPES[AVATAR_ROLE[avatar] || "trickster"] || ARCHETYPES.trickster;
}

// Tính tổng chỉ số nhân vật theo: Vai trò gốc + Cấp độ (đường cong mềm sqrt) + Đồ Cửa hàng đang đeo + Trạng thái Biến hình
export function calcStats({ avatar = "nane", level = 1, worn = null, form = null } = {}) {
  const role = roleOf(avatar);
  const lv = clamp(Number(level) || 1, 1, 999);
  const sq = Math.sqrt(lv - 1);
  const lvMul = 1 + 0.06 * sq;

  let hp = Math.round(role.hp * lvMul);
  let ki = Math.round(role.ki + sq * 2.5);
  let kiRegen = role.kiRegen;
  let atk = Math.round(role.atk * lvMul);
  let def = Math.round(role.def * (1 + 0.045 * sq));
  let crit = role.crit;
  let cdmg = role.cdmg;
  let acc = Math.round(role.acc + sq * 1.6);
  let eva = role.eva;

  if (worn && typeof worn === "object") {
    for (const slot of ["hat", "glasses", "cape", "armor", "weapon"]) {
      const id = worn[slot];
      const st = id && ITEM_STATS[id];
      if (!st) continue;
      hp += st.hp || 0;
      ki += st.ki || 0;
      kiRegen += st.kiRegen || 0;
      atk += st.atk || 0;
      def += st.def || 0;
      crit += st.crit || 0;
      cdmg += st.cdmg || 0;
      acc += st.acc || 0;
      eva += st.eva || 0;
    }
  }

  if (form === "monster") {
    atk = Math.round(atk * 1.25);
    def = Math.round(def * 1.25);
  } else if (form) {
    atk = Math.round(atk * 1.20);
    def = Math.round(def * 1.15);
  }

  crit = clamp(crit, 5, 62);
  cdmg = clamp(cdmg, 135, 230);
  kiRegen = Math.round(kiRegen * 10) / 10;

  // Giảm sát thương theo Giáp (Hyperbolic LoL/Genshin): 100 / (100 + DEF)
  const mitPct = Math.round((1 - 100 / (100 + def)) * 1000) / 10;
  // Lực chiến tổng hợp để học sinh dễ so sánh độ mạnh trang bị
  const ehp = hp * (1 + def / 100) * (1 + eva * 0.0055);
  const edps = atk * (1 + (crit / 100) * ((cdmg - 100) / 100)) * (1 + (acc - 100) * 0.002) * (1 + kiRegen * 0.012);
  const cp = Math.round((ehp * 0.42) + (edps * 5.2) + ki * 1.6);

  return { role, lv, hp, ki, kiRegen, atk, def, crit, cdmg, acc, eva, mitPct, cp };
}

// Quy đổi Ngân sách Sức mạnh Chiêu thức: Thời gian hồi (CD) × Phạm vi (Single vs Line vs Cleave vs AoE) × Khống chế (CC)
export function calcSkillBudget({ cdMs = 3500, scope = "single", stunMs = 0, hits = 1, powerAdj = 1, freeKi = false } = {}) {
  const cdSec = clamp((Number(cdMs) || 1500) / 1000, 0.7, 22);
  const isBasic = freeKi || cdMs <= 950;
  const isUlt = !isBasic && cdMs >= 9500;

  let kiCost = 0;
  if (!isBasic) {
    if (cdSec <= 2.1) kiCost = 10;
    else if (cdSec <= 3.8) kiCost = 15;
    else if (cdSec <= 5.6) kiCost = 22;
    else if (cdSec <= 8.6) kiCost = 30;
    else if (cdSec <= 12.5) kiCost = 40;
    else kiCost = 48;
  }

  const cdFactor = isBasic ? 0.74 : 0.72 * Math.pow(cdSec, 0.56);
  const scopeFactor = scope === "single" ? 1.00 : scope === "line" ? 0.86 : scope === "cleave" ? 0.78 : 0.66;
  const ccFactor = stunMs <= 0 ? 1.00 : stunMs <= 1250 ? 0.90 : 0.82;
  const multiDiv = hits > 1 ? (Math.min(hits, 4) * 0.86) : 1;

  const skillMult = (cdFactor * scopeFactor * ccFactor * powerAdj) / multiDiv;
  return { kiCost, skillMult, isBasic, isUlt, scope };
}

// Tính tỉ lệ trúng đòn đối đầu giữa 2 bộ chỉ số
export function calcHitChance(atkStats, defStats) {
  const acc = Math.max(10, atkStats?.acc || 100);
  const eva = Math.max(0, defStats?.eva || 10);
  return clamp(acc / (acc + 0.55 * eva), 0.65, 0.96);
}

// Đường ống tính sát thương 5 bước (có PRD chống xui/hên liên hoàn cho Chí mạng)
export function rollDamage(atkStats, defStats, budget, { guarding = false, prd = null } = {}) {
  const hitChance = calcHitChance(atkStats, defStats);
  const hitRoll = Math.random();

  if (hitRoll > hitChance) {
    if (budget.isUlt) {
      // Chiêu tối thượng bị né chỉ thành Sượt đòn (35% sát thương, không chí mạng)
      const raw = atkStats.atk * budget.skillMult * (100 / (100 + defStats.def)) * 0.35;
      return { dmg: Math.max(1, Math.round(raw)), kind: "glance", hitChance };
    }
    return { dmg: 0, kind: "dodge", hitChance };
  }

  let dmg = atkStats.atk * budget.skillMult * (100 / (100 + defStats.def));
  // Biến thiên tự nhiên ±5%
  dmg *= 0.95 + Math.random() * 0.10;

  if (guarding) {
    return { dmg: Math.max(1, Math.round(dmg * 0.25)), kind: "block", hitChance };
  }

  // PRD Chí mạng: tăng nhẹ xác suất nếu trượt nhiều phát liên tiếp, reset ngay khi nổ Crit
  const baseCrit = clamp((atkStats.crit || 10) / 100, 0.05, 0.62);
  const streak = prd ? (prd.misses || 0) : 0;
  const effCrit = clamp(baseCrit * (0.68 + streak * 0.34), 0.04, 0.88);
  const isCrit = Math.random() < effCrit;
  if (prd) prd.misses = isCrit ? 0 : streak + 1;

  if (isCrit) {
    dmg *= (atkStats.cdmg || 150) / 100;
    return { dmg: Math.max(1, Math.round(dmg)), kind: "crit", hitChance };
  }
  return { dmg: Math.max(1, Math.round(dmg)), kind: "hit", hitChance };
}
