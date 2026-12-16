import { Vector3 as V, Quaternion as Q, Euler } from "three";
import { readFileSync } from "node:fs";
const load = (file) =>
  readFileSync(process.argv[2] + "/" + file, "utf8").replaceAll("\r", "");
export function fromSubject(subject) {
  const [bones, hierarchy] = load(subject + ".asf").split(":hierarchy");
  const rig = {};
  const rot = ([x, y, z]) =>
    new Q().setFromEuler(
      new Euler(
        (x * Math.PI) / 180,
        (y * Math.PI) / 180,
        (z * Math.PI) / 180,
        "ZYX",
      ),
    );
  for (const block of bones
    .split(":bonedata")[1]
    .split(/\bbegin\b/)
    .slice(1)) {
    const row = Object.fromEntries(
      block
        .trim()
        .split("\n")
        .map((l) => {
          const [k, ...v] = l.trim().split(/\s+/);
          return [k, v];
        }),
    );
    rig[row.name] = {
      axis: rot(row.axis),
      dir: new V(...row.direction.map(Number)).multiplyScalar(
        (+row.length[0] * 0.0254) / 0.45,
      ),
      dof: row.dof || [],
    };
  }
  for (const line of hierarchy.trim().split("\n").slice(1, -1)) {
    const [name, ...children] = line.trim().split(/\s+/);
    for (const child of children) rig[child].parent = name;
  }
  function solve(data) {
    const q = { root: rot(data.root.slice(3)) },
      p = { root: new V() };
    for (const [name, j] of Object.entries(rig)) {
      const a = [0, 0, 0];
      j.dof.forEach((k, i) => (a["xyz".indexOf(k[1])] = data[name][i]));
      q[name] = q[j.parent]
        .clone()
        .multiply(j.axis)
        .multiply(rot(a))
        .multiply(j.axis.clone().invert());
      p[name] = j.dir.clone().applyQuaternion(q[name]).add(p[j.parent]);
    }
    return { q, p, root: new V(...data.root).multiplyScalar(0.0254 / 0.45) };
  }
  function parse(file) {
    const frames = [];
    let data;
    for (const line of load(file).trim().split("\n").slice(3)) {
      const [name, ...values] = line.trim().split(/\s+/);
      if (/^\d+$/.test(name)) {
        if (data) frames.push(solve(data));
        data = {};
      } else data[name] = values.map(Number);
    }
    frames.push(solve(data));
    return frames;
  }
  return parse;
}
