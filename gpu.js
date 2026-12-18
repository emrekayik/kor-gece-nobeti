// Optional WebGPU presentation pass after the WebGL HDR renderer.
export function gpu() {
  let device, output, context, pipeline, source;
  const off = () => {
    window.presentGPU = null;
    output?.remove();
    output = null;
    source?.destroy();
    source = null;
    device?.destroy();
    device = null;
  };
  window.korGPU = async (enabled) => {
    off();
    if (!enabled) return;
    try {
      const adapter = await navigator.gpu?.requestAdapter();
      if (!adapter) throw Error();
      device = await adapter.requestDevice();
      const format = navigator.gpu.getPreferredCanvasFormat();
      output = document.createElement("canvas");
      output.style.pointerEvents = "none";
      output.style.width = "100vw";
      output.style.height = "100vh";
      context = output.getContext("webgpu");
      context.configure({ device, format, alphaMode: "opaque" });
      const shader = device.createShaderModule({
        code: `
 @group(0) @binding(0) var src:texture_2d<f32>;
 @vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let x=f32((i<<1u)&2u);let y=f32(i&2u);
 return vec4f(x*2.-1.,y*2.-1.,0.,1.);
 }
 @fragment fn frag(@builtin(position) p:vec4f)->@location(0) vec4f{
 let pos=vec2i(p.xy);let c=textureLoad(src,pos,0).rgb;
 let glow=textureLoad(src,pos+vec2i(1,0),0).rgb+textureLoad(src,pos-vec2i(1,0),0).rgb+textureLoad(src,pos+vec2i(0,1),0).rgb+textureLoad(src,pos-vec2i(0,1),0).rgb;
 return vec4f((c*1.16-glow*.04)*vec3f(1.025,1.,.985),1.);
 }`,
      });
      pipeline = await device.createRenderPipelineAsync({
        layout: "auto",
        vertex: { module: shader, entryPoint: "vert" },
        fragment: { module: shader, entryPoint: "frag", targets: [{ format }] },
      });
      document.body.append(output);
      let binding;
      window.presentGPU = (canvas) => {
        const { width, height } = canvas;
        if (!source || width !== output.width || height !== output.height) {
          output.width = width;
          output.height = height;
          source?.destroy();
          source = device.createTexture({
            size: [width, height],
            format: "rgba8unorm",
            usage:
              GPUTextureUsage.TEXTURE_BINDING |
              GPUTextureUsage.RENDER_ATTACHMENT |
              GPUTextureUsage.COPY_DST,
          });
          binding = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [{ binding: 0, resource: source.createView() }],
          });
        }
        device.queue.copyExternalImageToTexture(
          { source: canvas },
          { texture: source },
          [width, height],
        );
        const encoder = device.createCommandEncoder(),
          pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: context.getCurrentTexture().createView(),
                loadOp: "clear",
                storeOp: "store",
              },
            ],
          });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, binding);
        pass.draw(3);
        pass.end();
        device.queue.submit([encoder.finish()]);
      };
      return true;
    } catch {
      off();
      return false;
    }
  };
}
