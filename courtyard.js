import * as T from "three";
import { maps } from "./models.js";
export function stoneFinish(name, repeat, color, roughness) {
  const [map, normalMap, roughnessMap] = ["diff", "nor_gl", "arm"].map(
    (k) => maps[name + "_" + k],
  );
  for (const texture of [map, normalMap, roughnessMap])
    texture.repeat.setScalar(repeat);
  return new T.MeshStandardMaterial({
    map,
    color,
    normalMap,
    roughnessMap,
    aoMap: roughnessMap,
    normalScale: new T.Vector2(0.89, 0.89),
    aoMapIntensity: 0.88,
    roughness,
  });
}
export function courtyard(scene) {
  const flags = [],
    leaves = [],
    tmp = new T.Object3D();
  const fabric = document.createElement("canvas");
  fabric.width = 256;
  fabric.height = 640;
  const c = fabric.getContext("2d");
  c.fillStyle = "#6b1816";
  c.fillRect(0, 0, 256, 640);
  c.strokeStyle = "#c89650";
  c.lineWidth = 7;
  c.strokeRect(14, 0, 228, 600);
  c.beginPath();
  c.moveTo(128, 89);
  c.lineTo(188, 235);
  c.lineTo(128, 377);
  c.lineTo(68, 235);
  c.closePath();
  c.stroke();
  c.fillStyle = "#dfb778";
  c.beginPath();
  c.arc(128, 235, 24, 0, 7);
  c.fill();
  for (let i = 0; i < 14000; i++) {
    c.fillStyle = "rgba(0,0,0,.16)";
    c.fillRect(Math.random() * 256, Math.random() * 640, 1, 12);
  }
  for (let x = 0; x < 256; x++)
    c.clearRect(x, 620 - Math.abs(128 - x) * 0.65 - Math.random() * 37, 1, 170);
  const tex = new T.CanvasTexture(fabric);
  tex.colorSpace = T.SRGBColorSpace;
  const cloth = new T.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.5,
    side: T.DoubleSide,
    roughness: 1,
  });
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    if (i % 6 === 3) continue;
    if (i % 4 === 0) {
      const flag = new T.Mesh(new T.PlaneGeometry(1.26, 3.92, 10, 18), cloth);
      flag.position.set(17.94 * Math.sin(a), 3.99, -17.94 * Math.cos(a));
      flag.rotation.y = -a;
      flag.castShadow = flag.receiveShadow = true;
      scene.add(flag);
      flags.push(flag);
    }
    for (let n = 0; n < 15; n++) {
      const offset = (Math.random() - 0.5) * 2.04,
        h = 6.14 + Math.random() * 0.23;
      const count = 4 + Math.random() ** 2 * 40;
      for (let j = 0; j < count; j++) {
        const u =
            offset + Math.sin(j * 0.4 + n) * 0.1 + (Math.random() - 0.5) * 0.19,
          r = 17.96 + Math.random() * 0.19;
        tmp.position.set(
          r * Math.sin(a) + u * Math.cos(a),
          h - j * 0.074,
          -r * Math.cos(a) + u * Math.sin(a),
        );
        tmp.rotation.set(
          Math.random() - 0.55,
          -a + Math.random() * 1.7 - 0.85,
          Math.random() * 2 - 1,
        );
        tmp.scale.set(
          0.09 + Math.random() * 0.16,
          0.14 + Math.random() * 0.24,
          1,
        );
        tmp.updateMatrix();
        leaves.push(tmp.matrix.clone());
      }
    }
  }
  const ivy = new T.InstancedMesh(
    new T.CircleGeometry(0.5, 5),
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    leaves.length,
  );
  leaves.forEach((mat, i) => {
    ivy.setMatrixAt(i, mat);
    ivy.setColorAt(
      i,
      new T.Color().setHSL(
        0.22 + Math.random() * 0.08,
        0.38,
        0.027 + Math.random() * 0.075,
      ),
    );
  });
  ivy.receiveShadow = true;
  scene.add(ivy);
  return (t) =>
    flags.forEach((flag, i) => {
      const pos = flag.geometry.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          f = 0.5 - pos.getY(j) / 3.92;
        pos.setZ(
          j,
          0.036 * Math.sin(14 * x) +
            f *
              (0.16 +
                0.135 * Math.sin(3 * t - 7 * f + i + 2 * x) +
                0.065 * Math.cos(12 * x + t * 2)),
        );
      }
      pos.needsUpdate = true;
      flag.geometry.computeVertexNormals();
    });
}
export function firelight(scene, fires) {
  const points = [],
    seed = [];
  for (const [x, z] of fires)
    for (let i = 0; i < 98; i++) {
      points.push(x, 2, z);
      seed.push(Math.random(), Math.random(), Math.random());
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("seed", new T.Float32BufferAttribute(seed, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 seed;uniform float t;varying float age;varying float ember;
 void main(){
 age=fract(seed.x+t*(.86+seed.y*.64));ember=step(.91,seed.z);
 vec3 p=position;float r=(1.-age*.72)*.36*sqrt(seed.y);
 p.xz+=r*vec2(cos(seed.z*51.),sin(seed.z*51.));
 p.y+=age*(.64+seed.y*.53+ember*1.58);
 p.x+=age*(.15*sin(t*6.-age*4.+position.x)+.16*age);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp((1.-age*.71)*mix(189.,23.,ember)/max(.1,-v.z),1.,128.);
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `varying float age;varying float ember;
 void main(){float r=length(gl_PointCoord-.5)*2.;
 float glow=pow(max(0.,1.-r),1.7)*(1.-age);
 gl_FragColor=vec4(vec3(1.,.54-.43*age,.064)*mix(1.,3.,ember),glow);}`,
  });
  scene.add(new T.Points(geo, mat));
  return (t) => (mat.uniforms.t.value = t);
}
