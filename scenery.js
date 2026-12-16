import * as T from "three";
import { arenas } from "./arenas.js";
// Static parts share buffers across regions. Only the selected group is drawn.
export function scenery(scene, rock, brick, mist) {
  const cache = new Map(),
    mats = new Map(),
    box = new T.BoxGeometry(),
    column = new T.CylinderGeometry(0.46, 0.5, 1, 16),
    spire = new T.ConeGeometry(0.5, 1, 8),
    branch = new T.CylinderGeometry(0.28, 0.5, 1, 9),
    sphere = new T.SphereGeometry(0.5, 14, 10);
  const wood = new T.MeshStandardMaterial({ color: 0x503327, roughness: 0.96 }),
    snow = new T.MeshStandardMaterial({ color: 0xdcebff });
  function glow(color) {
    if (!mats.has(color))
      mats.set(
        color,
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(3),
        }),
      );
    return mats.get(color);
  }
  function build(id, region) {
    const root = new T.Group(),
      batches = new Map(),
      temp = new T.Object3D(),
      frame = new T.Object3D();
    let seed = 93;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    function origin(x, z, a = 0) {
      frame.position.set(x, 0, z);
      frame.rotation.y = a;
      frame.updateMatrix();
    }
    function add(g, m, x, y, z, w, h, d, roll = 0, yaw = 0) {
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      temp.rotation.set(0, yaw, roll, "YXZ");
      temp.updateMatrix();
      const key = g.id + "-" + m.id;
      if (!batches.has(key)) batches.set(key, { g, m, items: [] });
      batches
        .get(key)
        .items.push(
          new T.Matrix4().multiplyMatrices(frame.matrix, temp.matrix),
        );
    }
    const block = (...args) => add(brick, rock, ...args);
    function tree(h, w) {
      add(branch, wood, 0, h / 2, 0, w, h, w);
      for (let j = 0; j < 13; j++) {
        const a = j * 2.4,
          l = h * (0.21 + random() * 0.23);
        add(
          branch,
          wood,
          Math.cos(a) * l * 0.42,
          h * (0.38 + j * 0.045),
          -Math.sin(a) * l * 0.42,
          w * 0.34,
          l,
          w * 0.34,
          -1.07 + random() * 0.35,
          a,
        );
      }
      for (let j = 0; j < 7; j++)
        add(branch, wood, 0, 0.54, 0, w * 0.48, 2, w * 0.48, 0.48, j * 0.9);
    }
    function pillar(h, w) {
      add(column, rock, 0, h * 0.5, 0, w * 1.7, h, w * 1.7);
      for (const y of [0.21, 0.55, h - 0.55, h - 0.2])
        add(column, rock, 0, y, 0, w * 2, 0.32, w * 2);
      for (let j = 0; j < 8; j++)
        add(
          column,
          rock,
          0.78 * w * Math.cos(0.785 * j),
          h * 0.5,
          0.78 * w * Math.sin(0.785 * j),
          0.26 * w,
          h - 0.8,
          0.26 * w,
        );
    }
    const n = [0, 68, 24, 32, 14, 16][id];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        r = id === 1 ? 19 + random() * 7 : id === 4 ? 22 : 20;
      origin(Math.sin(a) * r, -Math.cos(a) * r, -a);
      if (id === 1) {
        tree(10 + random() * 9, 0.5 + random());
        continue;
      }
      if (id === 4) {
        const h = 3.2 + random() * 2;
        add(box, wood, 0, h / 2, 0, 7, h, 6);
        for (let j = -1; j <= 1; j++)
          add(box, wood, 0, h + j * 0.82, 0, 6.7 - j * 2, 1, 5.98);
        for (const k of [-1, 1]) {
          add(box, snow, 2 * k, h + 1.08, 0, 5.45, 0.29, 7, -k * 0.62);
          add(box, glow(0xff862b), 2 * k, 1.92, 3.03, 1.14, 1.38, 0.06);
          for (const [w, b] of [
            [0.11, 1.5],
            [1.26, 0.11],
          ])
            add(box, wood, 2 * k, 1.92, 3.12, w, b, 0.1);
        }
        block(1.7, h + 1, 0, 0.83, 4, 0.92);
        for (let j = 0; j < 6; j++)
          add(box, wood, 0, j * 0.49, 3, 7, 0.09, 0.18);
        continue;
      }
      if (id === 3) {
        const h = 3 + random() * 9;
        add(column, rock, 0, h / 2, 0, 4, h, 4);
        add(box, glow(0xff3706), 0, h * 0.4, 1.99, 0.12, h * 0.8, 0.1);
        add(box, glow(0xff4805), 0, 0.05, 1, 4.2, 0.1, 4);
        if (i % 4 === 0) {
          pillar(13, 1.5);
          add(spire, rock, 0, 16, 0, 3.5, 6, 3.5);
        }
        continue;
      }
      const gothic = id === 5,
        h = gothic ? 19 : 6;
      block(0, h / 2, -1, gothic ? 8.4 : 5.65, h, 1.4);
      if (gothic) {
        for (let j = -2; j <= 2; j++) {
          const height = 10 - Math.abs(j) * 1.65;
          add(
            box,
            glow([0x3343bf, 0xaa2240, 0xffad43][Math.abs(j)]),
            j * 0.82,
            3.4 + height / 2,
            -0.22,
            0.69,
            height,
            0.1,
          );
        }
        for (let j = 0; j < 6; j++)
          block(0, 4 + j * 1.55, -0.11, 4.3, 0.12, 0.15);
        for (let j = 0; j < 12; j++) {
          const t = (j * Math.PI) / 6;
          add(
            box,
            glow(0xc95543),
            1.21 * Math.sin(t),
            15 + 1.21 * Math.cos(t),
            -0.19,
            0.44,
            1.1,
            0.1,
            -t,
          );
        }
      } else {
        for (let j = 0; j < 4; j++) {
          block(0, 0.45 + j * 1.19, 0.21, 5.36, 0.22, 1.6);
          for (const k of [-1, 1]) {
            add(sphere, rock, k, 1 + j * 1.19, 0.38, 2.12, 0.82, 0.85);
            block(k, 1 + j * 1.19, 0.8, 0.24, 0.75, 0.11);
          }
        }
      }
      for (const k of [-1, 1]) {
        const half = gothic ? 3.84 : 2.55;
        add(column, rock, k * half, h / 2, 0.65, 1.12, h, 1.12);
        for (let j = 0; j < 10; j++) {
          const t = ((j + 0.5) * Math.PI) / 20;
          block(
            k * half * Math.cos(t),
            h - half + half * Math.sin(t),
            0.66,
            0.84,
            half * 0.165,
            1.24,
            k * t,
          );
        }
      }
    }
    if (id === 2) {
      origin(0, 0);
      add(box, rock, 0, 6.65, 0, 46, 0.6, 46);
    }
    for (const { x, z, r } of region.cover) {
      origin(x, z);
      if (id === 1) tree(12, r * 2);
      else if (id === 4) {
        for (let j = 0; j < 9; j++)
          add(column, wood, 0, 0.16 + j * 0.3, 0, 2, 0.296, 2);
        add(column, snow, 0, 2.76, 0, 2.14, 0.25, 2.14);
      } else {
        const h = id === 5 ? 16 : id === 2 ? 6.4 : 5;
        pillar(h, r);
        if (id === 3) {
          add(spire, glow(0xff5a0b), 0, h + 0.85, 0, 1.1, 2, 1.1);
        }
        if (id === 5 && !region.seed && x < 0) {
          origin(0, z);
          for (const k of [-1, 1])
            for (let j = 0; j < 12; j++) {
              const t = ((j + 0.5) * Math.PI) / 24;
              block(
                k * 6 * Math.cos(t),
                12 + 6 * Math.sin(t),
                0,
                0.82,
                0.81,
                1.2,
                k * t,
              );
            }
        }
      }
    }
    for (const { g, m, items } of batches.values()) {
      const mesh = new T.InstancedMesh(g, m, items.length);
      items.forEach((v, i) => mesh.setMatrixAt(i, v));
      mesh.receiveShadow = true;
      mesh.castShadow = !m.isMeshBasicMaterial && id !== 2;
      mist.apply(mesh);
      root.add(mesh);
    }
    if ([1, 3, 4].includes(id)) {
      const geo = new T.BufferGeometry(),
        points = [];
      for (let i = 0; i < 1600; i++)
        points.push(random() * 40 - 20, random() * 14, random() * 40 - 20);
      geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      const particles = new T.Points(
        geo,
        new T.PointsMaterial({
          size: id === 4 ? 0.054 : 0.044,
          color: id === 4 ? 0xffffff : id === 1 ? 0xb6ff76 : 0xff6a24,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      root.add(particles);
      root.userData.tick = (t) => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setXYZ(
            i,
            points[i * 3] + 0.55 * Math.sin(t + i),
            (((points[i * 3 + 1] +
              t * (id === 4 ? -2 : id === 3 ? 1.7 : 0.21)) %
              14) +
              14) %
              14,
            points[i * 3 + 2],
          );
        p.needsUpdate = true;
      };
    }
    scene.add(root);
    if (region.seed) {
      const old = cache.get("custom");
      if (old) {
        scene.remove(old);
        old.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if (o.isPoints) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
      }
      root.userData.region = region;
    }
    cache.set(region.seed ? "custom" : id, root);
    return root;
  }
  let current;
  return (region, t) => {
    const id = region.id ?? arenas.indexOf(region);
    if (current) current.visible = false;
    current = region.seed
      ? cache.get("custom")?.userData.region === region
        ? cache.get("custom")
        : build(id, region)
      : id > 0
        ? cache.get(id) || build(id, region)
        : null;
    if (current) {
      current.visible = true;
      current.userData.tick?.(t);
    }
    return id;
  };
}
