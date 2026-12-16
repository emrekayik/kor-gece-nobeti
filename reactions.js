import { Vector3, Quaternion, Euler } from "three";
import tracks from "./assets/reactions.json";
import { sampleCut } from "./motion.js";
const smooth = (x) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const up = new Vector3(0, 1, 0);

function read(clip, time) {
  const t = Math.min(clip.length - 1, Math.max(0, time * (clip.length - 1)));
  const i = Math.min(clip.length - 2, Math.floor(t)),
    u = t - i;
  return {
    value: (n) => clip[i][n] * (1 - u) + clip[i + 1][n] * u,
    rotation: (n) =>
      new Quaternion()
        .fromArray(clip[i], n)
        .slerp(new Quaternion().fromArray(clip[i + 1], n), u),
  };
}
function edge(combo, t) {
  const [x, y, z, a, b, c] = sampleCut(combo, t);
  return new Vector3(0, 0.6, 0)
    .applyEuler(new Euler(a, b, c, "YXZ"))
    .add(new Vector3(x, y, z));
}
// Evaluate the animated blade at the contact time, not the end of a render frame.
export function cutImpulse(combo, t, yaw, pitch) {
  const d = edge(combo, t + 0.009).sub(edge(combo, t - 0.009));
  const speed = Math.min(1.6, d.length() / 0.135);
  d.normalize();
  d.applyAxisAngle(new Vector3(1, 0, 0), pitch);
  const down = Math.max(0, -d.y);
  d.y = 0;
  d.z = Math.min(-0.3, d.z - 0.14);
  return { vector: d.normalize().applyAxisAngle(up, -yaw), down, speed };
}
function rig(m) {
  const joints = [m.hips, m.body, m.helm];
  for (const l of m.limbs) joints.push(l.arm, l.elbow, l.leg, l.knee);
  return joints;
}
export function react(m, impact, strength) {
  const local = impact.vector.clone().applyAxisAngle(up, -m.rotation.y);
  m.reaction = {
    age: 0,
    side: local.x,
    back: -local.z,
    down: impact.down,
    strength,
    travel: impact.vector.clone(),

    duration: strength > 0.75 ? 0.49 : 0.32,
  };
  if (!m.hips) return;
  const r = m.reaction;
  disturb(m, r);
  r.origin = m.hips.position.clone();
  r.start = rig(m).map((b) => b.quaternion.clone());
  r.weapon = m.sword.quaternion.clone();
}
const base = read(tracks.bump, 0);
function bump(m, r, t) {
  const w = smooth(t / 0.18) * (1 - smooth((t - 0.42) / 0.58)) * r.strength;
  const clip = read(tracks.bump, t);
  const mirror = r.side < 0;
  const nodes = rig(m);
  for (let i = 0; i < nodes.length; i++) {
    const n = 3 + i * 4;
    const source = mirror && i >= 3 ? n + (i < 7 ? 16 : -16) : n;
    const delta = base
      .rotation(source)
      .invert()
      .multiply(clip.rotation(source));
    if (mirror) {
      delta.y *= -1;
      delta.z *= -1;
    }
    const amount = i < 3 ? 1 : i < 7 ? 0.49 : 0.26;
    nodes[i].quaternion.multiply(new Quaternion().slerp(delta, w * amount));
  }
  m.hips.position.x += w * Math.abs(clip.value(0)) * 0.58 * r.side;
  m.hips.position.y += w * (clip.value(1) - 0.072 * r.down);
  m.body.rotateZ(-r.side * w * 0.41);
  m.body.rotateX(w * (0.42 * r.down ** 4 - 0.26 * r.back));
  m.helm.rotateZ(-r.side * w * 0.11);
  // Ease from the exact previous attack or stagger instead of resetting to idle.
  const hold = 1 - smooth(t / 0.21);
  nodes.forEach((b, i) => b.quaternion.slerp(r.start[i], hold));
  m.hips.position.lerp(r.origin, hold);
  m.sword.quaternion.slerp(r.weapon, hold);
}
export function playReaction(m) {
  const r = m.reaction;
  if (!r || !m.hips) return;
  const t = Math.min(1, r.age / r.duration);
  if (t >= 1) m.reaction = null;
  else bump(m, r, t);
}

// Simulate angular displacement around the animated pose. Each joint has
// inertia, a limited range and a damped motor returning it to the clip.
function disturb(m, r) {
  if (!m.limbs || !m.helm) return;
  const chain = (m.balance ??= [
    m.body,
    m.helm,
    ...m.limbs.flatMap((l) => [l.arm, l.elbow]),
  ].map((node, i) => ({
    node,
    angle: new Vector3(),
    velocity: new Vector3(),
    inertia: [1, 0.32, 0.56, 0.34, 0.56, 0.34][i],
  })));
  m.balanceTime = 0.93;
  for (const [i, j] of chain.entries()) {
    const v = ((i === 0 ? 1 : i === 1 ? -0.6 : 0.47) * r.strength) / j.inertia;
    j.velocity
      .addScaledVector(
        new Vector3(-r.back * 4 + r.down * 2.4, r.side * 1.4, -r.side * 4.8),
        v,
      )
      .clampLength(0, 9);
  }
}
export function balance(m, dt) {
  if (!(m.balanceTime > 0) || m.doll) return;
  const chain = m.balance;
  m.balanceTime -= dt;
  for (let left = Math.min(0.12, dt); left > 0; left -= 1 / 120) {
    const h = Math.min(1 / 120, left);
    for (const [i, j] of chain.entries()) {
      const parent = chain[i < 3 || i === 4 ? 0 : i - 1];
      const k = (i === 0 ? 106 : 49) / j.inertia;
      j.velocity
        .addScaledVector(j.angle, -k * h)
        .multiplyScalar(Math.exp(-h * Math.sqrt(k) * 1.28));
      if (i) j.velocity.addScaledVector(parent.velocity, -h * 3.1);
      j.angle
        .addScaledVector(j.velocity, h)
        .clampLength(0, i === 0 ? 0.39 : 0.58);
    }
  }
  for (const j of chain) {
    const a = j.angle;
    j.node.rotateX(a.x);
    j.node.rotateY(a.y);
    j.node.rotateZ(a.z);
  }
  const lean = chain[0].angle;
  m.hips.position.x += lean.z * 0.16;
  m.hips.position.y -= lean.length() * 0.064;
  for (const l of m.limbs)
    l.leg.rotation.x -= lean.x * (l.k === 1 ? 0.54 : 0.21);
}
