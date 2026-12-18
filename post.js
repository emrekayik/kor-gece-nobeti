import { temporal } from "./temporal.js";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Recover view-space positions from the actual depth buffer. Work in metres,
// not device-depth units, so the radius does not change with camera pitch.
const lighting = `
#include <packing>
varying vec2 coord;
uniform sampler2D depthMap,moonDepth;
uniform mat4 invProjection,toMoon,viewWorld;
uniform vec2 pixel;
uniform vec3 moonDir;
vec3 viewPoint(vec2 uv){
 vec4 p=invProjection*vec4(uv*2.-1.,2.*texture2D(depthMap,uv).x-1.,1.);
 return p.xyz/p.w;
}
float ambient(vec3 p,float seed){
 if(p.z < -24.)return 1.;
 vec3 dx=viewPoint(coord+vec2(pixel.x,0.))-p;
 vec3 dy=viewPoint(coord+vec2(0.,pixel.y))-p;
 vec3 n=normalize(cross(dx,dy));
 float amount=0.;
 float radius=clamp(.34/(-p.z*2.*invProjection[1][1]),.004,.095);
 float a=seed*6.283185;
 vec2 dir=vec2(cos(a),sin(a));
 for(int i=0;i<12;i++){
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   vec2 offset=dir*vec2(pixel.x/pixel.y,1.)*radius*((float(i)+1.)/12.);
   vec3 d=viewPoint(coord+offset)-p;
   float l=length(d);
   amount+=max(0.,dot(n,d)/max(l,.001)-.09)*(1.-smoothstep(.05,.47,l));
 }
 return 1.-min(.54,amount*.135)*(1.-smoothstep(12.,24.,-p.z));
}
void main(){
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 vec3 pos=viewPoint(coord);
 float ao=ambient(pos,jitter);
 vec3 ray=normalize(pos);
 float reach=min(length(pos),29.);
 float stepSize=reach/18.;
 vec3 start=(toMoon*vec4(0.,0.,0.,1.)).xyz;
 vec3 stride=(toMoon*vec4(ray*stepSize,0.)).xyz;
 float lit=0.;
 for(int i=0;i<18;i++){
   vec3 s=start+stride*(float(i)+jitter);
   float z=unpackRGBAToDepth(texture2D(moonDepth,s.xy));
   float inside=step(0.,min(s.x,s.y))*step(max(s.x,s.y),1.);
   lit+=inside*step(s.z-.0003,z);
 }
 float phase=pow(max(dot(mat3(viewWorld)*ray,moonDir),0.),6.);
 float scatter=(lit/18.)*(1.-exp(-reach*.055))*(.055+.53*phase);
 gl_FragColor=vec4(ao,scatter,0.,1.);
}`;
const blur = `
varying vec2 coord;
uniform sampler2D source;
uniform vec2 axis;
vec3 tap(float t){
 vec3 c=texture2D(source,coord+axis*t).rgb;
 #ifdef BRIGHT
 float light=max(c.r,max(c.g,c.b));
 c=min(c,vec3(5.))*smoothstep(.77,1.55,light);
 #endif
 return c;
}
void main(){
 vec3 c=tap(0.)*.2;
 c+=(tap(1.)+tap(-1.))*.176;
 c+=(tap(2.)+tap(-2.))*.121;
 c+=(tap(3.)+tap(-3.))*.066;
 c+=(tap(4.)+tap(-4.))*.037;
 gl_FragColor=vec4(c,1.);
}`;
const composite = `
varying vec2 coord;
uniform sampler2D colorMap,lightingMap,glowMap;uniform float grade;
uniform vec2 pixel;
void main(){
 vec3 base=texture2D(colorMap,coord).rgb;
 vec2 s=texture2D(lightingMap,coord).rg*4.;
 s+=texture2D(lightingMap,coord+pixel).rg+texture2D(lightingMap,coord-pixel).rg;
 s+=texture2D(lightingMap,coord+vec2(pixel.x,-pixel.y)).rg+texture2D(lightingMap,coord+vec2(-pixel.x,pixel.y)).rg;
 s*=.125;
 vec3 bloom=texture2D(glowMap,coord).rgb;
 gl_FragColor=vec4(base*s.x+vec3(.38,.61,.98)*s.y*.31+bloom*.235,1.);
 vec3 warm=vec3(1.12,1.015,.91),cold=vec3(.82,.99,1.1);
 gl_FragColor.rgb*=mix(vec3(1.),mix(cold,warm,smoothstep(.035,.52,dot(gl_FragColor.rgb,vec3(.21,.72,.07)))),grade);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function postEffects(renderer, sun) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const frame = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  });
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const horizontal = new T.WebGLRenderTarget(1, 1, {
    type,
    depthBuffer: false,
  });
  const glow = horizontal.clone();
  const size = new T.Vector2(),
    pixel = new T.Vector2(),
    toMoon = new T.Matrix4();
  const across = new T.Vector2(),
    down = new T.Vector2();
  function pass(fragmentShader, values, defines = {}) {
    const uniforms = Object.fromEntries(
      Object.entries(values).map(([k, value]) => [k, { value }]),
    );
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
    });
  }
  const shade = pass(lighting, {
    pixel,
    depthMap: frame.depthTexture,
    moonDepth: null,
    invProjection: null,
    viewWorld: null,
    toMoon,
    moonDir: sun.position.clone().normalize(),
  });
  const bright = pass(
    blur,
    { axis: across, source: frame.texture },
    { BRIGHT: 1 },
  );
  const soft = pass(blur, { axis: down, source: horizontal.texture });
  const mix = pass(composite, {
    grade: 1,
    pixel,
    colorMap: frame.texture,
    lightingMap: light.texture,
    glowMap: glow.texture,
  });
  let past = horizontal.clone(),
    present = horizontal.clone(),
    previousCamera = null,
    serial = 0;
  const prior = new T.Matrix4(),
    reproject = new T.Matrix4();
  const resolve = pass(temporal, {
    pixel,
    colorMap: frame.texture,
    depthMap: frame.depthTexture,
    history: null,
    inverseP: null,
    projection: null,
    reproject,
    valid: 0,
    blurScale: 0,
  });
  const quad = new FullScreenQuad(mix);
  function draw(material, target) {
    renderer.setRenderTarget(target);
    quad.material = material;
    quad.render(renderer);
  }
  return (scene, camera, quality = 1, photo = false, cinema = true) => {
    mix.uniforms.grade.value = Number(cinema);
    renderer.getDrawingBufferSize(size);
    const w = Math.max(1, size.x),
      h = Math.max(1, size.y);
    // Avoid a second full-resolution multisample buffer on large displays.
    frame.samples = w * h > 2400000 ? 0 : 2;
    frame.setSize(w, h);
    light.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    horizontal.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    glow.setSize(horizontal.width, horizontal.height);
    pixel.set(1 / w, 1 / h);
    across.set(1.35 / horizontal.width, 0);
    down.set(0, 1.35 / horizontal.height);
    const temporalOn = quality >= 2 && hdr && !photo;
    if (temporalOn) {
      const offset = [
        [0.125, -0.375],
        [-0.125, 0.375],
        [0.375, 0.125],
        [-0.375, -0.125],
      ][serial++ % 4];
      camera.projectionMatrix.elements[8] += (offset[0] * 2) / w;
      camera.projectionMatrix.elements[9] += (offset[1] * 2) / h;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.setRenderTarget(frame);
    renderer.state.buffers.depth.setMask(true);
    renderer.clear();
    renderer.render(scene, camera);
    mix.uniforms.colorMap.value = frame.texture;
    if (temporalOn) {
      const u = resolve.uniforms;
      u.valid.value =
        previousCamera === camera && past.width === w && past.height === h
          ? 1
          : 0;
      past.setSize(w, h);
      present.setSize(w, h);
      u.history.value = past.texture;
      u.projection.value = camera.projectionMatrix;
      u.inverseP.value = camera.projectionMatrixInverse;
      u.blurScale.value = quality === 3 ? 0.52 : 0.27;
      reproject.multiplyMatrices(prior, camera.matrixWorld);
      draw(resolve, present);
      prior.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      );
      mix.uniforms.colorMap.value = present.texture;
      [past, present] = [present, past];
      camera.updateProjectionMatrix();
    }
    previousCamera = temporalOn ? camera : null;
    toMoon.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld);
    shade.uniforms.moonDepth.value = sun.shadow.map.texture;
    shade.uniforms.invProjection.value = camera.projectionMatrixInverse;
    shade.uniforms.viewWorld.value = camera.matrixWorld;
    draw(shade, light);
    draw(bright, horizontal);
    draw(soft, glow);
    draw(mix, null);
  };
}
