import * as T from "three";
// Low terraced crossing, with a stepped north face and a sloping return.
export function elevationAt(x, z) {
  if (Math.abs(x) > 4 || z < 8 || z >= 14) return 0;
  return z < 10
    ? 0.065 * (1 + Math.floor((z - 8) * 2))
    : z < 12
      ? 0.26
      : (14 - z) * 0.13;
}
export function terrain(scene, stone) {
  const root = new T.Group();
  scene.add(root);
  for (let i = 0; i < 6; i++) {
    const h = i < 4 ? 0.065 * (1 + i) : 0.26,
      d = i < 4 ? 0.5 : i === 4 ? 2 : Math.hypot(2, 0.26);
    const b = new T.Mesh(new T.BoxGeometry(8, h, d), stone);
    b.position.set(
      0,
      i === 5 ? 0 : h / 2,
      i < 4 ? 8.25 + i * 0.5 : i === 4 ? 11 : 13,
    );
    if (i === 5) b.rotation.x = Math.atan(0.13);
    b.receiveShadow = b.castShadow = true;
    root.add(b);
  }
  return (active) => (root.visible = active);
}
export function traces(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.ellipse(32, 43, 26, 39, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(13, 82, 38, 37);
  g.globalCompositeOperation = "destination-out";
  for (let y = 14; y < 118; y += 11) g.fillRect(0, y, 64, 3);
  const prints = new T.InstancedMesh(
    new T.PlaneGeometry(0.16, 0.32),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      opacity: 0.45,
      color: 0x201711,
      depthWrite: false,
    }),
    128,
  );
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.012, 5, 4),
    new T.MeshBasicMaterial({
      color: 0xacc9d9,
      transparent: true,
      opacity: 0.6,
    }),
    144,
  );
  prints.frustumCulled = drops.frustumCulled = false;
  scene.add(prints, drops);
  const m = new T.Object3D(),
    pool = Array(128);
  let t = 0,
    cursor = 0,
    wave,
    wet,
    ground;
  function print(p, yaw, side) {
    const x = p.x + 0.14 * side * Math.cos(yaw),
      z = p.z + 0.14 * side * Math.sin(yaw);
    pool[cursor] = { x, z, y: ground(x, z) + 0.009, yaw, t, wet };
    cursor = (cursor + 1) % 128;
  }
  return (v, now, id, levelAt) => {
    if (wave !== v.wave) {
      wave = v.wave;
      pool.fill(null);
    }
    ground = levelAt;
    t = now;
    wet = v.rain > 0.3;
    v.print = print;
    prints.material.color.set(id === 4 ? 0x526378 : 0x25160e);
    let i = 0,
      j = 0;
    for (const f of pool) {
      if (!f) continue;
      const age = t - f.t;
      if (age > 9) continue;
      m.position.set(f.x, f.y, f.z);
      m.rotation.set(-Math.PI / 2, -f.yaw, 0, "YXZ");
      m.scale.setScalar(Math.min(1, 9 - age));
      m.updateMatrix();
      prints.setMatrixAt(i++, m.matrix);
      if (f.wet && age < 0.32)
        for (let k = 0; k < 8 && j < 144; k++) {
          m.position.set(
            f.x + Math.sin(k * 2.4) * age,
            f.y + age * (1.6 - 5 * age),
            f.z + Math.cos(k * 2.4) * age,
          );
          m.scale.setScalar(1 - age * 3);
          m.updateMatrix();
          drops.setMatrixAt(j++, m.matrix);
        }
    }
    prints.count = i;
    drops.count = j;
    prints.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true;
  };
}
