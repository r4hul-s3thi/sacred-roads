import { tyre } from './coachwork.js';
import * as T from '../vendor/three.module.min.js';
import { V, tau, group, part, oval, rod, ring, pipe, loft, weld } from './model.js';

const R = 0.353,
  axle = 0.564;
const CRANK = [0, 0.316, 0.031];
export function pedalPoint(side, phase) {
  return V(
    0.127 * side,
    CRANK[1] + side * 0.164 * Math.cos(phase),
    CRANK[2] - side * 0.164 * Math.sin(phase)
  );
}
function wheel(parent, m) {
  const w = group(parent);
  const { steel, brass, rubber, dark } = m;
  tyre(w, m, R, 0.024);
  ring(w, rubber, 0, 0, 0, 0.329, 0.024, 80);
  ring(w, steel, 0, 0, 0, 0.305, 0.0108, 68);
  for (const s of [-1, 1]) {
    ring(w, m.strap, s * 0.017, 0, 0, 0.321, 0.0042, 66);
    ring(w, steel, s * 0.012, 0, 0, 0.31, 0.0024, 66);
    ring(w, brass, s * 0.039, 0, 0, 0.025, 0.005, 24);
    for (let i = 0; i < 16; i++) {
      const a = ((i + (s > 0 ? 0.5 : 0)) * tau) / 16,
        d = a + (i % 2 ? -0.52 : 0.52);
      rod(
        w,
        steel,
        [0.037 * s, 0.024 * Math.sin(d), 0.024 * Math.cos(d)],
        [0, 0.3 * Math.sin(a), 0.3 * Math.cos(a)],
        0.00112,
        0.00112,
        4
      );
    }
  }
  rod(w, steel, [-0.05, 0, 0], [0.05, 0, 0], 0.022);
  rod(w, dark, [0, 0.269, 0], [0, 0.301, 0], 0.004);
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48;
    rod(
      w,
      dark,
      [-0.015, 0.347 * Math.sin(a), 0.347 * Math.cos(a)],
      [0.015, 0.347 * Math.sin(a + 0.017), 0.347 * Math.cos(a + 0.017)],
      0.002,
      0.002,
      4
    );
  }
  return weld(w);
}
function fender(g, m, rear) {
  const span = rear ? 2.56 : 2.11,
    start = rear ? 0.55 : 0.78;
  for (const k of [-1, 0, 1]) {
    const f = ring(
      g,
      k ? m.brass : m.frame,
      k * 0.026,
      0,
      0,
      k ? 0.37 : 0.377,
      k ? 0.0027 : 0.012,
      52,
      span
    );
    f.rotation.order = 'XYZ';
    f.rotation.x = start;
    if (!k) f.scale.z = 2.35;
  }
  for (const s of [-1, 1]) {
    rod(g, m.steel, [s * 0.05, 0, 0], [0.027 * s, 0.098, 0.354], 0.0042);
    rod(g, m.steel, [s * 0.049, 0, 0], [0.028 * s, 0.298, 0.226], 0.0042);
  }
}
function pannier(g, m, s) {
  const { brown, strap, brass, steel } = m;
  const bag = group(g, 0.148 * s, 0.566, 0.594);
  bag.rotation.y = (-s * Math.PI) / 2;
  function leatherPart(y, h, w, d, material) {
    loft(
      bag,
      material,
      [
        [y - h, 0.002, 0.002],
        [y - h, w * 0.85, d * 0.81],
        [y - h * 0.81, w, d],
        [y + h * 0.82, w, d],
        [y + h, w * 0.88, d * 0.8],
        [y + h, 0.002, 0.002],
      ],
      24,
      (p, a, v) => {
        if (v > 0.1 && v < 0.9) {
          p.x *= 1 + 0.19 * Math.abs(Math.cos(a));
          p.z *= 1 + 0.22 * Math.abs(Math.sin(a));
        }
      }
    );
  }
  leatherPart(0, 0.153, 0.172, 0.074, brown);
  leatherPart(0.084, 0.089, 0.178, 0.081, strap);
  // Piped ends, riveted straps and two rows of hand stitching catch the light in chase view.
  for (const end of [-1, 1]) {
    const x = 0.171 * end;
    pipe(
      bag,
      brown,
      [
        [x, -0.119, 0.035],
        [x, 0.012, 0.042],
        [x, 0.14, 0.043],
        [x, 0.17, 0],
        [x, 0.14, -0.043],
        [x, 0.018, -0.042],
        [x, -0.119, -0.034],
      ],
      0.006,
      21,
      5
    );
    pipe(
      bag,
      strap,
      [
        [x, -0.135, 0],
        [x * 1.03, 0.062, 0],
        [x * 1.05, 0.12, 0],
        [x * 0.86, 0.174, 0],
      ],
      0.014,
      12,
      6
    );
    for (const h of [-0.093, 0.026, 0.119]) oval(bag, brass, x * 1.115, h, 0, 0.004, 0.006, 0.006, true);
  }
  for (const e of [-1, 1]) {
    const x = e * 0.092;
    pipe(
      bag,
      brown,
      [
        [x, 0.135, 0.074],
        [x, 0.179, 0],
        [x, 0.14, -0.076],
        [x, 0.05, -0.092],
        [x, -0.1, -0.086],
      ],
      0.015,
      17,
      6
    );
    for (const k of [-1, 1]) {
      rod(
        bag,
        brass,
        [x - 0.02, -0.021 + 0.023 * k, -0.104],
        [x + 0.02, -0.021 + 0.023 * k, -0.104],
        0.0037
      );
      rod(bag, brass, [x + 0.02 * k, 0.003, -0.104], [x + 0.02 * k, -0.044, -0.104], 0.003);
    }
    oval(bag, steel, x, 0.071, -0.103, 0.006, 0.006, 0.003, true);
    for (let j = 0; j < 7; j++)
      oval(bag, brass, x, -0.061 + j * 0.009, -0.101, 0.0017, 0.0017, 0.001, true);
  }
  for (let i = 0; i < 30; i++)
    oval(bag, brass, -0.148 + i * 0.0102, 0.025, -0.095, 0.0027, 0.0011, 0.001, true);
}
export function makeRoadster(parent, m) {
  const frame = group(parent),
    { steel, brass, dark, rubber, brown, strap } = m;
  const rear = group(frame, 0, R, axle),
    front = group(frame, 0, R, -axle);
  const fixed = group(frame),
    fork = group(front);
  const rw = wheel(rear, m),
    fw = wheel(front, m);
  const f = group(fixed, 0, R, axle);
  fender(f, m, true);
  fender(fork, m, false);
  for (const s of [-1, 1]) {
    const dropout = [s * 0.058, R, axle];
    rod(fixed, m.frame, [s * 0.026, 0.32, 0.028], dropout, 0.0125);
    rod(fixed, m.frame, [0.021 * s, 0.799, 0.158], dropout, 0.011);
    rod(fixed, steel, dropout, [0.081 * s, 0.78, 0.722], 0.006);
    rod(fixed, steel, dropout, [0.083 * s, 0.78, 0.419], 0.006);
    rod(fixed, m.frame, [0.088 * s, 0.776, 0.21], [0.088 * s, 0.776, 0.766], 0.008);
    pipe(
      fork,
      m.frame,
      [
        [0.055 * s, 0, 0],
        [0.054 * s, 0.051, 0.045],
        [0.044 * s, 0.228, 0.115],
        [0.021 * s, 0.29, 0.139],
      ],
      0.0155
    );
    rod(fork, steel, [s * 0.045, 0, 0], [s * 0.072, 0, 0], 0.013);
    rod(fixed, steel, dropout, [s * 0.077, R, axle], 0.016);
    pannier(fixed, m, s);
  }
  for (let i = 0; i < 8; i++)
    rod(fixed, steel, [-0.087, 0.781, 0.282 + i * 0.066], [0.087, 0.781, 0.282 + i * 0.066], 0.004);
  const seat = [0, 0.827, 0.164],
    head = [0, 0.846, -0.36];
  rod(fixed, m.frame, CRANK, seat, 0.022);
  rod(fixed, m.frame, CRANK, [0, 0.667, -0.418], 0.024);
  rod(fixed, m.frame, seat, head, 0.018);
  rod(fixed, brass, [0.017, 0.827, 0.162], [0.017, 0.846, -0.36], 0.0022);
  for (const z of [-0.3, 0.063, 0.095])
    rod(fixed, brass, [0, 0.834 - 0.036 * z, z], [0, 0.834 - 0.036 * z, z + 0.009], 0.019);
  rod(fixed, m.frame, [0, 0.641, -0.43], head, 0.031);
  rod(fixed, steel, [0, 0.818, 0.162], [0, 0.969, 0.191], 0.015);
  rod(fixed, brass, [0, 0.814, 0.159], [0, 0.842, 0.165], 0.025);
  rod(fixed, dark, [-0.108, 0.316, 0.031], [0.108, 0.316, 0.031], 0.029);
  for (const x of [-0.052, 0.052]) {
    for (let i = 0; i < 6; i++) {
      const r = ring(fixed, steel, x, 0.912 + i * 0.008, 0.248, 0.017, 0.0027, 14);
      r.rotation.set(1.57, 0, 0);
    }
    rod(fixed, dark, [x, 0.913, 0.248], [x, 0.95, 0.102], 0.006);
  }
  oval(fixed, brown, 0, 0.968, 0.209, 0.103, 0.037, 0.118);
  oval(fixed, brown, 0, 0.972, 0.105, 0.052, 0.026, 0.124);
  for (let i = -3; i <= 3; i++)
    oval(fixed, brass, i * 0.024, 0.961, 0.313 - 0.004 * i * i, 0.004, 0.004, 0.006, true);
  // Brass-edged blanket roll and leather lashings on the carrier.
  const canvas = m.cloth(0xac8c67);
  rod(fixed, canvas, [-0.185, 0.862, 0.591], [0.185, 0.862, 0.591], 0.076, 0.076, 26);
  for (const s of [-1, 1]) {
    for (let j = 1; j < 6; j++) ring(fixed, brown, s * 0.186, 0.862, 0.591, j * 0.013, 0.0016, 22);
    for (let j = 0; j < 3; j++)
      ring(fixed, canvas, s * (0.16 + j * 0.009), 0.862, 0.591, 0.076, 0.0023, 26);
    rod(fixed, strap, [s * 0.11, 0.862, 0.591], [s * 0.135, 0.862, 0.591], 0.079, 0.079, 26);
    for (const y of [0.849, 0.875])
      rod(fixed, brass, [s * 0.105, y, 0.672], [s * 0.14, y, 0.672], 0.0028);
    for (const x of [0.105, 0.14])
      rod(fixed, brass, [s * x, 0.849, 0.672], [s * x, 0.875, 0.672], 0.0028);
  }
  const red = m.paint(0xa00f09, 0.2, 0.18);
  red.emissive.set(0xe4230b);
  red.emissiveIntensity = 0.44;
  oval(fixed, steel, 0, 0.537, 0.904, 0.036, 0.046, 0.023);
  oval(fixed, red, 0, 0.54, 0.923, 0.03, 0.04, 0.018);
  rod(fixed, dark, [0, 0.479, 0.919], [0, 0.429, 0.926], 0.02);
  // Drive sprockets and two chain runs. Links advance at the crank's pitch speed.
  const drive = group(frame, ...CRANK);
  ring(drive, steel, 0.083, 0, 0, 0.096, 0.006, 44);
  ring(drive, dark, 0.083, 0, 0, 0.087, 0.005, 44);
  ring(fixed, dark, 0.083, R, axle, 0.045, 0.005, 30);
  for (const [wheel, n, r, y, z] of [
    [drive, 44, 0.098, 0, 0],
    [fixed, 20, 0.046, R, axle],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      rod(
        wheel,
        steel,
        [0.083, y + (r - 0.007) * Math.sin(a), z + (r - 0.007) * Math.cos(a)],
        [0.083, y + (r + 0.004) * Math.sin(a), z + (r + 0.004) * Math.cos(a)],
        0.0032,
        0.002,
        5
      );
    }
  }
  const chain = group(frame);
  for (const s of [-1, 1]) {
    const a = [0.083, 0.316 + s * 0.095, 0.032],
      b = [0.083, R + s * 0.045, axle];
    rod(fixed, dark, a, b, 0.005);
    for (let i = 0; i < 39; i++) {
      const t = i / 39;
      oval(
        chain,
        steel,
        0.088,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
        0.0025,
        0.004,
        0.005,
        true
      );
    }
  }
  for (let i = 0; i < 5; i++)
    rod(
      drive,
      steel,
      [0.083, 0, 0],
      [0.083, 0.09 * Math.sin((tau * i) / 5), 0.09 * Math.cos((tau * i) / 5)],
      0.007
    );
  const pedals = [];
  for (const s of [-1, 1]) {
    rod(drive, steel, [s * 0.095, 0, 0], [s * 0.095, 0.164 * s, 0], 0.01);
    const pedal = group(frame);
    rod(pedal, dark, [-0.049, 0, 0], [0.049, 0, 0], 0.016);
    for (const k of [-1, 1]) rod(pedal, rubber, [-0.043, 0, k * 0.033], [0.043, 0, k * 0.033], 0.012);
    pedals.push(weld(pedal));
  }
  rod(fork, steel, [0, 0.475, 0.194], [0, 0.732, 0.267], 0.016);
  for (const s of [-1, 1]) {
    pipe(
      fork,
      steel,
      [
        [0, 0.709, 0.257],
        [0.109 * s, 0.719, 0.197],
        [0.188 * s, 0.738, 0.182],
        [0.245 * s, 0.746, 0.252],
        [0.267 * s, 0.733, 0.308],
      ],
      0.011
    );
    rod(fork, strap, [0.247 * s, 0.741, 0.247], [0.269 * s, 0.728, 0.333], 0.018);
    rod(fork, brass, [0.27 * s, 0.728, 0.33], [0.27 * s, 0.728, 0.338], 0.019);
    pipe(
      fork,
      steel,
      [
        [0.241 * s, 0.73, 0.238],
        [0.277 * s, 0.705, 0.23],
        [0.296 * s, 0.703, 0.301],
      ],
      0.005
    );
    pipe(
      fork,
      dark,
      [
        [0.25 * s, 0.721, 0.233],
        [0.19 * s, 0.628, 0.059],
        [0.063 * s, 0.55, 0.105],
        [0.017 * s, 0.321, 0.172],
      ],
      0.0032
    );
  }
  oval(fork, brass, 0.207, 0.771, 0.211, 0.033, 0.024, 0.033);
  oval(fork, dark, 0.207, 0.795, 0.211, 0.005, 0.004, 0.005, true);
  rod(fork, steel, [0, 0.395, 0.146], [0, 0.452, 0.061], 0.012);
  oval(fork, dark, 0, 0.458, 0.072, 0.061, 0.063, 0.076);
  rod(fork, brass, [0, 0.46, 0.008], [0, 0.46, -0.01], 0.061, 0.061, 24);
  const lens = m.paint(0xffdfa3, 0.14, 0.25);
  lens.emissive.set(0xffb047);
  lens.emissiveIntensity = 0.5;
  oval(fork, lens, 0, 0.46, -0.008, 0.052, 0.052, 0.017);
  weld(fixed);
  weld(drive);
  weld(fork);
  weld(chain);
  return (distance, phase, steer, brake, compression = 0) => {
    rw.position.y = fw.position.y = compression;
    rw.rotation.x = fw.rotation.x = -distance / R;
    front.rotation.y = -steer;
    drive.rotation.x = -phase;
    chain.position.z = (phase * 0.096) % (axle / 39);
    red.emissiveIntensity = brake ? 2.4 : 0.37;
    pedals.forEach((g, i) => g.position.copy(pedalPoint(i ? 1 : -1, phase)));
  };
}
