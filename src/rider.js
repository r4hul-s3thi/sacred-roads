import { rucksack } from './travel-gear.js';
import * as T from '../vendor/three.module.min.js';
import { randomSeed } from './materials.js';
import { V, tau, group, part, oval, rod, ring, pipe, loft, weld } from './model.js';
import { pedalPoint } from './vehicles.js';

export function face(parent, m, style = -1) {
  const female = [2, 4, 5].includes(style);
  const g = group(parent),
    rand = randomSeed(9827);
  const { skin, hair, curl } = m;
  const lip = m.paint(0x773521),
    sclera = m.paint(0xc2a58e);
  // Local flesh tones at the temples, jaw, cheeks, eye sockets and lower lip.
  const skinMap = document.createElement('canvas');
  skinMap.width = 512;
  skinMap.height = 384;
  const ctx = skinMap.getContext('2d');
  ctx.fillStyle = '#fff4ed';
  ctx.fillRect(0, 0, 512, 384);
  function tint(x, y, w, h, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    grd.addColorStop(0, color);
    grd.addColorStop(1, '#ffffff00');
    ctx.fillStyle = grd;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    tint(256 + side * 36, 192, 34, 35, '#522f278f');
    tint(256 + side * 50, 237, 58, 56, '#fb88697f');
    tint(256 + side * 88, 174, 38, 110, '#7e4c3c68');
  }
  tint(256, 289, 22, 13, '#43261ca1');
  if (!female) {
    for (let x = 0; x < 512; x++) {
      const a = absAngle(x);
      const start = 317 - 132 * a ** 1.8 + 3 * Math.sin(x * 0.17) + (style === 6 ? 18 : 0);
      const grad = ctx.createLinearGradient(0, start, 0, start + 49);
      grad.addColorStop(0, '#190e0b00');
      grad.addColorStop(1, style === 7 ? '#837264d6' : '#2c1b18ed');
      ctx.fillStyle = grad;
      ctx.fillRect(x, start, 1, 199);
      for (let j = 0; j < 55; j++) {
        ctx.fillStyle = rand() < 0.7 ? '#100b0dbb' : '#986347a6';
        ctx.fillRect(x, start + rand() * 98, 1, 2);
      }
    }
  }
  function absAngle(x) {
    return Math.min(1, Math.abs(x - 256) / 116);
  }
  const faceSkin = skin.clone();
  faceSkin.map = new T.CanvasTexture(skinMap);
  faceSkin.map.colorSpace = T.SRGBColorSpace;
  // Head is centred at the base of the skull, facing local -Z.
  loft(
    g,
    faceSkin,
    [
      [-0.074, 0.017, 0.031, -0.059],
      [-0.068, 0.036, 0.054, -0.051],
      [-0.059, 0.052, 0.071, -0.035],
      [-0.049, 0.062, 0.076, -0.029],
      [-0.012, 0.076, 0.086, -0.014],
      [0.026, 0.082, 0.092, -0.006],
      [0.055, 0.08, 0.086, -0.009],
      [0.076, 0.082, 0.095, -0.006],
      [0.109, 0.084, 0.092, 0.002],
      [0.144, 0.062, 0.062, 0.013],
      [0.17, 0.032, 0.032, 0.018],
      [0.179, 0.001, 0.003, 0.02],
    ],
    48,
    (p, a, v) => {
      const f = Math.max(0, -Math.cos(a)) ** 2,
        d = Math.abs(p.x);
      p.z -=
        f *
        (0.009 * Math.exp(-((d - 0.041) ** 2 + (p.y - 0.014) ** 2) / 0.00039) +
          0.006 * Math.exp(-((p.y - 0.065) ** 2) / 0.00022));
      p.z += f * 0.004 * Math.exp(-((p.y - 0.043) ** 2) / 0.00009);
    }
  );
  loft(
    g,
    skin,
    [
      [-0.005, 0.012, 0.007, -0.096],
      [0.006, 0.019, 0.017, -0.105],
      [0.014, 0.014, 0.016, -0.113],
      [0.029, 0.011, 0.016, -0.102],
      [0.068, 0.007, 0.006, -0.093],
    ],
    14
  );
  for (const s of [-1, 1]) {
    oval(g, skin, 0.012 * s, 0.004, -0.11, 0.009, 0.007, 0.009);
    oval(g, lip, 0.011 * s, 0.0006, -0.115, 0.0045, 0.002, 0.004);
    oval(g, skin, 0.081 * s, 0.015, 0.001, 0.013, 0.03, 0.016);
    oval(g, lip, 0.091 * s, 0.014, -0.004, 0.004, 0.016, 0.008);
    if (!female)
      pipe(
        g,
        hair,
        [
          [s * 0.081, 0.071, -0.032],
          [s * 0.08, 0.031, -0.026],
          [s * 0.076, 0.006, -0.021],
        ],
        0.005,
        9,
        5
      );
    pipe(
      g,
      skin,
      [
        [s * 0.089, -0.004, -0.008],
        [s * 0.093, 0.018, -0.01],
        [s * 0.09, 0.036, -0.006],
        [s * 0.085, 0.031, 0.01],
      ],
      0.003,
      9,
      5
    );
    const eye = group(g, 0.033 * s, 0.042, -0.087);
    eye.rotation.y = -s * 0.355;
    pipe(
      eye,
      skin,
      [
        [-0.019, -0.001, 0],
        [0, 0.008, -0.004],
        [0.019, 0, 0],
      ],
      0.003,
      9
    );
    pipe(
      eye,
      skin,
      [
        [-0.017, -0.002, 0],
        [0, -0.008, -0.003],
        [0.017, -0.002, 0],
      ],
      0.0035,
      9
    );
    if (female) oval(g, m.brass, s * 0.086, -0.017, -0.001, 0.006, 0.012, 0.006, true);

    oval(eye, sclera, 0, 0, 0, 0.016, 0.0055, 0.0054);
    oval(eye, hair, 0, 0, -0.005, 0.0058, 0.0056, 0.002);
    oval(eye, sclera, 0.001, 0.002, -0.007, 0.001, 0.001, 0.0005, true);
    pipe(
      eye,
      lip,
      [
        [-0.015, -0.001, 0],
        [0, -0.0051, -0.004],
        [0.014, -0.002, 0],
      ],
      0.00086,
      7
    );
    pipe(
      eye,
      hair,
      [
        [-0.018, 0, 0],
        [0, 0.0057, -0.006],
        [0.018, 0, 0],
      ],
      0.0016,
      8
    );
    pipe(
      eye,
      hair,
      [
        [-0.022, 0.017, -0.001],
        [-0.005, 0.021, -0.006],
        [0.01, 0.021, -0.004],
        [0.021, 0.017, 0],
      ],
      0.0028,
      9
    );
  }
  oval(g, lip, 0, -0.024, -0.105, 0.023, 0.005, 0.004);
  pipe(
    g,
    lip,
    [
      [-0.026, -0.02, -0.101],
      [0, -0.024, -0.107],
      [0.026, -0.02, -0.101],
    ],
    0.0016,
    9
  );
  if (!female) {
    for (const sign of [-1, 1])
      for (let n = 0; n < (style === -1 ? 16 : 6); n++) {
        const t = n / (style === -1 ? 16 : 6);
        pipe(
          g,
          hair,
          [
            [sign * t * 0.022, -0.006, -0.107],
            [sign * (0.01 + t * 0.02), -0.014, -0.112 + t * 0.008],
            [sign * (0.017 + t * 0.021), -0.016 - 0.006 * t, -0.108 + t * 0.012],
          ],
          0.0018,
          5,
          5
        );
      }
  } else oval(g, lip, 0, 0.073, -0.108, 0.004, 0.004, 0.002);
  // Continuous scalp with swept ridges. Front hairline rises above the temples.
  const scalp = [];
  for (let j = 0; j <= 19; j++) scalp.push([j / 19, 1, 1]);
  const hairPoint = (a, t) => {
    const fore = Math.max(0, -Math.cos(a)),
      back = Math.max(0, Math.cos(a));
    const start = 0.033 + 0.091 * fore ** 0.89 - 0.066 * back + 0.004 * Math.sin(5 * a);
    const angle = (1 - t) * Math.acos(Math.max(-0.99, (start - 0.081) / 0.127));
    const radius =
      Math.sin(angle) * (1 + 0.025 * Math.cos(17 * a + 6 * t) + 0.012 * Math.cos(38 * a + 11 * t));
    return V(
      0.096 * Math.sin(a) * radius + 0.011 * Math.sin(t * 3.14),
      0.081 + 0.109 * Math.cos(angle) + 0.011 * fore * Math.sin(t * 3.14),
      0.008 + 0.115 * Math.cos(a) * radius + 0.019 * back * (1 - t)
    );
  };
  loft(g, hair, scalp, style === -1 ? 84 : 36, (p, a, t) => p.copy(hairPoint(a, t)));
  loft(
    g,
    hair,
    [
      [0, 0, 0],
      [1, 1, 1],
    ],
    48,
    (p, a, t) => {
      p.copy(hairPoint(a, 0));
      if (t === 0) {
        p.x *= 0.74;
        p.z *= 0.74;
        p.y -= 0.005;
      }
    }
  );
  oval(g, hair, 0, 0.105, 0.014, 0.082, 0.082, 0.091);
  for (const side of [-1, 1]) {
    const temple = oval(g, hair, side * 0.08, 0.059, -0.018, 0.011, 0.046, 0.026);
    temple.rotation.x = -0.27;
  }

  const n = style === -1 ? 155 : 10;
  for (let k = 0; k < n; k++) {
    const a = (k * tau) / n,
      h = 0.32 + 0.57 * rand(),
      taper = rand() * 0.057;
    const points = Array.from({ length: 9 }, (_, j) => {
      const t = (j / 8) * h;
      const p = hairPoint(a - 0.73 * t + 0.094 * Math.sin(t * 9 + a), t);
      p.y += 0.0006 - taper * 0.095 * (1 - t) ** 16 + 0.003 * Math.sin(6 * t + a);
      p.x += 0.0009 * Math.sin(a);
      p.z += 0.001 * Math.cos(a);
      return p.toArray();
    });
    const strand = pipe(g, k % 8 ? hair : curl, points, 0.00055 + rand() * 0.0011, 10, 4);
    const pos = strand.geometry.attributes.position;
    for (let v = 0; v < 5; v++) pos.setXYZ(v, ...points[0]);
  }
  if (style === -1) {
    for (let k = 0; k < 59; k++) {
      const u = k / 59,
        r = rand();
      const path = [
        [0.062, 0.108 + 0.024 * r, -0.059],
        [0.041, 0.14 + 0.021 * u, -0.083 - 0.009 * r],
        [-0.024, 0.124 + 0.044 * u, -0.096 + 0.014 * u],
        [-0.071, 0.109 + 0.04 * u, -0.069],
        [-0.093, 0.076 + 0.05 * u, -0.032 + 0.022 * r],
        [-0.084, 0.064 + 0.059 * u, 0.008],
      ];
      const curlPart = pipe(g, k % 9 ? hair : curl, path, 0.001 + 0.002 * r, 16, 5);
      const pos = curlPart.geometry.attributes.position;
      for (let j = 0; j < 6; j++) {
        pos.setXYZ(j, ...path[0]);
        pos.setXYZ(pos.count - 1 - j, ...path.at(-1));
      }
    }
  }
  if (female) {
    oval(g, hair, 0, 0.031, 0.122, 0.068, 0.07, 0.063);
    for (let j = 0; j < 9; j++)
      oval(
        g,
        m.ivory || m.linen,
        0.062 * Math.cos(j * 0.48),
        0.036 + 0.064 * Math.sin(j * 0.48),
        0.128,
        0.012,
        0.012,
        0.015,
        true
      );
  }
  if (style === 0 || style === 1) {
    const silk = m.cloth(style ? 0xe1a043 : 0xf57917);
    for (let n = 0; n < 5; n++) {
      const wrap = oval(g, silk, 0, 0.114 + n * 0.017, 0, 0.116 - n * 0.003, 0.05, 0.137 - n * 0.003);
      wrap.rotation.set(0.14, n * 0.03, n % 2 ? 0.37 : -0.32);
    }
  }
  if (style === 6) {
    oval(g, m.dark, 0, 0.134, 0.007, 0.103, 0.081, 0.117);
    oval(g, m.strap, 0, 0.101, -0.093, 0.094, 0.011, 0.09).rotation.x = -0.13;
  }
  return weld(g);
}

// Orient a shaped sleeve or trouser section along a joint pair, without axial twist.
const down = V(0, -1, 0);
function align(mesh, a, b) {
  mesh.position.copy(a);
  mesh.quaternion.setFromUnitVectors(down, b.clone().sub(a).normalize());
  mesh.scale.y = a.distanceTo(b);
}
function bend(a, b, upper, lower, pole) {
  const d = b.clone().sub(a),
    len = Math.max(0.0001, d.length());
  d.normalize();
  const reach = (upper * upper - lower * lower + len * len) / (2 * len);
  pole.addScaledVector(d, -pole.dot(d)).normalize();
  return a
    .clone()
    .addScaledVector(d, reach)
    .addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - reach * reach)));
}
function legs(root, m, s) {
  const upper = group(root),
    calf = group(root),
    foot = group(root);
  const wrinkle = (p, a, t) => {
    const n = 1 + 0.045 * Math.sin(9 * a + 2 * t) + 0.021 * Math.sin(3 * a - t * 18);
    p.x *= n;
    p.z *= n;
  };
  loft(
    upper,
    m.trouser,
    [
      [-1.11, 0.016, 0.02],
      [-1.015, 0.064, 0.066],
      [-0.93, 0.077, 0.072],
      [-0.85, 0.068, 0.067],
      [-0.81, 0.074, 0.074],
      [-0.65, 0.082, 0.085],
      [-0.46, 0.087, 0.086],
      [-0.2, 0.093, 0.104],
      [-0.025, 0.096, 0.105],
      [0.09, 0.05, 0.063],
    ],
    23,
    wrinkle
  );
  loft(
    calf,
    m.trouser,
    [
      [-0.958, 0.037, 0.036],
      [-0.949, 0.054, 0.056],
      [-0.88, 0.054, 0.055],
      [-0.854, 0.059, 0.061],
      [-0.829, 0.052, 0.054],
      [-0.78, 0.058, 0.065],
      [-0.755, 0.052, 0.053],
      [-0.51, 0.068, 0.07],
      [-0.36, 0.075, 0.076],
      [-0.166, 0.07, 0.068],
      [-0.128, 0.08, 0.073],
      [-0.095, 0.068, 0.068],
      [-0.035, 0.071, 0.07],
      [0.04, 0.064, 0.064],
      [0.097, 0.035, 0.04],
    ],
    22,
    wrinkle
  );
  rod(calf, m.skin, [0, -1.01, 0], [0, -0.911, 0], 0.041);
  oval(foot, m.skin, 0, -0.024, -0.046, 0.044, 0.045, 0.099);
  oval(foot, m.skin, 0, -0.049, -0.118, 0.049, 0.022, 0.066);
  oval(foot, m.strap, 0, -0.071, -0.064, 0.056, 0.014, 0.133);
  oval(foot, m.brown, 0, -0.062, -0.067, 0.055, 0.01, 0.132);
  oval(foot, m.brown, 0, -0.035, -0.108, 0.055, 0.034, 0.035);
  for (let i = 0; i < 4; i++) {
    const z = -0.097 + i * 0.009;
    pipe(
      foot,
      m.strap,
      [
        [-0.052, -0.052, z],
        [-0.043, -0.017, z],
        [0, 0, z],
        [0.043, -0.017, z],
        [0.052, -0.052, z],
      ],
      0.0025,
      9
    );
  }
  for (const k of [-1, 1])
    pipe(
      foot,
      m.strap,
      [
        [k * 0.046, -0.057, -0.067],
        [k * 0.044, 0.009, -0.018],
        [k * 0.04, 0.01, 0.011],
        [k * 0.033, -0.051, 0.038],
      ],
      0.008
    );
  oval(foot, m.brass, 0.05 * s, 0, -0.022, 0.005, 0.009, 0.01, true);
  weld(foot);
  return (phase, hip, rest, vehicle) => {
    const powered = vehicle && !vehicle.pedal;
    const plant = s === -1 ? rest : 0;
    const angle = T.MathUtils.lerp(powered ? 0 : -0.12 + 0.21 * Math.cos(phase) * s, -0.618, plant);
    const ankle = V(0, 0.092, 0.099)
      .applyAxisAngle(V(1, 0, 0), angle)
      .add(powered ? V(vehicle.foot[0] * s, vehicle.foot[1], vehicle.foot[2]) : pedalPoint(s, phase));
    ankle.lerp(V(powered ? -0.354 : -0.299, powered ? 0.166 : 0.181, 0.21), plant);
    const knee = bend(hip, ankle, 0.42, 0.427, V(s * 0.17, 0.02, -1));
    align(upper, hip, knee);
    align(calf, knee, ankle);
    foot.position.copy(ankle);
    foot.rotation.x = angle;
  };
}
function arms(root, m, s) {
  const sleeve = group(root),
    arm = group(root),
    hand = group(root);
  loft(
    sleeve,
    m.linen,
    [
      [-1.09, 0.048, 0.052],
      [-1.02, 0.057, 0.061],
      [-0.86, 0.062, 0.066],
      [-0.83, 0.067, 0.069],
      [-0.78, 0.059, 0.064],
      [-0.57, 0.067, 0.069],
      [-0.4, 0.075, 0.071],
      [-0.18, 0.085, 0.083],
      [-0.035, 0.087, 0.085],
      [0.12, 0.075, 0.073],
      [0.21, 0.047, 0.055],
      [0.245, 0.01, 0.012],
    ],
    24,
    (p, a, t) => {
      p.z *= 1 + 0.05 * Math.sin(a * 7 + t * 10);
    }
  );
  loft(
    arm,
    m.skin,
    [
      [-1.04, 0.026, 0.027],
      [-0.866, 0.027, 0.032],
      [-0.45, 0.044, 0.046],
      [-0.265, 0.046, 0.049],
      [0.06, 0.04, 0.042],
    ],
    18
  );
  loft(
    arm,
    m.trouser,
    [
      [-0.34, 0.051, 0.055],
      [-0.31, 0.059, 0.061],
      [-0.256, 0.054, 0.058],
      [-0.219, 0.061, 0.063],
      [-0.17, 0.061, 0.064],
      [-0.145, 0.057, 0.057],
      [-0.082, 0.063, 0.066],
      [0.073, 0.059, 0.06],
      [0.121, 0.046, 0.047],
    ],
    24
  );
  rod(arm, s > 0 ? m.brass : m.strap, [0, -0.926, 0], [0, -0.895, 0], 0.033);
  oval(hand, m.skin, 0, 0.009, -0.004, 0.041, 0.03, 0.046);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.017;
    pipe(
      hand,
      m.skin,
      [
        [x, 0.02, -0.009],
        [x, 0.012, -0.023],
        [x, -0.009, -0.026],
        [x, -0.023, -0.014],
        [x, -0.024, -0.002],
      ],
      0.009,
      9,
      6
    );
  }
  oval(hand, m.skin, -s * 0.03, 0.001, 0.008, 0.014, 0.018, 0.031, true);
  weld(arm);
  weld(hand);
  return (shoulder, steer, vehicle) => {
    const grip =
      vehicle && vehicle.id !== 'road'
        ? V(vehicle.grip[0] * s, vehicle.grip[1], vehicle.grip[2] + vehicle.axle)
            .applyAxisAngle(V(0, 1, 0), -steer)
            .add(V(0, 0, -vehicle.axle))
        : V(0.261 * s, 0.742, 0.286)
            .applyAxisAngle(V(0, 1, 0), -steer)
            .add(V(0, 0.353, -0.564));
    const wrist = grip.clone().add(V(-0.006 * s, 0.024, 0.037));
    const elbow = bend(shoulder, wrist, 0.285, 0.251, V(0.56 * s, -1, 1));
    align(sleeve, shoulder, elbow);
    align(arm, elbow, wrist);
    hand.position.copy(grip);
    hand.rotation.y = -steer;
  };
}

function silk(m) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d'),
    r = randomSeed(267);
  ctx.fillStyle = '#f6600b';
  ctx.fillRect(0, 0, 1024, 192);
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,226,125,.17)' : 'rgba(93,11,0,.13)';
    ctx.fillRect(r() * 1024, r() * 192, 10, 1);
  }
  for (let i = 0; i < 2; i++) {
    ctx.save();
    if (i) {
      ctx.translate(0, 192);
      ctx.scale(1, -1);
    }
    ctx.fillStyle = '#982509';
    ctx.fillRect(0, 3, 1024, 16);
    ctx.fillStyle = '#ffca59';
    ctx.fillRect(0, 5, 1024, 2);
    ctx.fillRect(0, 15, 1024, 2);
    ctx.fillRect(0, 25, 1024, 2);
    for (let j = 0; j < 1024; j += 10) {
      ctx.beginPath();
      ctx.arc(j, 11, 2.8, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }
  for (let j = 0; j < 5; j++) {
    ctx.fillStyle = j % 2 ? '#a32909' : '#ffd16a';
    ctx.fillRect(954 + j * 8, 0, 5, 192);
  }
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.translate(300 + i * 69, 94);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#ffb749';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = m.cloth(0xffffff);
  mat.map = tex;
  return mat;
}
function scarf(parent, m, material, index) {
  const rows = 35,
    cols = 9;
  const geo = new T.PlaneGeometry(1, 1, rows, cols);
  const mesh = part(parent, geo, material);
  mesh.frustumCulled = false;
  const pos = geo.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  return (time, speed, lean, vehicle) => {
    mesh.visible = !vehicle || vehicle.pedal || vehicle.three;
    if (!mesh.visible) return;
    // Keep the collar attached while the free cloth follows airflow independently of torso pitch.
    mesh.rotation.x = -(vehicle?.pitch || 0);
    const collarY = 1.557 - index * 0.047,
      collarZ = 0.037;
    const cs = Math.cos(mesh.rotation.x),
      sn = Math.sin(mesh.rotation.x);
    mesh.position.set(0, collarY * (1 - cs) + collarZ * sn, collarZ * (1 - cs) - collarY * sn);
    const wind = 0.24 + 0.76 * Math.min(1, speed / 5.8),
      t = time * (2.6 + wind * 2) + index * 2.3;
    for (let i = 0; i <= rows; i++) {
      const u = i / rows,
        f = u * u,
        w = Math.sin(t - 7 * u),
        c = Math.cos(t - 8 * u);
      const span = (index ? 0.835 : 1) * (vehicle?.three ? 0.56 : 1);
      const x = -0.084 - u * (0.238 + 0.34 * wind) * span + u * wind * 0.089 * w + lean * 0.68 * f;
      const y =
        1.557 -
        (0.085 + 0.501 * (1 - wind)) * u -
        0.086 * Math.sin(u * 4.6) +
        u * 0.067 * c -
        index * (0.047 + 0.094 * u);
      const z = 0.037 + u * (0.78 + 0.33 * wind) * span - 0.066 * f * c;
      for (let j = 0; j <= cols; j++) {
        const v = j / cols - 0.5,
          a = 0.53 + 0.65 * Math.sin(t * 0.53 - u * 5 + index);
        const crease = 0.013 * Math.sin(v * 13 + t * 0.46 - u * 6) + 0.009 * Math.sin(v * 24 + u * 3);
        pos.setXYZ(
          j * (rows + 1) + i,
          x + 0.124 * v * Math.sin(a) + crease,
          y + 0.183 * v * Math.cos(a) + crease,
          z + 0.078 * v * Math.sin(a) - 0.051 * f * Math.cos(v * 3)
        );
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
export function makeRider(parent, m) {
  const body = group(parent),
    head = face(body, m);
  head.position.set(0, 1.668, -0.104);
  head.scale.set(0.96, 0.956, 0.967);
  const helmet = group(head),
    shell = m.paint(0x25252b, 0.215, 0.34);
  oval(helmet, shell, 0, 0.081, 0.023, 0.151, 0.179, 0.163);
  oval(helmet, shell, 0, 0.116, -0.087, 0.158, 0.036, 0.132);
  oval(helmet, m.dark, 0, 0.044, -0.118, 0.133, 0.064, 0.068);
  for (const s of [-1, 1]) {
    oval(helmet, m.steel, s * 0.147, 0.05, 0.003, 0.009, 0.021, 0.022);
    pipe(
      helmet,
      m.strap,
      [
        [s * 0.131, 0.056, 0],
        [s * 0.096, -0.061, -0.019],
        [0, -0.096, -0.057],
      ],
      0.009
    );
  }
  for (const x of [-0.018, 0.018])
    pipe(
      helmet,
      m.brass,
      [
        [x, 0.238, -0.047],
        [x, 0.258, 0.041],
        [x, 0.196, 0.146],
        [x, 0.066, 0.184],
        [x, 0.022, 0.175],
      ],
      0.006
    );
  for (const h of [0.012, 0.028]) {
    const radius = Math.sqrt(1 - ((h - 0.081) / 0.179) ** 2);
    pipe(
      helmet,
      h < 0.02 ? m.dark : m.steel,
      Array.from({ length: 37 }, (_, i) => {
        const a = -2.03 + (4.06 * i) / 36;
        return [0.152 * radius * Math.sin(a), h, 0.023 + 0.164 * radius * Math.cos(a)];
      }),
      h < 0.02 ? 0.009 : 0.0028,
      42
    );
  }
  for (const side of [-1, 1]) {
    oval(helmet, m.dark, 0.072 * side, 0.074, 0.167, 0.026, 0.009, 0.011);
    for (let j = 0; j < 3; j++)
      oval(
        helmet,
        m.steel,
        side * (0.062 + j * 0.011),
        0.074,
        0.177 - j * 0.005,
        0.0018,
        0.007,
        0.002,
        true
      );
  }
  weld(helmet);
  const pack = rucksack(body, m);
  let dressedFor = null;
  pack.visible = false;
  const core = group(body);
  rod(core, m.skin, [0, 1.466, -0.031], [0, 1.686, -0.097], 0.062, 0.057, 20);
  const seam = m.cloth(0xe4bb7a);
  // Pleated back and a split hem draped over the saddle.
  loft(
    core,
    m.linen,
    [
      [0.895, 0.218, 0.246, 0.112],
      [0.913, 0.211, 0.241, 0.116],
      [0.955, 0.213, 0.238, 0.114],
      [1.026, 0.203, 0.219, 0.111],
      [1.103, 0.18, 0.161, 0.109],
      [1.14, 0.165, 0.146, 0.09],
      [1.154, 0.17, 0.146, 0.086],
      [1.178, 0.162, 0.139, 0.076],
      [1.204, 0.165, 0.142, 0.072],
      [1.252, 0.163, 0.139, 0.057],
      [1.33, 0.174, 0.137, 0.022],
      [1.421, 0.192, 0.139, -0.013],
      [1.46, 0.21, 0.138, -0.028],
      [1.5, 0.213, 0.121, -0.042],
      [1.53, 0.185, 0.093, -0.05],
      [1.559, 0.098, 0.08, -0.056],
      [1.569, 0.059, 0.06, -0.066],
    ],
    52,
    (p, a, v) => {
      const crease =
        Math.sin(11 * a + v * 4) * 0.006 +
        Math.sin(19 * a + v * 7) * 0.0028 +
        0.005 * Math.sin(a * 4 - v * 19) +
        0.003 * Math.cos(a * 8 + v * 28);
      p.z += Math.cos(a) * crease * (1.4 - v);
      p.x += Math.sin(a) * crease;
      if (v < 0.25) p.y += (0.087 * Math.sin(a) ** 4 - 0.022 * Math.cos(5 * a)) * (1 - 4 * v);
    }
  );
  for (let i = 0; i < 4; i++)
    oval(core, seam, 0, 1.347 + i * 0.045, -0.122 - i * 0.016, 0.006, 0.006, 0.003, true);
  pipe(
    core,
    seam,
    [
      [-0.182, 1.47, 0.023],
      [0, 1.451, 0.109],
      [0.182, 1.47, 0.023],
    ],
    0.0026
  );
  loft(
    core,
    m.saffron,
    [
      [1.507, 0.141, 0.127, -0.055],
      [1.524, 0.143, 0.14, -0.058],
      [1.535, 0.132, 0.132, -0.056],
      [1.545, 0.137, 0.14, -0.054],
      [1.559, 0.12, 0.135, -0.058],
      [1.57, 0.124, 0.128, -0.061],
      [1.586, 0.112, 0.121, -0.066],
      [1.597, 0.102, 0.106, -0.071],
      [1.59, 0.063, 0.068, -0.075],
    ],
    56,
    (p, a, t) => {
      p.y += 0.023 * Math.sin(a + 2 * t) + 0.019 * Math.cos(a) + 0.003 * Math.cos(a * 9 + t * 3);
      p.x += 0.006 * Math.sin(6 * a + t * 3);
    }
  );
  loft(
    core,
    m.saffron,
    [
      [1.083, 0.039, 0.008, -0.017, 0.15],
      [1.22, 0.046, 0.018, -0.065, 0.13],
      [1.387, 0.055, 0.021, -0.127, 0.12],
      [1.476, 0.058, 0.024, -0.16, 0.091],
      [1.552, 0.054, 0.021, -0.141, 0.069],
    ],
    29,
    (p, a, t) => (p.z += 0.007 * Math.sin(7 * a + 3 * t))
  );
  weld(core);
  const scarfMat = silk(m);
  const tails = [scarf(body, m, scarfMat, 0), scarf(body, m, scarfMat, 1)];
  const limbs = [-1, 1].map((s) => ({ s, leg: legs(parent, m, s), arm: arms(parent, m, s) }));
  return ({ time, speed, phase, lean, steer, effort, gaze, rest, vehicle }) => {
    const drop = vehicle?.drop || 0,
      pitch = vehicle?.pitch || 0;
    if (vehicle?.three) rest = 0;
    if (vehicle && !vehicle.pedal) effort = 0;
    helmet.visible = !!vehicle && !vehicle.pedal && !vehicle.three;
    if (dressedFor !== vehicle) {
      dressedFor = vehicle;
      pack.visible = helmet.visible;
      const alpine = !!vehicle?.scooter;
      shell.color.set(alpine ? 0xddd1af : 0x25252b);
      m.linen.color.set(!pack.visible ? 0xfff1cf : alpine ? 0x41516a : 0xc9b18c);
      m.trouser.color.set(pack.visible ? 0x34455b : 0xe4d9c2);
      m.saffron.color.set(!pack.visible ? 0xfa5405 : alpine ? 0x242d3b : 0x633023);
    }
    const shift = Math.sin(phase) * effort * 0.014;
    const bob = 0.006 * Math.sin(time * 2.25) + 0.008 * Math.sin(phase * 2) * effort;
    body.rotation.x = pitch;
    const anchor = V(0, 1.038, 0.146);
    body.position
      .copy(anchor)
      .sub(anchor.clone().applyEuler(body.rotation))
      .add(V(shift, bob + drop, 0));
    body.updateMatrix();
    head.rotation.y = gaze * 0.51 - steer * 0.43 + Math.sin(time * 0.69) * 0.043;
    head.rotation.x = -pitch * 0.83 - 0.049 + 0.027 * Math.sin(time * 1.43);
    head.rotation.z = -lean * 0.64 - 0.114 * rest;
    for (const { s, leg, arm } of limbs) {
      leg(phase, V(s * 0.094, 1.038 + drop, 0.146), rest, vehicle);
      arm(V(s * 0.193, 1.445, -0.043).applyMatrix4(body.matrix), steer, vehicle);
    }
    for (const tail of tails) tail(time, speed, lean, vehicle);
  };
}
