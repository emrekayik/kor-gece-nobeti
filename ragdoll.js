import * as C from "cannon-es";
import { Vector3, Quaternion } from "three";
const V = C.Vec3,
  Y = new V(0, 1, 0),
  X = new V(1, 0, 0);
const step = 1 / 120;
const vec = (v) => new V(v.x, v.y, v.z);
const toThree = (q) => new Quaternion(q.x, q.y, q.z, q.w);
const active = new Set();
const space = new C.World({ gravity: new V(0, -9.81, 0), allowSleep: true });
space.solver.iterations = 16;
space.solver.tolerance = 0.0001;
Object.assign(space.defaultContactMaterial, {
  friction: 0.62,
  restitution: 0.035,
  contactEquationStiffness: 1e7,
});
const floor = new C.Body({ mass: 0, shape: new C.Plane() });
floor.quaternion.setFromAxisAngle(X, -Math.PI / 2);
space.addBody(floor);
// A single static perimeter keeps bodies inside the arcades.
const wall = new C.Body({ mass: 0 });
for (let i = 0; i < 32; i++) {
  const a = (i * Math.PI) / 16;
  wall.addShape(
    new C.Box(new V(1.8, 2, 0.2)),
    new V(Math.sin(a) * 17.97, 2, Math.cos(a) * 17.97),
    new C.Quaternion().setFromAxisAngle(Y, a),
  );
}
space.addBody(wall);
let remainder = 0;
export function advancePhysics(dt) {
  if (!active.size) {
    remainder = 0;
    return;
  }
  remainder += Math.min(0.1, dt);
  while (remainder + 1e-10 >= step) {
    space.step(step);
    remainder -= step;
  }
  for (const doll of active) doll.sync();
}
export function physicsCounts() {
  return [
    active.size,
    space.bodies.length - 2 - solids.length,
    space.constraints.length,
  ];
}
export function beginFall(m, hit, damage, push) {
  if (!m.hips || m.doll) return;
  m.updateWorldMatrix(true, true);
  const scale = m.scale.x,
    weight = Math.pow(scale, 1.65);
  const parts = [],
    joints = [],
    gear = [];
  let impact = 0;
  function piece(node, center, mass, shape, prop = false) {
    const offset = new Vector3(...center);
    const pos = node.localToWorld(offset.clone()),
      q = node.getWorldQuaternion(new Quaternion());
    const body = new C.Body({
      mass: mass * weight,
      position: vec(pos),
      quaternion: new C.Quaternion(q.x, q.y, q.z, q.w),
      linearDamping: 0.14,
      angularDamping: 0.61,
      sleepSpeedLimit: 0.19,
      sleepTimeLimit: 0.36,
      collisionFilterGroup: prop ? 4 : 2,
      collisionFilterMask: prop ? 1 : 3,
    });
    if (shape.length === 2) {
      const [r, half] = shape;
      for (const y of half ? [half, -half] : [0])
        body.addShape(new C.Sphere(r * scale), new V(0, y * scale, 0));
    } else body.addShape(new C.Box(new V(...shape.map((v) => v * scale))));
    if (m.gait) {
      const speed = Math.min(1.35, m.speed * m.gait * 0.38);
      body.velocity.set(
        Math.sin(m.rotation.y) * speed,
        0,
        Math.cos(m.rotation.y) * speed,
      );
    }
    const part = { body, node, offset };
    space.addBody(body);
    (prop ? gear : parts).push(part);
    return part;
  }
  function bind(a, b, anchor, limit, twist, hingeSign = 0) {
    const point = vec(anchor);
    const opts = {
      pivotA: a.body.pointToLocalFrame(point),
      pivotB: b.body.pointToLocalFrame(point),
      axisA: hingeSign ? X : Y,
      axisB: hingeSign ? X : Y,
      angle: limit,
      twistAngle: twist,
      collideConnected: false,
      maxForce: 9000 * weight,
    };
    const joint = hingeSign
      ? new C.HingeConstraint(a.body, b.body, opts)
      : new C.ConeTwistConstraint(a.body, b.body, opts);
    if (hingeSign) {
      // Bound the hinge to a one-sided arc around the local X axis.
      const stop = new C.ConeTwistConstraint(a.body, b.body, {
        angle: limit,
        maxForce: 4000 * weight,
      }).coneEquation;
      stop.maxForce = 0;
      const middle = new V(
        0,
        Math.cos(limit - 0.055),
        hingeSign * Math.sin(limit - 0.055),
      );
      const update = joint.update.bind(joint);
      joint.update = () => {
        update();
        a.body.vectorToWorldFrame(middle, stop.axisA);
        b.body.vectorToWorldFrame(Y, stop.axisB);
      };
      joint.equations.push(stop);
    }
    joints.push(joint);
    space.addConstraint(joint);
  }
  const origin = (node) => node.getWorldPosition(new Vector3());
  const hips = piece(m.hips, [0, 0.887, 0], 15, [0.19, 0.139, 0.145]);
  const chest = piece(m.body, [0, 0.353, 0], 28, [0.231, 0.302, 0.184]);
  const head = piece(m.helm, [0, 0, 0], 6, [0.19, 0]);
  bind(hips, chest, origin(m.body), 0.57, 0.59);
  bind(chest, head, m.body.localToWorld(new Vector3(0, 0.749, 0)), 0.58, 0.69);
  for (const l of m.limbs) {
    const arm = piece(l.arm, [l.k * 0.026, -0.133, 0], 3.5, [0.096, 0.063]);
    const fore = piece(l.elbow, [0, -0.155, 0], 2.7, [0.085, 0.104]);
    const thigh = piece(l.leg, [0, -0.225, 0], 9, [0.111, 0.124]);
    const shin = piece(l.knee, [0, -0.192, 0], 5.2, [0.087, 0.127]);
    shin.body.addShape(
      new C.Sphere(0.094 * scale),
      new V(0, -0.186 * scale, 0.084 * scale),
    );
    bind(chest, arm, origin(l.arm), 1.77, 1.23);
    bind(arm, fore, origin(l.elbow), 1.18, 0, -1);
    bind(hips, thigh, origin(l.leg), 1.02, 0.64);
    bind(thigh, shin, origin(l.knee), 1.16, 0, 1);
  }
  for (const { body } of [hips, chest, head]) {
    body.addEventListener("collide", (e) => {
      if (e.body === floor)
        impact = Math.max(
          impact,
          Math.abs(e.contact.getImpactVelocityAlongNormal()),
        );
    });
  }
  // The released equipment is no longer a child of an animated forearm.
  for (const node of [m.sword, m.shield]) {
    if (!node?.isMesh) continue;
    m.attach(node);
    const s = node.scale.x,
      blade = node === m.sword;
    piece(
      node,
      blade ? [0, 0, -0.49] : [0, 0, 0],
      blade ? 1.9 : 4.5,
      (blade ? [0.045, 0.034, 0.728] : [0.69, 0.69, 0.105]).map((n) => s * n),
      true,
    );
  }
  const direction = vec(hit.vector);
  direction.y = 0;
  direction.normalize();
  const power = Math.min(
    3.8,
    0.52 + 0.77 * push + 0.19 * Math.sqrt(damage) + 0.38 * (hit.speed ?? 0),
  );
  const impulse = direction.scale(power * 68 * Math.sqrt(weight));
  impulse.y = -hit.down * power * 23 * Math.sqrt(weight);
  const offset = new V(
    -direction.z * 0.062 * scale,
    0.145 * scale,
    direction.x * 0.062 * scale,
  );
  chest.body.applyImpulse(impulse.scale(0.75), offset);
  hips.body.applyImpulse(impulse.scale(0.25));
  for (const { body } of gear) {
    body.velocity.vadd(direction.scale(power * 0.65), body.velocity);
    body.angularVelocity.set(1.65, 2 * direction.x, 1.3 * direction.z);
  }
  function sync() {
    for (const { node, body, offset } of [...parts, ...gear]) {
      const parentQ = node.parent.getWorldQuaternion(new Quaternion()).invert();
      const q = toThree(body.quaternion);
      node.quaternion.copy(parentQ.multiply(q));
      if (node === m.hips || node.parent === m) {
        const center = new Vector3().copy(body.position);
        node.position
          .copy(node.parent.worldToLocal(center))
          .sub(
            offset
              .clone()
              .multiply(node.scale)
              .applyQuaternion(node.quaternion),
          );
      }
    }
    if (m.contactShadow) {
      const p = m.worldToLocal(new Vector3().copy(chest.body.position));
      m.contactShadow.position.set(p.x, 0.024, p.z);
    }
  }
  const doll = (m.doll = {
    sync,
    parts,
    gear,
    impact() {
      const v = impact;
      impact = 0;
      return v;
    },
    dispose() {
      if (!active.delete(doll)) return;
      for (const j of joints) space.removeConstraint(j);
      for (const p of [...parts, ...gear]) space.removeBody(p.body);
      m.doll = null;
    },
  });
  active.add(doll);
  return doll;
}

let groundRegion,
  solids = [];
export function setTerrain(region, stepped) {
  if (groundRegion === region) return;
  groundRegion = region;
  for (const body of solids) space.removeBody(body);
  solids = [];
  function fixed(shape, x, y, z, angle = 0) {
    const b = new C.Body({ mass: 0, shape, position: new V(x, y, z) });
    b.quaternion.setFromAxisAngle(X, angle);
    space.addBody(b);
    solids.push(b);
  }
  for (const { x, z, r } of region.cover)
    fixed(new C.Cylinder(r, r, 5, 12), x, 2.5, z);
  if (stepped) {
    for (let i = 0; i < 4; i++)
      fixed(
        new C.Box(new V(4, 0.0325 * (1 + i), 0.25)),
        0,
        0.0325 * (1 + i),
        8.25 + 0.5 * i,
      );
    fixed(new C.Box(new V(4, 0.13, 1)), 0, 0.13, 11);
    fixed(new C.Box(new V(4, 0.13, 1.008)), 0, 0, 13, Math.atan(0.13));
  }
}
