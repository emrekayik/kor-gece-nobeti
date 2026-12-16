import { Quaternion as Q, Vector3 as V } from "three";
import { writeFileSync } from "node:fs";
import { fromSubject } from "./asf.js";
const parse = fromSubject("02");
const walk = parse("02_01.amc"),
  attack = parse("02_07.amc");
// Retain only the data needed by KOR. cmu right arm maps to the +X side
// of the knight. Distances are metres, angles radians, frames zero based.
const delta = (a, b) => a.clone().sub(b);
function sample({ p, q, root }) {
  const forward = new V(0, 0, 1).applyQuaternion(q.thorax);
  const shoulder = delta(p.lclavicle, p.rclavicle).normalize();
  const hand = delta(p.lwrist, p.rwrist).normalize();
  const out = [
    Math.atan2(forward.x, forward.z),
    Math.asin(-forward.y),
    Math.asin(shoulder.y),
    root.y,
    ...p.rwrist.toArray(),
    ...hand.toArray(),
  ];
  for (const k of ["r", "l"]) {
    const dir = (a, b) =>
      delta(p[k + a], p[k + b])
        .normalize()
        .toArray();
    const foot = dir("foot", "tibia");
    out.push(
      ...dir("humerus", "clavicle"),
      ...dir("wrist", "humerus"),
      p[k + "tibia"].y,
      p[k + "tibia"].z,
      Math.atan2(-foot[1], foot[2]),
    );
  }
  return out;
}
const compact = (row) => row.map((v) => Math.round(v * 10000) / 10000);
function loop(cycle) {
  // Overlap the outer 8 samples to close the loop without a discontinuity.
  const seam = cycle[0].map((v, j) => (v + cycle.at(-1)[j]) / 2);
  return cycle.map((row, i) =>
    compact(
      row.map((v, j) => {
        const edge = i < 68 ? cycle[0] : cycle.at(-1);
        return (
          v +
          (seam[j] - edge[j]) *
            Math.max(0, 1 - Math.min(i, cycle.length - 1 - i) / 8) ** 2
        );
      }),
    ),
  );
}
const gait = loop(walk.slice(65, 201).map(sample));
const run = loop(parse("02_03.amc").slice(10, 101).map(sample));
const cuts = [
  [827, 885, 933],
  [1050, 1114, 1162],
  [350, 411, 458],
].map(([start, contact, end]) => ({
  start,
  contact: contact - start,
  frames: attack.slice(start, end + 1).map((f) => compact(sample(f))),
}));
writeFileSync(
  "assets/mocap.json",
  JSON.stringify({ rate: 120, gait, run, cuts }),
);

// Rebuild orientations from recorded joint paths, independent of limb lengths.
// The armor binds its upper and lower limbs along local -Y.
function reactionClip(subject, trial, start, end) {
  const frames = fromSubject(subject)(trial + ".amc").slice(start, end + 1);
  const first = frames[0].root;
  const down = new V(0, -1, 0);
  return frames.map(({ p, q, root }) => {
    const row = [root.x - first.x, root.y - first.y, root.z - first.z];
    const relative = (parent, child) => parent.clone().invert().multiply(child);
    const put = (quat) => row.push(...quat.normalize().toArray());
    put(q.root);
    put(relative(q.root, q.thorax));
    put(relative(q.thorax, q.head));
    for (const k of ["l", "r"]) {
      for (const [base, middle, tip, parent] of [
        ["clavicle", "humerus", "wrist", q.thorax],
        ["hipjoint", "femur", "tibia", q.root],
      ]) {
        const upper = delta(p[k + middle], p[k + base])
          .normalize()
          .applyQuaternion(parent.clone().invert());
        const lower = delta(p[k + tip], p[k + middle])
          .normalize()
          .applyQuaternion(parent.clone().invert());
        const joint = new Q().setFromUnitVectors(down, upper);
        put(joint);
        put(
          new Q().setFromUnitVectors(
            down,
            lower.applyQuaternion(joint.clone().invert()),
          ),
        );
      }
    }
    return compact(row);
  });
}
writeFileSync(
  "assets/reactions.json",
  JSON.stringify({
    rate: 120,
    bump: reactionClip("23", "23_12", 2, 92),
  }),
);
