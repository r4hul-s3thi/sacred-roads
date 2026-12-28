import * as T from '../vendor/three.module.min.js';
import { group, part, loft, oval, rod, ring, pipe, tau } from './model.js';
const sides = [-1, 1],
  { cos, sin, abs, sign } = Math;
function section(g, mat, rows, power = 0.58) {
  const f = (x) => sign(x) * abs(x) ** power;
  return loft(g, mat, rows, 48, (p, a, v, i) => {
    const [, w, d, z = 0, x = 0] = rows[i];
    p.x = x + w * f(sin(a));
    p.z = z + d * f(cos(a));
  });
}
const labels = new Map();
export function tyre(g, m, r, w) {
  const slim = w < 0.04;
  if (!labels.has(slim)) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 64;
    const p = c.getContext('2d');
    p.fillStyle = '#1c1a1a';
    p.fillRect(0, 0, 1024, 64);
    p.fillStyle = '#aaa598';
    p.textAlign = 'center';
    p.font = 'bold 38px Segoe UI';
    p.fillText(
      slim
        ? 'S A H A R   •   TOURING   |   ALL WEATHER'
        : 'D E C C A N    •    ROAD   SERIES    /    TUBELESS',
      512,
      47,
      995
    );
    const map = new T.CanvasTexture(c);
    map.anisotropy = 8;
    map.colorSpace = T.SRGBColorSpace;
    labels.set(
      slim,
      new T.MeshStandardMaterial({ map, color: 0x989087, side: T.DoubleSide, roughness: 0.9 })
    );
  }
  for (const s of sides) {
    const rad = r - w;
    ring(g, m.rubber, s * w * 0.99, 0, 0, rad - w * 0.23, 0.0016, 64);
    for (let j = 0; j < 2; j++) {
      const geo = new T.PlaneGeometry(1, 1, 48, 1),
        pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const a = pos.getX(i) * 1.51 + j * Math.PI + 0.42,
          d = rad + pos.getY(i) * w * 0.42;
        pos.setXYZ(i, s * (w + 0.0007), d * cos(a), -s * d * sin(a));
      }
      geo.computeVertexNormals();
      part(g, geo, labels.get(slim));
    }
    for (let k = 0; k < 48; k++) {
      let a = (k * tau) / 48;
      const path = [0.08, 0.33, 0.67].map((f) => [
        s * w * sin(f),
        (rad + w * cos(f)) * cos(a + 0.06 * f),
        (rad + w * cos(f)) * sin(a + 0.06 * f),
      ]);
      pipe(g, m.rubber, path, slim ? 0.0009 : 0.0017, 3, 4);
    }
  }
}
export function lens(g, m, x, y, z, r) {
  const mount = group(g, x, y, z);
  ring(mount, m.steel, 0, 0, 0, r, r * 0.097, 36).rotation.y = 0;
  oval(mount, m.cold, 0, 0, 0, r * 0.94, r * 0.94, r * 0.28);
  for (let j = -6; j <= 6; j++) {
    const h = Math.sqrt(42 - j * j) * r * 0.13;
    rod(mount, m.steel, [r * j * 0.14, h, -0.178 * r], [r * j * 0.14, -h, -0.178 * r], r * 0.009);
  }
  oval(mount, m.glass, 0, 0, -r * 0.08, r, r, r * 0.32);
}
export function bench(g, m, y, z, w, d, leather, lift = 0) {
  const pad = group(g, 0, y, z);
  const seat = section(
    pad,
    leather,
    [
      [-0.115, 0, 0],
      [-0.107, w * 0.78, d * 0.92],
      [-0.078, w, d],
      [-0.031, w, d],
      [-0.008, w * 0.92, d * 0.95],
      [0.003, w * 0.78, d * 0.89],
      [0.006, 0, 0],
    ],
    0.6
  );
  const bend = (z) => lift * T.MathUtils.smoothstep(z / d, -0.21, 0.41);
  const q = seat.geometry.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + bend(q.getZ(i)));
  seat.geometry.computeVertexNormals();
  for (const s of sides) {
    let edge = [];
    for (let k = 0; k <= 26; k++) {
      let t = (k * Math.PI) / 26;
      const dz = d * sign(cos(t)) * abs(cos(t)) ** 0.6,
        dx = s * w * abs(sin(t)) ** 0.6;
      edge.push([dx, -0.044 + bend(dz), dz]);
    }
    pipe(pad, m.strap, edge, 0.005, 40);
    for (let k = 0; k < 34; k++) {
      const t = k / 17 - 1,
        dz = d * t,
        dx = w * (1 - abs(t) ** (2 / 0.6)) ** 0.3;
      rod(
        pad,
        m.ivory,
        [s * dx, -0.037 + bend(dz), dz],
        [s * dx, -0.037 + bend(dz), dz + 0.009],
        0.0014
      );
    }
  }
  for (let k = -5; k <= 5; k++) {
    const dz = k * d * 0.14,
      dx = w * (0.87 - 0.0028 * k * k);
    pipe(
      pad,
      leather,
      [
        [-dx, -0.017 + bend(dz), dz],
        [0, 0.003 + bend(dz), dz],
        [dx, -0.017 + bend(dz), dz],
      ],
      0.005,
      10,
      6
    );
  }
}
export function scooter(g, m, v) {
  const { frame, steel, dark, rubber, brown, brass } = m,
    y = 0.89 + v.drop;
  // Pressed steel centre spine and curved leg shield.
  section(
    g,
    frame,
    [
      [0.127, 0, 0],
      [0.135, 0.152, 0.31, -0.048],
      [0.159, 0.211, 0.346, -0.048],
      [0.21, 0.214, 0.378, -0.058],
      [0.248, 0.198, 0.374, -0.06],
      [0.253, 0, 0],
    ],
    0.42
  );
  section(
    g,
    frame,
    [
      [0.181, 0.15, 0.091, -0.325],
      [0.25, 0.214, 0.078, -0.349],
      [0.39, 0.242, 0.063, -0.396],
      [0.63, 0.258, 0.079, -0.467],
      [0.85, 0.246, 0.07, -0.491],
      [0.93, 0.229, 0.055, -0.469],
      [0.973, 0.131, 0.041, -0.448],
      [0.982, 0, 0, -0.429],
    ],
    0.68
  );
  section(g, frame, [
    [0.39, 0.083, 0.1, -0.411],
    [0.82, 0.102, 0.138, -0.472],
    [1.072, 0.067, 0.074, -0.48],
  ]);
  for (let a = -5; a <= 5; a++)
    rod(g, rubber, [a * 0.035, 0.253, -0.29], [a * 0.035, 0.253, 0.088], 0.006);
  section(g, frame, [
    [0.184, 0, 0, 0.243],
    [0.202, 0.132, 0.14, 0.219],
    [0.337, 0.201, 0.291, 0.329],
    [0.427, 0.207, 0.39, 0.426],
    [0.565, 0.217, 0.441, 0.429],
    [y - 0.123, 0.194, 0.416, 0.422],
    [y - 0.07, 0.16, 0.326, 0.348],
    [y - 0.067, 0, 0, 0.33],
  ]);
  bench(g, m, y, 0.344, 0.177, 0.391, brown, 0.012);
  for (const s of sides) {
    const x = s * 0.176;
    oval(g, frame, x, 0.443, 0.47, 0.104, 0.2, 0.394).rotation.x = -0.083;
    pipe(
      g,
      steel,
      [
        [s * 0.197, 0.201, 0.183],
        [s * 0.212, 0.215, -0.282],
        [s * 0.242, 0.45, -0.409],
        [s * 0.258, 0.692, -0.48],
        [s * 0.234, 0.919, -0.477],
        [s * 0.158, 0.96, -0.45],
      ],
      0.008
    );
    pipe(
      g,
      steel,
      [
        [s * 0.17, 0.665, 0.531],
        [s * 0.187, 0.754, 0.723],
        [s * 0.159, 0.769, 0.83],
        [0, 0.771, 0.85],
      ],
      0.012
    );
    pipe(
      g,
      brass,
      [
        [s * 0.212, 0.404, 0.118],
        [s * 0.272, 0.465, 0.352],
        [s * 0.274, 0.488, 0.598],
        [s * 0.212, 0.456, 0.828],
      ],
      0.004
    );
    for (let k = 0; k < 6; k++) {
      const z = 0.49 + k * 0.04,
        xx = s * (0.176 + 0.104 * Math.sqrt(1 - ((z - 0.47) / 0.394) ** 2));
      rod(g, dark, [xx, 0.425, z], [xx - s * 0.004, 0.371, z + 0.015], 0.006);
    }
    oval(g, steel, s * 0.28, 0.451, 0.408, 0.005, 0.012, 0.025);
  }
  oval(g, frame, 0, 0.421, -0.62, 0.121, 0.135, 0.252);
  rod(g, steel, [0.17, 0.215, 0.31], [0.193, 0.232, 0.875], 0.041, 0.061, 24);
  rod(g, dark, [0.193, 0.232, 0.875], [0.193, 0.233, 0.883], 0.047);
  pipe(
    g,
    dark,
    [
      [0.22, 0.31, 0.263],
      [0.22, 0.204, 0.287],
      [0.192, 0.188, 0.481],
    ],
    0.024
  );
}
export function cabin(g, m, v) {
  const { frame, steel, dark, brass, glass, rubber } = m,
    trim = m.paint(0xffb815, 0.32, 0.36),
    cloth = m.leather(0x231d1c);
  section(
    g,
    dark,
    [
      [0.192, 0, 0, 0.34],
      [0.201, 0.51, 0.917, 0.34],
      [0.256, 0.542, 0.937, 0.34],
      [0.29, 0.511, 0.904, 0.34],
      [0.292, 0, 0, 0.34],
    ],
    0.34
  );
  section(
    g,
    frame,
    [
      [0.245, 0.414, 0.2, -0.576],
      [0.366, 0.527, 0.214, -0.623],
      [0.539, 0.551, 0.232, -0.643],
      [0.827, 0.541, 0.214, -0.642],
      [0.925, 0.529, 0.177, -0.622],
      [0.929, 0, 0, -0.622],
    ],
    0.58
  );
  section(
    g,
    trim,
    [
      [0.837, 0.54, 0.21, -0.643],
      [0.88, 0.554, 0.216, -0.64],
      [1.023, 0.543, 0.177, -0.614],
      [1.059, 0.521, 0.166, -0.61],
      [1.062, 0, 0, -0.61],
    ],
    0.56
  );
  // Curved quarter lights and laminated windscreen with black seals.
  loft(
    g,
    glass,
    [
      [1.03, 0.505, 0.161, -0.606],
      [1.338, 0.503, 0.16, -0.56],
      [1.717, 0.482, 0.153, -0.48],
    ],
    48,
    (p, a) => {
      p.z = Math.min(-0.46, p.z);
    }
  );
  glass.side = T.DoubleSide;
  section(g, trim, [
    [1.64, 0.514, 0.176, -0.483],
    [1.733, 0.535, 0.178, -0.485],
    [1.817, 0.502, 0.144, -0.465],
    [1.843, 0, 0, -0.48],
  ]);
  section(
    g,
    frame,
    [
      [0.24, 0, 0, 0.86],
      [0.272, 0.495, 0.427, 0.86],
      [0.354, 0.537, 0.447, 0.861],
      [0.697, 0.555, 0.446, 0.86],
      [0.843, 0.54, 0.407, 0.886],
      [0.846, 0, 0, 0.89],
    ],
    0.39
  );
  section(
    g,
    cloth,
    [
      [0.825, 0.536, 0.239, 1.049],
      [1.25, 0.555, 0.224, 1.046],
      [1.55, 0.55, 0.203, 1.036],
      [1.798, 0.53, 0.187, 1.02],
    ],
    0.44
  );
  section(
    g,
    cloth,
    [
      [1.736, 0, 0, 0.306],
      [1.752, 0.55, 0.957, 0.306],
      [1.81, 0.588, 0.996, 0.304],
      [1.914, 0.544, 0.963, 0.302],
      [1.973, 0.428, 0.874, 0.301],
      [1.995, 0, 0, 0.301],
    ],
    0.35
  );
  section(
    g,
    frame,
    [
      [0.202, 0.243, 0.206, 0.17],
      [0.28, 0.243, 0.206, 0.17],
      [0.302, 0.229, 0.18, 0.17],
      [0.329, 0.213, 0.162, 0.17],
      [0.596, 0.184, 0.154, 0.152],
      [0.65, 0.216, 0.192, 0.142],
      [0.698, 0.229, 0.197, 0.142],
    ],
    0.53
  );
  for (let k = -8; k <= 8; k++)
    rod(g, rubber, [0.054 * k, 0.289, -0.451], [0.054 * k, 0.289, 0.405], 0.008);
  for (let a = 0; a < 5; a++)
    for (const side of sides)
      rod(
        g,
        dark,
        [side * (0.206 - a * 0.004), 0.39 + a * 0.03, 0.094],
        [side * (0.206 - a * 0.004), 0.39 + a * 0.03, 0.24],
        0.007
      );
  pipe(
    g,
    dark,
    [
      [0, 0.652, 0.287],
      [0, 0.805, 0.342],
      [0, 0.99, 0.371],
    ],
    0.035
  );
  oval(g, cloth, 0, 0.93, 0.358, 0.242, 0.197, 0.052);

  bench(g, m, 0.773, 0.142, 0.24, 0.236, cloth);
  bench(g, m, 0.876, 0.669, 0.507, 0.224, m.brown);
  for (let k = -6; k <= 6; k++) oval(g, m.brown, k * 0.073, 1.082, 0.829, 0.048, 0.242, 0.062);
  section(
    g,
    glass,
    [
      [1.235, 0.334, 0.02, 1.276],
      [1.274, 0.424, 0.021, 1.269],
      [1.518, 0.424, 0.016, 1.247],
      [1.57, 0.347, 0.014, 1.24],
      [1.572, 0, 0, 1.24],
    ],
    0.56
  );
  for (let side of sides) {
    const x = side * 0.55;
    pipe(
      g,
      steel,
      [
        [x, 0.406, 0.542],
        [x, 0.547, 0.701],
        [x, 0.564, 0.89],
        [x, 0.533, 1.06],
        [x, 0.413, 1.169],
      ],
      0.012
    );
    pipe(
      g,
      dark,
      [
        [x, 0.367, 0.539],
        [x, 0.538, 0.699],
        [x, 0.55, 0.89],
        [x, 0.531, 1.06],
        [x, 0.402, 1.169],
      ],
      0.018
    );
    for (let n = 0; n < 3; n++)
      rod(
        g,
        brass,
        [side * 0.557, 0.59 + n * 0.026, 0.632],
        [side * 0.557, 0.59 + n * 0.026, 0.821],
        0.005
      );
    for (let n = 0; n < 7; n++)
      oval(g, steel, side * 0.557, 0.857, 0.898 + n * 0.042, 0.008, 0.008, 0.008, true);
    pipe(
      g,
      trim,
      [
        [x, 0.812, 0.486],
        [x, 0.835, 0.861],
        [x, 0.848, 1.13],
      ],
      0.014
    );
    pipe(
      g,
      steel,
      [
        [x * 0.97, 0.555, 0.419],
        [x * 0.99, 0.793, 0.385],
        [x, 0.93, 0.377],
      ],
      0.015
    );
  }
  for (let a = -1; a <= 1; a++)
    rod(g, steel, [-0.52, 0.32 + a * 0.033, 1.308], [0.52, 0.32 + a * 0.033, 1.308], 0.011);
  for (let k = 0; k < 6; k++) {
    rod(g, dark, [-0.245, 0.537 + k * 0.038, 1.314], [0.245, 0.537 + k * 0.038, 1.314], 0.013);
    rod(g, rubber, [-0.165, 0.526 + k * 0.042, -0.875], [0.165, 0.526 + k * 0.042, -0.875], 0.014);
  }
  rod(g, dark, [0, 1.055, -0.777], [0.26, 1.454, -0.694], 0.012);
  rod(g, steel, [0.303, 0.267, 0.919], [0.341, 0.257, 1.32], 0.033);
  for (const s of sides) {
    const x = s * 0.549;
    for (let a = 0; a < 2; a++) {
      const z = a ? 0.362 : -0.448;
      pipe(
        g,
        a ? dark : trim,
        [
          [x, 0.257, z],
          [x, 0.895, z],
          [x, 1.48, z + 0.034],
          [x, 1.792, z + 0.051],
        ],
        a ? 0.027 : 0.041
      );
    }
    pipe(
      g,
      rubber,
      [
        [0, 1.045, -0.775],
        [s * 0.392, 1.045, -0.727],
        [s * 0.491, 1.113, -0.665],
        [s * 0.495, 1.528, -0.532],
        [s * 0.441, 1.663, -0.557],
        [0, 1.67, -0.643],
      ],
      0.023
    );
    pipe(
      g,
      brass,
      [
        [0, 1.79, -0.692],
        [s * 0.509, 1.795, -0.653],
        [s * 0.588, 1.798, -0.147],
        [s * 0.586, 1.799, 0.824],
        [s * 0.509, 1.795, 1.252],
        [0, 1.789, 1.296],
      ],
      0.009,
      58
    );
    for (let h of [0.29, 0.334, 0.691, 0.8])
      pipe(
        g,
        h === 0.691 ? brass : steel,
        [
          [x, h, 0.45],
          [x, h, 1.052],
          [s * 0.497, h, 1.242],
          [s * 0.348, h, 1.292],
        ],
        0.009
      );
    pipe(
      g,
      steel,
      [
        [x, 0.839, 0.445],
        [x, 1.02, 0.482],
        [x, 1.076, 0.603],
        [x, 1.081, 0.87],
      ],
      0.017
    );
    pipe(
      g,
      steel,
      [
        [x, 0.218, -0.393],
        [s * 0.571, 0.18, -0.353],
        [s * 0.571, 0.18, 0.316],
        [x, 0.215, 0.417],
      ],
      0.019
    );
    for (let h of [0.923, 1.38, 1.695])
      pipe(
        g,
        m.strap,
        [
          [s * 0.483, h, 0.859],
          [s * 0.548, h, 0.958],
          [s * 0.536, h, 1.138],
          [s * 0.46, h, 1.21],
        ],
        0.008
      );
    pipe(
      g,
      steel,
      [
        [s * 0.435, 0.263, 0.356],
        [s * 0.449, 0.576, 0.4],
        [s * 0.474, 0.916, 0.417],
        [s * 0.464, 1.027, 0.41],
      ],
      0.015
    );
    pipe(
      g,
      steel,
      [
        [s * 0.021, 0.492, -0.612],
        [s * 0.041, 0.726, -0.528],
        [s * 0.045, 0.934, -0.426],
        [s * 0.241, 1.036, -0.342],
      ],
      0.017
    );
    for (let n = 0; n < 5; n++)
      oval(g, n % 2 ? m.yellow : m.red, s * 0.532, 1.732 - n * 0.041, -0.418, 0.022, 0.025, 0.022, true);

    oval(g, m.red, s * 0.435, 0.612, 1.302, 0.062, 0.123, 0.027);
    oval(g, m.yellow, s * 0.436, 0.732, 1.299, 0.061, 0.03, 0.024);
    lens(g, m, s * 0.338, 0.663, -0.857, 0.098);
    oval(g, m.yellow, s * 0.471, 0.896, -0.782, 0.057, 0.04, 0.044);
    rod(g, dark, [s * 0.487, 0.978, -0.542], [s * 0.659, 1.223, -0.624], 0.013);
    oval(g, dark, s * 0.67, 1.23, -0.642, 0.078, 0.105, 0.033);
    oval(g, steel, s * 0.67, 1.23, -0.614, 0.066, 0.089, 0.011);
  }
}
