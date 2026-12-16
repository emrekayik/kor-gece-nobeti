import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const models = {};
export const maps = {};
export async function init() {
  const loader = new GLTFLoader();
  await Promise.all(
    Object.entries(globalThis.korAssets).map(async ([name, data]) => {
      if (name.endsWith(".jpg")) {
        const map = await new T.TextureLoader().loadAsync(
          "data:image/jpeg;base64," + data,
        );
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.anisotropy = 4;
        if (name.endsWith("_diff.jpg")) map.colorSpace = T.SRGBColorSpace;
        maps[name.slice(0, -4)] = map;
        return;
      }
      const buffer = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer;
      const { scene } = await loader.parseAsync(buffer, "");
      scene.traverse((m) => {
        if (m.isMesh) models[name] = m;
      });
    }),
  );
  delete globalThis.korAssets;
  prepareArmor();
}
export function prop(parent, name, scale, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = models[name].clone();
  m.position.set(x, y, z);
  m.scale.setScalar(scale);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function prepareArmor() {
  const g = models.knight.geometry;
  g.translate(0, 0.958, 0);
  const pos = g.attributes.position,
    idx = [],
    weights = [];
  const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      u = Math.abs(x),
      base = x > 0 ? 2 : 6;
    const torso = smooth(0.85, 1.11, y);
    const cutoff = 0.275 - 0.049 * smooth(1.13, 1.26, y);
    const arm =
      smooth(cutoff - 0.009, cutoff + 0.009 + smooth(1.29, 1.47, y) * 0.07, u) *
      smooth(0.765, 0.817, y) *
      (1 - smooth(1.4, 1.605, y));
    const elbow = 1 - smooth(1.135, 1.266, y),
      knee = 1 - smooth(0.405, 0.55, y);
    if (y < 0.245) {
      const foot = 1 - smooth(0.067, 0.216, y);
      idx.push(base + 3, x > 0 ? 10 : 11, 0, 0);
      weights.push(1 - foot, foot, 0, 0);
    } else if (arm > 0) {
      idx.push(0, 1, base, base + 1);
      weights.push(
        (1 - arm) * (1 - torso),
        (1 - arm) * torso,
        arm * (1 - elbow),
        arm * elbow,
      );
    } else {
      const leg = 1 - smooth(0.78, 1.02, y);
      idx.push(0, 1, base + 2, base + 3);
      weights.push(
        (1 - leg) * (1 - torso),
        (1 - leg) * torso,
        leg * (1 - knee),
        leg * knee,
      );
    }
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
}
const variants = {};
export function knight(root, type) {
  const base = models.knight;
  if (!variants[type]) {
    const mat = (variants[type] = base.material.clone());
    mat.color.set(
      {
        hero: 0xffc679,
        imp: 0xbab2ac,
        swift: 0x97c9e3,
        tank: 0xd2aa73,
        boss: 0xff8f61,
      }[type],
    );
    mat.metalness = 0.87;
    mat.roughness = 0.94;
  }
  const skin = new T.SkinnedMesh(base.geometry, variants[type]);
  skin.castShadow = true;
  skin.receiveShadow = true;
  root.add(skin);
  skin.frustumCulled = false;
  root.dispose = () => skin.skeleton.dispose();
  const bones = [];
  function joint(parent, x, y, z) {
    const b = new T.Bone();
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  }
  const hips = joint(skin, 0, 0, 0),
    body = joint(hips, 0, 0.977, 0);
  root.limbs = [];
  for (const k of [1, -1]) {
    const arm = joint(body, 0.293 * k, 0.48, 0),
      elbow = joint(arm, 0.052 * k, -0.267, 0);
    const leg = joint(hips, 0.123 * k, 0.92, 0),
      knee = joint(leg, 0, -0.45, 0);
    if (k === 1) {
      const sword = prop(
        elbow,
        "estoc",
        type === "swift" ? 0.48 : 0.76,
        0.022,
        -0.25,
        -0.013,
        -2.69,
        0.18,
        0,
      );
      sword.castShadow = true;
      root.sword = sword;
    } else if (["hero", "boss", "tank"].includes(type)) {
      const shield = prop(
        elbow,
        "shield",
        0.43,
        -0.087,
        -0.18,
        0.15,
        0.21,
        -0.64,
      );
      shield.castShadow = true;
      root.shield = shield;
    }
    root.limbs.push({
      arm,
      elbow,
      leg,
      knee,
      k,
      sword: k === 1 ? root.sword : null,
    });
  }
  for (const l of root.limbs) l.ankle = joint(l.knee, 0, -0.362, 0);
  root.hips = hips;
  skin.updateMatrixWorld(true);
  skin.bind(new T.Skeleton(bones));
  root.body = body;
  const helm = prop(
    body,
    type === "imp" || type === "swift" ? "helm" : "great",
    type === "imp" || type === "swift" ? 0.254 : 0.207,
    0,
    0.936,
    0.024,
  );
  root.helm = helm;
  helm.material.metalness = 0.84;
  helm.castShadow = true;
}
