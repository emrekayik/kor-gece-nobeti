import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Shape the rest mesh without changing the bind pose or limb lengths.
const suits = new Map();
const tailoring = {
  imp: [1.02, 1.04, 0x736052],
  swift: [0.84, 0.83, 0x415968],
  tank: [1.19, 1.23, 0x927550],
  archer: [0.89, 0.91, 0x465d44],
  mage: [0.8, 0.87, 0x594763],
  duelist: [0.92, 0.94, 0x677383],
  warden: [1.14, 1.15, 0x843f30],
  giant: [1.27, 1.32, 0x593a26],
  boss: [1.22, 1.25, 0xc39043],
};
function suit(base, role) {
  const [width, depth, color] = tailoring[role];
  const body = base.clone(),
    p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const torso =
      T.MathUtils.smoothstep(y, 0.75, 1.18) *
      (1 - T.MathUtils.smoothstep(y, 1.42, 1.61));
    const weight =
      torso * (1 - T.MathUtils.smoothstep(Math.abs(x), 0.19, 0.34));
    p.setXYZ(
      i,
      x * (1 + weight * (width - 1)),
      y,
      z * (1 + weight * (depth - 1)),
    );
  }
  body.computeVertexNormals();
  body.computeBoundingSphere();
  const trim = new T.MeshStandardMaterial({
    color,
    roughness: 0.46,
    metalness: 0.65,
    side: T.DoubleSide,
  });
  const heavy = width > 1.1;
  const parts = [];
  function piece(g, x, y, z, w, h, d, rz = 0) {
    g.scale(w, h, d);
    g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  function finish() {
    return parts.length ? mergeGeometries(parts.splice(0)) : null;
  }
  const dome = () => new T.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, 1.79);
  for (let j = 0; j < (heavy ? 3 : 1); j++)
    piece(
      dome(),
      0,
      -0.035 * j,
      0,
      (heavy ? 0.183 : 0.136) - j * 0.009,
      0.132,
      0.164 - j * 0.006,
    );
  if (role === "giant" || role === "boss")
    for (let j = -1; j <= 1; j++)
      piece(
        new T.ConeGeometry(1, 1, 10),
        0,
        0.155,
        j * 0.08,
        0.048,
        0.18,
        0.045,
      );
  const shoulder = finish();
  if (role === "mage" || role === "archer" || role === "swift") {
    // Open-front hood with a flared hem.
    piece(
      new T.SphereGeometry(1, 28, 16, Math.PI / 2 + 0.77, 4.74, 0, 2.35),
      0,
      -0.132,
      -0.025,
      0.185,
      0.208,
      0.21,
    );
    piece(
      new T.CylinderGeometry(0.16, 0.256, 0.22, 28, 1, true, 0.77, 4.74),
      0,
      -0.34,
      -0.025,
      1,
      1,
      1,
    );
  } else {
    const crown = role === "boss",
      crest = role === "duelist" || role === "warden";
    if (crown || role === "tank") {
      piece(
        new T.CylinderGeometry(0.175, 0.17, 0.068, 24, 1, true),
        0,
        -0.086,
        0,
        1,
        1,
        1,
      );
      for (let j = 0; j < 10; j++) {
        const t = (j * Math.PI) / 5;
        piece(
          new T.ConeGeometry(1, 1, 5),
          0.158 * Math.sin(t),
          0.002,
          0.158 * Math.cos(t),
          0.052,
          crown ? (j % 2 ? 0.16 : 0.29) : 0.11,
          0.052,
        );
      }
    }
    if (crest)
      piece(
        new T.TorusGeometry(0.164, 0.045, 8, 20, 2.65).rotateY(Math.PI / 2),
        0,
        -0.095,
        -0.018,
        1,
        1.32,
        1,
      );
    if (role === "giant")
      for (const k of [-1, 1]) {
        const curve = new T.CatmullRomCurve3([
          new T.Vector3(k * 0.11, -0.14, 0),
          new T.Vector3(k * 0.24, -0.09, 0),
          new T.Vector3(k * 0.28, 0.08, 0),
        ]);
        piece(
          new T.TubeGeometry(curve, 14, 0.046, 10, false),
          0,
          0,
          0,
          1,
          1,
          1,
        );
      }
  }
  return { body, trim, shoulder, head: finish() };
}
export function armor(m) {
  if (!tailoring[m.role]) return;
  if (!suits.has(m.role))
    suits.set(m.role, suit(m.mirrorSkin.geometry, m.role));
  const { body, trim, shoulder, head } = suits.get(m.role);
  m.mirrorSkin.geometry = body;
  const fittings = [];
  function mount(parent, geo) {
    const part = new T.Mesh(geo, trim);
    part.castShadow = part.receiveShadow = true;
    part.layers.enable(1);
    parent.add(part);
    fittings.push(part);
    return part;
  }
  if (head) {
    const top = mount(m.helm, head);
    top.scale.setScalar(1 / m.helm.scale.x);
    top.position.y = 0.94;
  }
  for (const { arm, k } of m.limbs) {
    if (m.role === "archer" && k === 1) continue;
    const plate = mount(arm, shoulder);
    plate.position.y = 0.105;
    plate.rotation.z = -k * 0.24;
  }
  return fittings;
}
