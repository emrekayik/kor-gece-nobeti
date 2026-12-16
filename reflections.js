import * as T from "three";

const MIRROR = 1;
export function reflectActor(root) {
  root.traverse((m) => {
    if (m.isSkinnedMesh) root.mirrorSkin = m;
    if (m.isMesh && m !== root.contactShadow && m !== root.signal)
      m.layers.enable(MIRROR);
  });
}

// Reflection across horizontal paving reverses screen Y. Keeping the camera
// right-handed preserves back-face culling, including on skinned armour.
export function mirrorView(camera, eye, height) {
  camera.position.copy(eye.position);
  camera.position.y = 2 * height - eye.position.y;
  const q = eye.quaternion;
  camera.quaternion.set(-q.x, q.y, -q.z, q.w);
  camera.projectionMatrix.copy(eye.projectionMatrix);
  camera.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
  camera.updateMatrixWorld();
}

export function createReflections(renderer, scene) {
  const camera = new T.PerspectiveCamera();
  camera.layers.set(MIRROR);
  // Soft indirect bounce from the blue stone, visible from below the actors.
  const bounce = new T.HemisphereLight(0xcbdfff, 0xacc9ff, 1.45);
  bounce.layers.set(MIRROR);
  scene.add(bounce);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Sphere();
  const size = new T.Vector2(),
    clear = new T.Color();
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });
  target.texture.name = "Courtyard actors";
  const uniforms = {
    korMirror: { value: target.texture },
    korViewport: { value: size },
    korFloorY: { value: 0 },
  };
  function render(eye, height, q = 2) {
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(
      [0.28, 0.4, 0.56, 0.76][q],
      [480, 720, 960, 1440][q] / Math.max(size.x, size.y),
    );
    target.setSize(
      Math.max(1, Math.round(size.x * scale)),
      Math.max(1, Math.round(size.y * scale)),
    );
    uniforms.korFloorY.value = height;
    mirrorView(camera, eye, height);
    // The animated bodies disable Three's static bounds. Cull only the mirror
    // layer using a conservative sphere around the current torso.
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const actor of scene.children) {
      if (!actor.mirrorSkin) continue;
      actor.body.getWorldPosition(bounds.center);
      bounds.radius = 1.64 * actor.scale.x;
      actor.mirrorSkin.layers[
        frustum.intersectsSphere(bounds) ? "enable" : "disable"
      ](MIRROR);
    }
    const background = scene.background,
      oldTarget = renderer.getRenderTarget(),
      shadows = renderer.shadowMap.enabled,
      alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      renderer.shadowMap.enabled = false;
      scene.background = null;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.state.buffers.depth.setMask(true);
      renderer.clear();
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.setClearColor(clear, alpha);
      scene.background = background;
      renderer.shadowMap.enabled = shadows;
    }
  }
  return { uniforms, render };
}

// Blend the premultiplied silhouette in linear light, before ACES and fog.
export function wetReflection(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.fragmentShader =
    `uniform sampler2D korMirror;
 uniform vec2 korViewport;
 ` +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec2 mirrorUv=gl_FragCoord.xy/korViewport;
 mirrorUv.y=1.-mirrorUv.y;
 vec2 delta=(normal.xy-nonPerturbedNormal.xy)*vec2(1.,-1.);
 float aspectScale=korViewport.y/korViewport.x;
 mirrorUv+=delta*vec2(aspectScale,1.)*mix(.021,.007,wet);
 vec2 spread=vec2(aspectScale,1.)*(.0007+.0023*roughnessFactor);
 vec4 actor=texture2D(korMirror,mirrorUv)*.4;
 actor+=.15*(texture2D(korMirror,mirrorUv+spread)+texture2D(korMirror,mirrorUv-spread)
   +texture2D(korMirror,mirrorUv+vec2(spread.x,-spread.y))+texture2D(korMirror,mirrorUv+vec2(-spread.x,spread.y)));
 float grazing=1.-clamp(dot(normalize(vViewPosition),nonPerturbedNormal),0.,1.);
 float sheen=(.53+.46*wet)*(.75+.25*grazing);
 float fade=1.-smoothstep(9.,21.,length(vViewPosition));
 outgoingLight=outgoingLight*(1.-actor.a*sheen*fade)+actor.rgb*sheen*fade*1.65;
 #include <opaque_fragment>
 `,
    );
}
