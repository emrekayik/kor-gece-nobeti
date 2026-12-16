import * as T from "three";
export function landscape(scene) {
  const tmp = new T.Object3D();
  function batch(geo, color, n) {
    const m = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.95,
        side: T.DoubleSide,
      }),
      n,
    );
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  const trunks = batch(new T.CylinderGeometry(0.11, 0.24, 1, 7), 0x433429, 76);
  const foliage = document.createElement("canvas");
  foliage.width = 512;
  foliage.height = 256;
  const ctx = foliage.getContext("2d");
  function twig(x, y, u, v, r) {
    ctx.lineWidth = r;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  ctx.strokeStyle = "#372b24";
  twig(0, 68, 505, 172, 6);
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 485,
      y = 68 + x * 0.21;
    const dx = (32 + Math.random() * 92) * (1 - x / 550),
      dy = (Math.random() - 0.28) * (190 - x * 0.22);
    ctx.strokeStyle = ["#284337", "#1e342a", "#395040"][i % 3];
    twig(x, y, x + dx, y + dy, 5);
    for (let n = 0; n < 50; n++) {
      const f = Math.random(),
        u = x + f * dx,
        v = y + f * dy;
      twig(u, v, u + Math.random() * 36, v + Math.random() * 41 - 20, 2.7);
    }
  }
  const tex = new T.CanvasTexture(foliage);
  tex.colorSpace = T.SRGBColorSpace;
  const leaves = batch(new T.PlaneGeometry(1, 1, 4, 2), 0xffffff, 76 * 42);
  leaves.material.map = tex;
  leaves.material.alphaTest = 0.36;

  const grass = batch(new T.ConeGeometry(0.021, 1, 4), 0x506736, 2000);
  const clock = { value: 0 };
  for (const m of [leaves, grass])
    m.material.onBeforeCompile = (s) => {
      s.uniforms.windTime = clock;
      s.vertexShader =
        "uniform float windTime;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 transformed.x+=.08*(position.y+.5)*sin(windTime*2.+instanceMatrix[3].x*1.45+instanceMatrix[3].z);`,
        );
    };
  function put(m, i, x, y, z, w, h, slant = 0) {
    tmp.position.set(x, y, z);
    tmp.rotation.set(0, i * 0.91, slant);
    tmp.scale.set(w, h, w);
    tmp.updateMatrix();
    m.setMatrixAt(i, tmp.matrix);
  }
  for (let i = 0; i < 76; i++) {
    const a = i * 2.4,
      r = 20 + Math.random() * 8,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 5 + Math.random() * 7;
    put(trunks, i, x, h * 0.5, z, 1, h);
    for (let j = 0; j < 42; j++) {
      const a = 2.4 * j + i,
        hf = j / 42,
        length = h * (0.205 - 0.154 * hf) * (0.77 + Math.random() * 0.46);
      tmp.position.set(
        x + Math.cos(a) * length * 0.44,
        h * (0.24 + 0.76 * hf),
        z - Math.sin(a) * length * 0.44,
      );
      tmp.rotation.set(0.4 + 0.94 * Math.random(), a, hf * 0.39 - 0.15, "YXZ");
      tmp.scale.set(length, length * 0.76, 1);
      tmp.updateMatrix();
      leaves.setMatrixAt(i * 42 + j, tmp.matrix);
    }
  }
  for (let i = 0; i < 2000; i++) {
    const a = Math.floor(i / 10) * 2.4,
      r = 12 + 5.5 * Math.abs(Math.sin(a * 3)),
      h = 0.13 + Math.random() * 0.42;
    put(
      grass,
      i,
      Math.sin(a) * r + Math.random() * 0.4,
      h * 0.43,
      Math.cos(a) * r + Math.random() * 0.4,
      1,
      h,
      Math.random() - 0.5,
    );
  }
  const wood = new T.MeshStandardMaterial({ color: 0x6a4326, roughness: 0.96 });
  const box = new T.BoxGeometry(),
    crates = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.24,
      root = new T.Group();
    scene.add(root);
    root.position.set(Math.sin(a) * 13, 0, Math.cos(a) * 13);
    root.rotation.y = a;
    for (let j = 0; j < 7; j++) {
      const m = new T.Mesh(box, wood);
      m.castShadow = m.receiveShadow = true;
      if (j < 5) {
        m.scale.set(0.17, 0.89, 0.85);
        m.position.set((j - 2) * 0.18, 0.45, 0);
      } else {
        m.scale.set(0.96, 0.1, 0.92);
        m.position.y = j === 5 ? 0.15 : 0.73;
      }
      m.userData.start = m.position.clone();
      root.add(m);
    }
    crates.push(root);
  }
  function smash(p, yaw, range, precise = false) {
    for (const c of crates) {
      if (c.userData.age != null || p.distanceTo(c.position) > range + 0.4)
        continue;
      if (
        Math.cos(Math.atan2(c.position.x - p.x, p.z - c.position.z) - yaw) <
        (precise ? Math.cos(Math.atan2(0.55, p.distanceTo(c.position))) : 0.65)
      )
        continue;
      c.userData.age = 0;
    }
  }
  return {
    smash,
    update(t, dt, wave, quality, outdoors) {
      grass.visible = leaves.visible = trunks.visible = outdoors;
      clock.value = t;
      grass.count = quality === 0 ? 400 : 2000;
      leaves.count = [840, 1680, 2604, 3192][quality];
      trunks.count = leaves.count / 42;
      for (const c of crates) {
        if (c.userData.wave !== wave) {
          c.userData.wave = wave;
          c.userData.age = null;
          c.visible = true;
          for (const m of c.children) {
            m.position.copy(m.userData.start);
            m.rotation.set(0, 0, 0);
          }
        }
        if (c.userData.age == null || !c.visible) continue;
        const age = (c.userData.age += dt);
        c.children.forEach((m, i) => {
          m.position.x += dt * Math.sin(i * 4);
          m.position.z += dt * Math.cos(i * 4);
          m.position.y = Math.max(
            0.06,
            m.userData.start.y + age * (2 + i * 0.3) - age * age * 6,
          );
          m.rotation.x = age * 3 * m.position.x;
          m.rotation.z = age * 4;
        });
        if (age > 1.2) c.visible = false;
      }
    },
  };
}
