import { forge, effects } from "./smith.js";
import { terrain, traces, elevationAt } from "./terrain.js";
import { setTerrain } from "./ragdoll.js";
import { scenery } from "./scenery.js";
import { avatar, dress, finishMetal } from "./characters.js";
import { landscape } from "./landscape.js";
import { rain, lightning } from "./weather.js";
import { postEffects } from "./post.js";
import { createReflections, reflectActor } from "./reflections.js";
export { cutImpulse, react, playReaction } from "./reactions.js";
import { stoneFinish, courtyard, firelight } from "./courtyard.js";
import { swingPose } from "./motion.js";
export { beginFall, advancePhysics } from "./ragdoll.js";
export { pose } from "./motion.js";
import { glove } from "./gloves.js";
import { prop, knight } from "./models.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { probe, atmosphere } from "./lighting.js";
import { nightSky, noise, pine } from "./surfaces.js";
import * as T from "three";
export const scene = new T.Scene();
const renderer = new T.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
scene.background = new T.Color(0x263446);
const sun = new T.DirectionalLight(0xbad9ff, 3.25);
sun.position.set(17, 26, -50).setLength(39);
scene.add(sun, new T.HemisphereLight(0xa8c7ed, 0x826e5d, 0.85));
const rim = new T.DirectionalLight(0xffd1a8, 0.64);
rim.position.set(-4, 3, 7);
scene.add(rim);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
sun.castShadow = true;
sun.shadow.intensity = 0.86;
sun.shadow.radius = 2.1;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -23,
  right: 23,
  top: 23,
  bottom: -23,
  near: 8,
  far: 70,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.023;
sun.shadow.bias = -0.00015;
const flesh = new T.SphereGeometry(0.5, 12, 9),
  spike = new T.ConeGeometry(0.5, 1, 10);

export const rand = (a, b) => a + Math.random() * (b - a),
  tau = Math.PI * 2;
const box = new T.BoxGeometry(),
  gem = new T.DodecahedronGeometry(0.5),
  cone = new T.ConeGeometry(0.5, 1, 7),
  disc = new T.CylinderGeometry(0.5, 0.5, 1, 32),
  crystal = new T.OctahedronGeometry(0.5);
const materials = new Map();
function mesh(parent, g, c, x, y, z, w, h, d, lit = true) {
  const key = c + ":" + lit;
  if (!materials.has(key))
    materials.set(
      key,
      lit
        ? new T.MeshStandardMaterial({
            color: c,
            flatShading: g === gem || g === cone,
          })
        : new T.MeshBasicMaterial({ color: c }),
    );
  const m = new T.Mesh(g, materials.get(key));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
export function group(parent = scene) {
  const m = new T.Group();
  parent.add(m);
  return m;
}
const grit = noise(),
  reflection = createReflections(renderer, scene),
  mist = atmosphere(grit, reflection);
const rock = stoneFinish("rock_wall_02", 0.54, 0xb2b6bd, 0.93);
const pavement = stoneFinish("cobblestone_floor_001", 19, 0x909aa4, 0.89);
const ground = new T.Mesh(new T.PlaneGeometry(92, 92), pavement);
ground.name = "paving";
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.005;
ground.receiveShadow = true;
scene.add(ground);
const land = group(),
  brick = new RoundedBoxGeometry(1, 1, 1, 1, 0.027);
function stone(x, y, z, w, h, d) {
  const m = mesh(land, brick, 0x676b74, x, y, z, w, h, d);
  m.material = rock;
  return m;
}
const castle = group(),
  trees = group(),
  wind = courtyard(castle);
function ring(p, r, width, c, y) {
  const m = mesh(
    p,
    new T.RingGeometry(r - width, r, 192),
    c,
    0,
    y,
    0,
    1,
    1,
    1,
    false,
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
for (const r of [16.94]) ring(land, r, 0.027, 0x907855, 0.015);
for (let i = 0; i < 1150; i++) {
  const a = rand(0, tau),
    r = rand(3, 24),
    x = r * Math.sin(a),
    z = r * Math.cos(a);
  if (i % 3 || r < 12)
    mesh(
      land,
      gem,
      0x494b48,
      x,
      0.008,
      z,
      rand(0.02, 0.18),
      rand(0.024, 0.09),
      0.089,
    );
  else
    for (let j = -2; j <= 2; j++)
      mesh(
        land,
        cone,
        0x536943,
        x + j * 0.064,
        0.09,
        z,
        0.042,
        rand(0.21, 0.65),
        0.065,
      ).rotation.z = -j * 0.31;
}
const firstArch = land.children.length;
// Broken viaduct surrounding the courtyard.
for (let i = 0; i < 24; i++) {
  const a = (i * tau) / 24,
    x = 19 * Math.sin(a),
    z = -19 * Math.cos(a);
  const height = i % 6 === 3 ? 4 : 11;
  for (let j = 0; j < height; j++) {
    const size = j === 0 || j === 10 ? 1.82 : 1.32;
    stone(x, 0.27 + j * 0.55, z, size, 0.545, size).rotation.y =
      -a + rand(-0.013, 0.013);
  }
  if (height === 4 || i % 6 === 2) continue;
  const mid = a + tau / 48;
  for (let j = 0; j < 13; j++) {
    const t = ((j + 0.5) * Math.PI) / 13,
      offset = 2.42 * Math.cos(t);
    const m = stone(
      18.84 * Math.sin(mid) + offset * Math.cos(mid),
      5.94 + 2.42 * Math.sin(t),
      -18.84 * Math.cos(mid) + offset * Math.sin(mid),
      0.93,
      0.61,
      1.18,
    );
    m.rotation.set(0, -mid, t, "YXZ");
  }
}
for (let i = 0; i < 143; i++) {
  const a = rand(0, tau),
    r = rand(18.25, 22),
    size = rand(0.27, 1.44);
  stone(
    r * Math.sin(a),
    size * 0.21,
    r * Math.cos(a),
    size,
    size * 0.7,
    size * 0.74,
  ).rotation.set(rand(-0.38, 0.38), a, rand(-0.3, 0.3));
}
const firstTree = land.children.length;
const pineMat = pine(),
  pineGeo = new T.PlaneGeometry();
for (let i = 0; i < 210; i++) {
  const a = rand(0, tau),
    r = rand(21, 44),
    x = r * Math.sin(a),
    z = -r * Math.cos(a),
    h = rand(6, 18);
  for (let j = 0; j < 2; j++) {
    const tree = mesh(land, pineGeo, 0x18342f, x, h * 0.5, z, h * 0.61, h, 1);
    tree.material = pineMat;
    tree.rotation.y = -a + j * 1.57;
  }
}
const lastTree = land.children.length;
const fires = [];
for (let i = 0; i < 8; i++) {
  const a = ((i + 0.5) * tau) / 8,
    x = 17.65 * Math.sin(a),
    z = -17.65 * Math.cos(a);
  stone(x, 0.77, z, 0.74, 1.54, 0.74);
  stone(x, 1.55, z, 1.05, 0.22, 1.05);
  mesh(land, disc, 0x352221, x, 1.78, z, 0.91, 0.35, 0.91);
  fires.push([x, z]);
}
// Batch the static scenery by geometry and material.
const batches = new Map();
for (const [i, m] of land.children.entries()) {
  m.zone =
    i < firstArch || i >= lastTree ? scene : i < firstTree ? castle : trees;
  m.updateMatrix();
  const key = m.zone.id + "-" + m.geometry.id + "-" + m.material.id;
  if (!batches.has(key)) batches.set(key, []);
  batches.get(key).push(m);
}
for (const list of batches.values()) {
  const b = new T.InstancedMesh(
    list[0].geometry,
    list[0].material,
    list.length,
  );
  list.forEach((m, i) => b.setMatrixAt(i, m.matrix));
  b.castShadow = list[0].geometry === brick || list[0].geometry === disc;
  b.receiveShadow = true;
  list[0].zone.add(b);
}
scene.remove(land);
land.clear();
batches.clear();
const texture = document.createElement("canvas");
texture.width = texture.height = 128;
const ctx = texture.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, "white");
grad.addColorStop(0.3, "#ffffff66");
grad.addColorStop(1, "#ffffff00");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const glowMap = new T.CanvasTexture(texture),
  sprites = new Map();
function glow(p, c, x, y, z, size) {
  if (!sprites.has(c))
    sprites.set(
      c,
      new T.SpriteMaterial({
        map: glowMap,
        color: c,
        opacity: c === 0xff6a16 ? 0.23 : c === 0xff9826 ? 0.31 : 1,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
  const s = new T.Sprite(sprites.get(c));
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  p.add(s);
}
const shade = new T.MeshBasicMaterial({
    map: glowMap,
    transparent: true,
    opacity: 0.79,
    color: 0x000000,
    depthWrite: false,
  }),
  shadowPlane = new T.PlaneGeometry();
const kindle = firelight(scene, fires);
const torches = fires.map(([x, z], i) => {
  const flame = group();
  flame.position.set(x, 1.94, z);
  glow(flame, 0xff6a16, 0, 0.3, 0, 3.9);
  const light = new T.PointLight(0xff802f, 46, 13, 1.85);
  light.position.set(x * 0.94, 2.55, z * 0.94);
  scene.add(light);
  return { light, flame };
});
// Only the nearby fire needs an extra shadow pass.
const pool = new T.SpotLight(0xff8939, 0, 12, 1.04, 0.78, 1.85);
pool.castShadow = true;
pool.shadow.mapSize.set(768, 768);
pool.shadow.camera.near = 0.35;
pool.shadow.normalBias = 0.018;
pool.shadow.bias = -0.0003;
pool.shadow.radius = 1.7;
scene.add(pool, pool.target);
export function actor(type) {
  const root = group(),
    body = group(root),
    hero = type === "hero";
  root.body = body;
  const shadow = mesh(
    root,
    shadowPlane,
    0x080909,
    0,
    0.024,
    0,
    1.97,
    1.9,
    1,
    false,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.material = shade;
  root.contactShadow = shadow;
  if (hero) {
    ring(root, 0.84, 0.045, 0xffec95, 0.055);
    knight(root, "hero");
    for (const { arm, elbow, k } of root.limbs) {
      arm.rotation.z = 0.16 * k;
      elbow.rotation.x = k === 1 ? -0.68 : -0.41;
    }
    const light = new T.PointLight(0xff7526, 5, 4);
    light.position.set(-0.8, 1.68, 0.62);
    root.add(light);
  } else {
    knight(root, type);
    root.signal = mesh(
      body,
      crystal,
      0xff7338,
      0,
      2.34,
      0,
      0.14,
      0.32,
      0.14,
      false,
    );
    root.signal.visible = false;
    root.scale.setScalar(
      { boss: 1.86, tank: 1.22, imp: 0.94, swift: 0.76 }[type],
    );
  }
  root.traverse((m) => {
    if (m.isMesh && m !== shadow && m !== root.signal) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    mist.apply(m);
  });
  if (!hero) {
    reflectActor(root);
    root.outfit = () => {
      const mat = dress(root);
      mist.apply(root.mirrorSkin);
      finishMetal(mat, rainNow, () => mat.userData.damage || 0);
    };
  }
  return root;
}
export function spark(c, size) {
  let m = mesh(scene, crystal, c, 0, 0, 0, size, size, size, false);
  if (size > 0.2) glow(m, c, 0, 0, 0, 4);
  return m;
}
const flies = group();
for (let i = 0; i < 53; i++) {
  const x = rand(-22, 22),
    y = rand(0.3, 3.1),
    z = rand(-22, 22);
  mesh(flies, gem, 0xffcd62, x, y, z, 0.026, 0.026, 0.026, false);
  glow(flies, 0xff9826, x, y, z, 0.19);
}
const portrait = new T.PerspectiveCamera(34, 1, 0.05, 115);
const eyes = new T.PerspectiveCamera(74, 1, 0.035, 115);
const hands = new T.Scene(),
  view = new T.PerspectiveCamera(60, 1, 0.01, 6);
const handMoon = sun.clone(),
  handFire = new T.PointLight(0xff8535, 0, 13, 1.85);
handMoon.castShadow = false;
const handFill = new T.DirectionalLight(0xffdbba, 1.18);
handFill.position.set(-3, 4, 2);
hands.add(
  handMoon,
  handFire,
  handFill,
  new T.HemisphereLight(0xb3cced, 0x826553, 0.9),
);
hands.environment = probe(renderer);
const blade = group(hands),
  gun = group(hands),
  guard = group(hands);
scene.environment = hands.environment;
scene.environmentIntensity = 0.81;
hands.environmentIntensity = 1.03;
const sword = prop(blade, "estoc", 0.83, 0, 0.015, 0, Math.PI / 2);
const pistol = prop(gun, "blaster", 0.31, 0, -0.036, -0.19, 0, Math.PI);
const buckler = prop(guard, "shield", 0.465, 0, 0, 0, 0, Math.PI);
const rightHand = glove(blade, "blade");
const gunHand = glove(gun, "gun"),
  leftHand = glove(guard, "guard");
const rainNow = { value: 1 };
let scars = 0;
for (const gear of [sword, pistol, buckler]) {
  gear.material = gear.material.clone();
  finishMetal(gear.material, rainNow, () => scars);
}

const wield = forge(blade, gun, guard, sword, pistol, buckler, (mat) =>
  finishMetal(mat, rainNow, () => scars),
);
const atmosphereFx = effects(scene, fires, glowMap);
const flare = group(gun);
flare.position.set(0, 0.09, -0.55);
glow(flare, 0xff9a28, 0, 0, 0, 0.8);
mesh(flare, crystal, 0xffea8b, 0, 0, 0, 0.24, 0.32, 0.48, false);
const stars = new T.BufferGeometry(),
  points = [];
for (let i = 0; i < 1550; i++) {
  const a = rand(0, tau),
    el = rand(0.03, 1.5);
  points.push(
    70 * Math.cos(el) * Math.sin(a),
    70 * Math.sin(el),
    70 * Math.cos(el) * Math.cos(a),
  );
}
stars.setAttribute("position", new T.Float32BufferAttribute(points, 3));
const terrace = terrain(scene, rock),
  footsteps = traces(scene),
  flat = () => 0,
  dayLight = new T.Color(0xffebc9),
  dayFog = new T.Color(0x9dadb5);
const sky = group();
sky.add(nightSky());
sky.add(
  new T.Points(
    stars,
    new T.PointsMaterial({ size: 0.16, color: 0xbab4ff, fog: false }),
  ),
);
scene.fog = new T.FogExp2(0x34495e, 0.037);
scene.traverse((m) => {
  mist.apply(m);
  if (m.isLight) m.layers.enable(1);
});
const selectScenery = scenery(scene, rock, brick, mist);
const person = avatar(scene),
  forest = landscape(scene);
let seconds = 0,
  frames = 0,
  resolution = 1,
  previous = 0,
  quality = -1;
const bolt = lightning(scene),
  weather = rain(scene, grit),
  finish = postEffects(renderer, sun);
const invView = new T.Quaternion();
renderer.autoClear = false;
export function draw(t, home, x, z, shake, v) {
  const pref = v.prefs,
    q = pref.quality,
    dt = Math.min(0.06, Math.max(0, t - previous));
  previous = t;
  const fps = document.getElementById("fpsRead");
  if (!pref.fps) fps.textContent = "";
  frames++;
  seconds += v.elapsed;
  if (quality !== q) {
    resolution = 1;
    quality = q;
  }
  if (seconds >= 1.35) {
    const hz = Math.round(frames / seconds);
    if (pref.fps) fps.textContent = hz + " FPS";
    if (pref.adaptive && !home)
      resolution = T.MathUtils.clamp(
        resolution + (hz < 40 ? -0.1 : hz > 57 ? 0.05 : 0),
        0.62,
        1,
      );
    seconds = frames = 0;
  }
  const ratio =
    Math.min(devicePixelRatio, [0.78, 1, 1.55, 2][q]) *
    (pref.adaptive ? resolution : 1);
  if (Math.abs(renderer.getPixelRatio() - ratio) > 0.001)
    renderer.setPixelRatio(ratio);
  sun.shadow.radius = q < 2 ? 1.3 : 2.1;
  v.breakNear = forest.smash;
  const region = v.arena,
    id = selectScenery(region, t);
  const stepped = id === 0 || id === 5,
    groundAt = stepped ? elevationAt : flat;
  terrace(stepped);
  setTerrain(region, stepped);
  footsteps(v, t, id, groundAt);
  v.groundAt = groundAt;
  const daylight =
    home || id === 2 || id === 5
      ? 0
      : 0.5 - 0.5 * Math.cos(((v.timeOfDay || 0) * Math.PI) / 65);
  sky.children[0].material.uniforms.day.value = daylight;
  sky.children[0].material.uniforms.cloudTime.value = t;
  sky.children[1].visible = daylight < 0.35;
  castle.visible = id === 0;
  trees.visible = id === 0 || id === 1 || id === 4;
  sky.visible = id !== 2 && id !== 5;
  forest.update(t, dt, v.wave, q, trees.visible);
  pavement.color.set(region.floor);
  sun.color.set(region.sun).lerp(dayLight, daylight);
  handMoon.color.copy(sun.color);
  person(home || !!v.photo, x, z, v, t);
  scars = Math.min(1, (v.scars || 0) * 0.1 + (v.blood || 0) * 0.045);
  atmosphereFx(v, t);
  scene.fog.density = region.density;
  if (
    renderer.domElement.clientWidth !== innerWidth ||
    renderer.domElement.clientHeight !== innerHeight
  )
    renderer.setSize(innerWidth, innerHeight);
  const aspect = innerWidth / innerHeight;
  rainNow.value = v.rain ?? 0.6;
  weather(t, home, rainNow.value, q);
  const flash = v.lightning || 0;
  bolt(flash);
  sun.intensity = region.power + daylight * 3.2 + flash * 7.4;
  handMoon.intensity = sun.intensity;
  scene.fog.color
    .set(region.fog)
    .lerp(dayFog, daylight * 0.78)
    .multiplyScalar(1 + flash * 1.3);
  kindle(t);
  wind(t);
  flies.position.y = Math.sin(t) * 0.23;
  flies.rotation.y = t * 0.017;
  mist.time.value = t;
  let second = Infinity,
    nearest = 0,
    minDist = Infinity;
  torches.forEach(({ light, flame }, i) => {
    const f = Math.sin(t * 15 + i * 32) * 0.13 + Math.sin(t * 24 + i) * 0.09;
    const d = Math.hypot(x - light.position.x, z - light.position.z);
    if (d < minDist) {
      second = minDist;
      nearest = i;
      minDist = d;
    } else second = Math.min(second, d);
    light.intensity = 84 * (1 + f);
    flame.scale.y = 1 + f;
    flame.rotation.z = f * 0.63;
  });
  const local = torches[nearest].light;
  // Fade out before the nearest torch changes so its shadow never jumps.
  const blend = home
    ? 0
    : (1 - T.MathUtils.smoothstep(minDist, 5, 9)) *
      T.MathUtils.smoothstep(second - minDist, 0, 2.7);
  pool.position.copy(local.position);
  pool.position.x += 0.055 * Math.sin(t * 9);
  pool.position.y += 0.047 * Math.cos(t * 11);
  pool.target.position.set(local.position.x * 0.63, 0, local.position.z * 0.63);
  pool.intensity = local.intensity * blend * 0.85;
  pool.shadow.autoUpdate = blend > 0 && q >= 2;
  if (q < 2) pool.intensity = 0;
  if (q >= 2) local.intensity *= 1 - 0.52 * blend;
  renderer.clear();
  if (home) {
    portrait.aspect = aspect;
    portrait.updateProjectionMatrix();
    const distance =
      2.95 + Math.max(0, 1 - t / 3) ** 2 * 4.4 + 0.045 * Math.cos(t * 0.26);
    const left = -distance * 0.3057 * aspect * 0.427;
    portrait.position.set(left, 2.29 + 0.027 * Math.sin(t * 0.37), distance);
    portrait.lookAt(left, 2.3, 0);
    sky.position.copy(portrait.position);
    scene.fog.density = 0.076;
    finish(scene, portrait);
    return;
  }
  scene.fog.density = region.density + 0.012 * rainNow.value;
  eyes.fov = v.photo?.fov ?? 74 - 13 * (v.finish || 0);
  eyes.aspect = view.aspect = aspect;
  eyes.updateProjectionMatrix();
  view.updateProjectionMatrix();
  eyes.position.set(x, 1.53 + v.bob * 0.026, z);
  eyes.rotation.set(v.pitch + rand(-shake, shake) * 0.14, -v.yaw, 0, "YXZ");
  eyes.position.y += groundAt(x, z);
  if (v.photo) {
    const f = v.photo;
    eyes.position.set(f.x, f.height, f.z);
    eyes.rotation.set(f.pitch, -f.yaw, 0, "YXZ");
  }
  sky.position.copy(eyes.position);
  invView.copy(eyes.quaternion).invert();
  handMoon.position.copy(sun.position).applyQuaternion(invView);
  handFire.position
    .copy(local.position)
    .sub(eyes.position)
    .applyQuaternion(invView);
  handFire.intensity = blend * local.intensity;
  hands.environmentRotation.setFromQuaternion(invView);

  reflection.render(eyes, ground.position.y, q);
  if (q === 0) renderer.render(scene, eyes);
  else finish(scene, eyes, q, !!v.photo, v.cinema);
  if (v.photo) return;
  const w = Math.min(1, aspect / 1.55),
    s = v.swing,
    b = v.block;
  const retract = v.sword ? Math.sin((v.cut ?? 1) * Math.PI) ** 2 : 0;
  guard.position.set(
    (-0.594 + b * 0.28 - 0.18 * retract) * w,
    -0.465 + b * 0.095 - 0.14 * retract + v.bob * 0.012,
    -0.81 - b * 0.09 + v.recoil * 0.09,
  );
  guard.position.z -= 0.32 * (v.bash || 0);
  guard.position.x += 0.21 * (v.bash || 0);
  guard.rotation.set(
    -0.24,
    0.56 - b * 0.42 + v.recoil * 0.14,
    -0.18 + b * 0.23,
  );
  blade.visible = v.sword || s > 0;
  gun.visible = !blade.visible;
  swingPose(blade, v, w, t);
  wield(v);
  blade.position.y += 0.12 * (v.charge || 0) - 0.06 * (v.fatigue || 0);
  blade.rotation.x -= 0.65 * (v.charge || 0);
  blade.rotation.z += v.recoil * 0.23;
  blade.position.z -= 0.18 * (v.finish || 0);
  blade.rotation.z -= 0.64 * (v.finish || 0);
  rightHand.aimCuff();
  rightHand.grip(
    0.18 + 0.7 * (v.charge || 0) + 0.46 * Math.sin((v.cut || 0) * Math.PI),
  );
  leftHand.grip(v.block);
  gunHand.grip(v.kick);
  gun.position.set(
    0.284 * w,
    -0.164 + v.bob * 0.013 - b * 0.16,
    -0.56 + v.kick * 0.075,
  );
  gun.rotation.set(0.13 * v.kick, 0.18, 0);
  flare.visible = v.kick > 0.65;
  gunHand.aimCuff();
  leftHand.aimCuff();
  renderer.clearDepth();
  renderer.render(hands, view);
}
