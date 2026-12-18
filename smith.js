import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function forge(blade, gun, guard, sword, pistol, buckler, finish) {
  const oak = new T.MeshStandardMaterial({ color: 0x62361f, roughness: 0.68 }),
    brass = new T.MeshStandardMaterial({
      color: 0xcca057,
      metalness: 0.82,
      roughness: 0.34,
    });
  const steel = new T.MeshStandardMaterial({
    color: 0xb1b7c3,
    metalness: 0.9,
    roughness: 0.34,
  });
  const shared = steel.clone();
  finish(shared);
  const rack = [];
  function part(parent, g, mat, x, y, z = 0) {
    const m = new T.Mesh(g, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const rod = (p, r, l, y, mat = oak) =>
    part(p, new T.CylinderGeometry(r, r * 1.09, l, 16), mat, 0, y);
  for (const id of [2, 3, 4]) {
    const root = (rack[id] = new T.Group());
    blade.add(root);
    const h = id === 2 ? 0.88 : 0.59;
    rod(root, 0.024, h + 0.49, h / 2 - 0.235);
    for (let i = 0; i < 14; i++)
      rod(root, 0.028, 0.013, -0.12 + i * 0.018, i % 5 ? oak : brass);
    for (const y of [h - 0.13, h - 0.09, h + 0.01, -0.43])
      rod(root, 0.033, 0.03, y, brass);
    if (id === 2) {
      part(root, new T.OctahedronGeometry(1), shared, 0, h + 0.18).scale.set(
        0.068,
        0.236,
        0.023,
      );
      rod(root, 0.032, 0.13, h, steel);
    }
    if (id === 3) {
      const shape = new T.Shape();
      shape.moveTo(-0.08, 0.05);
      shape.lineTo(0.07, 0.057);
      shape.quadraticCurveTo(0.17, 0.07, 0.21, 0.15);
      shape.quadraticCurveTo(0.31, 0.01, 0.22, -0.19);
      shape.lineTo(0.12, -0.07);
      shape.lineTo(-0.08, -0.05);
      shape.closePath();
      part(
        root,
        new T.ExtrudeGeometry(shape, {
          depth: 0.026,
          bevelSize: 0.01,
          bevelThickness: 0.009,
          bevelSegments: 3,
        }),
        shared,
        0,
        h,
        -0.014,
      );
    }
    if (id === 4) {
      part(
        root,
        new RoundedBoxGeometry(0.38, 0.165, 0.16, 3, 0.02),
        shared,
        0,
        h,
      );
      for (const x of [-0.13, 0.13])
        part(
          root,
          new RoundedBoxGeometry(0.031, 0.18, 0.17, 2, 0.006),
          brass,
          x,
          h,
        );
    }
    root.rotation.y = 0.55;
  }
  const twin = sword.clone();
  guard.add(twin);
  twin.rotation.z = 0.45;
  twin.scale.multiplyScalar(0.78);
  const bow = (rack[6] = new T.Group());
  gun.add(bow);
  bow.rotation.z = -0.19;
  const path = new T.CatmullRomCurve3(
    [-1, -0.7, 0, 0.7, 1].map((t) => new T.Vector3(0, t * 0.77, 0.24 * t * t)),
  );
  part(bow, new T.TubeGeometry(path, 36, 0.019, 10, false), oak, 0, 0);
  rod(bow, 0.026, 0.23, 0, brass);
  const line = rod(bow, 0.002, 1.54, 0, steel);
  line.position.z = 0.24;
  const arrow = rod(bow, 0.007, 0.85, 0);
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(-0.025, 0.055, -0.13);
  const tip = part(
    bow,
    new T.ConeGeometry(0.022, 0.105, 5),
    shared,
    -0.025,
    0.055,
    -0.59,
  );
  tip.rotation.x = -Math.PI / 2;
  return (v) => {
    const id = v.weapon || 0;
    sword.visible = id === 0 || id === 5;
    twin.visible = id === 5;
    buckler.visible = !twin.visible;
    pistol.visible = id !== 6;
    rack.forEach((r, i) => (r.visible = i === id));
    if (id === 5) guard.rotation.x += Math.sin(v.cut * Math.PI) * 1.1;
    if (id === 6) {
      arrow.visible = tip.visible = v.kick < 0.4;
      bow.position.x = -0.12;
    }
    const c = [0xffffff, 0xb36949, 0x7eacd6, 0xb0bf80][v.dye || 0];
    buckler.material.color.set(c);
    brass.color.set(v.evolved ? 0xffdc72 : 0xcca057);
    for (const mat of [shared, sword.material, pistol.material]) {
      mat.emissive.setHex(v.evolved ? 0x6c2103 : 0);
      mat.color
        .set(0xffffff)
        .lerp(new T.Color(0x661412), Math.min(0.7, (v.blood || 0) * 0.055));
    }
  };
}
export function effects(scene, fires, texture) {
  const drops = new T.InstancedMesh(
    new T.CircleGeometry(1, 12),
    new T.MeshBasicMaterial({
      color: 0x420904,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
    }),
    96,
  );
  const m = new T.Object3D();
  scene.add(drops);
  drops.frustumCulled = false;
  drops.count = 0;
  let cursor = 0,
    wave;
  const fog = new T.SpriteMaterial({
    map: texture,
    color: 0x928475,
    opacity: 0.115,
    transparent: true,
    depthWrite: false,
  });
  const smoke = fires.flatMap(([x, z]) =>
    Array.from({ length: 5 }, (_, j) => {
      const s = new T.Sprite(fog);
      scene.add(s);
      return { s, x, z, j };
    }),
  );
  return (v, t) => {
    if (wave !== v.wave) {
      wave = v.wave;
      cursor = drops.count = 0;
    }
    drops.visible = v.gore !== false;
    v.stain = (q) => {
      for (let i = 0; i < 8; i++) {
        const x = q.x + Math.random() - 0.5,
          z = q.z + Math.random() - 0.5;
        m.position.set(x, 0.012 + (v.groundAt?.(x, z) || 0), z);
        m.rotation.set(-Math.PI / 2, 0, i);
        m.scale.setScalar(i ? 0.025 + Math.random() * 0.055 : 0.175);
        m.scale.x *= 1.75;
        m.updateMatrix();
        drops.setMatrixAt(cursor++ % 96, m.matrix);
        drops.count = Math.min(96, cursor);
      }
      drops.instanceMatrix.needsUpdate = true;
    };
    for (const { s, x, z, j } of smoke) {
      const h = (t * 0.37 + j * 0.2 + x + 20) % 1;
      s.position.set(x + h * h * 0.9, 2.3 + h * 3, z + Math.sin(j + t) * 0.15);
      s.scale.setScalar(Math.sin(Math.PI * h) * 1.7);
    }
  };
}
