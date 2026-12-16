import * as T from "three";
import capture from "./assets/mocap.json";
const { gait, run, cuts } = capture;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a, b, w) => a + (b - a) * w;
// Interpolate the CMU capture independently of the renderer's refresh rate.
function at(rows, index) {
  const i = Math.max(0, Math.min(rows.length - 2, Math.floor(index))),
    u = clamp(index - i);
  return rows[i].map((a, k) => mix(a, rows[i + 1][k], u));
}
function attackFrame(id, phase) {
  const c = cuts[id],
    i =
      c.contact +
      phase * (phase < 0 ? c.contact : c.frames.length - 1 - c.contact);
  return at(c.frames, i);
}
function plant(
  l,
  offset,
  row,
  phase,
  gaitWeight,
  height,
  drive,
  span,
  running,
  actor,
) {
  const f = (phase + (l.k < 0 ? 0.5 : 0)) % 1;
  const stance = f <= 0.5;
  const blend = stance ? 0 : ease((f - 0.5) / 0.085) * ease((1 - f) / 0.085);
  // Lock the measured stance to the floor; retain ankle height and pitch on swing.
  const foot = span * (0.25 - f + ease((f - 0.5) * 2));
  const travel = running
    ? row[offset + 7] * 1.04
    : mix(foot, row[offset + 7] * 0.86, blend * 0.72);
  const z = mix(l.k * 0.101, travel, gaitWeight) - drive;
  const lift = running
    ? Math.max(0, row[offset + 6] + 0.835) * 0.84
    : Math.max(0, row[offset + 6] + 0.887) * blend;
  let h = height - lift * gaitWeight,
    slope = 0;
  if (actor.groundAt) {
    const s = actor.scale.x,
      a = actor.rotation.y,
      dx = Math.sin(a),
      dz = Math.cos(a);
    const x = actor.position.x + s * (dx * z + dz * 0.123 * l.k),
      worldZ = actor.position.z + s * (dz * z - dx * 0.123 * l.k);
    const floor = actor.groundAt(x, worldZ);
    h -= T.MathUtils.clamp((floor - actor.position.y) / s, -0.095, 0.19);
    slope = Math.atan(
      (actor.groundAt(x - dx * 0.11, worldZ - dz * 0.11) -
        actor.groundAt(x + dx * 0.11, worldZ + dz * 0.11)) /
        0.22,
    );
  }
  const bend = Math.acos(
    T.MathUtils.clamp(
      (Math.min(0.811, Math.hypot(h, z)) ** 2 - 0.45 ** 2 - 0.362 ** 2) /
        (2 * 0.45 * 0.362),
      -1,
      1,
    ),
  );
  const hip =
    -Math.atan2(z, h) -
    Math.atan2(0.362 * Math.sin(bend), 0.45 + 0.362 * Math.cos(bend));
  l.leg.rotation.set(hip, 0, l.k * (0.105 - 0.058 * gaitWeight));
  l.knee.rotation.x = bend;
  l.ankle.rotation.x =
    slope -
    hip -
    bend +
    gaitWeight * (running ? 1 : blend) * (row[offset + 8] - 0.04) * 0.83;
}
const down = new T.Vector3(0, -1, 0),
  forward = new T.Vector3(0, 0, -1);
const dir = new T.Vector3(),
  inv = new T.Quaternion(),
  aim = new T.Quaternion();
function arms(l, body, walk, cut, a, w, shield, ready) {
  const { k, arm, elbow, sword } = l,
    idx = k === 1 ? 10 : 19;
  // Reflect X since the imported character carries its sword on the other side.
  inv.copy(body.quaternion).invert();
  for (let i = 0; i < 2; i++) {
    const n = idx + i * 3,
      weight = k === 1 ? w : w * 0.39;
    const dx = -mix(walk[n], cut[n], weight),
      dy = mix(walk[n + 1], cut[n + 1], weight),
      dz = mix(walk[n + 2], cut[n + 2], weight);
    const idle = i ? (shield ? 0.71 : 0.5) + ready * 0.54 : 0.18 + ready * 0.24;
    const active = Math.min(1, a + w);
    dir.set(
      mix(0.155 * k, dx, active * 0.8) + 0.12 * k,
      mix(-Math.cos(idle), dy, active),
      mix(Math.sin(idle), dz, active * (shield ? 0.52 : 0.88)) + 0.12 * w,
    );
    dir.normalize().applyQuaternion(inv);
    const bone = i ? elbow : arm;
    bone.quaternion.setFromUnitVectors(down, dir);
    inv.premultiply(aim.copy(bone.quaternion).invert());
  }
  if (k === 1) {
    // Infer the axis of the prop from the two captured wrists.
    dir
      .set(
        mix(0.23, -cut[7] * 0.78, w),
        mix(0.19 + ready * 0.42, cut[8], w),
        mix(1, Math.max(-0.18, cut[9]), w),
      )
      .normalize();
    aim.setFromUnitVectors(forward, dir.negate());
    // Local -Z points out of the model. Keep the guard's roll continuous.
    sword.quaternion.copy(inv).multiply(aim).multiply(flip);
  }
}
const flip = new T.Quaternion().setFromAxisAngle(
  new T.Vector3(1, 0, 0),
  Math.PI,
);
// Match candidate poses by stride phase, local leg motion and desired speed.
function match(m, f) {
  const speed = Math.hypot(m.vx, m.vz) / m.scale.x;
  let best = Infinity,
    chosen;
  for (const clip of [gait, run]) {
    const velocity = clip === run ? 3.95 : 1.75;
    for (let j = -2; j <= 2; j++) {
      const u = (f + j * 0.019 + 1) % 1;
      const row = clip[Math.round(u * (clip.length - 1))];
      let cost = 0.11 * j * j + 0.24 * (speed - velocity) ** 2;
      if (m.lastPose)
        for (const k of [10, 11, 12, 16, 17, 19, 20, 21, 25, 26])
          cost += (row[k] - m.lastPose[k]) ** 2;
      if (cost < best) {
        best = cost;
        chosen = { clip, u };
      }
    }
  }
  const target = at(chosen.clip, chosen.u * (chosen.clip.length - 1));
  const row = m.lastPose
    ? target.map((x, i) => mix(m.lastPose[i], x, 0.53))
    : target;
  m.lastPose = row;
  return row;
}
export function pose(m, t) {
  const running = m.type === "swift",
    cycle = running ? run : gait;
  const f = ((m.stride % 1) + 1) % 1,
    walk =
      m.scale && Number.isFinite(m.vx) && m.gait > 0.12
        ? match(m, f)
        : at(cycle, f * (cycle.length - 1));
  const phase = m.wind
    ? -m.wind / m.duration
    : m.recovery
      ? 1 - m.recovery / (m.type === "boss" ? 0.84 : 0.52)
      : 1;
  const w = ease((phase + 1) / 0.36) * ease((1 - phase) / 0.65);
  const a = (m.gait ?? 0) * (1 - w),
    id = Math.max(0, m.take ?? 0),
    cut = attackFrame(id, phase);
  const hit = clamp(m.stun * 4),
    drive = 0.106 * w * ease((phase + 0.42) / 0.52);
  const ready = (m.poise ?? 0) * (1 - w);
  const turn = (m.turn ?? 0) * (1 - w),
    lean = (m.lean ?? 0) * (1 - w);
  const height =
    0.756 -
    0.033 * ready +
    a * (walk[3] - 0.972) * 0.75 -
    0.04 * w -
    0.043 * hit;
  m.hips.rotation.set(0, turn, 0);
  m.hips.position.set(-walk[2] * 0.21 * a, height - 0.812, drive);
  m.body.rotation.set(
    0.035 +
      ready * 0.085 +
      0.008 * Math.sin(t * 2.5 + m.id) +
      a * walk[1] * 0.6 +
      w * cut[1] * 0.47 -
      0.23 * hit,
    -turn * 0.76 -
      walk[0] * a * 0.82 -
      w * (cut[0] + [0.18, 0.36, 0.22][id]) * 0.76,
    -lean * 0.14 - walk[2] * a * 0.68 - cut[2] * w * 0.62,
  );
  m.helm.rotation.set(
    -0.72 * m.body.rotation.x,
    -0.81 * (m.body.rotation.y + turn),
    -0.7 * m.body.rotation.z,
  );
  m.signal.visible = m.wind > 0;
  m.signal.scale.y = 0.12 + 0.23 * w;
  for (const l of m.limbs) {
    plant(
      l,
      l.k === 1 ? 10 : 19,
      walk,
      f,
      a,
      height,
      drive,
      m.span ?? 1.3,
      running,
      m,
    );
    arms(
      l,
      m.body,
      walk,
      cut,
      a,
      w,
      l.k < 0 && ["boss", "tank"].includes(m.type),
      ready,
    );
  }
}
const neutral = [0.36, -0.228, -0.76, -0.48, 0.05, -0.31];
export function sampleCut(combo, t) {
  // Match the measured contact to the middle of the swept hit window.
  const phase = (t - 0.425) / (t < 0.425 ? 0.425 : 0.575);
  const r = attackFrame(combo, phase);
  const weight = ease(t / 0.215) * ease((1 - t) / 0.33);
  const x = 0.107 - r[4] * 1.12,
    y = -0.13 + (r[5] - 0.11) * 0.68,
    z = -0.54 - 0.87 * r[6];
  const rx = -Math.atan2(Math.max(-0.24, r[9]), Math.max(-0.42, r[8] + 0.095));
  const rz = Math.asin(T.MathUtils.clamp(r[7] * 0.97, -1, 1));
  const pose = [x, y, z, rx, -0.035 - r[0] * 0.16, rz];
  return neutral.map((n, i) => mix(n, pose[i], weight));
}
export function swingPose(blade, v, w, t) {
  const [x, y, z, rx, ry, rz] = sampleCut(v.combo || 0, v.cut ?? 1);
  blade.position.set(
    x * w,
    y + v.bob * 0.012 - v.block * 0.14 + 0.005 * Math.sin(t * 2.7),
    z,
  );
  blade.rotation.set(rx, ry, rz, "YXZ");
}
