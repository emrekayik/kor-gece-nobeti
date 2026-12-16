export const arenas = [
  ["Terk edilmiş kale", 0x34495e, 0xbad9ff, 0x909aa4, 3.25, 0.029, []],
  [
    "Lanetli orman",
    0x19443c,
    0xa4ffd7,
    0x677556,
    2.8,
    0.046,
    [
      [-5, -5],
      [6, -7],
      [-8, 3],
      [3, 8],
      [10, 2],
    ],
  ],
  [
    "Yeraltı mezarlığı",
    0x302a36,
    0xe2d3c5,
    0x8f7c6c,
    1.6,
    0.041,
    [
      [-5, -7],
      [5, -7],
      [-5, 7],
      [5, 7],
    ],
  ],
  [
    "Volkanik tapınak",
    0x682c20,
    0xff9966,
    0x64595a,
    3.7,
    0.037,
    [
      [-7, -4],
      [7, -4],
      [0, 9],
    ],
  ],
  [
    "Donmuş köy",
    0x8296aa,
    0xe4f4ff,
    0xeefaff,
    4.5,
    0.042,
    [
      [-8, -6],
      [9, -3],
      [-4, 8],
      [7, 7],
    ],
  ],
  [
    "Gotik katedral",
    0x302850,
    0xc6bdff,
    0x9694ae,
    3.1,
    0.028,
    [-6, 6].flatMap((x) => [-9, 0, 9].map((z) => [x, z])),
  ],
].map(([name, fog, sun, floor, power, density, points], id) => ({
  name,
  fog,
  sun,
  floor,
  power,
  density,
  rain: id < 2,
  cover: points.map(([x, z]) => ({ x, z, r: id === 1 ? 0.68 : 1 })),
}));
export function resolveCover(cover, p, radius) {
  for (const c of cover) {
    const x = p.x - c.x,
      z = p.z - c.z,
      d = Math.hypot(x, z),
      limit = c.r + radius;
    if (d < limit) {
      p.x = c.x + (d ? x / d : 1) * limit;
      p.z = c.z + (d ? z / d : 0) * limit;
    }
  }
}
export function rayCover(cover, p, vx, vz, limit) {
  const a = vx * vx + vz * vz;
  if (a < 1e-8) return limit;
  for (const c of cover) {
    const x = c.x - p.x,
      z = c.z - p.z,
      b = x * vx + z * vz,
      h = b * b - a * (x * x + z * z - c.r * c.r);
    if (h >= 0 && b > 0)
      limit = Math.min(limit, Math.max(0, (b - Math.sqrt(h)) / a));
  }
  return limit;
}
export function layout(id, seed) {
  const base = arenas[id] || arenas[0];
  if (!seed) return base;
  const cover = [];
  let x = seed >>> 0;
  const random = () =>
    (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 100 && cover.length < 5 + (seed % 3); i++) {
    const a = random() * Math.PI * 2,
      r = 5 + random() * 7;
    const c = {
      x: Math.sin(a) * r,
      z: Math.cos(a) * r,
      r: id === 1 ? 0.68 : 1,
    };
    if (
      [
        ...cover,
        { x: 0, z: -7 },
        { x: -4, z: -10 },
        { x: 6, z: -11 },
        { x: 0, z: -10 },
      ].every((q) => Math.hypot(q.x - c.x, q.z - c.z) > 4.1)
    )
      cover.push(c);
  }
  return { ...base, cover, id, seed };
}
