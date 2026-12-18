export const weapons = [
  ["Kılıç", 1, 1, 0],
  ["Kor tabancası", 1, 1, 0],
  ["Mızrak", 1.14, 1.12, 1.18],
  ["Balta", 1.26, 1.54, -0.14],
  ["Çekiç", 1.5, 1.96, -0.3],
  ["Çift kılıç", 0.69, 0.78, -0.38],
  ["Yay", 2.8, 2.65, 0],
].map(([name, weight, damage, reach], id) => ({
  name,
  weight,
  damage,
  reach,
  id,
  melee: id !== 1 && id !== 6,
}));
export const chapters = [
  ["Sur Beyi", "Kalenin kapısını kır. Ormana giden yolu aç.", "Koçbaşı"],
  ["Diken Ana", "Köklerin arasındaki mührü kurtar.", "Sürü"],
  ["Mezar Bekçisi", "Yeraltında kaybolan nöbetçilere ulaş.", "Diriliş"],
  ["Köz Ustası", "Dövme ateşini sustur.", "Alev halkası"],
  ["Ayaz Han", "Buz altındaki son ateşi taşı.", "Don"],
  ["Çan Muhafızı", "Altı mührü birleştir. Son çanı çal.", "Çan yağmuru"],
];
export function modRules(obj) {
  const out = {};
  for (const k of ["damage", "speed", "enemyHealth"]) {
    const n = obj?.[k] ?? 1;
    if (!Number.isFinite(n) || n < 0.4 || n > 2.5) throw Error(k);
    out[k] = n;
  }
  return out;
}
// Distance between the two projected blade segments at a sample of the swing.
export function clash(d, angle, phase, wind, side, take, length) {
  if (wind <= 0 || wind > 0.36) return false;
  const a = side * (1.14 - ((phase - 0.27) * 2.28) / 0.31) - angle;
  const b = (take === 2 ? 0 : take ? 1 : -1) * (wind * 4 - 0.62);
  const x = 0.26 * side,
    z = 0.34,
    u = Math.sin(a),
    v = Math.cos(a);
  const dx = 0.22 - x,
    dz = d - 0.41 - z;
  for (let i = 0; i <= 12; i++) {
    const l = (length * i) / 12,
      px = u * l - dx,
      pz = v * l - dz;
    const k = Math.min(1.28, Math.max(0, px * Math.sin(b) - pz * Math.cos(b)));
    if ((px - k * Math.sin(b)) ** 2 + (pz + k * Math.cos(b)) ** 2 < 0.024)
      return true;
  }
  return false;
}
