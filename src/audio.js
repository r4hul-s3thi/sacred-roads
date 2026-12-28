import { soundscape } from './soundscape.js';
export const audioDefaults = { master: 70, music: 48, ambience: 75, effects: 85, muted: false };
const mixKey = 'yatra.sound.v1';
function loadMix() {
  const mix = { ...audioDefaults };
  try {
    const stored = JSON.parse(localStorage.getItem(mixKey));
    if (stored)
      for (const k in mix)
        if (
          k === 'muted'
            ? typeof stored[k] === 'boolean'
            : Number.isFinite(stored[k]) && stored[k] >= 0 && stored[k] <= 100
        )
          mix[k] = stored[k];
  } catch {}
  return mix;
}
// The motor combines a pair of detuned oscillators and a moving low-pass filter.
export function cycleSounds() {
  let ctx,
    out,
    next = 0,
    muted = false;
  let model, engine, scape, buses;
  const mix = loadMix();
  muted = mix.muted;
  function levels(values = mix) {
    if (!buses) return;
    for (const [k, node] of Object.entries(buses))
      node.gain.setTargetAtTime(
        k === 'master' && values.muted ? 0 : values[k] / 100,
        ctx.currentTime,
        0.021
      );
  }
  function apply(values) {
    Object.assign(mix, values);
    muted = mix.muted;
    levels();
    try {
      localStorage.setItem(mixKey, JSON.stringify(mix));
    } catch {}
  }
  function stop() {
    scape?.stop();
    if (!engine) return;
    const { gain, tones } = engine;
    engine = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.023);
    for (const o of tones) o.stop(ctx.currentTime + 0.16);
  }
  function start(v, region = 0) {
    stop();
    model = v;
    enable();
    scape?.start(region);
    if (!ctx || (!v?.hz && !v?.electric)) return;
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    filter.frequency.value = v.hz ? 310 : 1140;
    filter.Q.value = 0.94;
    gain.gain.value = 0.00001;
    filter.connect(gain);
    gain.connect(out);
    const tones = [1, v.hz ? 2.025 : 1.503].map((ratio, i) => {
      const tone = ctx.createOscillator();
      tone.type = v.electric ? 'sine' : i ? 'triangle' : 'sawtooth';
      tone.frequency.value = (v.hz || 112) * ratio;
      tone.connect(filter);
      tone.start();
      return tone;
    });
    engine = { gain, filter, tones };
    if (v.hz) {
      for (let i = 0; i < 4; i++) ping(v.hz * (1 + i * 0.13), 0.059 * i, 0.138, 0.083, 'triangle');
    }
  }
  function motor(speed, drive) {
    if (!engine) return;
    const f = Math.min(1, (speed * 3.6) / model.top),
      now = ctx.currentTime;
    const rpm = model.electric
      ? 93 + 534 * f
      : model.hz *
        (1 + 0.78 * f + 0.89 * ((f * 3.43) % 1) + (drive ? 0.38 : 0) + 0.036 * Math.sin(now * 17));
    engine.tones.forEach((o, i) =>
      o.frequency.setTargetAtTime(rpm * (i ? (model.electric ? 1.503 : 2.025) : 1), now, 0.074)
    );
    engine.filter.frequency.setTargetAtTime(model.electric ? 1060 : 237 + f * 419, now, 0.11);
    engine.gain.gain.setTargetAtTime(
      model.electric ? 0.016 * f : 0.035 + 0.033 * f + (drive ? 0.014 : 0),
      now,
      0.072
    );
  }
  function enable() {
    if (!window.AudioContext) return;
    if (!ctx) {
      try {
        ctx = new AudioContext();
      } catch {
        return;
      }
      const master = ctx.createGain(),
        music = ctx.createGain(),
        ambience = ctx.createGain();
      out = ctx.createGain();
      buses = { master, music, ambience, effects: out };
      for (const node of [out, music, ambience]) node.connect(master);
      master.gain.value = 0;
      master.connect(ctx.destination);
      levels();
      scape = soundscape(ctx, music, ambience);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function ping(hz, delay, duration, gain, kind = 'sine') {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = kind;
    osc.frequency.value = hz;
    env.gain.setValueAtTime(0.00001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }
  return {
    enable,
    start,
    stop,
    motor,
    mix,
    apply,
    levels,
    update: (...args) => scape?.update(...args),
    mute(v) {
      apply({ muted: v });
    },
    click() {
      enable();
      ping(686, 0, 0.108, 0.033);
      ping(1029, 0.022, 0.1, 0.013);
    },
    chime() {
      [587, 880, 1174, 1479].forEach((f, i) => ping(f, i * 0.06, 0.83, 0.058 / (1 + i * 0.34)));
    },
    visibility() {
      if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
    bell() {
      enable();
      if (model && !model.pedal) {
        ping(353, 0, 0.39, 0.108, 'square');
        ping(448, 0.015, 0.32, 0.08, 'triangle');
        return;
      }
      for (const delay of [0, 0.13]) {
        ping(1168, delay, 1.46, 0.14);
        ping(1752, delay, 1.02, 0.047);
        ping(3040, delay, 0.34, 0.042);
        ping(3311, delay, 0.16, 0.026);
      }
    },
    pedal(speed, driving) {
      if (!ctx || muted || speed < 0.7 || ctx.currentTime < next) return;
      next = ctx.currentTime + Math.max(0.043, (driving ? 0.32 : 0.26) / speed);
      ping(1600 + Math.random() * 750, 0, 0.029, driving ? 0.007 : 0.004, 'triangle');
      ping(406 + Math.random() * 60, 0.005, 0.048, 0.0038, 'triangle');
    },
  };
}
