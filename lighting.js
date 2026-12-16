import { wetReflection } from "./reflections.js";
import * as T from "three";

// Build one HDR probe of the sky, dark arcade and eight fire bowls.
export function probe(renderer) {
  const sky = new T.Scene();
  const shell = new T.Mesh(
    new T.SphereGeometry(30, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 float a=atan(d.x,-d.z);
 float h=dot(d,normalize(vec3(17.,26.,-50.)));
 vec3 color=mix(vec3(.078,.082,.102), vec3(.38,.58,.92),smoothstep(-.1,.44,d.y));
 color*=1.-.87*step(.88,cos(24.*a))*step(d.y,.35);
 color+=vec3(.59,.78,1.)*(pow(max(h,0.),48.)*3.+pow(max(h,0.),780.)*29.);
 float fire=pow(max(0.,-cos(8.*a)),22.)*exp(-340.*pow(abs(d.y-.065),2.));
 color+=fire*vec3(15.,4.7,1.1);
 gl_FragColor=vec4(color,1.);
 }`,
    }),
  );
  sky.add(shell);
  const pmrem = new T.PMREMGenerator(renderer);
  const target = pmrem.fromScene(sky, 0.012);
  shell.geometry.dispose();
  shell.material.dispose();
  pmrem.dispose();
  return target.texture;
}
export function atmosphere(noise, reflection) {
  const time = { value: 0 };
  const touched = new WeakSet();
  function apply(mesh) {
    const mat = mesh.material;
    if (!mesh.isMesh || !mat?.fog || mat.transparent || touched.has(mat))
      return;
    touched.add(mat);
    const floor = mesh.name === "paving";
    mat.customProgramCacheKey = () =>
      floor ? "wet-paving" : mat.metalness > 0.5 ? "metal-mist" : "mist";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.korFloorY = reflection.uniforms.korFloorY;
      shader.uniforms.korField = { value: noise };
      shader.uniforms.korClock = time;
      shader.vertexShader =
        "varying vec3 korWorld;\n" +
        shader.vertexShader.replace(
          "#include <fog_vertex>",
          `
 #include <fog_vertex>
 korWorld=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
 `,
        );
      shader.fragmentShader =
        "varying vec3 korWorld; uniform sampler2D korField; uniform float korClock;uniform float korFloorY;\n" +
        shader.fragmentShader.replace(
          "#include <fog_fragment>",
          `
 if(cameraPosition.y<korFloorY && korWorld.y<korFloorY)discard;
 #ifdef USE_FOG
 vec3 ray=korWorld-cameraPosition;
 float dist=length(ray);
 vec2 uv=(cameraPosition.xz+.72*ray.xz)*.024+vec2(.003,-.0007)*korClock;
 float field=texture2D(korField,uv).r;
 float low=exp(-max(0.,korWorld.y)*.77)*smoothstep(3.,17.,dist);
 float haze=dist*fogDensity*(.83+.32*field+low*(.48+.98*field));
 float phase=pow(max(0.,dot(normalize(ray),normalize(vec3(17.,26.,-50.)))),9.);
 vec3 tint=fogColor+vec3(.11,.16,.21)*phase+vec3(.042,.058,.067)*low;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,1.-exp(-haze*haze));
 #endif
 `,
        );
      if (!floor && mat.isMeshStandardMaterial && mat.metalness > 0.5) {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          "#include <opaque_fragment>\nif(cameraPosition.y>korFloorY)gl_FragColor.a=.45;",
        );
      }
      if (floor) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
 vec2 reliefUv=vMapUv;
 vec3 eyeDelta=cameraPosition-korWorld;
 vec2 reliefStep=clamp(eyeDelta.xz/max(.35,eyeDelta.y),vec2(-3.),vec2(3.))*vec2(-1.,1.)*.00068;
 float layerDepth=0.;
 for(int j=0;j<10;j++){
 float height=1.-texture2D(roughnessMap,reliefUv).r;
 if(layerDepth>=height)break;
 reliefUv+=reliefStep;layerDepth+=.1;
 }
 diffuseColor*=texture2D(map,reliefUv);
 `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            "#define vNormalMapUv reliefUv\n#include <normal_fragment_maps>",
          );
        wetReflection(shader, reflection.uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `
 #include <roughnessmap_fragment>
 float wet=smoothstep(.53,.88,texture2D(korField,korWorld.xz*.052).r);
 roughnessFactor=mix(roughnessFactor,.21,wet*.79);
 diffuseColor.rgb*=1.-.32*wet;
 `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `
 #include <normal_fragment_maps>
 normal=normalize(mix(normal,nonPerturbedNormal,wet*.38));
 `,
          );
      }
    };
  }
  return { apply, time };
}
