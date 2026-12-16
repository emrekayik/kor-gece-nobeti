import * as T from "three";
// Reuse UVs, bone weights and the original vertex buffers. Collapse nearby
// indices in the same normal octant, dropping triangles reduced to edges.
const cache = new WeakMap();
export function distant(g) {
  if (cache.has(g)) return cache.get(g);
  g.computeBoundingBox();
  const p = g.attributes.position,
    n = g.attributes.normal,
    lo = g.boundingBox.min;
  const size = g.boundingBox.getSize(new T.Vector3()),
    step = Math.max(size.x, size.y, size.z) / 39;
  if (!step || !g.index) return g;
  const cells = new Map(),
    map = [];
  for (let i = 0; i < p.count; i++) {
    const a = Math.floor((p.getX(i) - lo.x) / step),
      b = Math.floor((p.getY(i) - lo.y) / step),
      c = Math.floor((p.getZ(i) - lo.z) / step);
    const side =
      (n.getX(i) > 0 ? 1 : 0) +
      (n.getY(i) > 0 ? 2 : 0) +
      (n.getZ(i) > 0 ? 4 : 0);
    const key = ((a * 64 + b) * 64 + c) * 8 + side;
    if (!cells.has(key)) cells.set(key, i);
    map.push(cells.get(key));
  }
  const idx = [],
    tri = g.index.array;
  for (let i = 0; i < tri.length; i += 3) {
    const a = map[tri[i]],
      b = map[tri[i + 1]],
      c = map[tri[i + 2]];
    if (a !== b && b !== c && c !== a) idx.push(a, b, c);
  }
  const lite = new T.BufferGeometry();
  for (const name of Object.keys(g.attributes))
    lite.setAttribute(name, g.attributes[name]);
  lite.setIndex(idx);
  cache.set(g, lite);
  return lite;
}
