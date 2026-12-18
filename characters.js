import { balance } from "./reactions.js";
import { armor } from "./armor.js";
import { distant } from "./lod.js";
import { noise } from "./surfaces.js";
import * as T from "three";
import { knight, prop } from "./models.js";
import { pose } from "./motion.js";
const iron = new T.MeshStandardMaterial({ color: 0x786454, metalness: 0.65 });
const violet = new T.MeshStandardMaterial({
  color: 0x9281ed,
  emissive: 0x6033da,
});
const staff = new T.CylinderGeometry(0.023, 0.03, 1.48, 8),
  orb = new T.IcosahedronGeometry(0.11, 1);
const bow = new T.TorusGeometry(0.54, 0.021, 6, 20, 2.53);
const cloaks = new Map();
function cape(m, color) {
  if (!cloaks.has(color))
    cloaks.set(
      color,
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: 0.92,
      }),
    );
  const cols = 7,
    rows = 10,
    geo = new T.PlaneGeometry(0.65, 1.26, cols - 1, rows - 1),
    pos = geo.attributes.position;
  const mesh = new T.Mesh(geo, cloaks.get(color));
  mesh.castShadow = mesh.receiveShadow = true;
  m.body.add(mesh);
  const x = [],
    prev = [],
    delta = new T.Vector3(),
    old = m.position.clone();
  for (let i = 0; i < pos.count; i++) {
    const v = new T.Vector3(
      pos.getX(i),
      pos.getY(i) - 0.11,
      -0.205 - 0.045 * Math.cos((i % cols) * 2),
    );
    x.push(v);
    prev.push(v.clone());
  }
  function constrain(i, j, len) {
    const distance = delta.subVectors(x[i], x[j]).length() || 1;
    delta.multiplyScalar((1 - len / distance) * (j < cols ? 1 : 0.5));
    x[i].sub(delta);
    if (j >= cols) x[j].add(delta);
  }
  let acc = 0;
  return {
    mesh,
    tick(t, dt) {
      const speed = Math.min(
        6,
        old.distanceTo(m.position) / Math.max(0.001, dt),
      );
      old.copy(m.position);
      acc += Math.min(dt, 0.05);
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        for (let i = cols; i < x.length; i++) {
          const a = x[i],
            b = prev[i],
            f = Math.floor(i / cols) / 9;
          delta.subVectors(a, b).multiplyScalar(0.946);
          b.copy(a);
          a.add(delta);
          a.y -= 0.0028;
          a.z -=
            0.00038 +
            f * (0.00052 * speed + 0.00039 * Math.sin(t * 4 + i * 0.31));
          a.x += f * 0.00039 * Math.sin(t * 3 + m.id);
        }
        for (let k = 0; k < 4; k++)
          for (let i = cols; i < x.length; i++) {
            constrain(i, i - cols, 0.14);
            if (i % cols) constrain(i, i - 1, 0.112);
            x[i].z = Math.min(x[i].z, -0.19);
          }
      }
      m.body.updateWorldMatrix(true, false);
      const inverse = m.body.matrixWorld.clone().invert();
      const nearby =
        m.cover?.filter(
          (c) => Math.hypot(c.x - m.position.x, c.z - m.position.z) < c.r + 1.9,
        ) || [];
      for (let i = cols; i < x.length; i++) {
        const a = x[i].applyMatrix4(m.body.matrixWorld);
        a.y = Math.max(a.y, 0.04 + (m.groundAt?.(a.x, a.z) || 0));
        for (const c of nearby) {
          const dx = a.x - c.x,
            dz = a.z - c.z,
            d = Math.hypot(dx, dz);
          if (d < c.r + 0.035 && d > 0) {
            a.x = c.x + (dx * (c.r + 0.035)) / d;
            a.z = c.z + (dz * (c.r + 0.035)) / d;
          }
        }
        a.applyMatrix4(inverse);
      }
      x.forEach((a, i) => pos.setXYZ(i, a.x, a.y, a.z));
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
export function dress(m) {
  const fittings = armor(m);
  m.breakPlate = (zone) => {
    const piece = fittings.find(
      (part) => !part.broken && (part.parent === m.helm) === (zone === "head"),
    );
    if (piece) {
      piece.broken = true;
      piece.visible = false;
    }
  };
  const mat = (m.mirrorSkin.material = m.mirrorSkin.material.clone());
  const old = m.dispose;
  const canWear = [
    "mage",
    "warden",
    "boss",
    "duelist",
    "giant",
    "archer",
  ].includes(m.role);
  const color = {
    mage: 0x482880,
    warden: 0x702024,
    boss: 0x92160b,
    duelist: 0x192537,
    giant: 0x422a17,
    archer: 0x1a473a,
  }[m.role];
  const cloth = canWear ? cape(m, color) : null;
  let alt = null;
  if (m.role === "duelist")
    alt = prop(m.limbs[1].elbow, "estoc", 0.54, 0, -0.25, 0.02, -2.69, -0.18);
  if (m.ranged) {
    m.sword.visible = false;
    const mage = m.role === "mage";
    alt = new T.Mesh(mage ? staff : bow, iron);
    alt.position.set(0, -0.22, 0.08);
    alt.rotation.set(-0.55, 1.57, mage ? 0 : -1.26);
    m.limbs[0].elbow.add(alt);
    if (mage) {
      const top = new T.Mesh(orb, violet);
      top.position.y = 0.78;
      alt.add(top);
    }
  }
  if (alt)
    alt.traverse((o) => {
      o.layers.enable(1);
      o.castShadow = true;
    });
  cloth?.mesh.layers.enable(1);
  let wounds = 0;
  m.scar = () => {
    wounds++;
    mat.roughness = Math.min(1, mat.roughness + 0.025);
    mat.color.multiplyScalar(0.955);
    mat.userData.damage = Math.min(1, wounds * 0.22);
  };
  const meshes = [m.mirrorSkin, m.helm, m.shield, m.sword]
    .filter(Boolean)
    .map((node) => [node, node.geometry, distant(node.geometry)]);
  m.setDetail = (low) => {
    if (low === m.low) return;
    m.low = low;
    for (const part of fittings)
      part.visible = !part.broken && (!low || part.parent === m.helm);
    for (const [node, full, lite] of meshes) node.geometry = low ? lite : full;
  };
  m.updateGear = (t, dt) => {
    balance(m, dt);
    if (cloth) cloth.tick(t, dt);
    if (m.defend > 0) {
      const arm = m.limbs[1].arm;
      arm.rotation.x -= 1.25;
      arm.rotation.z += 0.42;
      m.limbs[0].arm.rotation.x -= 0.55;
    }
    if (m.role === "boss")
      mat.emissive.setRGB(0.125 * (m.phase - 1), 0.012 * (m.phase - 1), 0);
  };
  m.dispose = () => {
    old();
    mat.dispose();
    cloth?.mesh.geometry.dispose();
  };
  return mat;
}
export function avatar(scene) {
  const root = new T.Group();
  scene.add(root);
  knight(root, "tank");
  const skin = root.hips.parent;
  root.signal = new T.Object3D();
  root.type = "tank";
  root.stun = root.wind = root.recovery = 0;
  for (const part of [root.helm, root.sword, root.shield]) {
    part.material = part.material.clone();
    part.material.colorWrite = part.material.depthWrite = false;
  }
  const grain = noise(128);
  const legs = new T.CapsuleGeometry(0.082, 0.295, 6, 14);
  const lining = new T.MeshStandardMaterial({
    color: 0x281e16,
    bumpMap: grain,
    bumpScale: 0.002,
  });
  for (const limb of root.limbs) {
    const inner = new T.Mesh(legs, lining);
    inner.position.y = -0.19;
    limb.leg.add(inner);
  }

  const leather = new T.MeshStandardMaterial({
    color: 0x513524,
    map: grain,
    bumpMap: grain,
    bumpScale: 0.001,
    roughness: 0.78,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0x93918a,
    metalness: 0.82,
    roughness: 0.44,
    roughnessMap: grain,
  });
  const plate = new T.Mesh(new T.SphereGeometry(1, 36, 18), steel);
  plate.position.set(0, 0.05, -0.042);
  plate.scale.set(0.204, 0.136, 0.181);
  root.body.add(plate);
  for (let i = 0; i < 3; i++) {
    const trim = new T.Mesh(
      new T.TorusGeometry(0.19 - i * 0.025, 0.008, 6, 36),
      i === 0 ? leather : iron,
    );
    trim.rotation.x = Math.PI / 2;
    trim.scale.y = 0.798;
    trim.position.set(0, 0.091 + i * 0.032, -0.037);
    root.body.add(trim);
  }
  const strap = new T.Mesh(new T.BoxGeometry(0.045, 0.013, 0.26), leather);
  strap.position.set(0, 0.186, -0.05);
  root.body.add(strap);
  for (const sign of [-1, 1]) {
    const rivet = new T.Mesh(new T.SphereGeometry(0.008), iron);
    rivet.position.set(0, 0.196, sign * 0.048 - 0.04);
    root.body.add(rivet);
  }
  const mat = (skin.material = skin.material.clone());
  mat.color.set(0xaaa598);
  mat.customProgramCacheKey = () => "player";
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 torso;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntorso=position;",
      );
    s.fragmentShader =
      "varying vec3 torso;\n" +
      s.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif(torso.y>1.055||(abs(torso.x)>.25&&torso.y>.75))discard;",
      );
  };
  return (home, x, z, v, t) => {
    mat.color.set([0xaaa598, 0xba7251, 0x668cc4, 0x95ab76][v.dye || 0]);
    root.visible = !home;
    if (home) return;
    root.position.set(
      x - 0.31 * Math.sin(v.yaw),
      0,
      z + 0.31 * Math.cos(v.yaw),
    );
    root.position.y = v.groundAt?.(x, z) || 0;
    root.rotation.y = Math.PI - v.yaw;
    root.gait = v.drive || 0;
    root.stride = v.stride || 0;
    root.span = 1.5;
    pose(root, t);
    root.body.rotation.x += 0.07 * Math.max(0, -v.pitch);
    root.limbs[0].arm.rotation.x -=
      0.6 + Math.sin((v.cut || 0) * Math.PI) * 1.25;
    root.limbs[1].arm.rotation.x -= 0.5 + v.block;
  };
}

// Keep droplets and worn edges in object space so they follow moving gear.
export function finishMetal(mat, rain, wear) {
  const compile = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + "-wear";
  mat.onBeforeCompile = (shader) => {
    compile.call(mat, shader);
    shader.uniforms.rainNow = rain;
    shader.uniforms.wear = {
      get value() {
        return wear();
      },
    };
    shader.vertexShader =
      "varying vec2 metalUv; uniform float wear;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmetalUv=uv;transformed-=normal*min(.018,wear*.024)*exp(-120.*dot(position-vec3(.08,1.34,.14),position-vec3(.08,1.34,.14)));",
      );
    shader.fragmentShader =
      "varying vec2 metalUv;uniform float rainNow,wear;\n" +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
 #include <normal_fragment_maps>
 vec2 grid=metalUv*64.;
 vec2 cell=floor(grid);
 float hash=fract(sin(dot(cell,vec2(11.1,41.77)))*4529.);
 vec2 offset=fract(grid)-.5;
 float drop=(1.-smoothstep(.015,.15,length(offset)))*smoothstep(.68,1.,hash)*rainNow;
 float scar=step(.92,hash)*step(hash,.92+wear*.08)*(1.-smoothstep(.0,.055,abs(offset.y-offset.x*.48)));
 normal=normalize(normal+vec3(offset*drop*5.+vec2(scar*.48),0.));
 roughnessFactor=mix(roughnessFactor,.09,drop);
 diffuseColor.rgb+=vec3(.3)*scar;
 float grime=smoothstep(.55,1.,hash)*wear;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.024,.012),.56*grime);
 roughnessFactor+=grime*.14;
 `,
      );
  };
}
