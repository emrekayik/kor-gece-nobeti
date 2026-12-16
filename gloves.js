import * as T from "three";
import { noise } from "./surfaces.js";
const grain = noise(256);
const leather = new T.MeshStandardMaterial({
  color: 0x563723,
  map: grain,
  bumpMap: grain,
  bumpScale: 0.0015,
  roughnessMap: grain,
  roughness: 0.96,
});
const iron = new T.MeshStandardMaterial({
  color: 0x828180,
  map: grain,
  bumpMap: grain,
  bumpScale: 0.00055,
  metalness: 0.82,
  roughnessMap: grain,
  roughness: 0.64,
});
const bronze = new T.MeshStandardMaterial({
  color: 0xba8649,
  map: grain,
  metalness: 0.73,
  roughnessMap: grain,
  roughness: 0.62,
});
const seam = new T.MeshStandardMaterial({ color: 0x281b14, roughness: 0.82 });
// Sweep elliptical cross sections along each bent digit and taper towards its tip.
function shape(
  parent,
  mat,
  sections,
  axis = new T.Vector3(0, 1, 0),
  sides = 16,
) {
  const centers = sections.map((s) => new T.Vector3(...s)),
    pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i < sections.length; i++) {
    const t = centers[Math.min(i + 1, centers.length - 1)]
      .clone()
      .sub(centers[Math.max(0, i - 1)])
      .normalize();
    const a = new T.Vector3().crossVectors(t, axis).normalize(),
      b = new T.Vector3().crossVectors(t, a);
    for (let j = 0; j <= sides; j++) {
      const angle = (2 * Math.PI * j) / sides;
      const pt = centers[i]
        .clone()
        .addScaledVector(a, Math.cos(angle) * sections[i][3])
        .addScaledVector(
          b,
          Math.sin(angle) * (sections[i][4] || sections[i][3]),
        );
      pos.push(...pt.toArray());
      uv.push(j / sides, i / (sections.length - 1));
      if (i && j) {
        const k = i * (sides + 1) + j;
        idx.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  parent.add(new T.Mesh(g, mat));
  return g;
}
const geo = new T.SphereGeometry(1, 20, 14);
function pad(parent, m, x, y, z, w, h, d) {
  const piece = new T.Mesh(geo, m);
  piece.position.set(x, y, z);
  piece.scale.set(w, h, d);
  parent.add(piece);
  return piece;
}
export function glove(parent, kind) {
  const hand = new T.Group();
  parent.add(hand);
  const pistol = kind === "gun",
    left = kind === "guard";
  if (left) hand.scale.x = -1;
  hand.position.set(
    pistol ? 0.006 : 0,
    pistol ? -0.104 : left ? 0.043 : -0.103,
    left ? 0.126 : pistol ? -0.015 : 0,
  );
  const X = new T.Vector3(1, 0, 0);
  const cuff = [
    [0.04, -0.034, 0.05, 0.055, 0.063],
    [0.064, -0.064, 0.104, 0.056, 0.069],
    [0.075, -0.074, 0.122, 0.078, 0.085],
    [0.135, -0.13, 0.3, 0.099, 0.103],
    [0.2, -0.19, 0.46, 0.106, 0.109],
  ];
  const sleeve = new T.Group();
  hand.add(sleeve);
  const pivot = new T.Vector3(...cuff[0]);
  sleeve.position.copy(pivot);
  const holder = new T.Group();
  holder.position.copy(pivot).negate();
  sleeve.add(holder);
  const axis = new T.Vector3(0.16, -0.156, 0.41).normalize(),
    aim = new T.Vector3();
  hand.aimCuff = () => {
    hand.worldToLocal(aim.set(left ? -0.61 : 0.61, -0.57, -0.125));
    sleeve.quaternion.setFromUnitVectors(axis, aim.sub(pivot).normalize());
  };
  cuff.push([0.405, -0.392, 0.99, 0.122, 0.129]);
  shape(holder, iron, cuff, X, 32);
  for (const [i, x] of cuff.entries()) {
    if (!i || i >= 4) continue;
    const [u, y, z, r, h] = x;
    shape(
      holder,
      i === 2 ? bronze : seam,
      [
        [-0.009, 0],
        [0, 0.004],
        [0.009, 0],
      ].map(([d, e]) => [
        u + d * 0.4,
        y - d * 0.3,
        z + d,
        r + e + 0.002,
        h + e + 0.002,
      ]),
      X,
      32,
    );
  }
  pad(hand, leather, 0.043, 0.001, 0.004, 0.061, 0.093, 0.077).rotation.x =
    0.26;
  pad(hand, iron, 0.079, 0.004, 0.003, 0.034, 0.083, 0.069).rotation.z = 0.19;
  const fingers = [];
  hand.grip = (force) => {
    for (const { links, rest, dist, geometry, base } of fingers) {
      const end = links.length - 1;
      const goal = rest[end]
        .clone()
        .addScaledVector(new T.Vector3(0.008, 0, -0.008), force);
      for (let pass = 0; pass < 4; pass++) {
        links[end].copy(goal);
        for (let i = end - 1; i >= 0; i--)
          links[i]
            .sub(links[i + 1])
            .setLength(dist[i])
            .add(links[i + 1]);
        links[0].copy(rest[0]);
        for (let i = 1; i <= end; i++)
          links[i]
            .sub(links[i - 1])
            .setLength(dist[i - 1])
            .add(links[i - 1]);
      }
      const pos = geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const j = Math.floor(i / 17),
          a = links[j],
          b = rest[j];
        pos.setXYZ(
          i,
          base[i * 3] + a.x - b.x,
          base[i * 3 + 1] + a.y - b.y,
          base[i * 3 + 2] + a.z - b.z,
        );
      }
      pos.needsUpdate = true;
    }
  };
  for (let i = 0; i < 4; i++) {
    const y = 0.055 - i * 0.034,
      r = 0.0195 - i * 0.0006,
      reach = i === 3 ? 0.85 : 1;
    const path = [
      [0.077, y, 0.003, r * 1.24],
      [0.064, y, 0.042, r * 1.17],
      [0.039, y, 0.057, r * 1.15],
      [0.012, y, 0.06, r],
      [-0.023, y, 0.052, r * 0.94],
      [-0.047, y, 0.029, r * 0.95],
      [-0.049, y, 0.006, r * 0.9],
      [-0.044, y, -0.016, r * 0.72],
      [-0.039, y, -0.025, 0.001],
    ];
    if (i === 0 && pistol)
      path.splice(
        5,
        4,
        [-0.046, y, 0.026, r],
        [-0.056, y, -0.012, r],
        [-0.049, y, -0.056, r],
        [-0.029, y, -0.092, r * 0.85],
        [-0.018, y, -0.099, 0.001],
      );
    for (const p of path) p[2] *= reach;
    const geometry = shape(hand, leather, path);
    const rest = path.map((row) => new T.Vector3(...row));
    fingers.push({
      geometry,
      base: geometry.attributes.position.array.slice(),
      rest,
      links: rest.map((v) => v.clone()),
      dist: rest.slice(1).map((v, i) => v.distanceTo(rest[i])),
    });
    pad(
      hand,
      iron,
      0.059,
      y,
      0.053 * reach,
      0.029,
      r * 0.99,
      0.019,
    ).rotation.y = 0.58;
    pad(hand, bronze, 0.061, y, 0.073 * reach, 0.004, 0.004, 0.003);
    for (const j of [3, 4]) {
      const [a, b, c, d] = path[j];
      shape(
        hand,
        seam,
        [
          [-0.002, 1],
          [0, 1.055],
          [0.002, 1],
        ].map(([e, f]) => [a + e, b, c + e * 0.18, d * f]),
      );
    }
  }
  shape(
    hand,
    leather,
    [
      [0.06, -0.016, 0.045, 0.033],
      [0.037, 0.006, 0.073, 0.033],
      [0.012, 0.029, 0.082, 0.028],
      [-0.019, 0.051, 0.076, 0.025],
      [-0.041, 0.061, 0.054, 0.023],
      [-0.054, 0.061, 0.036, 0.016],
      [-0.058, 0.06, 0.024, 0.001],
    ],
    X,
  );
  pad(hand, iron, 0.017, 0.032, 0.106, 0.035, 0.018, 0.012).rotation.z = -0.57;
  return hand;
}
