import * as T from "three";
// Tileable multi-octave noise shared by stone, patina and cloud layers.
export function noise(n = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d"),
    pixels = g.createImageData(n, n),
    field = new Float32Array(n * n);
  for (let k = 4; k <= n; k *= 2) {
    const grid = Float32Array.from(
      { length: k * k },
      () => Math.random() - 0.5,
    );
    const at = (x, y) => grid[(x % k) + (y % k) * k],
      mix = (a, b, f) => a + (b - a) * f * f * (3 - 2 * f);
    for (let i = 0; i < n * n; i++) {
      const u = ((i % n) * k) / n,
        v = (Math.floor(i / n) * k) / n,
        x = Math.floor(u),
        y = Math.floor(v);
      field[i] +=
        mix(
          mix(at(x, y), at(x + 1, y), u - x),
          mix(at(x, y + 1), at(x + 1, y + 1), u - x),
          v - y,
        ) *
        122 *
        (4 / k) ** 0.27;
    }
  }
  for (let i = 0; i < n * n; i++) {
    const f = field[i],
      value = 166 + f + Math.random() * 38 - (Math.abs(f) < 1.2 ? 27 : 0);
    pixels.data.set([value, value, value, 255], 4 * i);
  }
  g.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function nightSky() {
  const map = noise(512);
  return new T.Mesh(
    new T.SphereGeometry(93, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        cloudTime: { value: 0 },
        day: { value: 0 },
        clouds: { value: map },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform sampler2D clouds;uniform float day,cloudTime;
 void main(){
 vec3 d=normalize(dir);
 float y=max(d.y,0.);
 vec2 uv=d.xz/(y+.1)*.22;
 float cloud=smoothstep(.54,.98,texture2D(clouds,uv).r);
 float mass=0.;
 for(int j=0;j<8;j++){
 float h=float(j)*.041;
 vec2 rayUv=uv*(1.+h)+vec2(h*.064+cloudTime*.0012,h*.025);
 float density=texture2D(clouds,rayUv).r*.73+texture2D(clouds,rayUv*2.6).r*.27;
 mass+=(1.-mass)*smoothstep(.57+h*.31,.91,density)*.27;
 }
 cloud=mix(cloud,mass,.7);
 float moon=pow(max(dot(d,normalize(vec3(17.,26.,-50.))),0.),24.);
 vec3 sky=mix(vec3(.046,.082,.124),vec3(.002,.006,.019),smoothstep(.0,.6,y));
 vec3 axis=normalize(vec3(17.,26.,-50.));
 float r=length(d-axis);
 float crater=texture2D(clouds,(d.xy-axis.xy)*7.4).r;
 sky+=vec3(.15,.24,.35)*moon+vec3(.42,.59,.8)*exp(-r*14.);
 sky+=vec3(1.,.94,.81)*(.43+crater*.91)*(1.-smoothstep(.042,.045,r));
 sky=mix(sky,vec3(.028,.052,.084)+moon*.11,cloud*smoothstep(.0,.23,y)*.65);
 sky+=day*(mix(vec3(.64,.48,.31),vec3(.16,.36,.67),y)+cloud*.23+moon*.75);gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
}
export function pine() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d");
  function stroke(x, y, u, v, width) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  ctx.strokeStyle = "#342c25";
  stroke(256, 1024, 256, 48, 13);
  for (let i = 0; i < 260; i++) {
    const y = 860 - i * 3.18,
      k = i % 2 ? 1 : -1,
      len = (0.26 + Math.random() * 0.74) * (10 + y * 0.255);
    ctx.strokeStyle = ["#14251f", "#1c3028", "#23392e", "#2c4238"][i % 4];
    const rise = Math.random() * 60 - 44 + y * 0.069;
    stroke(256, y, 256 + len * k, y + rise, 4);
    for (let j = 0; j < 32; j++) {
      const t = Math.random(),
        x = 256 + len * k * t,
        h = y + t * rise,
        s = (1 - t * 0.53) * (0.25 + y / 840);
      const dx = (Math.random() * 31 + 8) * k * s,
        dy = (Math.random() * 88 - 44) * s;
      stroke(x, h, x + dx, h + dy, s * 5);
      for (let a = 0; a < 9; a++) {
        const u = Math.random();
        stroke(
          x + dx * u,
          h + dy * u,
          x + dx * u + 14 * k * s,
          h + dy * u + (Math.random() - 0.5) * 44 * s,
          2.1,
        );
      }
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, alphaTest: 0.38, side: T.DoubleSide });
}
