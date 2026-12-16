import * as T from "three";

// One stable landing point per drop. Recycle the grid only beyond the fade.
export function rain(scene, grit) {
  const count = 4800,
    seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const data = new T.InstancedBufferAttribute(seeds, 4);
  const uniforms = {
    field: { value: grit },
    clock: { value: 0 },
    strength: { value: 1 },
  };
  const layers = [];
  function layer(splash) {
    const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
    geo.setAttribute("seed", data);
    geo.instanceCount = count;
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms,
      defines: splash ? { SPLASH: 1 } : {},
      vertexShader: `
   attribute vec4 seed;
   uniform float clock,strength;
   uniform sampler2D field;
   varying vec2 v;
   varying float power,age;
   void main(){
     v=uv*2.-1.;
     float cycle=fract(seed.z+clock*(.97+.39*seed.w));
     vec2 delta=mod(seed.xy*40.-cameraPosition.xz+20.,40.)-20.;
     vec2 hit=cameraPosition.xz+delta;
     float distanceXZ=length(delta);
     power=(1.-smoothstep(11.,18.,distanceXZ))*smoothstep(.6,1.9,distanceXZ)*strength;
     vec3 p=vec3(hit.x,.009,hit.y);
     #ifdef SPLASH
       age=cycle/.19;
       float radius=.012+(.058+.038*seed.w)*age;
       p.xz+=v*radius;
       power*=(1.-smoothstep(3.,9.,distanceXZ))*(.24+.76*smoothstep(.53,.88,texture2D(field,hit*.052).r));
       if(age>1.||power<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
     #else
       age=cycle;
       float h=(1.-cycle)*12.;
       vec2 wind=vec2(.16+.075*sin(clock*.78+hit.x*.14),.062);
       float y=h+uv.y*(.102+.14*seed.w);
       p+=vec3(-wind.x*y,y,-wind.y*y);
       p+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*v.x*(.004+.0017*distanceXZ);
       power*=.32+.68*seed.w;
     #endif
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
      fragmentShader: `
   varying vec2 v;
   varying float power,age;
   void main(){
    #ifdef SPLASH
      float a=(1.-smoothstep(.04,.21,abs(length(v)-.78)))*(1.-age);
      a+=max(0.,1.-length(v)*2.)*max(0.,1.-age*5.);
      gl_FragColor=vec4(.46,.65,.9,.17*a*power);
    #else
      float a=(1.-abs(v.x))*(1.-v.y*v.y);
      gl_FragColor=vec4(.46,.68,1.,.19*a*power);
    #endif
   }`,
    });
    mat.forceSinglePass = true;
    const mesh = new T.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    layers.push(mesh);
    scene.add(mesh);
  }
  layer(false);
  layer(true);
  return (t, home, rain = 1, q = 2) => {
    for (const m of layers) {
      m.geometry.instanceCount = [1300, 2800, 4100, 4800][q];
      m.visible = rain > 0.035;
    }
    uniforms.clock.value = t;
    uniforms.strength.value =
      rain *
      (home ? 0.38 : 1) *
      (0.87 + 0.19 * Math.sin(t * 0.51) + 0.11 * Math.sin(t * 1.37));
  };
}

export function lightning(scene) {
  const segments = [];
  function bolt(x, y, z, length, n, width) {
    for (let i = 0; i < n; i++) {
      const nx = x + (Math.random() - 0.47) * width,
        ny = y - length / n,
        nz = z + Math.random() - 0.5;
      segments.push(x, y, z, nx, ny, nz);
      if (n > 14 && (i === 5 || i === 13))
        bolt(nx, ny, nz, length * 0.24, 9, width * 1.24);
      x = nx;
      y = ny;
      z = nz;
    }
  }
  bolt(-12, 28, -36, 23, 25, 2.25);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(segments, 3));
  const mat = new T.LineBasicMaterial({
    color: 0xddebff,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
  });
  const line = new T.LineSegments(geo, mat);
  line.visible = false;
  scene.add(line);
  return (intensity) => {
    line.visible = intensity > 0.065;
    mat.opacity = intensity;
    mat.color.setRGB(2, 2.8, 4);
  };
}
