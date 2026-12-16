import samples from "./assets/foley.json";

function decode(ctx, data) {
  const bytes = atob(data),
    buffer = ctx.createBuffer(1, bytes.length / 2, samples.rate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) {
    const n = bytes.charCodeAt(2 * i) + 256 * bytes.charCodeAt(2 * i + 1);
    channel[i] = (n > 32767 ? n - 65536 : n) / 32768;
  }
  return buffer;
}

// Short, asymmetric early reflections in the open courtyard.
function courtyard(ctx, bus) {
  const echo = ctx.createConvolver(),
    wet = ctx.createGain();
  const ir = ctx.createBuffer(
    2,
    Math.round(ctx.sampleRate * 0.58),
    ctx.sampleRate,
  );
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      if (t > 0.046)
        data[i] = (2 * Math.random() - 1) * Math.exp(-10 * t) * 0.021;
    }
    for (const [delay, level] of [
      [0.027, 0.42],
      [0.051, 0.29],
      [0.081, 0.17],
      [0.123, 0.1],
    ])
      data[Math.round(ctx.sampleRate * delay * (1 + 0.12 * c))] += level;
  }
  echo.normalize = false;
  echo.buffer = ir;
  wet.gain.value = 0.23;
  echo.connect(wet).connect(bus);
  return { echo, wet };
}
export function spatialAudio(ctx) {
  const bus = ctx.createDynamicsCompressor(),
    out = ctx.createGain();
  bus.threshold.value = -14;
  bus.ratio.value = 5;
  bus.knee.value = 9;
  bus.attack.value = 0.003;
  bus.release.value = 0.17;
  bus.connect(out).connect(ctx.destination);
  const { echo, wet } = courtyard(ctx, bus);
  const noise = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let j = 0; j < 2; j++) {
    const data = noise.getChannelData(j);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  function bed(hz) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = noise;
    src.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = hz;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(bus);
    src.start();
    return gain.gain;
  }
  const rain = bed(6200),
    wind = bed(340);
  function weather(intensity, run) {
    const now = ctx.currentTime;
    rain.setTargetAtTime(run ? 0.063 * intensity : 0, now, 0.32);
    wind.setTargetAtTime(
      run ? 0.079 + 0.033 * Math.sin(now * 0.7) : 0,
      now,
      0.55,
    );
  }
  let surface = 0,
    beat = 0,
    next = 0,
    heart = 0,
    breath = 0;
  const ensemble = ctx.createGain();
  ensemble.connect(bus);
  function note(hz, at, length, level, music = true) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = music ? "triangle" : "sine";
    o.frequency.value = hz;
    if (!music) o.frequency.exponentialRampToValueAtTime(32, at + length);
    g.gain.setValueAtTime(0.00001, at);
    g.gain.exponentialRampToValueAtTime(
      level,
      at + Math.min(0.08, length * 0.18),
    );
    g.gain.exponentialRampToValueAtTime(0.00001, at + length);
    o.connect(g).connect(music ? ensemble : bus);
    o.start(at);
    o.stop(at + length + 0.01);
  }
  function score(run, music, health, energy, count, boss, id) {
    const t = ctx.currentTime;
    if (surface !== id) {
      surface = id;
      wet.gain.setTargetAtTime(
        [0.23, 0.08, 0.55, 0.29, 0.13, 0.72][id] ?? 0.23,
        t,
        0.18,
      );
    }
    ensemble.gain.setTargetAtTime(run && music ? 1 : 0, t, 0.11);
    if (!run || !enabled) return;
    if (music && t >= next) {
      const intense = boss || count > 6 || health < 0.35,
        base = [55, 49, 41.2, 46.25, 61.74, 55][id] || 55;
      const root = base * [1, 0.891, 0.749, 1.122][Math.floor(beat / 8) % 4];
      if (beat % 4 === 0) {
        note(root, t, 3, 0.043);
        note(root * 1.5, t, 2.5, 0.022);
      }
      if (intense || beat % 2 === 0)
        note(
          root * [2, 3, 2.38, 3, 4, 3, 2.38, 1.5][beat % 8],
          t,
          0.76,
          intense ? 0.026 : 0.013,
        );
      next = t + (boss ? 0.246 : intense ? 0.32 : 0.49);
      beat++;
    }
    if (health < 0.32 && heart <= t) {
      note(83, t, 0.19, 0.16, false);
      note(69, t + 0.19, 0.14, 0.094, false);
      heart = t + 0.54 + health;
    }
    if (energy < 65 && breath <= t) {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        amp = ctx.createGain();
      src.buffer = noise;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1060, t);
      filter.frequency.linearRampToValueAtTime(480, t + 0.7);
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(0.045 * (1 - energy / 100), t + 0.18);
      amp.gain.linearRampToValueAtTime(0, t + 0.77);
      src.connect(filter).connect(amp).connect(bus);
      src.start(t, Math.random() * 2, 0.8);
      breath = t + 0.88 + energy * 0.012;
    }
  }
  function thunder() {
    if (!enabled) return;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      now = ctx.currentTime + 0.76;
    src.buffer = noise;
    filter.frequency.value = 134;
    filter.Q.value = 4;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(1.45, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.76);
    src.connect(filter).connect(gain).connect(bus);
    src.start(now);
  }
  const bank = Object.fromEntries(
    Object.entries(samples.bank).map(([id, clips]) => [
      id,
      clips.map((s) => decode(ctx, s)),
    ]),
  );
  const last = {},
    voices = new Set();
  let x = 0,
    z = 0,
    enabled = true;
  function listen(p, v) {
    x = p.x;
    z = p.z;
    const l = ctx.listener,
      s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      a = Math.cos(v.pitch),
      b = Math.sin(v.pitch);
    const y = 1.53 + 0.026 * v.bob;
    if (!l.positionX) {
      l.setPosition(x, y, z);
      l.setOrientation(s * a, b, -c * a, -s * b, a, c * b);
      return;
    }
    l.positionX.value = x;
    l.positionY.value = y;
    l.positionZ.value = z;
    l.forwardX.value = s * a;
    l.forwardY.value = b;
    l.forwardZ.value = -c * a;
    l.upX.value = -s * b;
    l.upY.value = a;
    l.upZ.value = c * b;
  }
  function play(id, pos, y, volume = 1, rate = 1, end) {
    if (!enabled || ctx.state === "closed") return;
    const d = Math.hypot(pos.x - x, pos.z - z),
      step = id === "step";
    if (step && d > 13) return;
    const priority = step ? 14 - d : 30 - d * 0.5;
    if (voices.size >= (step ? 10 : 18)) {
      let weakest;
      for (const v of voices)
        if (
          v.priority < priority &&
          (!weakest || v.priority < weakest.priority)
        )
          weakest = v;
      if (!weakest) return;
      weakest.fade();
      voices.delete(weakest);
    }
    const list = bank[id];
    let n = Math.floor(Math.random() * list.length);
    if (n === last[id]) n = (n + 1) % list.length;
    last[id] = n;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      pan = ctx.createPanner();
    source.buffer = list[n];
    if (step) rate *= [1, 0.78, 1.13, 0.88, 0.68, 1.18][surface] || 1;
    source.playbackRate.value = rate * (0.955 + 0.09 * Math.random());
    const now = ctx.currentTime;
    gain.gain.value = volume;
    filter.type = "lowpass";
    filter.Q.value = -3;
    filter.frequency.value = Math.max(2300, 11800 / (1 + 0.11 * d));
    if (step)
      filter.frequency.value *= [1, 0.42, 0.9, 0.78, 0.24, 1][surface] || 1;
    pan.panningModel = "HRTF";
    pan.distanceModel = "inverse";
    pan.refDistance = 1.6;
    pan.rolloffFactor = 0.83;
    pan.maxDistance = 35;
    if (pan.positionX) {
      for (const key of ["x", "y", "z"]) {
        const param = pan["position" + key.toUpperCase()];
        param.setValueAtTime(key === "y" ? y : pos[key], now);
        if (end) param.linearRampToValueAtTime(end[key], now + 0.19 / rate);
      }
    } else pan.setPosition(pos.x, y, pos.z);
    source.connect(filter).connect(gain).connect(pan);
    pan.connect(bus);
    pan.connect(echo);
    const voice = {
      priority,
      fade() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.006);
        source.stop(ctx.currentTime + 0.024);
      },
    };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    source.start(now);
  }
  return {
    score,
    weather,
    thunder,
    listen,
    play,
    mute(off) {
      enabled = !off;
      out.gain.setTargetAtTime(off ? 0 : 1, ctx.currentTime, 0.008);
      if (off) for (const v of voices) v.fade();
    },
  };
}
