import * as Progress from "./progression.js";
import { cutImpulse, react, playReaction } from "./reactions.js";
import { beginFall, advancePhysics, physicsCounts } from "./ragdoll.js";
import { Group } from "three";
import assert from "node:assert/strict";
const actor = () => Object.assign(new Group(), { body: new Group() });
const element = () => ({
  children: [],
  style: {},
  click() {
    this.onclick();
  },
  append(el) {
    this.children.push(el);
  },
  replaceChildren() {
    this.children = [];
  },
  focus() {
    document.activeElement = this;
  },
  classList: { toggle() {} },
  getContext: () => new Proxy({}, { get: () => () => {} }),
});
const elements = {};
const document = {
  getElementById: (id) => (elements[id] ??= element()),
  querySelector: element,
  createElement: element,
};
const source = (await Bun.file("game.js").text()).split(
  'from "./world.js";',
)[1];
const run = new Function(
  "Progress",
  "beginFall",
  "advancePhysics",
  "cutImpulse",
  "react",
  "playReaction",
  "assert",
  "actor",
  "scene",
  "spark",
  "tau",
  "rand",
  "document",
  "window",
  "requestAnimationFrame",
  source +
    `
function setup(z){
 start();clear();spawn=99
 return enemy('imp',0,z)
}
function step(n,attack=false,block=false){
 while(n-->0&&state==='run')update(1/60,[0,0,0,0,attack,block])
}
setup(-1.2);step(22);assert.equal(stats.hp,100);step(12,false,true);assert.equal(kills,1);assert.equal(stats.hp,100)
setup(-2);step(52,false,true);assert.equal(guard,77);assert.equal(stats.hp,100)
setup(1);step(34,false,true);assert.equal(stats.hp,87)
setup(-2.5);step(17,true);assert.equal(kills,1)
setup(-1.2);step(24);action('dash');step(12);assert.equal(stats.hp,100)
setup(-1.2);step(23);p.z=3;step(14);assert.equal(stats.hp,100)
setup(-7);action('lock');const second=enemy('swift',4,-7)
action(1);assert.equal(lock,second)
action('swap');step(70,true);assert.ok(kills>=1)
setup(-1);stats.hp=1;step(33);assert.equal(state,'lose')
setup(-4);clear();level=5;const boss=enemy('boss',0,-9)
boss.hp=1;action('lock');action('swap');step(140,true);assert.equal(state,'win')
assert.equal(trigger({value:0.1}),0);assert.equal(trigger({pressed:true}),1)
setup(-8);step(1,0.5);assert.equal(stamina,88);assert.equal(power,0.9)
setup(-8);stamina=10;rest=1;action("dash");action("heavy");step(1)
assert.ok(tired>0 && swing===0 && dash<=0);step(90);assert.ok(stamina>10)
setup(-8);action("dash");assert.equal(stamina,78)
setup(-8);clear();const front=enemy("tank",0,-2.1),side=enemy("tank",2,-1)
action("heavy");step(25);assert.equal(stamina,70);assert.ok(front.hp<=0 && side.hp===7)
setup(-8);clear();const foe=enemy("tank",0,-1.8)
step(34);step(10,false,true);assert.ok(counter>0 && foe.hp===4)
stamina=0;rest=1;step(20,true);assert.ok(riposte && counter===0 && kills===1)
setup(1);step(34);assert.ok(warning>0 && Math.abs(damageAngle)>3)
setup(-8);clear();const quick=enemy("swift",0,-1.1);step(22);assert.equal(quick.followUp,1);step(58);assert.equal(quick.followUp,0);assert.equal(stats.hp,74)
console.log("Stamina, pressure, heavy arc, riposte, hit direction and follow-up passed")
setup(-8);clear()
const leftRunner=enemy("swift",-1,-7),rightRunner=enemy("swift",1,-7)
step(26);assert.ok(leftRunner.position.x < -1.5 && rightRunner.position.x>1.5)
assert.ok(Math.abs(leftRunner.turn)>0.2 && Math.abs(leftRunner.lean)>0.2)
setup(-8);clear();const intercept=enemy("tank",0,-7)
for(let i=0;i<20;i++)update(1/60,[1,0,0,0,false,false])
assert.ok(intercept.vx/intercept.vz>(p.x-intercept.position.x)/(-intercept.position.z))
setup(-8);clear();stats.hp=stats.max=1000
for(let i=0;i<8;i++)enemy("imp",2.3*Math.sin(i*tau/8),2.3*Math.cos(i*tau/8))
const turns=new Set()
for(let i=0;i<600;i++){
 step(1)
 assert.equal(enemies.filter(m=>m.engaged).length,2)
 const active=enemies.filter(m=>m.wind>0)
 assert.ok(active.length<=1)
 if(active.length)turns.add(active[0])
 for(const m of enemies)assert.ok(Number.isFinite(m.stride)&&m.position.length()<=17.501)
}
assert.ok(turns.size>=4,"crowd should rotate attackers, got "+turns.size)
console.log("Flanking, interception and attack rotation passed",turns.size,"attackers")
setup(-8);clear();stats.hp=stats.max=1000
for(let i=0;i<48;i++)enemy(["imp","swift","tank"][i%3],Math.sin(i*2.4)*(4+i/5),Math.cos(i*2.4)*(4+i/5))
for(let i=0;i<420;i++){
 update(1/60,[Math.cos(i/70),Math.sin(i/70),0,0,false,false])
 assert.ok(enemies.filter(m=>m.wind>0).length<=1)
 for(const m of enemies)assert.ok(Number.isFinite(m.turn)&&m.position.length()<=17.501)
}
step(240);assert.ok(stats.hp<1000,"crowd must reach stationary player")
console.log("48-enemy moving crowd passed")
const cues=[]
spatial={listen(){},play(id,q,y,volume,rate){
 assert.ok([q.x,y,q.z,volume,rate??1].every(Number.isFinite));cues.push(id)
}}
setup(-2);step(52,false,true);assert.ok(cues.includes("raise")&&cues.includes("block"))
setup(-2);guard=10;step(52,false,true);assert.ok(cues.includes("break"))
setup(-1.2);step(22);step(12,false,true);assert.ok(cues.includes("parry"))
setup(-8);step(45);assert.ok(cues.includes("step"))
cues.length=0;setup(-2.5);step(17,true);assert.deepEqual(cues,["swing","hit"])
spatial=null
console.log("Spatial cue events passed")
function focused(el){assert.equal(document.activeElement,el);assert.equal(entries.filter(item=>item.tabIndex===0).length,1)}
for(const end of ['lose','win']){
 panel(end);focused($("next"));nav(1);focused($("back"));confirm();assert.equal(state,'home')
}
nav(-1);focused($("settings"));confirm();nav(1);nav(1);focused($("sensitivity"))
action('back');focused($("settings"))
panel("pause");nav(1);confirm();focused($("return"));action('back');focused($('pauseHelp'))
start();choose();focused($('choices').children[0]);nav(-2);focused($('choices').children[2])
confirm();assert.equal(state,'run');assert.equal(level,2)
console.log("Menu focus and upgrade selection passed")
setup(-8);for(let i=0;i<34;i++)update(1/60,[0,0,0,0,false,false,true])
assert.ok(charge>.45&&!swing);step(1);assert.ok(heavy&&power>1.4&&swing>0)
setup(-8);update(1/60,[-1,0,0,0,true,false]);assert.equal(chain,1)
setup(-8);update(1/60,[1,0,0,0,true,false]);assert.equal(chain,0)
const shoved=setup(-1.5);step(1,true,true);assert.ok(shoved.stun>0&&bash>0&&stamina===84)
setup(-8);clear();const shield=enemy("warden",0,-1.7);step(23,true);assert.equal(shield.hp,shield.maximum)
setup(-8);clear();const archer=enemy("archer",0,-6);step(96);assert.ok(bolts.length>0);step(50);assert.ok(stats.hp<100)
setup(-8);clear();profile.endless=true;level=5;const final=enemy("boss",0,-8);final.hp=19;step(2);assert.equal(final.phase,3);step(50);assert.ok(bolts.length>=3)
hurt(final,999,1);step(125);assert.equal(state,"pick");stats.coins=40;nav(1);confirm();const balance=stats.coins;assert.ok(balance<40);confirm();assert.equal(stats.coins,balance)
const seals=profile.bank;menu();$("resumeWave").click();assert.equal(state,"pick");assert.equal(profile.bank,seals);nav(1);confirm();assert.equal(stats.coins,balance)
nav(-1);confirm();assert.equal(level,6);assert.equal(state,"run")
const damage=stats.damage;menu();$("resumeWave").click();assert.equal(level,6);assert.equal(stats.damage,damage)
assert.equal(new Set(Progress.items.map(m=>m.name)).size,104)
for(const item of Progress.items){const fresh=Progress.startStats(profile);item.take(fresh);assert.equal(fresh.sets[item.set],1);item.take(fresh);assert.equal(fresh.sets[item.set],2);assert.ok(Object.values(fresh).every(v=>typeof v!=="number"||Number.isFinite(v)))}
profile.endless=false;setup(-6);Progress.items.find(i=>i.name==="Rüzgâr nefesi").take(stats);action("dash");assert.ok(stamina>78)
menu();$("camp").click();nav(1);nav(1);nav(-2);assert.equal(profile.arena,5);nav(2);assert.equal(profile.arena,0);nav(2);returnSub();start();assert.equal(checkpoint.arena,1);menu();profile.arena=3;$("resumeWave").click();assert.equal(profile.arena,1)
for(let i=0;i<6;i++){profile.arena=i;start();step(15);for(const c of arena().cover){
const q={x:c.x,z:c.z};Progress.resolveCover(arena().cover,q,.42);assert.ok(Math.hypot(q.x-c.x,q.z-c.z)>=c.r+.419)
assert.ok(occluded({x:c.x*2,z:c.z*2}))
}}
menu();profile.bank=12;profile.branch=2;campSet(8);campSet(8);campSet(8);assert.equal(profile.bank,3)
profile.curse=true;start(true);assert.equal(stats.seed,Progress.dayKey());assert.equal(stats.armor,1.45);assert.equal(stats.runes.length,4)
const layout=arena();assert.ok(layout.cover.length>=5);assert.deepEqual(layout,Progress.layout(stats.map,stats.seed))
const dayStart=profile.bank
for(let twice=0;twice<2;twice++){start(true);kills=19;hurt(enemies[0],100,1);assert.equal(profile.bank,dayStart+4)}
const elemental={type:"tank",stun:0};assert.ok(!Progress.elementHit(stats,elemental,2).combo);assert.ok(Progress.elementHit(stats,elemental,2.2).combo)
const rare=Progress.items[3];const crit=stats.crit;Progress.equip(stats,{...rare,id:3});assert.ok(stats.crit>crit)
panel("pause");$("journal").click();assert.equal(state,"journal");assert.ok($("journalPage").textContent.includes(rare.name));nav(2);assert.equal($("title").textContent,"Başarılar");action("back");$("photo").click();assert.equal(state,"photo");keys.add("KeyW");photoMove(.1);assert.ok(v.photo.z<0);action("back");assert.equal(state,"pause");assert.equal(v.photo,null)
console.log("Skills, daily rewards, loadout, elemental reactions, seed and photo mode passed")
const mockPad={id:"Xbox",index:0,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
let connected=true
const navigator={getGamepads:()=>connected?[mockPad]:[]}
function press(i,down){mockPad.buttons[i]={pressed:down,value:Number(down)};return controls()}
assert.deepEqual(stickPair(.12,.12),[0,0])
assert.ok(Math.abs(Math.hypot(...stickPair(1,1))-1)<1e-8)
menu();controls();focused($("resumeHome"))
$("settings").click();mockPad.axes[1]=1;controls();focused($("rumble"))
const was=prefs.rumble;mockPad.axes=[1,0,0,0];controls();assert.equal(prefs.rumble,!was);controls();assert.equal(prefs.rumble,!was)
mockPad.axes=[0,0,0,0];controls()
bindAt=10;highlight(9);press(0,true);press(0,false);assert.equal(mapping,"pad")
press(9,true);press(9,false);assert.equal(mapping,null)
press(0,true);press(0,false);press(0,true);press(0,false);assert.equal(prefs.buttons[7],0);assert.equal(prefs.buttons[0],7)
$("invert").click();returnSub();highlight(0)
press(0,true);assert.equal(state,"run");assert.equal(controls()[4],0)
press(0,false);assert.equal(press(0,true)[4],1);press(0,false)
mockPad.axes[3]=1;assert.equal(controls()[3],-1)
connected=false;controls();assert.equal(state,"pause")
console.log("Radial sticks, axis changes, rebind cancellation, held buttons, inversion and disconnect passed")
profile.curse=false;profile.endless=false;profile.branch=0
start(false,"story")
for(let i=0;i<6;i++){
 level=i*5+4;wave();assert.equal(arena().id,i)
 const leader=enemies[0];assert.equal(leader.type,"boss");bossMove(leader);hurt(leader,9999,1);step(110)
 if(i<5){assert.equal(state,"visit");$("lodge").children[2].click();assert.equal(level,(i+1)*5+1);assert.equal(stats.hp,stats.max)}
 else assert.equal(state,"win")
}
start(false,"dungeon");assert.ok(arena().cover.length>12)
const oldMap=arena();menu();$("resumeWave").click();assert.deepEqual(arena(),oldMap)
for(let i=0;i<7;i++){wheel();highlight(i);confirm();assert.equal(v.weapon,i);assert.equal(state,"run")}
selectWeapon(3);for(let i=0;i<8;i++)hurt(enemy("imp",1,-3),90,1);assert.ok(stats.evolution[3])
assert.ok(Progress.clash(2,0,.425,.15,1,2,1.45));assert.ok(!Progress.clash(6,0,.425,.15,1,2,1.45))
assert.throws(()=>Progress.modRules({speed:20}))
console.log("Story chapters, boss powers, camp, dungeon resume, weapons, evolution and blade contact passed")
console.log("Charge, direction, bash, defense, ranged attacks, boss phases, shop, save and 104 upgrades passed")

`,
);
run(
  Progress,
  beginFall,
  advancePhysics,
  cutImpulse,
  react,
  playReaction,
  assert,
  actor,
  new Group(),
  actor,
  Math.PI * 2,
  () => 0.6,
  document,
  {},
  () => {},
);
console.log("Combat checks passed");

import { sampleCut, pose } from "./motion.js";
for (let combo = 0; combo < 3; combo++) {
  const start = sampleCut(combo, 0);
  assert.ok(sampleCut(combo, 1).every((v, i) => Math.abs(v - start[i]) < 1e-9));
  let prior = start;
  for (let i = 1; i <= 240; i++) {
    const sample = sampleCut(combo, i / 240);
    assert.ok(
      sample.every(
        (value, j) =>
          Number.isFinite(value) && Math.abs(value - prior[j]) < 0.12,
      ),
    );
    prior = sample;
  }
}
const joints = [1, -1].map((k) => ({
  k,
  arm: new Group(),
  leg: new Group(),
  elbow: new Group(),
  knee: new Group(),
  ankle: new Group(),
  sword: new Group(),
}));
const dummy = {
  id: 1,
  limbs: joints,
  signal: new Group(),
  body: new Group(),
  hips: new Group(),
  helm: new Group(),
  stun: 0,
  gait: 1,
  stride: 0,
  wind: 0,
  duration: 0.51,
  recovery: 0,
};
for (let i = 0; i < 120; i++) {
  dummy.stride = i / 120;
  pose(dummy, i / 60, 1 / 60);
  const l = joints[i < 60 ? 0 : 1];
  const pitch = l.leg.rotation.x + l.knee.rotation.x;
  assert.ok(Math.abs(pitch + l.ankle.rotation.x) < 0.0001);
  const y =
    0.92 +
    dummy.hips.position.y -
    0.45 * Math.cos(l.leg.rotation.x) -
    0.362 * Math.cos(pitch);
  assert.ok(Math.abs(y - 0.108) < 0.025);
}
dummy.gait = 0;
dummy.wind = 0.00001;
pose(dummy, 2, 1 / 60);
const previous = joints[0].arm.rotation.x;
dummy.wind = 0;
dummy.recovery = 0.52;
pose(dummy, 2, 1 / 60);
assert.ok(Math.abs(previous - joints[0].arm.rotation.x) < 0.001);
console.log("Motion checks passed");
import data from "./assets/mocap.json";
for (const cycle of [data.gait, data.run]) {
  assert.deepEqual(cycle[0], cycle.at(-1));
  assert.ok(
    cycle.every((row) => row.length === 28 && row.every(Number.isFinite)),
  );
}
for (const type of ["swift", "tank", "imp", "boss"]) {
  dummy.type = type;
  dummy.take = -1;
  dummy.gait = 1;
  dummy.wind = dummy.recovery = 0;
  for (let i = 0; i <= 120; i++) {
    dummy.stride = i / 120;
    pose(dummy, i / 60);
  }
  for (const take of [0, 1, 2]) {
    dummy.take = take;
    dummy.gait = 0;
    const previous = joints[0].sword.quaternion.clone();
    for (let i = 0; i <= 120; i++) {
      dummy.wind = Math.max(0, 1 - i / 60) * dummy.duration;
      dummy.recovery =
        i < 60 ? 0 : (type === "boss" ? 0.84 : 0.52) * (2 - i / 60);
      pose(dummy, i / 60);
      assert.ok(previous.angleTo(joints[0].sword.quaternion) < 0.66);
      previous.copy(joints[0].sword.quaternion);
    }
  }
}
dummy.wind = dummy.recovery = 0;
dummy.gait = 0.8;
dummy.poise = 0.9;
for (let i = 0; i < 180; i++) {
  dummy.turn = Math.sin(i / 30) * 1.2;
  dummy.lean = Math.sin(i / 30) * 0.7;
  dummy.stride = -i / 60;
  pose(dummy, i / 60);
  for (const part of [
    dummy.hips,
    dummy.helm,
    dummy.body,
    ...joints.flatMap((l) => [l.knee, l.ankle, l.arm]),
  ])
    assert.ok(Math.abs(part.quaternion.length() - 1) < 1e-6);
}
console.log("Capture loops, reverse steps, turns and attack continuity passed");

import { Vector3 } from "three";
function rigTest() {
  const m = new Group();
  const node = (parent, x, y, z) => {
    const n = new Group();
    parent.add(n);
    n.position.set(x, y, z);
    return n;
  };
  m.hips = node(m, 0, -0.052, 0);
  m.body = node(m.hips, 0, 0.977, 0);
  m.helm = node(m.body, 0, 0.936, 0.024);
  m.limbs = [1, -1].map((k) => {
    const arm = node(m.body, k * 0.293, 0.48, 0),
      elbow = node(arm, k * 0.052, -0.267, 0);
    const leg = node(m.hips, k * 0.123, 0.92, 0),
      knee = node(leg, 0, -0.45, 0),
      ankle = node(knee, 0, -0.362, 0);
    if (k === 1) m.sword = node(elbow, 0.022, -0.25, -0.013);
    return { arm, leg, elbow, knee, ankle, k };
  });
  return m;
}
const directions = [0, 1, 2].map((c) => cutImpulse(c, 0.425, 0, 0));
assert.ok(directions[0].vector.x < -0.5 && directions[1].vector.x > 0.5);
assert.ok(directions[2].down > 0.85 && Math.abs(directions[2].vector.x) < 0.2);
for (const [index, impulse] of directions.entries()) {
  const m = rigTest();
  Object.assign(m, {
    stride: 0,
    gait: 0,
    wind: 0,
    recovery: 0,
    stun: 0,
    signal: new Group(),
  });
  for (const l of m.limbs) l.sword = m.sword;
  pose(m, 0);
  react(m, impulse, 1, false);
  for (let frame = 0; frame <= 60; frame++) {
    m.reaction.age = frame / 120;
    pose(m, 0);
    playReaction(m);
    if (frame === 19) {
      const h = m.helm.getWorldPosition(new Vector3());
      if (index < 2) assert.ok(h.x * impulse.vector.x > 0.14);
      else assert.ok(h.y < 1.78);
    }
    if (!m.reaction) break;
  }
  assert.ok(!m.reaction && m.hips.quaternion.w === 1);
}
console.log("Hit recovery passed");
function trial(i, strength = 1, yaw = 0, size = 1) {
  const m = rigTest();
  m.scale.setScalar(size);
  m.rotation.y = yaw;
  const hit = directions[i];
  const d = beginFall(m, hit, 3 * strength, 1.05 * strength);
  let drift = 0,
    height = 0,
    speed = 0,
    min = Infinity;
  for (let j = 0; j < 180; j++) {
    advancePhysics(1 / 60);
    const p = d.parts[1].body.position;
    if (j === 30) drift = new Vector3().copy(p).dot(hit.vector);
    height = p.y;
    speed = d.parts[0].body.velocity.length();
    for (const { body } of d.parts) {
      assert.ok(Number.isFinite(body.position.y));
      min = Math.min(min, body.position.y);
    }
  }
  assert.ok(drift > 0.15, "body moves with impulse");
  assert.ok(min > 0.02 && height < 0.52 * size, "body lands on ground");
  assert.ok(speed < 0.25, "body slows to rest");
  d.dispose();
  assert.deepEqual(physicsCounts(), [0, 0, 0]);
  return drift;
}
for (let i = 0; i < 3; i++) {
  assert.ok(trial(i, 0.5) < trial(i, 1.7));
  trial(i, 1, Math.PI / 2);
  trial(i, 1, 0, 1.86);
}

const crowd = Array.from({ length: 6 }, (_, i) => {
  const m = rigTest();
  m.position.set(((i % 3) - 1) * 0.8, 0, -Math.floor(i / 3) * 0.85);
  return beginFall(m, directions[i % 3], 4, 1.2);
});
for (let i = 0; i < 100; i++) advancePhysics(1 / 60);
for (const d of crowd) {
  assert.ok(
    d.parts.every(
      ({ body: b }) => Number.isFinite(b.position.y) && b.position.y > 0,
    ),
  );
  d.dispose();
}
assert.deepEqual(physicsCounts(), [0, 0, 0]);
console.log(
  "Ragdoll impulse, ground contact, settling, crowd and disposal passed",
);

import { PerspectiveCamera, Mesh } from "three";
import { mirrorView, reflectActor } from "./reflections.js";
{
  const eye = new PerspectiveCamera(74, 1, 0.035, 115);
  const reflected = new PerspectiveCamera();
  const floor = -0.005;
  for (const aspect of [0.75, 1.78, 2.3]) {
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
    for (const pitch of [-1.18, -0.16, 0.43]) {
      eye.position.set(1.2, 1.51, -3.8);
      eye.rotation.set(pitch, 1.16, 0, "YXZ");
      eye.updateMatrixWorld();
      mirrorView(reflected, eye, floor);
      for (const y of [floor, 0.4, 1.9, 3.6]) {
        const a = new Vector3(5, y, -8).project(reflected);
        const b = new Vector3(5, 2 * floor - y, -8).project(eye);
        assert.ok(a.distanceTo(b.setY(-b.y)) < 1e-8);
      }
    }
  }
  const root = Object.assign(new Group(), {
    contactShadow: new Mesh(),
    signal: new Mesh(),
  });
  const body = new Mesh();
  root.add(root.signal, root.contactShadow, body);
  reflectActor(root);
  assert.ok(
    !root.signal.layers.isEnabled(1) && !root.contactShadow.layers.isEnabled(1),
  );
  assert.ok(body.layers.isEnabled(1) && body.layers.isEnabled(0));
  console.log("Reflected camera projection and layer exclusion passed");
}

import { rain } from "./weather.js";
import { Scene, Texture } from "three";
{
  const space = new Scene();
  const updateRain = rain(space, new Texture());
  const [drops, rings] = space.children;
  assert.equal(
    drops.geometry.getAttribute("seed"),
    rings.geometry.getAttribute("seed"),
  );
  assert.equal(
    drops.geometry.instanceCount,
    drops.geometry.getAttribute("seed").count,
  );
  assert.equal(drops.material.depthWrite, false);
  assert.equal(rings.layers.isEnabled(1), false);
  updateRain(8, false);
  const strength = drops.material.uniforms.strength.value;
  assert.equal(rings.material.uniforms.clock.value, 8);
  updateRain(8, true);
  assert.ok(strength > rings.material.uniforms.strength.value);
  console.log("Rain timing, paired landing points and menu intensity passed");
}

import * as Three from "three";
import { scenery } from "./scenery.js";
import { armor } from "./armor.js";
{
  const regions = new Group();
  const select = scenery(
    regions,
    new Three.MeshStandardMaterial(),
    new Three.BoxGeometry(),
    { apply() {} },
  );
  for (const [i, region] of Progress.arenas.entries()) {
    assert.equal(select(region, 3), i);
    assert.equal(
      regions.children.filter((m) => m.visible).length,
      Number(i !== 0),
    );
    regions.traverseVisible((m) => {
      if (m.isInstancedMesh)
        assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    });
  }
  for (const role of [
    "imp",
    "swift",
    "tank",
    "archer",
    "mage",
    "duelist",
    "warden",
    "giant",
    "boss",
  ]) {
    const enemy = {
      role,
      helm: new Group(),
      limbs: [1, -1].map((k) => ({ k, arm: new Group() })),
      mirrorSkin: new Three.Mesh(new Three.BoxGeometry()),
    };
    const pieces = armor(enemy);
    assert.ok(pieces.length >= 2);
    for (const m of pieces)
      assert.ok(
        m.layers.isEnabled(1) &&
          m.geometry.attributes.position.array.every(Number.isFinite),
      );
  }
  console.log(
    "Region selection, resume, cover, scene geometry and nine armor variants passed",
  );
}
import { english } from "./language.js";
import { balance } from "./reactions.js";
import { elevationAt } from "./terrain.js";
assert.equal(
  english("KALKAN KIRILDI · Günlük görev"),
  "GUARD BROKEN · Daily challenge",
);
assert.equal(elevationAt(0, 11), 0.26);
assert.ok(elevationAt(0, 13) < elevationAt(0, 12));
{
  const m = rigTest();
  react(m, directions[0], 1);
  balance(m, 0.02);
  assert.ok(m.balance[0].angle.length() > 0.01);
  for (let i = 0; i < 66; i++) balance(m, 1 / 60);
  assert.ok(m.balanceTime <= 0 && m.balance[0].angle.length() < 0.02);
}
console.log("Motor recovery, terrain and English text passed");
