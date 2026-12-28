// Original miniature scores. Each uses its own tonic, pulse, scale and breath pattern.
const scores = [
  [146.83, 72, [0, 2, 4, 7, 9, 12, 14], [2, 4, null, 3, 2, 1, 0, null, 1, 3, 4, 5, null, 3, 1, null]],
  [164.81, 94, [0, 2, 5, 7, 9, 10, 12], [3, 4, 6, 4, 3, null, 1, 2, 3, null, 2, 0, 1, 2, null, 1]],
  [
    130.81,
    62,
    [0, 2, 3, 7, 8, 12, 14],
    [5, null, 3, 4, null, 3, 1, null, 0, 2, 3, null, 2, null, 1, null],
  ],
  [138.59, 67, [0, 2, 4, 6, 7, 11, 12], [1, 2, 4, null, 3, 4, 6, null, 5, 4, 3, 2, null, 1, 0, null]],
  [155.56, 80, [0, 3, 5, 7, 10, 12, 15], [0, 2, null, 1, 3, 5, 4, 3, null, 1, 2, 3, 1, null, 0, null]],
  [174.61, 76, [0, 2, 4, 5, 7, 9, 12], [4, null, 3, 1, 0, 2, null, 4, 5, 6, null, 5, 3, 2, 1, null]],
];
export function soundscape(c, music, ambient) {
  const noise = c.createBuffer(1, 3 * c.sampleRate, c.sampleRate);
  const samples = noise.getChannelData(0);
  for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
  const gain = (parent, v) => {
    const a = c.createGain();
    a.gain.value = v;
    a.connect(parent);
    return a;
  };
  const voice = (parent, type, f, t, len, vol, attack = 0.008, end = f) => {
    const env = gain(parent, 0.00001),
      o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f !== end) o.frequency.exponentialRampToValueAtTime(end, t + len * 0.72);
    env.gain.setValueAtTime(0.00001, t);
    env.gain.linearRampToValueAtTime(vol, t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + len);
    o.connect(env);
    o.start(t);
    o.stop(t + len + 0.01);
    return o;
  };
  const delay = c.createDelay();
  delay.delayTime.value = 0.284;
  delay.connect(gain(music, 0.19));
  const send = gain(music, 1);
  send.connect(delay);
  let bus,
    bed,
    loops = [],
    nextBeat,
    beat,
    chirp,
    bell,
    wind,
    water,
    foam,
    crowd,
    region;
  function stop() {
    if (!bus) return;
    const t = c.currentTime;
    for (const g of [bus, bed]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, 0.025);
    }
    for (const o of loops) o.stop(t + 0.15);
    loops = [];
    bus = bed = null;
  }
  function start(i) {
    stop();
    region = i;
    const now = c.currentTime;
    bus = gain(send, 0);
    bed = gain(ambient, 0);
    for (const g of [bus, bed]) g.gain.setTargetAtTime(1, now, 0.28);
    function layer(freq, q) {
      const o = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        v = gain(bed, 0);
      o.buffer = noise;
      o.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.value = freq;
      o.connect(filter);
      filter.connect(v);
      o.start(now, Math.random() * 2);
      loops.push(o);
      return v.gain;
    }
    wind = layer(176, 0.81);
    water = layer([640, 460, 1020, 730, 485, 1200][i], 0.68);
    foam = layer(3600, 1.36);
    crowd = i === 1 ? [layer(345, 4), layer(708, 6), layer(1210, 8)] : [];
    nextBeat = now + 0.1;
    beat = 0;
    chirp = now + 1.5;
    bell = now + 4.9;
  }
  function phrase(t) {
    const [tonic, bpm, scale, melody] = scores[region],
      span = 60 / bpm,
      j = beat % 16;
    // Four ringing strings, each with a slightly detuned sympathetic partial.
    const base = tonic * [0.75, 1, 1, 0.5][j % 4];
    for (const [n, level] of [
      [1, 0.032],
      [2, 0.014],
      [3.008, 0.006],
      [4.02, 0.004],
      [5, 0.0025],
    ])
      voice(bus, 'sine', base * n, t, span * (n > 3 ? 1.7 : 5.2), level, 0.038);
    if (j % 4 === 0 || j % 4 === 3) voice(bus, 'sine', 148, t, 0.36, 0.099, 0.005, j % 4 === 3 ? 89 : 72);
    if (j % 2 === 1 || region === 1) {
      const hit = t + span * (j % 2 ? 0.01 : 0.49);
      voice(bus, 'sine', tonic * 2.24, hit, 0.23, 0.047, 0.003, tonic * 1.84);
      voice(bus, 'triangle', tonic * 5, hit, 0.092, 0.011, 0.003);
    }
    const index = melody[j];
    if (index !== null && beat % 64 < 48) {
      const degree = beat % 32 >= 16 && j % 3 === 0 ? Math.min(6, index + 1) : index;
      const hz = tonic * 2 * 2 ** (scale[degree] / 12);
      const len = span * (melody[j + 1] == null ? 1.65 : 0.89);
      const env = gain(bus, 0.00001);
      const tone = c.createOscillator(),
        vib = c.createOscillator(),
        depth = gain(tone.detune, 6.8);
      vib.frequency.value = 5.1;
      vib.connect(depth);
      vib.start(t);
      vib.stop(t + len);
      tone.frequency.setValueAtTime(hz * 0.964, t);
      tone.frequency.exponentialRampToValueAtTime(hz, t + 0.075);
      tone.connect(env);
      env.gain.setValueAtTime(0.00001, t);
      env.gain.linearRampToValueAtTime(0.054, t + 0.1);
      env.gain.linearRampToValueAtTime(0.034, t + len * 0.65);
      env.gain.linearRampToValueAtTime(0, t + len);
      tone.start(t);
      tone.stop(t + len);
      voice(bus, 'sine', hz * 2, t, len, 0.009, 0.072);
      const breath = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        p = gain(bus, 0.00001);
      breath.buffer = noise;
      filter.type = 'bandpass';
      filter.frequency.value = hz * 2.15;
      filter.Q.value = 3;
      breath.connect(filter);
      filter.connect(p);
      p.gain.setValueAtTime(0.00001, t);
      p.gain.linearRampToValueAtTime(0.031, t + 0.059);
      p.gain.exponentialRampToValueAtTime(0.00001, t + len);
      breath.start(t, 1, len);
    }
    nextBeat = t + span;
    beat++;
  }
  let tick = 0;
  function update(speed, d, hour) {
    if (!bus) return;
    const t = c.currentTime;
    if (nextBeat < t - 0.2) nextBeat = t + 0.02;
    while (nextBeat < t + 0.18) phrase(Math.max(t, nextBeat));
    if (t < tick) return;
    tick = t + 0.1;
    const sea = region === 1 || region === 4;
    const falls = region === 2 || region === 5;
    const near = falls ? Math.exp(-Math.abs(((d + (region === 2 ? 45 : 125)) % 160) - 80) / 18) : 0;
    const swell = sea ? 0.56 + 0.42 * Math.sin(t * 0.79 + 0.63 * Math.sin(t * 0.43)) : 0;
    const set = (p, v) => p.setTargetAtTime(v, t, 0.14);
    set(wind, 0.042 + 0.008 * speed + 0.014 * Math.sin(0.72 * t));
    set(water, (falls ? 0.054 : region === 3 ? 0.019 : 0.036) + swell * 0.087 + near * 0.137);
    set(foam, 0.003 + swell * 0.024 + near * 0.041);
    crowd.forEach((p, i) =>
      set(p, (0.052 + 0.026 * Math.sin(2.37 * t + i * 7) + 0.015 * Math.sin(t * 9 + i)) * (i ? 1 : 2))
    );
    if (t > chirp) {
      const f = 1430 + Math.random() * 990;
      if (hour > 5 && hour < 20)
        for (let i = 0; i < 3; i++)
          voice(
            bed,
            'sine',
            f * (1 + i * 0.09),
            t + i * 0.139,
            0.148,
            0.014,
            0.036,
            f * (i === 1 ? 0.7 : 1.45)
          );
      else for (let i = 0; i < 5; i++) voice(bed, 'sine', 3870, t + i * 0.082, 0.056, 0.004, 0.009);
      if (crowd.length)
        for (let i = 0; i < 12; i++)
          voice(
            bed,
            'triangle',
            137 + Math.random() * 122,
            t + 0.21 * i,
            0.27,
            0.007,
            0.062,
            160 + Math.random() * 120
          );
      chirp = t + 3 + Math.random() * 6;
    }
    if (t > bell) {
      for (const [n, v] of [
        [1, 0.028],
        [2.03, 0.011],
        [2.69, 0.008],
        [4.09, 0.005],
        [5.61, 0.003],
      ])
        voice(bed, 'sine', n * scores[region][0] * 2, t, 6.3 / Math.sqrt(n), v);
      bell = t + 14 + Math.random() * 20;
    }
  }
  return { start, stop, update };
}
