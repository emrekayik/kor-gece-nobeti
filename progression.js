export const classes = ["Şövalye", "Muhafız", "Gezgin", "Köz avcısı"];
export const ranks = ["Sıradan", "Nadir", "Destansı", "Efsanevi"];
export const sets = ["Alev", "Demir", "Fırtına", "Ay"];
export const bonuses = [
  "Hasar +%25",
  "Azami can +40",
  "Atılma süresi −%25",
  "Vuruşta +2 can",
];
export function startStats(profile) {
  const max = 100 + profile.vital * 5 + (profile.job === 1 ? 35 : 0);
  return {
    hp: max,
    max,
    speed: profile.job === 2 ? 7 : 6,
    damage: 1 + profile.might * 0.04,
    delay: profile.job === 3 ? 0.2 : 0.26,
    count: 1,
    regen: 0,
    coins: 0,
    sets: [0, 0, 0, 0],
    blade: 1,
    triggers: {},
    guardRate: profile.job === 1 ? 0.72 : 1,
    staminaRate: profile.job === 2 ? 1.2 : 1,
    dashRate: 1,
    cost: 1,
    crit: 0,
    steal: 0,
    fortune: 0,
    armor: 1,
    charge: 1,
    parry: 0,
    shot: 1,
    heal: 1,
  };
}
const effects = [
  ["Kılıç hasarı", 15, (s, n) => (s.blade += n / 100)],
  ["Atış hasarı", 18, (s, n) => (s.shot += n / 100)],
  ["Kritik şansı", 6, (s, n) => (s.crit = Math.min(0.8, s.crit + n / 100))],
  ["Ağır vuruş", 24, (s, n) => (s.charge += n / 100)],
  [
    "Azami can",
    18,
    (s, n) => {
      s.max += n;
      s.hp += n;
    },
    "",
  ],
  [
    "Hasar azaltma",
    8,
    (s, n) => (s.armor = Math.max(0.35, s.armor * (1 - n / 100))),
  ],
  [
    "Kalkan direnci",
    12,
    (s, n) => (s.guardRate = Math.max(0.25, s.guardRate * (1 - n / 100))),
  ],
  ["Savuşturma aralığı", 25, (s, n) => (s.parry += n / 1000), " ms"],
  [
    "Hareket hızı",
    9,
    (s, n) => (s.speed = Math.min(12, s.speed * (1 + n / 100))),
  ],
  ["Dayanıklılık yenileme", 18, (s, n) => (s.staminaRate += n / 100)],
  [
    "Atılma beklemesi",
    10,
    (s, n) => (s.dashRate = Math.max(0.35, s.dashRate * (1 - n / 100))),
    "%",
    true,
  ],
  [
    "Enerji maliyeti",
    9,
    (s, n) => (s.cost = Math.max(0.37, s.cost * (1 - n / 100))),
    "%",
    true,
  ],
  ["Kristal iyileştirmesi", 30, (s, n) => (s.heal += n / 100)],
  ["Ek sikke şansı", 18, (s, n) => (s.fortune += n / 100)],
  ["Saniyede can", 1, (s, n) => (s.regen += n), ""],
  [
    "Atış hızı",
    15,
    (s, n) => (s.delay = Math.max(0.085, s.delay / (1 + n / 100))),
  ],
];
const titles = [
  "Keskin ağız",
  "Köz çekirdeği",
  "Şahin gözü",
  "Çöküş",
  "Meşe kalbi",
  "Zincir örgü",
  "Kale",
  "Nöbet",
  "Hafif adım",
  "İkinci nefes",
  "Şimşek",
  "Denge",
  "Pınar",
  "Tılsım",
  "Şifa",
  "Kıvılcım",
];
export const items = effects.flatMap(
  ([label, base, apply, unit = "%", negative], i) =>
    ranks.map((rank, r) => {
      const set = Math.floor(i / 4),
        n = Math.round(base * [1, 1.55, 2.25, 3][r]);
      return {
        name: titles[i],
        rank,
        r,
        set,
        price: [6, 10, 16, 23][r],
        text: label + " " + (negative ? "−" : "+") + n + unit,
        take(s) {
          apply(s, n);
          setBonus(s, set);
        },
      };
    }),
);
export function roll(exclude = []) {
  const u = Math.random(),
    r = u < 0.5 ? 0 : u < 0.8 ? 1 : u < 0.95 ? 2 : 3;
  const pool = items.filter(
    (m) => m.r === r && !exclude.some((x) => x.name === m.name),
  );
  return pool[Math.floor(Math.random() * pool.length)];
}

export function setBonus(s, set) {
  if (++s.sets[set] !== 2) return;
  if (set === 0) s.damage *= 1.25;
  if (set === 1) {
    s.max += 40;
    s.hp += 40;
  }
  if (set === 2) s.dashRate *= 0.75;
  if (set === 3) s.steal += 2;
}
// Event perks are independent of their rarity. Identical triggers stack.
const causes = [
  ["kill", "Av", "Düşman yenince"],
  ["dash", "Rüzgâr", "Atılınca"],
  ["block", "Siper", "Blokta"],
  ["parry", "Ustalık", "Savuşturmada"],
  ["wound", "Yara", "Hasar alınca"],
  ["chain", "Seri", "Üçlü komboda"],
  ["crystal", "Köz", "Kristal alınca"],
  ["heavy", "Yankı", "Ağır isabette"],
];
const gifts = [
  ["canı", "can", 2],
  ["nefesi", "dayanıklılık", 6],
  ["zırhı", "kalkan", 5],
  ["adımı", "sn atılma indirimi", 0.24],
  ["öfke izi", "sn çift hasar", 0.58],
];
causes.forEach(([event, title, desc], i) =>
  gifts.forEach(([gift, unit, base], j) => {
    ranks.forEach((rank, r) => {
      const value = Number((base * [1, 1.5, 2, 3][r]).toFixed(2)),
        set = (i + j) % 4;
      items.push({
        name: title + " " + gift,
        rank,
        r,
        set,
        price: [6, 10, 16, 23][r],
        text: desc + " +" + value + " " + unit,
        take(s) {
          const a = (s.triggers[event] ??= [0, 0, 0, 0, 0]);
          a[j] += value;
          setBonus(s, set);
        },
      });
    });
  }),
);
export { arenas, resolveCover, rayCover } from "./arenas.js";

// Append only. Existing checkpoints store catalogue indices.
export const elements = ["Ateş", "Buz", "Yıldırım", "Gölge"];
export const branches = ["Kılıç", "Muhafız", "Simya"];
export const skills = [
  ["Kılıç hasarı +15%", "Kritik şansı +12%", "Ağır vuruş +50%"],
  ["Azami can +25", "Kalkan maliyeti −30%", "Vuruşta +2 can"],
  ["Ek sikke şansı +25%", "Kristal iyileştirmesi +60%", "Her vuruşta element"],
];
export function spec(s, p) {
  const rank = p.talents[p.branch];
  if (p.branch === 0) {
    if (rank) s.blade += 0.15;
    if (rank >= 2) s.crit += 0.12;
    if (rank >= 3) s.charge += 0.5;
  }
  if (p.branch === 1) {
    if (rank) {
      s.max += 25;
      s.hp += 25;
    }
    if (rank >= 2) s.guardRate *= 0.7;
    if (rank >= 3) s.steal += 2;
  }
  if (p.branch === 2) {
    if (rank) s.fortune += 0.25;
    if (rank >= 2) s.heal += 0.6;
    if (rank >= 3) s.runes = [1, 1, 1, 1];
  }
  if (p.curse) {
    s.armor *= 1.45;
    s.fortune += 1;
  }
}
const conditions = [
  ["swap", "Geçiş", "Silah değişince"],
  ["critical", "Talih", "Kritik vuruşta"],
  ["wave", "Seher", "Dalga başında"],
  ["elite", "Dev", "Seçkin yenince"],
  ["element", "Tepkime", "Element birleşince"],
  ["low", "Direniş", "Can üçte bire inince"],
  ["guard", "Kırılma", "Kalkan kırılınca"],
  ["first", "Öncü", "İlk isabette"],
];
for (const [i, [event, title, desc]] of conditions.entries()) {
  for (const [j, [gift, unit, base]] of [
    ...gifts,
    ["sikkesi", "sikke", 1],
  ].entries()) {
    for (const [r, rank] of ranks.entries()) {
      const set = (i + j) % 4,
        n = +(base * [1, 2, 3, 4][r]).toFixed(2);
      items.push({
        name: title + " " + gift,
        rank,
        r,
        set,
        price: [6, 10, 16, 23][r],
        text: desc + " +" + n + " " + unit,
        take(s) {
          const a = (s.triggers[event] ??= [0, 0, 0, 0, 0, 0]);
          a[j] += n;
          setBonus(s, set);
        },
      });
    }
  }
}
export function equip(s, item) {
  item.take(s);
  (s.pack ??= []).push(
    item.legacy ? { legacy: item.legacy, set: item.set } : { id: item.id },
  );
  const runes = (s.runes ??= [0, 0, 0, 0]);
  runes[item.set]++;
  if (item.r === 3 && !item.legacy) {
    if (item.set === 0) s.crit = Math.min(0.8, s.crit + 0.18);
    if (item.set === 1) s.armor *= 0.78;
    if (item.set === 2) s.count++;
    if (item.set === 3) s.steal += 2;
  }
}
export const legendary = [
  "Kritik +18%",
  "Hasar azaltma +22%",
  "Ek atış",
  "Vuruşta +2 can",
];
export function elementHit(s, m, time) {
  const list = s.runes?.flatMap((n, i) => (n ? [i] : [])) || [];
  if (!list.length) return;
  const id = list[(s.casts ?? 0) % list.length];
  s.casts = (s.casts ?? 0) + 1;
  const combo = m.mark !== undefined && id !== m.mark && time < m.until;
  m.mark = id;
  m.until = time + 3;
  if (id === 1) m.chill = time + 1.6;
  if (id === 2 && m.type !== "boss") m.stun = Math.max(m.stun, 0.18);
  if (id === 3) s.hp = Math.min(s.max, s.hp + 1);
  return {
    id,
    combo,
    damage: (id === 0 ? 0.65 : 0.12) * s.runes[id] + (combo ? 1.5 : 0),
  };
}
export function dayKey(date = new Date()) {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}
export function randomStream(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export { layout } from "./arenas.js";
export { weapons, chapters, clash, modRules } from "./arsenal.js";
export { corridor } from "./arenas.js";
