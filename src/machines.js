import { bedroll } from './travel-gear.js';
import { bench, lens, cabin, scooter, tyre } from './coachwork.js';
import * as T from '../vendor/three.module.min.js';
import { V, tau, group, part, oval, rod, pipe, loft, ring, weld, finishes } from './model.js';
import { makeRoadster, pedalPoint } from './vehicles.js';
import { colorFor } from './fleet.js';
const sides = [-1, 1],
  boxGeo = new T.BoxGeometry();
function box(g, m, x, y, z, w, h, d, tilt = 0) {
  const o = part(g, boxGeo, m, x, y, z);
  o.scale.set(w, h, d);
  o.rotation.x = tilt;
  return o;
}
// Form a beveled body panel from a profile drawn in the side elevation.
function panel(g, m, x, depth, p, bevel = 0.009) {
  const s = new T.Shape(p.map(([z, y]) => new T.Vector2(-z, y)));
  const geo = new T.ExtrudeGeometry(s, {
    depth,
    bevelSegments: 3,
    bevelThickness: bevel,
    bevelSize: bevel,
    curveSegments: 5,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.rotateY(Math.PI / 2);
  return part(g, geo, m, x);
}
function axle(g, m, x, y, z, r, width) {
  return rod(g, m, [x - width / 2, y, z], [x + width / 2, y, z], r, r, 30);
}
function badge(g, mat, x, y, z, r) {
  const o = ring(g, mat, x, y, z, r, 0.003, 28);
  return o;
}
function rolling(parent, m, v, r, w, front) {
  const g = group(parent),
    { steel, rubber, dark, brass, frame } = m;
  tyre(g, m, r, w);
  const spoke = v.pedal || v.id === 'retro' || v.id === 'cruiser';
  const radius = r - w,
    inner = radius - w * 0.85;
  ring(g, rubber, 0, 0, 0, radius, w, 64);
  if (!v.pedal) {
    for (const s of sides) {
      for (const f of [0.31, 0.73, 0.945]) {
        ring(g, rubber, s * f * w, 0, 0, radius + Math.sqrt(1 - f * f) * w, 0.00186, 54);
      }
      for (let j = 0; j < 36; j++) {
        const a = (j * tau) / 36;
        const groove = box(
          g,
          rubber,
          s * w * 0.48,
          (r - 0.008) * Math.cos(a),
          (r - 0.008) * Math.sin(a),
          w * 0.54,
          0.0026,
          0.005,
          a
        );
        groove.rotateZ(-s * 0.477);
        groove.rotateY(s * 0.48);
      }
    }
  }
  ring(g, dark, 0, 0, 0, inner, w * 0.382, 56);
  axle(g, steel, 0, 0, 0, v.pedal ? 0.029 : 0.064, w * 2.3);
  if (v.id === 'mtb' || v.id === 'bmx') {
    for (let j = 0; j < 54; j++) {
      const a = (tau * j) / 54;
      box(g, rubber, 0, r * Math.cos(a), r * Math.sin(a), w * 1.5, 0.012, 0.027, a).rotateY(
        j % 2 ? 0.26 : -0.26
      );
    }
  }
  for (const s of sides) {
    ring(g, steel, s * w * 0.48, 0, 0, inner, 0.009, 48);
    ring(
      g,
      v.id === 'sport' || v.id === 'bmx' ? frame : brass,
      s * w * 0.71,
      0,
      0,
      inner + 0.009,
      0.0036,
      50
    );
    const count = spoke ? 16 : 6;
    for (let i = 0; i < count; i++) {
      const a = (tau * (i + (s === 1 ? 0.5 : 0))) / count,
        b = a + (spoke ? s * 0.44 : 0.27);
      rod(
        g,
        spoke ? steel : dark,
        [s * w * 0.71, 0.036 * Math.sin(a), 0.036 * Math.cos(a)],
        [s * w * 0.22, inner * Math.sin(b), inner * Math.cos(b)],
        spoke ? 0.0017 : 0.019,
        spoke ? 0.0017 : 0.013,
        6
      );
    }
    if (!v.pedal || v.id === 'mtb') {
      const rad = inner * (v.id === 'sport' ? 0.756 : 0.61);
      axle(g, steel, s * w * 0.83, 0, 0, rad, 0.009);
      axle(g, dark, s * (w * 0.94 + 0.006), 0, 0, rad * 0.58, 0.014);
      badge(g, brass, s * w, 0, 0, rad * 0.48);
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16;
        axle(
          g,
          dark,
          s * (w * 0.83 + 0.006),
          rad * (i % 2 ? 0.86 : 0.725) * Math.cos(a),
          rad * (i % 2 ? 0.86 : 0.725) * Math.sin(a),
          0.006,
          0.002
        );
      }
      if (front) box(parent, brass, s * w * 0.88, r * 0.08, rad * 0.86, 0.036, rad * 0.93, 0.047, -0.21);
    }
  }
  return weld(g);
}
function spring(g, m, a, b, r) {
  rod(g, m.steel, a, b, r * 0.58);
  const path = [];
  for (let i = 0; i <= 69; i++) {
    const t = i / 69;
    path.push([
      a[0] + r * Math.sin(t * 61),
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t + r * Math.cos(t * 61),
    ]);
  }
  pipe(g, m.dark, path, 0.006, 86, 5);
}
function bicycle(g, m, v, zRear) {
  const { frame, steel, brass, dark, rubber, brown } = m,
    seat = 0.888 + v.drop;
  const a = [0, 0.316, 0.031],
    b = [0, seat - 0.111, 0.157],
    h = [0, v.id === 'bmx' ? 0.575 : 0.706, -v.axle + 0.119];
  rod(g, frame, a, b, 0.023);
  rod(g, frame, a, h, v.id === 'assist' ? 0.049 : 0.029);
  rod(g, frame, b, [0, h[1] - 0.035, h[2]], 0.021);
  rod(g, steel, b, [0, seat, 0.173], 0.017);
  oval(g, v.id === 'assist' ? brown : dark, 0, seat, 0.159, 0.102, 0.042, 0.165);
  for (const s of sides) {
    rod(g, frame, [s * 0.03, 0.316, 0.031], [s * 0.056, 0.337, zRear], 0.016);
    rod(g, frame, b, [s * 0.056, 0.337, zRear], 0.015);
  }
  if (v.id === 'assist') {
    rod(g, dark, [0, 0.363, -0.018], [0, 0.63, -0.34], 0.058);
    box(g, m.cold, 0.057, 0.484, -0.157, 0.009, 0.02, 0.078, -0.63);
    axle(g, dark, 0, 0.316, 0.031, 0.093, 0.18);
  }
  if (v.id === 'mtb') spring(g, m, [0, 0.39, 0.094], [0, 0.601, 0.252], 0.035);
  axle(g, steel, 0, 0.316, 0.031, 0.024, 0.207);
  ring(g, steel, 0.088, 0.316, 0.031, 0.093, 0.008, 44);
  for (let j = 0; j < 6; j++) {
    const t = (tau * j) / 6;
    rod(
      g,
      steel,
      [0.088, 0.316, 0.031],
      [0.088, 0.316 + 0.091 * Math.cos(t), 0.031 + 0.091 * Math.sin(t)],
      0.006
    );
  }
  for (const s of sides)
    rod(g, dark, [0.088, 0.316 + s * 0.095, 0.031], [0.088, 0.337 + s * 0.048, zRear], 0.005);
  ring(g, steel, 0.088, 0.337, zRear, 0.048, 0.006);
}
function engine(g, m, v) {
  const { steel, dark, brass, rubber, frame } = m;
  for (const s of sides) {
    const x = s * 0.152;
    axle(g, dark, x, 0.399, 0.066, 0.126, 0.064);
    axle(g, steel, s * 0.188, 0.399, 0.066, 0.092, 0.014);
    axle(g, dark, s * 0.196, 0.399, 0.066, 0.074, 0.011);
    badge(g, brass, s * 0.203, 0.399, 0.066, 0.057);
    for (let j = 0; j < 8; j++)
      axle(
        g,
        steel,
        s * 0.205,
        0.399 + 0.083 * Math.cos((j * tau) / 8),
        0.066 + 0.083 * Math.sin((j * tau) / 8),
        0.007,
        0.006
      );
    pipe(
      g,
      dark,
      [
        [x, 0.81, -0.39],
        [x, 0.4, -0.242],
        [x, 0.251, -0.061],
        [x, 0.28, 0.176],
        [x, 0.707, 0.44],
      ],
      0.023
    );
    rod(g, steel, [s * 0.112, 0.338, 0.182], [s * 0.118, 0.335, v.axle], 0.046);
    spring(g, m, [s * 0.146, 0.349, v.axle - 0.04], [s * 0.146, 0.694, 0.414], 0.03);
  }
  for (const sign of v.id === 'cruiser' ? [-1, 1] : [-1]) {
    const cyl = group(g, 0, 0.435, -0.027);
    cyl.rotation.x = sign * (v.id === 'cruiser' ? 0.64 : 0.426);
    for (let i = 0; i < 12; i++)
      box(
        cyl,
        i % 2 ? dark : steel,
        0,
        i * 0.017,
        0,
        i % 2 ? 0.286 : 0.304,
        0.015,
        i % 2 ? 0.164 : 0.176
      );
    box(cyl, dark, 0, 0.222, 0, 0.295, 0.066, 0.171);
  }
  pipe(
    g,
    steel,
    [
      [0.092, 0.591, -0.229],
      [0.113, 0.54, -0.314],
      [0.154, 0.212, -0.25],
      [0.208, 0.201, 0.155],
      [0.22, 0.286, 0.445],
    ],
    0.032
  );
  for (const [i, color] of [0x4c5367, 0x8e674d, 0xb88a57, 0xd8b88b].entries()) {
    const a = i * 0.023;
    rod(
      g,
      m.paint(color, 0.29, 0.76),
      [0.112 + a * 0.15, 0.543 - a, -0.313 - a * 0.46],
      [0.115 + a * 0.15, 0.519 - a, -0.324 - a * 0.46],
      0.034
    );
  }
  const end = v.id === 'sport' ? 0.75 : v.axle + 0.172;
  rod(
    g,
    v.id === 'commuter' ? dark : v.id === 'sport' ? m.paint(0x514945, 0.29, 0.78) : steel,
    [0.228, 0.239, 0.246],
    [0.228, 0.361, end],
    0.053,
    0.071,
    22
  );
  rod(g, dark, [0.228, 0.361, end], [0.228, 0.365, end + 0.016], 0.057, 0.057, 22);
  rod(g, rubber, [0.228, 0.365, end + 0.016], [0.228, 0.369, end + 0.023], 0.04);
  for (let i = 0; i < 3; i++)
    rod(
      g,
      dark,
      [0.226, 0.284 + i * 0.027, 0.42 + i * 0.095],
      [0.226, 0.29 + i * 0.027, 0.444 + i * 0.095],
      0.069
    );
  for (const sign of sides) {
    const x = 0.162 * sign;
    pipe(
      g,
      frame,
      [
        [x, 0.669, 0.04],
        [x, 0.746, 0.398],
        [x, 0.688, 0.299],
        [x, 0.415, 0.231],
        [x, 0.688, 0.057],
      ],
      0.021
    );
  }
}
// Convex fairing over the frame. Each station runs from the leading edge to
// the knee cutout. The livery follows the same compound curve as the clearcoat.
function fairing(g, m, side) {
  const stations = [
    [0.328, -0.363, -0.206, 0.19, 0.038],
    [0.51, -0.397, -0.128, 0.213, 0.052],
    [0.635, -0.438, -0.072, 0.228, 0.058],
    [0.702, -0.591, 0.006, 0.23, 0.047],
    [0.786, -0.765, -0.021, 0.213, 0.066],
    [0.87, -0.838, -0.158, 0.186, 0.079],
    [0.929, -0.784, -0.263, 0.162, 0.072],
    [0.974, -0.597, -0.376, 0.138, 0.049],
    [0.99, -0.508, -0.464, 0.133, 0.018],
  ];
  const curve = stations.map((row) => new T.Vector3(row[0], row[1], row[2]));
  const path = new T.CatmullRomCurve3(curve);
  function point(v, u, lift) {
    const p = path.getPoint(v),
      n = Math.min(stations.length - 2, Math.floor(v * 8)),
      k = v * 8 - n;
    const interp = (j) => stations[n][j] * (1 - k) + stations[n + 1][j] * k;
    const bow = Math.sin(Math.PI * u);
    return [side * (interp(3) + lift + interp(4) * bow), p.x + bow * 0.019, p.y + u * (p.z - p.y)];
  }
  function skin(mat, start, stop, bounds, lift) {
    const pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        v = start + (stop - start) * t,
        [left, right] = bounds(t);
      for (let i = 0; i <= 14; i++) {
        const f = i / 14,
          u = left + f * (right - left),
          a = j * 15 + i;
        pos.push(...point(v, u, lift));
        uv.push(u, v);
        if (j && i) idx.push(a - 16, a - 1, a, a - 16, a, a - 15);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(side === 1 ? idx : idx.reverse());
    geo.computeVertexNormals();
    part(g, geo, mat);
  }
  skin(m.frame, 0, 1, () => [0, 1], 0);
  skin(
    m.rubber,
    0.409,
    0.837,
    (t) => [0.22 + 0.48 * t, 0.22 + 0.48 * t + 0.21 * Math.sin(Math.PI * t)],
    0.002
  );
  skin(
    m.ivory,
    0.32,
    0.62,
    (t) => [0.86 - 0.77 * t, 0.86 - 0.77 * t + 0.147 * Math.sin(Math.PI * t)],
    0.003
  );
  skin(m.brass, 0.28, 0.56, (t) => [0.924 - 0.737 * t, 0.936 - 0.737 * t], 0.004);
  for (const u of [0, 1])
    pipe(
      g,
      m.frame,
      Array.from({ length: 18 }, (_, i) => point(i / 17, u, 0)),
      0.009
    );
  for (let i = 0; i < 3; i++) {
    const v = 0.503 + i * 0.049;
    pipe(
      g,
      m.steel,
      [
        point(v, 0.39 + i * 0.051, 0.006),
        point(v, 0.47 + i * 0.051, 0.008),
        point(v - 0.012, 0.54 + i * 0.051, 0.008),
      ],
      0.0035,
      8
    );
  }
  for (const [u, v] of [
    [0.076, 0.53],
    [0.942, 0.421],
    [0.79, 0.72],
    [0.51, 0.26],
  ]) {
    oval(g, m.steel, ...point(v, u, 0.004), 0.006, 0.007, 0.007, true);
  }
}

function bodywork(g, m, v) {
  const { steel, dark, brass, frame, rubber, cold } = m;
  const sport = v.id === 'sport',
    cruiser = v.id === 'cruiser',
    y = 0.89 + v.drop;
  if (sport) {
    bench(g, m, y, 0.155, 0.148, 0.174, dark, 0.022);
    // Raised transition between the rider and pillion pads.
    panel(
      g,
      dark,
      0,
      0.24,
      [
        [0.214, y - 0.045],
        [0.305, y + 0.022],
        [0.369, y + 0.105],
        [0.584, y + 0.107],
        [0.622, y + 0.034],
        [0.271, y - 0.092],
      ],
      0.019
    );
    bench(g, m, y + 0.132, 0.504, 0.12, 0.17, dark, 0.04);
    for (const side of sides) {
      pipe(
        g,
        dark,
        [
          [side * 0.141, 0.751, 0.288],
          [side * 0.146, 0.86, 0.362],
          [side * 0.129, 0.903, 0.617],
        ],
        0.035
      );
      pipe(
        g,
        steel,
        [
          [side * 0.16, 0.371, 0.073],
          [side * 0.177, 0.396, 0.271],
          [side * 0.162, 0.619, 0.192],
          [side * 0.16, 0.371, 0.073],
        ],
        0.014
      );
      rod(g, dark, [side * 0.193, 0.342, 0.354], [side * 0.196, 0.334, 0.688], 0.037, 0.019);
    }
  } else bench(g, m, y, 0.333, 0.168, 0.375, v.id === 'commuter' ? m.dark : m.brown, 0.049);
  engine(g, m, v);
  loft(g, dark, [
    [0.258, 0.114, 0.145, 0.017],
    [0.355, 0.159, 0.212, 0.003],
    [0.526, 0.159, 0.169, -0.026],
    [y - 0.06, 0.127, 0.204, -0.049],
  ]);
  loft(g, frame, [
    [0.397, 0.115, 0.103, 0.171],
    [0.544, 0.144, 0.137, 0.178],
    [y - 0.103, 0.152, 0.234, 0.204],
    [y - 0.057, 0.133, 0.252, 0.207],
  ]);
  for (const side of sides) {
    const x = side * 0.16;
    for (let n = 0; n < 5; n++)
      pipe(
        g,
        steel,
        [
          [x, 0.545 + n * 0.017, -0.245],
          [x, 0.55 + n * 0.017, -0.185],
          [x, 0.581 + n * 0.017, -0.09],
        ],
        0.005
      );
    pipe(
      g,
      rubber,
      [
        [x, 0.481, -0.009],
        [side * 0.183, 0.652, 0.005],
        [side * 0.143, 0.694, -0.071],
        [x, 0.638, -0.13],
      ],
      0.012
    );
    axle(g, dark, x, 0.513, 0.171, 0.077, 0.038);
    axle(g, steel, x * 1.12, 0.513, 0.171, 0.05, 0.013);
    ring(g, brass, x * 1.16, 0.513, 0.171, 0.039, 0.003);
    for (let n = 0; n < 4; n++)
      rod(g, steel, [x, 0.518 + n * 0.023, 0.246], [x, 0.522 + n * 0.023, 0.305], 0.005);
  }
  if (!sport) {
    for (const side of sides) {
      const x = side * 0.175;
      for (let k = 0; k < 3; k++) {
        const q = group(g, x, 0.479 + k * 0.047, -0.133 - k * 0.018);
        q.rotation.x = -0.36;
        for (let a = 0; a < 4; a++) oval(q, a === 3 ? dark : steel, 0, a * 0.01, 0, 0.017, 0.006, 0.093);
      }
      pipe(
        g,
        steel,
        [
          [x, 0.38, -0.138],
          [x, 0.505, -0.04],
          [x, 0.616, -0.071],
        ],
        0.009
      );
      for (let n = 0; n < 5; n++)
        rod(g, dark, [x, 0.57 + n * 0.017, 0.102], [x, 0.58 + n * 0.017, 0.197], 0.005);
      pipe(
        g,
        steel,
        [
          [x, 0.336, 0.16],
          [x, 0.309, 0.236],
          [x, 0.335, 0.329],
          [x, 0.397, 0.39],
        ],
        0.017
      );
      rod(g, dark, [x, 0.372, 0.294], [x, 0.585, 0.231], 0.024);
      rod(g, steel, [x, 0.503, 0.043], [x, 0.634, 0.06], 0.013);
      axle(g, steel, x, 0.382, -0.101, 0.057, 0.025);
      axle(g, dark, x * 1.09, 0.382, -0.101, 0.045, 0.012);
    }
  }
  const tank = group(g, 0, y + 0.026, -0.188);
  tank.rotation.x = sport ? -0.22 : -0.104;
  if (sport) {
    tank.scale.set(1.061, 1.074, 1.19);
    tank.position.y += 0.023;
  }
  loft(
    tank,
    frame,
    [
      [-0.178, 0.038, 0.122],
      [-0.172, 0.091, 0.17],
      [-0.151, 0.142, 0.209],
      [-0.108, 0.178, 0.229],
      [-0.021, 0.202, 0.255],
      [0.061, 0.193, 0.238],
      [0.102, 0.177, 0.206],
      [0.137, 0.148, 0.159],
      [0.155, 0.08, 0.103],
      [0.16, 0, 0],
    ],
    36
  );
  rod(tank, steel, [0, 0.146, 0], [0, 0.167, 0], 0.053, 0.053, 24);
  for (const s of sides) {
    oval(tank, brass, s * 0.193, 0.007, -0.016, 0.01, 0.038, 0.074);
    oval(tank, dark, s * 0.2, 0.008, -0.016, 0.008, 0.029, 0.059);
    for (let n = 0; n < 3; n++)
      rod(
        tank,
        brass,
        [s * 0.21, -0.01, -0.046 + 0.022 * n],
        [s * 0.21, 0.024, -0.021 + n * 0.022],
        0.004
      );
    panel(g, frame, s * 0.133, 0.043, [
      [0.139, y - 0.066],
      [0.492, y - 0.018],
      [0.342, y - 0.231],
      [0.202, y - 0.197],
    ]);
    pipe(
      g,
      steel,
      [
        [s * 0.18, y - 0.018, 0.469],
        [s * 0.189, y + 0.097, 0.593],
        [s * 0.178, y + 0.104, 0.739],
        [0, y + 0.104, 0.762],
      ],
      0.012
    );
  }
  if (sport) {
    panel(
      g,
      frame,
      0,
      0.298,
      [
        [0.124, 0.719],
        [0.378, 0.814],
        [0.702, 0.967],
        [0.806, 0.931],
        [0.677, 0.793],
        [0.398, 0.681],
      ],
      0.021
    );
    for (const s of sides) {
      panel(
        g,
        frame,
        s * 0.185,
        0.075,
        [
          [-0.831, 0.904],
          [-0.464, 0.995],
          [-0.23, 0.826],
          [0.009, 0.699],
          [-0.137, 0.393],
          [-0.225, 0.23],
          [-0.356, 0.255],
          [-0.429, 0.633],
          [-0.757, 0.781],
        ],
        0.019
      );
      fairing(g, m, s);
      panel(
        g,
        dark,
        s * 0.173,
        0.051,
        [
          [-0.349, 0.236],
          [-0.211, 0.421],
          [0.21, 0.189],
          [-0.26, 0.166],
        ],
        0.009
      );
      // The radiator outlet follows the taper of the lower fairing.
      panel(
        g,
        m.rubber,
        s * 0.247,
        0.008,
        [
          [-0.398, 0.616],
          [-0.254, 0.569],
          [-0.245, 0.417],
          [-0.291, 0.328],
          [-0.355, 0.361],
        ],
        0.004
      );
      for (let j = 0; j < 6; j++) {
        const y = 0.553 - j * 0.032,
          dz = 0.396 - j * 0.007;
        pipe(
          g,
          dark,
          [
            [s * 0.254, y, -dz],
            [s * 0.27, y - 0.012, -0.331],
            [s * 0.256, y - 0.024, -0.261],
          ],
          0.008,
          7,
          4
        );
      }
      pipe(
        g,
        frame,
        [
          [s * 0.236, 0.63, -0.412],
          [s * 0.254, 0.602, -0.348],
          [s * 0.255, 0.567, -0.251],
        ],
        0.012
      );
      const l = oval(g, cold, s * 0.132, 0.856, -0.786, 0.112, 0.032, 0.048);
      l.rotation.z = -s * 0.261;
      l.rotation.y = s * -0.52;
      pipe(
        g,
        dark,
        [
          [s * 0.195, 0.944, -0.651],
          [s * 0.33, 1.06, -0.593],
          [s * 0.366, 1.08, -0.592],
        ],
        0.015
      );
      oval(g, dark, s * 0.375, 1.08, -0.591, 0.072, 0.043, 0.034);
    }
    // A swept smoked screen and curved nose bridge the left and right cowlings.
    loft(
      g,
      m.screen,
      [
        [0.884, 0.175, 0.067, -0.763],
        [0.948, 0.192, 0.084, -0.692],
        [1.01, 0.177, 0.08, -0.611],
        [1.081, 0.147, 0.065, -0.516],
        [1.132, 0.131, 0.039, -0.441],
      ],
      32
    );
    for (const s of sides) {
      pipe(
        g,
        dark,
        [
          [s * 0.173, 0.9, -0.763],
          [s * 0.19, 0.948, -0.694],
          [s * 0.176, 1.01, -0.611],
          [s * 0.147, 1.08, -0.516],
          [s * 0.131, 1.132, -0.441],
        ],
        0.008
      );
      pipe(
        g,
        frame,
        [
          [0, 0.833, -0.887],
          [s * 0.119, 0.846, -0.861],
          [s * 0.214, 0.89, -0.821],
          [s * 0.206, 0.939, -0.68],
          [s * 0.191, 0.969, -0.482],
        ],
        0.037
      );
      pipe(
        g,
        cold,
        [
          [s * 0.053, 0.864, -0.887],
          [s * 0.119, 0.898, -0.87],
          [s * 0.187, 0.916, -0.863],
          [s * 0.219, 0.943, -0.818],
        ],
        0.012
      );
      pipe(
        g,
        steel,
        [
          [s * 0.052, 0.846, -0.883],
          [s * 0.142, 0.867, -0.873],
          [s * 0.213, 0.904, -0.851],
        ],
        0.005
      );
      pipe(
        g,
        frame,
        [
          [s * 0.235, 0.92, -0.786],
          [s * 0.243, 0.954, -0.61],
          [s * 0.239, 0.972, -0.484],
          [s * 0.236, 0.917, -0.382],
        ],
        0.012
      );
      pipe(
        g,
        brass,
        [
          [s * 0.159, 0.888, 0.484],
          [s * 0.161, 0.951, 0.69],
          [s * 0.158, 0.926, 0.778],
        ],
        0.004
      );
      panel(
        g,
        m.ivory,
        s * 0.16,
        0.006,
        [
          [0.506, 0.871],
          [0.7, 0.938],
          [0.652, 0.888],
          [0.606, 0.889],
        ],
        0.001
      );
    }
    panel(
      g,
      frame,
      0,
      0.211,
      [
        [-0.858, 0.898],
        [-0.813, 0.943],
        [-0.631, 0.989],
        [-0.743, 0.791],
      ],
      0.018
    );
  } else if (cruiser) {
    const bag = m.brown;
    for (const s of sides) {
      panel(
        g,
        bag,
        s * 0.217,
        0.16,
        [
          [0.353, 0.617],
          [0.764, 0.643],
          [0.831, 0.382],
          [0.479, 0.341],
        ],
        0.027
      );
      for (const z of [0.491, 0.71]) {
        box(g, m.strap, s * 0.318, 0.511, z, 0.024, 0.281, 0.039, 0.134);
        box(g, brass, s * 0.333, 0.47, z, 0.011, 0.044, 0.055);
      }
      rod(g, steel, [s * 0.153, 0.522, 0.73], [s * 0.153, 0.997, 0.72], 0.013);
    }
    oval(g, m.brown, 0, 0.936, 0.73, 0.162, 0.105, 0.052);
  } else if (v.id === 'commuter') {
    for (const s of sides)
      panel(
        g,
        frame,
        s * 0.175,
        0.025,
        [
          [-0.445, 0.734],
          [-0.341, 0.848],
          [-0.151, 0.742],
          [-0.291, 0.547],
        ],
        0.014
      );
  }
}
function carriage(g, m, v) {
  const { frame, steel, dark, brass, brown } = m;
  const roof = frame,
    trim = brass,
    w = 0.473,
    h = 1.91,
    z = 0.551,
    seat = brown;
  box(g, frame, 0, 0.402, 0.773, w * 2, 0.26, 0.94);
  {
    box(g, brown, 0, 0.288, 0.716, w * 1.88, 0.066, 1.05);
    for (const s of sides) {
      rod(g, frame, [s * 0.37, 0.326, 0.409], [s * 0.066, 0.318, 0.041], 0.022);
      rod(g, brass, [s * 0.427, 0.324, 0.187], [s * 0.426, 0.34, 1.191], 0.012);
      rod(g, steel, [s * 0.064, 0.322, 0.036], [s * 0.507, 0.341, 0.874], 0.019);
    }
  }
  box(g, frame, 0, 0.656, 1.199, w * 2, 0.486, 0.115);
  for (const h of [0.31, 0.35, 0.806, 0.889]) rod(g, trim, [-w, h, 1.268], [w, h, 1.268], 0.009);
  for (const s of sides) {
    pipe(
      g,
      steel,
      [
        [s * w, 0.413, 0.953],
        [s * (w + 0.033), 0.359, 1.268],
        [s * 0.367, 0.332, 1.309],
        [0, 0.332, 1.309],
      ],
      0.019
    );
    for (const y of [0.476, 0.711])
      rod(g, trim, [s * 0.335, y, 1.265], [s * (w - 0.016), y, 1.265], 0.012);
    box(g, dark, s * 0.404, 0.597, 1.263, 0.152, 0.191, 0.028);
    oval(g, m.yellow, s * 0.404, 0.541, 1.286, 0.057, 0.022, 0.014);
    box(g, steel, s * 0.402, 0.458, 1.273, 0.103, 0.012, 0.014);
  }
  {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.092;
      const hoop = ring(g, brass, x, 0.605, 1.265, 0.041, 0.004, 12);
      hoop.rotation.y = 0;
      oval(g, m.yellow, x, 0.605, 1.264, 0.014, 0.014, 0.014);
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6;
        oval(
          g,
          m.ivory,
          x + 0.023 * Math.sin(a),
          0.605 + 0.023 * Math.cos(a),
          1.265,
          0.009,
          0.009,
          0.006
        );
      }
    }
  }
  for (let i = -6; i <= 6; i++) {
    oval(g, seat, (i * w) / 7, 0.764, 1.077, w * 0.092, 0.274, 0.089);
    oval(g, seat, (i * w) / 7, 0.566, 0.896, w * 0.094, 0.086, 0.231);
  }
  for (const s of sides) {
    const x = s * w;
    pipe(
      g,
      trim,
      [
        [x, 0.408, z],
        [x, h - 0.182, z],
        [x, h, z + 0.187],
        [x, h, 1.048],
        [x, h - 0.148, 1.223],
        [x, 0.409, 1.223],
      ],
      0.021
    );
    rod(g, trim, [x, 0.447, 0.42], [x, h, 0.587], 0.021);
    panel(g, frame, x, 0.023, [
      [0.609, 0.316],
      [0.631, 0.801],
      [1.2, 0.856],
      [1.22, 0.32],
    ]);
    rod(g, trim, [x, 0.84, 0.611], [x, 0.91, 1.217], 0.028);
    box(g, trim, x * 1.046, 0.473, 0.878, 0.018, 0.034, 0.611);
    {
      for (let j = 0; j < 5; j++)
        rod(g, brass, [x, 0.757, 1.121], [x, h - 0.065, 0.56 + 0.154 * j], 0.009);
      for (let i = 0; i < 8; i++)
        oval(
          g,
          m.yellow,
          x,
          h - 0.116 - 0.064 * Math.sin(i * 0.9),
          0.53 + i * 0.086,
          0.033,
          0.048,
          0.038,
          true
        );
    }
    box(g, m.red, s * 0.404, 0.65, 1.286, 0.125, 0.083, 0.035);
  }
  for (let i = -8; i <= 8; i++) {
    const x = (i * w) / 8;
    box(g, roof, x, h - 0.079 * (i / 8) ** 4, (z + 1.226) * 0.5, w * 0.154, 0.081, 1.32 - z);
  }
  for (const at of [z - 0.039, 1.264]) {
    pipe(
      g,
      trim,
      [
        [-w, h - 0.118, at],
        [-w * 0.7, h - 0.021, at],
        [0, h, at],
        [w * 0.7, h - 0.021, at],
        [w, h - 0.118, at],
      ],
      0.024
    );
  }
  {
    // The seat is shared with the cycle drivetrain.
    for (let i = -6; i <= 6; i++) oval(g, brass, i * 0.071, 0.86, 1.264, 0.019, 0.021, 0.026, true);
    for (let j = 0; j < 2; j++)
      rod(g, brass, [-w, 0.72 + j * 0.082, 1.264], [w, 0.72 + j * 0.082, 1.264], 0.008);
  }
}
function modelPlate(parent, v, y, z) {
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 224;
  const c = label.getContext('2d');
  c.fillStyle = '#fff4db';
  c.fillRect(0, 0, 512, 224);
  c.fillStyle = '#263244';
  c.strokeStyle = '#383429';
  c.lineWidth = 8;
  c.strokeRect(7, 7, 498, 210);
  c.textAlign = 'center';
  c.font = 'bold 51px Segoe UI';
  c.fillText('SACRED ROADS', 256, 69);
  c.font = 'bold 98px Segoe UI';
  c.fillText(v.model.toUpperCase(), 256, 179, 443);
  for (const x of [42, 470]) {
    c.beginPath();
    c.arc(x, 49, 12, 0, tau);
    c.fill();
  }
  const map = new T.CanvasTexture(label);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panel = part(
    parent,
    new T.PlaneGeometry(0.208, 0.09),
    new T.MeshStandardMaterial({ map, roughness: 0.4 }),
    0,
    y,
    z
  );
  panel.rotation.x = -0.315;
}
function build(root, m, v) {
  if (v.id === 'road') return makeRoadster(root, m);
  const { frame, steel, brass, dark, rubber } = m;
  const r = v.id === 'bmx' ? 0.259 : v.scooter || v.id === 'auto' ? 0.244 : v.pedal ? 0.344 : 0.332;
  const w = v.pedal ? (v.id === 'mtb' ? 0.039 : 0.029) : v.scooter || v.three ? 0.057 : 0.072;
  const zRear = v.three ? 0.872 : v.axle;
  const fixed = group(root),
    pivot = group(root, 0, r, -v.axle),
    fork = group(pivot),
    spinners = [];
  // The handlebar rotates around the steering stem in the same coordinates as the rider IK.
  fork.position.set(0, -r, v.axle);
  for (const x of v.three ? [-0.544, 0.544] : [0]) {
    const back = group(root, x, r, zRear);
    spinners.push(rolling(back, m, v, r, w, false));
    axle(fixed, steel, x, r, zRear, 0.024, w * 3);
    if (v.three || !v.pedal) {
      const f = ring(fixed, frame, x, r, zRear, r + 0.031, 0.022, 32, Math.PI * 0.78);
      f.rotation.order = 'YXZ';
      f.rotation.z = 0.312;
      f.scale.z = w * 3.7;
    }
  }
  if (v.three) axle(fixed, dark, 0, r, zRear, 0.045, 1.11);
  spinners.push(rolling(pivot, m, v, r, w, true));
  if (!v.pedal) {
    const f = ring(fork, frame, 0, r, -v.axle, r + 0.034, 0.024, 36, Math.PI * 0.7);
    f.rotation.order = 'YXZ';
    f.rotation.z = 0.481;
    f.scale.z = 3.55 * w;
  }
  const [width, gy, gz] = v.grip;
  for (const s of sides) {
    const a = [s * (w + 0.026), r, -v.axle],
      b = [s * 0.077, gy - 0.096, -v.axle + 0.157];
    rod(fork, v.id === 'sport' ? brass : steel, a, b, v.pedal ? 0.016 : 0.025);
    rod(
      fork,
      v.pedal ? frame : dark,
      a,
      [s * 0.086, r + 0.237, -v.axle + 0.056],
      v.pedal ? 0.023 : 0.033
    );
    pipe(
      fork,
      steel,
      [
        [0, gy - 0.117, -v.axle + 0.158],
        [s * 0.126, gy - 0.087, -v.axle + 0.17],
        [s * width * 0.703, gy, gz - 0.015],
        [s * (width + 0.062), gy, gz],
      ],
      0.015
    );
    rod(fork, rubber, [s * (width - 0.066), gy, gz], [s * (width + 0.065), gy, gz], 0.021);
    rod(
      fork,
      steel,
      [s * (width - 0.062), gy, gz - 0.02],
      [s * (width + 0.049), gy - 0.011, gz - 0.07],
      0.007
    );
    pipe(
      fork,
      rubber,
      [
        [s * (width - 0.071), gy, gz],
        [s * 0.174, gy - 0.104, gz - 0.136],
        [s * 0.102, 0.587, -v.axle + 0.149],
      ],
      0.005
    );
    if (!v.pedal) {
      const [x, y, z] = v.foot;
      rod(fixed, dark, [0, y, z], [s * (x + 0.052), y, z], 0.021);
      if (v.id !== 'auto' && v.id !== 'sport') {
        rod(
          fork,
          steel,
          [s * (width - 0.068), gy, gz],
          [s * (width + 0.052), gy + 0.159, gz - 0.116],
          0.009
        );
        oval(fork, steel, s * (width + 0.074), gy + 0.182, gz - 0.127, 0.069, 0.051, 0.025);
        oval(fork, dark, s * (width + 0.074), gy + 0.182, gz - 0.143, 0.073, 0.053, 0.021);
      }
    }
  }
  if (!v.pedal && v.id !== 'sport' && v.id !== 'auto') {
    if (!v.scooter) {
      for (const sign of sides) {
        pipe(
          fixed,
          frame,
          [
            [sign * 0.11, 0.783, -0.339],
            [sign * 0.084, 0.835, -v.axle + 0.155],
            [sign * 0.077, 0.931, -v.axle + 0.166],
          ],
          0.034
        );
        rod(
          fork,
          dark,
          [sign * 0.077, 0.851, -v.axle + 0.12],
          [sign * 0.064, 0.889, -v.axle + 0.038],
          0.022
        );
        pipe(
          fork,
          rubber,
          [
            [sign * 0.095, 0.709, -v.axle + 0.088],
            [sign * 0.118, 0.805, -v.axle + 0.172],
            [sign * 0.144, 1.002, -0.398],
            [sign * 0.225, 1.118, -0.345],
          ],
          0.006
        );
      }
      for (let j = 0; j < 2; j++)
        rod(
          fork,
          dark,
          [-0.105, 0.798 + 0.179 * j, -v.axle + 0.106 + 0.038 * j],
          [0.105, 0.798 + 0.179 * j, -v.axle + 0.106 + 0.038 * j],
          0.025
        );
    }
    const y = v.scooter ? 1.09 : 0.874,
      z = -v.axle + 0.051;
    if (v.scooter) oval(fork, frame, 0, y, z + 0.082, 0.25, 0.093, 0.118);
    oval(fork, steel, 0, y, z, 0.121, 0.118, 0.141);
    lens(fork, m, 0, y, z - 0.104, 0.097);
    for (const s of sides) oval(fork, m.yellow, s * 0.15, y - 0.04, z, 0.043, 0.034, 0.04);
  }
  if (v.pedal) bicycle(fixed, m, v, zRear);
  else if (v.scooter) scooter(fixed, m, v);
  else if (!v.three) bodywork(fixed, m, v);
  if (v.id === 'auto') {
    cabin(fixed, m, v);
    modelPlate(fixed, v, 0.43, 1.344);
  } else if (v.three) carriage(fixed, m, v);
  if (!v.pedal && !v.three) {
    const z = v.scooter ? 0.84 : v.id === 'sport' ? 0.794 : 0.757,
      y = 0.838 + v.drop + (v.id === 'sport' ? 0.135 : 0);
    if (v.id === 'vintage') bedroll(fixed, m);
    // Mount the plate outside the full tyre envelope, including suspension travel.
    const reach = Math.max(z + 0.17, v.axle + r + 0.052);
    const lampZ = v.scooter ? z : z + 0.093;
    const cy = y - 0.026;
    for (const s of sides) {
      pipe(
        fixed,
        dark,
        [
          [s * 0.08, y + 0.022, z - 0.088],
          [s * 0.085, cy, z + 0.025],
          [s * 0.081, y - 0.078, reach - 0.036],
          [s * 0.081, y - 0.198, reach],
        ],
        0.012
      );
      rod(fixed, steel, [s * 0.067, cy - 0.041, lampZ], [s * 0.166, cy - 0.046, lampZ], 0.011);
      oval(fixed, dark, s * 0.157, cy - 0.046, lampZ, 0.039, 0.034, 0.039);
      oval(fixed, m.yellow, s * 0.157, cy - 0.046, lampZ + 0.018, 0.033, 0.03, 0.032);
    }
    oval(fixed, dark, 0, cy, lampZ - 0.043, 0.116, 0.064, 0.094);
    oval(fixed, steel, 0, cy, lampZ + 0.017, 0.11, 0.061, 0.046);
    oval(fixed, m.red, 0, cy, lampZ + 0.029, 0.099, 0.052, 0.05);
    for (let j = -3; j <= 3; j++) {
      const width = 0.083 * Math.sqrt(1 - (j * j) / 15);
      pipe(
        fixed,
        m.red,
        [
          [-width, cy + j * 0.011, lampZ + 0.05],
          [0, cy + j * 0.011, lampZ + 0.081 - 0.0013 * j * j],
          [width, cy + j * 0.011, lampZ + 0.05],
        ],
        0.0028,
        10,
        5
      );
    }
    box(fixed, dark, 0, y - 0.174, reach, 0.233, 0.114, 0.022, -0.315);
    box(fixed, m.ivory, 0, y - 0.174, reach + 0.009, 0.212, 0.094, 0.015, -0.315);
    modelPlate(fixed, v, y - 0.168, reach + 0.019);
  }
  const drive = group(root, 0, 0.316, 0.031),
    pedals = [];
  if (v.pedal) {
    for (const s of sides) {
      rod(drive, steel, [s * 0.113, 0, 0], [s * 0.113, s * 0.164, 0], 0.011);
      const pedal = group(root);
      box(pedal, rubber, 0, 0, 0, 0.104, 0.021, 0.07);
      pedals.push(pedal);
    }
    oval(fork, brass, 0.193, gy + 0.028, gz - 0.017, 0.028, 0.022, 0.027);
  }
  weld(fixed);
  weld(fork);
  return (metres, phase, steer, brake, compression = 0) => {
    for (const wheel of spinners) wheel.position.y = compression;
    for (const wheel of spinners) wheel.rotation.x = -metres / r;
    pivot.rotation.y = -steer;
    drive.rotation.x = -phase;
    pedals.forEach((p, i) => p.position.copy(pedalPoint(i ? 1 : -1, phase)));
    m.red.emissiveIntensity = brake ? 3 : 0.52;
  };
}
export function machines() {
  const base = finishes(),
    cache = new Map();
  const lit = (color, power) => {
    const mat = base.paint(color, 0.18, 0.29);
    mat.emissive.set(color);
    mat.emissiveIntensity = power;
    return mat;
  };
  const glass = base.paint(0x46737a, 0.18, 0.49);
  glass.transparent = true;
  glass.opacity = 0.45;
  glass.depthWrite = false;
  const screen = base.paint(0x253342, 0.112, 0.5);
  const shared = {
    ...base,
    screen,
    glass,
    cold: lit(0xffefd2, 1.35),
    yellow: lit(0xff9a0a, 0.21),
    ivory: base.paint(0xffe5bb, 0.33, 0.31),
  };
  return (v, index = v.paint) => {
    if (!cache.has(v.id)) {
      const root = new T.Group(),
        frame = base.enamel(colorFor(v, index));
      frame.onBeforeCompile = base.frame.onBeforeCompile;
      frame.customProgramCacheKey = base.frame.customProgramCacheKey;
      const m = { ...shared, frame, red: lit(0xec2310, 0.52) };
      const animate = build(root, m, v);
      animate(0, 0.64, 0, false);
      cache.set(v.id, { root, animate, frame });
    }
    const entry = cache.get(v.id);
    entry.frame.color.set(colorFor(v, index));
    return entry;
  };
}
