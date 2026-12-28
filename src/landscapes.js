import * as T from '../vendor/three.module.min.js';
import { CityBatch } from './ghat-materials.js';
import { place, lamp, lantern, stall, banyan, chhatri, brass, cream, oak } from './ghat-architecture.js';
import { palm, rath, shrine, golden, beacon } from './landmarks.js';
import { prepare, ground, bridge } from './terrain.js';
import { V, group, tau } from './model.js';
import { randomSeed } from './materials.js';
const { sin, cos, abs } = Math;
const sides = [-1, 1],
  ivory = 0xfce9c6,
  steel = 0x365864,
  slate = 0x6a6559;
export function climate(i, scene, sun, hemi, fill) {
  const [x, y, fog, density, sky, ground, key, intensity] = [
    null,
    [-0.574, 0.071, 0xf9bf8d, 0.0085, 0xfff5e9, 0xfdb27c, 0xffc076, 3.36],
    [-0.442, 0.31, 0xb9cfe1, 0.0094, 0xc7e4ff, 0x909a99, 0xffedc9, 3.78],
    [0.341, 0.024, 0x8e7086, 0.0088, 0x96a9ea, 0xe6a57f, 0xffaf52, 1.88],
    [0.45, 0.061, 0xf2af8a, 0.0067, 0xffdfcb, 0xd08b77, 0xffba76, 3.18],
    [0.337, 0.161, 0xf0c482, 0.0091, 0xffe6b2, 0xafaa77, 0xffda8b, 4.01],
  ][i];
  scene.fog = new T.FogExp2(fog, density);
  sun.color.set(key);
  sun.intensity = intensity;
  hemi.color.set(sky);
  hemi.groundColor.set(ground);
  hemi.intensity = i === 2 ? 1.47 : 1.15;
  fill.color.set(i === 3 ? 0xfead60 : 0xffeed3);
  fill.intensity = i === 3 ? 1.29 : 0.84;
  sun.layers.enable(1);
  return V(x, y, -1).normalize();
}
function terrace(b, w, h, tint, trim, r) {
  b.box(0, h * 0.5, 0, w, h, 7, tint);
  const floors = Math.round(h / 3);
  for (let j = 0; j < floors; j++) {
    const y = ((j + 0.5) * h) / floors;
    b.panel(0, y, 3.54, w - 0.36, h / floors - 0.09, b.k.bay);
    b.box(0, y + 1.38, 3.8, w + 0.33, 0.26, 1.3, trim);
    for (const s of sides) b.round(s * (w * 0.5 - 0.31), y, 3.9, 0.162, h / floors, 1, trim, 8);
    if (j > 0) {
      b.box(0, y - 0.72, 4.11, w, 0.13, 0.17, trim);
      for (let n = -5; n <= 5; n++) b.round((n * w) / 12, y - 1.11, 4.15, 0.044, 0.77, 1, oak, 6);
    }
  }
  for (let n = 0; n < 8; n++) b.box(-w * 0.44 + (w * n) / 8, h + 0.26, 3.31, 0.58, 0.53, 0.534, trim);
  if (r() > 0.54) chhatri(b, 0, h, 0, 1.63, trim);
}
function flags(b, w, h, dip, color) {
  const colors = color
    ? [0xff621a, 0xf3b216, 0x981b11]
    : [0x1d559c, 0xf9f1c8, 0xcd3c1e, 0x166533, 0xe3b139];
  const count = 34,
    step = (w * 2) / count;
  for (const side of sides) {
    b.round(w * side, (h - 4) / 2, 0, 0.072, h + 4.4, 1, oak, 9);
    b.round(w * side, -1.86, 0, 0.21, 4.38, 0.74, slate, 8);
    b.round(w * side, 0.324, 0, 0.17, 0.107, 1, brass, 8);
  }
  const y = (u) => h - dip * sin(u * Math.PI);
  for (let j = 0; j < count; j++) {
    const x = -w + step * j;
    b.beam([x, y(j / count), 0], [x + step, y((j + 1) / count), 0], 0.012, oak);
    b.panel(
      x + step * 0.49,
      y((j + 0.5) / count) - 0.162,
      0,
      step * 0.92,
      0.34,
      b.k.clothFlag,
      0,
      colors[(j % 5) % colors.length],
      0.1,
      0.14 * sin(j * 2)
    );
  }
}
function rails(b, route, k, stone = false) {
  const scale = stone ? 3.048 : 3.277;
  for (let n = 0; n < 20; n++)
    for (const s of sides) {
      const d = k * 40 + 2 * n;
      const a = route.frame(d),
        f = route.frame(d + 2);
      const v = (fr, y) => fr.offset(s * scale, y).toArray();
      place(b, route, d, s * scale, 0, 0, () => {
        if (stone) {
          for (let t = 0; t < 3; t++)
            b.box(0, 0.123 + t * 0.218, -1, 0.406, 0.219, 2.053, t % 2 ? 0x8e8171 : 0x746c59);
          b.box(0, 0.696, -1, 0.484, 0.121, 2.049, 0xb4a085);
        }
        if (n % 2 === 0) {
          b.box(0, 0.442, 0, 0.291, 0.924, 0.281, stone ? slate : ivory);
          b.box(0, 0.81, 0, 0.319, 0.13, 0.311, stone ? brass : 0xd86a23);
          if (stone) lantern(b, 0, 0.88, 0, 0.77);
        }
      });
      if (!stone)
        for (const y of [0.19, 0.492, 0.921]) b.beam(v(a, y), v(f, y), y < 0.9 ? 0.061 : 0.079, ivory);
    }
}
function tropical(b, route, k, r) {
  const start = k * 40,
    zone = route.sector(start + 1);
  for (let n = 0; n < 4; n++) {
    const d = start + 4 + n * 10;
    if (d < 38 || d > 91)
      place(b, route, d, 10.64 + r() * 2, -0.15, -Math.PI / 2, () =>
        terrace(
          b,
          9.96,
          3 * (1 + Math.floor(r() * 3)),
          [0xdda755, 0xdb6537, 0x8b975e, 0xd5c897][n],
          cream,
          r
        )
      );
    place(b, route, d + 2.81, 5.914, 0, Math.PI, () => {
      stall(b, n % 3);
      const tint = [0x8a1210, 0x0c746d, 0xea6516, 0x8b3926][n];
      for (const side of sides) {
        b.panel(0, 2.97, side * 1.936, 2.91, 0.49, b.k.cloth, 0, 0xffffff, 0, -0.286);
        for (let j = 0; j < 14; j++) {
          const x = -1.26 + j * 0.206;
          const y = 2.75 - 0.31 * x - 0.32 * abs(cos(2.31 * x));
          b.ball(x, y, side * 1.93, 0.12, 0.103, 0.109, j % 4 ? 0xff8c04 : 0xffda43);
        }
        for (let j = 0; j < 8; j++)
          b.ball(0.99, 2.42 - 0.133 * j, side * 1.801, 0.076, 0.106, 0.092, j % 3 ? 0xff8c10 : 0xffd24d);
      }
      b.box(-0.626, 1.883, 0, 0.063, 1.73, 3.41, tint);
      for (let j = 0; j < 7; j++) {
        b.panel(
          0.695,
          1.375,
          j * 0.46 - 1.37,
          0.651,
          0.52,
          b.k.flowers,
          1.84,
          j % 2 ? 0xffda45 : 0xff9928
        );
      }
    });
    if (n % 2 === 0 && (d < 24 || d > 98))
      place(b, route, d - 0.85, 5.29, 0, 0, () => palm(b, r, 7 + r() * 4));
    if (n === 0 || n === 2) {
      place(b, route, d + 2.11, -8.12, -0.752, -0.33, () => {
        // Bamboo net frames, looping line, painted floats and a creel.
        for (const a of [-1, 1]) {
          b.beam([a * 1.62, -0.6, 0], [a * 1.82, 2.01, 0.05], 0.039, oak);
          for (let j = 0; j < 4; j++)
            b.round(
              a * 1.43,
              0.09 + j * 0.062 + a * 0.23,
              0.24,
              0.32,
              0.072,
              1.071,
              j % 2 ? cream : oak,
              10
            );
        }
        for (let j = 0; j < 18; j++) {
          const u = j / 18;
          const point = (u, v) => [
            3.59 * (u - 0.5),
            1.77 - 0.586 * sin(u * Math.PI) - v * 1.13,
            0.12 * v,
          ];
          for (let l = 0; l < 6; l++)
            b.beam(point(u, l / 6), point(u + 1 / 18, l / 6), l === 0 ? 0.018 : 0.006, cream);
          b.beam(point(u, 0), point(u, 1), 0.006, cream);
          if (j % 3 === 0) b.ball(...point(u, 0), 0.076, 0.084, 0.076, j % 2 ? 0xe45419 : ivory);
        }
      });
    }
    if (n !== 1 && (d < 19 || d > 78))
      place(b, route, d + 1.03, -4.44, -0.119, 0, () => palm(b, r, 6.68 + r() * 3.21));
  }
  if (k === 0) place(b, route, 13.6, -5.38, -0.29, 0, () => palm(b, r, 6.02));
  if (k % 3 === 0 || (zone === 5 && k % 2 === 0)) place(b, route, start + 20, 0, 0, 0, () => rath(b));
  else place(b, route, start + 17, 0, 0, 0, () => flags(b, 4.67, 6.19, 1.11, true));
  for (let n = 0; n < 20; n++) {
    const d = start + n * 2;
    place(b, route, d, -4.07, 0, 0, () => b.box(0, 0.138, -1, 0.28, 0.303, 2.08, 0xb18b63));
    for (const s of sides)
      place(b, route, d, s * 2.917, 0, 0, () => b.box(0, 0.032, -1, 0.086, 0.023, 2.09, ivory));
    if (n % 5 === 0)
      place(b, route, d, 4.19, 0, 0, () => {
        lamp(b);
        for (let j = 0; j < 16; j++) {
          const u = j / 16,
            h = 3.57 - 0.64 * sin(Math.PI * u);
          b.beam(
            [0, h, -10 * u],
            [0, 3.57 - 0.64 * sin(Math.PI * (u + 1 / 16)), -10 * (u + 1 / 16)],
            0.014,
            oak
          );
          b.ball(0, h - 0.086, -10 * u, 0.037, 0.063, 0.037, b.k.lit);
          if (j % 2 === 0) b.glow(0, h - 0.092, -10 * u, 0.72);
        }
        b.panel(-0.31, 2.199, 0, 0.51, 1.412, b.k.cloth);
        b.panel(-0.31, 2.114, 0.023, 0.413, 0.577, b.k.clothFlag, 0, 0xd36016);
      });
  }
}
function seaBridge(b, route, k, r) {
  rails(b, route, k);
  const start = k * 40,
    sector = route.sector(start);
  for (let j = 0; j < 4; j++) {
    const f = route.frame(start + j * 10);
    place(b, route, start + j * 10, 0, -f.p.y, 0, () => {
      b.box(0, f.p.y * 0.5 - 0.36, 0, 4.56, f.p.y, 1.81, 0x908674);
      for (const s of sides) b.round(s * 2, f.p.y * 0.5 - 0.32, 0, 0.94, f.p.y, 1, 0xb29a79, 10);
      b.box(0, f.p.y - 0.58, 0, 6.79, 0.71, 1.98, ivory);
    });
    place(b, route, start + j * 10, 3.169, 0, 0, () => lamp(b));
    if (j % 2 === 0) place(b, route, start + j * 10, -3.158, 0.98, 0, () => lantern(b, 0, 0, 0, 1.3));
  }
  for (let n = 0; n < 10; n++)
    place(b, route, start + n * 4, 0, 0, 0, () => b.box(0, 0.042, 0, 0.1, 0.014, 1.85, 0xffbc56));
  if (sector === 2 || sector === 3 || k === 0 || k % 5 === 3) {
    place(b, route, start + 27, 0, 0, 0, () => {
      for (const s of sides) {
        const x = s * 3.62;
        for (const z of [-5, 0, 5]) {
          b.box(x, 3.53, z, 0.351, 7.24, 0.449, steel);
          b.box(x, 3.53, z + 0.239, 0.18, 7.16, 0.044, 0x6e9eae);
          b.box(0, 7.12, z, 7.86, 0.461, 0.443, steel);
          b.box(0, 6.99, z + 0.24, 7.296, 0.078, 0.071, 0x99c6cf);
          b.beam([x, 4.71, z], [x * 0.443, 7.12, z], 0.152, steel);
          b.ball(x * 0.64, 6.76, z, 0.121, 0.121, 0.121, b.k.lit);
        }
        for (const z of [-5, 0]) {
          b.beam([x, 0.82, z], [x, 7.12, z + 5], 0.182, steel);
          b.beam([x, 7.12, z], [x, 0.82, z + 5], 0.139, steel);
        }
        b.box(x, 7.03, 0, 0.53, 0.58, 10.6, steel);
      }
    });
  }
  if (k % 4 === 2) {
    const f = route.frame(start + 19);
    place(b, route, start + 19, k % 8 === 2 ? -35 : 42, -f.p.y, 0, () => {
      b.ball(0, -2, 0, 13, 3.5, 19, 0xc8af76);
      for (let j = 0; j < 6; j++)
        b.frame(r() * 15 - 7, 0.51, r() * 18 - 9, r() * 6, () => palm(b, r, 5 + r() * 4));
      terrace(b, 6.43, 3, ivory, 0xc06c32, r);
    });
  }
}
function lakeside(b, route, k, r) {
  const d = k * 40;
  for (let n = 0; n < 4; n++) {
    place(b, route, d + 5 + 10 * n, -8.61, -0.04, Math.PI / 2, () => {
      terrace(b, 10.17, k % 5 === 3 ? 9 : 6, ivory, 0xf7cc84, r);
      if (n === 2) chhatri(b, 0, k % 5 === 3 ? 9 : 6, 2, 2.1, ivory);
      for (let i = -4; i <= 4; i++)
        for (const y of [3.1, 5.69]) {
          b.ball(i, y, 4.382, 0.071, 0.086, 0.072, b.k.lit);
          b.glow(i, y, 4.39, 0.762);
        }
    });
    place(b, route, d + 10 * n, -4.13, 0, 0, () => lamp(b));
    if (n % 2 === 0) place(b, route, d + 10 * n, 4.059, 0, 0, () => lamp(b));
  }
  for (let n = 0; n < 20; n++) {
    place(b, route, d + 2 * n, 4.149, 0, 0, () => {
      b.box(0, 0.093, -1, 0.331, 0.189, 2.041, ivory);
      lantern(b, 0, 0.21, -1, 1.18);
    });
    for (const s of sides)
      place(b, route, d + 2 * n, s * 2.545, 0, 0, () => {
        b.box(0, 0.038, -1, 0.132, 0.012, 2.053, 0x523931);
        b.box(s * 0.311, 0.036, -1, 0.27, 0.016, 0.27, 0xb27537, Math.PI / 4);
      });
  }
  place(b, route, d + 20, 76, -0.96, -Math.PI / 2, () => {
    terrace(b, 41.15, 9, ivory, 0xf1c995, r);
    chhatri(b, 0, 9, 0, 3.38, ivory);
    for (let j = -18; j <= 18; j += 2) b.glow(j, 3.04, 4.25, 3.7);
  });
}
function cascade(b, x, top, z) {
  b.frame(x, 0, z, x <= 0 ? 0.46 : -0.46, () => {
    b.put(b.stone, 0x56605b, 0, top * 0.4, -4.6, 7.21, top * 0.873, 4.33, 0.2);
    b.put(b.stone, 0x777463, 0, top * 0.86, -2.77, 5.13, top * 0.22, 3.14, 0.16);
    for (let n = 0; n < 23; n++) {
      const a = 2.41 * n;
      b.put(
        b.stone,
        n % 3 ? 0x636456 : 0x797369,
        (n % 2 ? 1 : -1) * (4.7 + 1.81 * cos(a)),
        top * 0.31,
        2 * sin(a) - 4,
        2.65,
        top * (0.47 + 0.23 * cos(a * 2)),
        2.88,
        a
      );
    }
    for (let i = 0; i < 15; i++) {
      const x = (i % 2 ? 1 : -1) * (4.35 + 0.81 * sin(i * 3.6));
      b.put(b.stone, i % 2 ? 0x525644 : 0x787865, x, i * 0.78 - 1, -0.26, 1.78, 2.23, 1.93, i);
      b.panel(x, i * 0.78 - 0.31, 1.74, 3.91, 2.75, b.k.greenery, i * 0.12, 0x747739);
    }
    // Two separate drops. The upper streams meet a broken shelf and fan out over it.
    for (let j = 0; j < 44; j++) {
      const x = sin(2.399 * j) * (3.5 + 2.5 * cos(0.784 * j));
      const y = top * (0.39 + 0.47 * sin(5.22 * j)) - 0.47;
      if (Math.abs(x) < 1.5 && y > top * 0.41) continue;
      const z = 2.15 - (3 * y) / top + 0.72 * sin(j);
      b.put(
        b.stone,
        j % 3 ? 0x5c6364 : 0x717247,
        x,
        y,
        z,
        1.1 + 0.8 * cos(3 * j),
        1.24 + 0.69 * sin(j),
        1.13,
        j,
        0.18 * sin(j)
      );
    }
    for (let j = 0; j < 12; j++) {
      const dx = j * 0.304 - 1.64,
        lip = top * (0.89 + 0.065 * cos(j * 0.78)),
        step = top * (0.33 + 0.04 * sin(j * 2.61));
      b.panel(
        dx,
        (lip + step) * 0.5 - 0.22,
        1.13 + 0.43 * sin(j),
        0.74 + 0.13 * cos(j),
        lip - step + 1.46,
        b.k.fall,
        0,
        0xc3d9ea,
        -0.244,
        -0.083 * sin(j)
      );
      b.panel(
        dx * 1.22,
        (step - 2) * 0.5,
        3.3 + 0.41 * sin(j),
        1.04 + 0.39 * sin(j),
        step + 3.16,
        b.k.fall,
        0,
        0xcde0ef,
        -0.327,
        0.15 * sin(j)
      );
      b.put(b.stone, slate, dx, lip - 1.49, -1.31, 1.95, 1.63, 1.66, j);
      if (j % 2 === 0) {
        b.panel(dx, step, 2.58, 4, 2.83, b.k.mist);
        b.panel(dx * 1.85, -0.41 + 0.51 * cos(j), 5.12, 7.69, 5.54, b.k.mist);
      }
    }
  });
}
function mountains(b, route, k, r) {
  const d = k * 40,
    tropical = route.trip.index === 5,
    span = bridge(k);
  if (span) {
    rails(b, route, k, true);
    for (const s of sides)
      for (let n = 0; n < 20; n++) {
        const q = d + n * 2;
        place(b, route, q, s * 2.81, 0, 0, () => {
          b.box(0, -0.267, -1, 0.63, 0.54, 2.12, slate);
          if (n % 5 === 0) b.box(0, -1.886, 0, 0.87, 3.13, 1.38, slate);
          for (let a = 0; a < 3; a++) {
            const phase = (((n % 5) + a / 3) * Math.PI) / 5;
            b.box(0, -1.94 + 1.46 * sin(phase), -a * 0.67, 0.817, 0.53, 0.84, 0xb5a681, 0, 0);
          }
        });
      }
  }
  if (!tropical || k % 3 === 0)
    place(b, route, d + 13.4, 0, 0, 0.17, () => flags(b, tropical ? 3.46 : 8.27, 6.44, 1.16, tropical));
  const falls = tropical
    ? k % 4 === 2 || d === route.districts[3][0]
    : k % 4 === 0 || d === route.districts[2][0];
  if (falls) place(b, route, d + 35, -15.75, 0, 0, () => cascade(b, 0, 12 + r() * 2, 0));
  if (tropical && k % 3 === 2) place(b, route, d + 14, 0, 0, 0, () => flags(b, 3.46, 6.11, 0.73, true));
  for (let j = 0; j < 80; j++) {
    const side = j % 2 ? 1 : -1,
      q = d + r() * 40;
    const forest = side === (tropical ? -1 : 1);
    const clear = forest && ((q < 78 && q > 0) || q > route.length - 82 || (falls && tropical));
    const x = forest ? (clear ? 18 : 6.61) + 15 * r() : tropical ? 10 + 12 * r() : 18 + 8 * r();
    const y = (forest ? (x - 5) * 0.52 : tropical ? -x * 0.8 : (x - 16) * 0.61 - 4) - 1.7;
    place(b, route, q, x * side, y, 0, () => {
      if (j % 2 === 0 || forest)
        b.put(
          b.stone,
          j % 3 ? 0x636457 : 0x6d753d,
          0,
          0.06,
          0,
          1 + r() * 3,
          1.77 + 3 * r(),
          1.73 + r(),
          j,
          0,
          0.31
        );
      if (tropical) {
        if (j % 4 === 0 || forest) {
          const h = 5 + r() * 4.71;
          b.round(0, h * 0.43, 0, 0.254, h, 0.63, oak, 8);
          for (let n = 0; n < 5; n++)
            b.panel(
              1.83 * sin(n * 2.4),
              h + 0.86 * sin(j + n),
              1.79 * cos(n * 2.4),
              6.32,
              5.33,
              b.k.crown,
              n * 0.86,
              j % 3 ? 0x9aab58 : 0x7d9043,
              n * 0.41,
              n * 1.7
            );
        }
      } else {
        const h = (clear ? 4.75 : 6.7) + r() * 7.23;
        for (let n = 0; n < 2; n++)
          b.panel(0, h * 0.5, 0, h * 0.59, h, b.k.fir, j + n * 1.57, j % 2 ? 0xb7d2bd : 0xf1dfc6);
      }
    });
  }
  if (tropical && k % 2 === 0 && !falls && k !== 0 && d < route.length - 85)
    place(b, route, d + 24, -4.63, -0.25, 0, () => banyan(b, r));
  for (let n = 0; n < 16; n++) {
    const q = d + n * 2.5;
    if (!span && !(tropical && falls && n > 8)) {
      const x = 6.7 + 2.4 * (1 + sin(n * 1.79)),
        y = (x - (tropical ? 5 : 4)) * 0.58;
      place(b, route, q, tropical ? -x : x, y - 1.12, 0, () => {
        b.put(b.stone, n % 3 ? 0x606545 : 0x514a36, 0, 0.02, 0, 1.7, 1.8, 2.24, n);
        for (let t = 0; t < 3; t++)
          b.panel(
            0.65 * cos(t * 2.1),
            1.67,
            0.64 * sin(t * 2.1),
            3.8,
            2.56,
            b.k.greenery,
            n + t,
            0x99a85b
          );
        if (n % 3 === 1 && !(q > 26 && q < 82)) {
          const h = 4.85 + 2.28 * cos(n * 2.77);
          if (tropical) {
            b.round(0, h * 0.5, 0, 0.185, h, 0.74, oak, 8);
            for (let a = 0; a < 4; a++)
              b.panel(
                1.15 * cos(a * 1.57),
                h,
                1.15 * sin(a * 1.57),
                5.52,
                4.5,
                b.k.crown,
                a * 0.79,
                0x97ae58
              );
          } else
            for (let a = 0; a < 2; a++)
              b.panel(0, h * 0.5, 0, h * 0.59, h, b.k.fir, n + a * 1.57, 0xa0bfa1);
        }
      });
    }
    if (!span) {
      for (const s of sides)
        place(b, route, q, s * (3.57 + r()), -0.173, 0, () => {
          b.put(
            b.stone,
            n % 3 ? 0x787061 : 0x525733,
            0,
            0,
            0,
            0.39 + r() * 0.437,
            0.27 + r() * 0.49,
            0.56 + r(),
            n
          );
          if (n % 3 === 0) b.panel(0, 0.299, 0, 0.93, 0.847, b.k.greenery, 0, 0x92983f);
        });
    }
    if (tropical)
      place(b, route, q, 3.43, 0, 0, () => {
        b.box(0, 0.194, 0, 0.35, 0.426, 2.61, n % 2 ? ivory : 0x983c23);
        if (n % 4 === 0) lantern(b, 0, 0.443, 0, 1.28);
      });
  }
}

// Distant silhouettes are real buildings anchored off the rideable surface.
function landmarks(b, route, k) {
  const id = route.trip.index,
    length = route.length;
  const build = (d, x, fn, turn = 0, y = 0) => {
    if (k === Math.floor(d / 40)) place(b, route, d, x, y, turn, fn);
  };
  const every = (step, start, fn) => {
    for (let d = start; d < length - 125; d += step) fn(d);
  };
  if (id === 1) {
    every(560, 83, (d) => build(d, 15.9, () => shrine(b, 1), -0.41));
    build(length + 18, 15, () => shrine(b, 1), -0.417);
  } else if (id === 2 || id === 5) {
    const side = id === 2 ? 1 : -1;
    const temple = (d) =>
      build(
        d,
        side * 12.4,
        () => {
          b.box(0, -2.85, 0, 15.21, 5.714, 14.15, 0x85755f);
          for (let a = 0; a < 17; a++) {
            b.box(0, -0.166 * a, 7.19 + 0.266 * a, 6.36, 0.24, 0.315, a % 2 ? 0xbfa77f : 0xaa9571);
            for (const s of sides)
              if (a % 3 === 0) lantern(b, s * 2.91, 0.16 - 0.166 * a, 7.19 + 0.266 * a, 1.51);
          }
          for (let n = 0; n < 39; n++) {
            const x = (n % 2 === 0 ? 1 : -1) * (3.52 + 3.5 * abs(sin(n * 6.1)));
            b.put(
              b.stone,
              n % 3 ? 0x796b57 : 0x677035,
              x,
              -1.89 + 1.26 * sin(n),
              7.23 + cos(n * 3) * 0.926,
              1.1,
              1.17,
              1.32,
              n
            );
          }
          shrine(b, id);
        },
        side * -0.217,
        2.04
      );
    temple(62);
    temple(length + 13);
    every(360, 244, (d) =>
      build(d, side * 9.78, () => chhatri(b, 0, 0, 0, 2.237, id === 2 ? slate : cream), 0, 2.12)
    );
  } else if (id === 3) {
    const palace = (d) =>
      build(
        d,
        21.12,
        () => {
          golden(b);
          b.box(-13, 0.54, 0, 10, 0.57, 3.65, ivory);
          for (const s of sides)
            for (let j = 0; j < 8; j++) {
              b.round(-10 - j, 0.96, s * 1.72, 0.104, 1.17, 1, brass, 7);
              lantern(b, -10 - j, 1.53, s * 1.72, 1.02);
            }
        },
        -0.04,
        -route.at(d).y
      );
    palace(58);
    palace(length + 12);
    every(260, 196, (d) =>
      build(
        d,
        12.78,
        () => {
          b.round(0, -0.34, 0, 5.11, 1.38, 1, cream, 16);
          chhatri(b, 0, 0.36, 0, 2.836, b.k.gold);
          for (let n = 0; n < 20; n++)
            lantern(b, 4.63 * sin((n * tau) / 20), 0.373, 4.63 * cos((n * tau) / 20), 1.17);
        },
        0,
        -route.at(d).y
      )
    );
  } else {
    const tower = (d) =>
      build(
        d,
        22,
        () => {
          b.ball(0, -2.351, 0, 13.21, 4.19, 17.51, 0xb48b61);
          beacon(b);
          terraceAt(b, -6, 4, ivory);
        },
        -0.29,
        -route.at(d).y
      );
    tower(102);
    tower(route.districts[5][0] + 55);
    tower(length + 31);
  }
}
function terraceAt(b, x, z, color) {
  b.frame(x, 1.12, z, 0, () => terrace(b, 5.22, 3, color, 0xd17f46, randomSeed(7362)));
}
function detail(b, route, k, r) {
  const id = route.trip.index,
    d = k * 40;
  if (id === 2 || id === 5)
    for (let n = 0; n < 4; n++) {
      place(b, route, d + n * 10, id === 2 ? 3.05 : 3.39, 0, 0, () => {
        b.round(0, 0.369, 0, 0.181, 0.75, 0.71, slate, 7);
        b.round(0, 0.784, 0, 0.212, 0.078, 1.05, brass, 8);
        lantern(b, 0, 0.83, 0, 1.24);
      });
    }
  const n = route.districts.findIndex((entry) => entry[0] === d);
  if (n >= 0) {
    const s = id === 2 ? 1 : -1;
    place(
      b,
      route,
      d + (id === 1 ? 8.72 : 8.17),
      s * [0, 5.23, 4.56, 4, 3.4, 3.49][id],
      0,
      -s * 0.36,
      () => {
        for (const x of [-0.956, 0.956]) b.round(x, 1.057, 0, 0.061, id === 1 ? 2.83 : 2.13, 1, oak, 9);
        const height = id === 1 ? 2.02 : 1.64;
        b.box(0, height, 0, 2.32, 0.71, 0.077, brass);
        b.panel(0, height, 0.051, 2.25, 0.632, b.k.posters[n]);
        b.panel(0, height, -0.051, 2.25, 0.632, b.k.posters[n], Math.PI);
        if (id !== 1) for (const x of [-1, 1]) lantern(b, x, 0.086, 0.21, 0.78);
      }
    );
  }
  if (id === 4) return;
  for (let j = 0; j < 84; j++) {
    const q = d + 40 * r(),
      s = id === 1 ? 1 : id === 3 ? -1 : j % 2 ? 1 : -1;
    const x = s * ([0, 4.41, 3.293, 3.936, 0, 3.519][id] + r() * 0.43);
    if ((id === 2 || id === 5) && bridge(k)) continue;
    if (id === 2) {
      const sideSample = randomSeed(683 + k * 331 + j);
      const patch = route.frame(q).offset(s * (2.98 + sideSample() * 0.84), 0.11);
      const scale = 0.36 + sideSample() * 0.87;
      b.panel(patch.x, patch.y, patch.z, scale, scale * 0.72, b.k.meadow, j * 1.76);
      if (j % 2 === 0)
        b.panel(patch.x, patch.y, patch.z, scale, scale * 0.72, b.k.meadow, j * 1.76 + 1.57);
      const edge = route.frame(q).offset(s * (2.47 + sideSample() * 0.95), 0.016);
      const w = 0.029 + 0.31 * sideSample() ** 3;
      b.put(b.stone, j % 3 ? 0x8e8067 : 0x68614f, edge.x, edge.y, edge.z, w, w * 0.57, w * 1.29, j);
      continue;
    }
    const p = route.frame(q).offset(x, 0.173);
    if (id === 1 || id === 3) {
      if (j % 3) continue;
      b.round(p.x, p.y, p.z, 0.175, 0.38, 1.39, 0x993f20, 8);
      p.y += 0.415;
    }
    const size = 0.37 + r() * 0.43;
    b.panel(
      p.x,
      p.y,
      p.z,
      size,
      size * 0.91,
      b.k.flowers,
      r() * 1.19,
      id === 2 && j % 3 === 0 ? 0xffc3db : 0xffffff
    );
    if (id === 2 || id === 5) b.panel(p.x, p.y, p.z, 0.86, 0.75, b.k.greenery, j, 0x8eac54);
  }
}
function fireworks(scene) {
  const count = 312,
    p = new Float32Array(count * 3),
    colors = [],
    r = randomSeed(904),
    dirs = [];
  for (let j = 0; j < count; j++) {
    const y = 2 * r() - 1,
      a = r() * tau,
      w = Math.sqrt(1 - y * y);
    dirs.push(V(w * sin(a), y, w * cos(a)).multiplyScalar(6 + r() * 6));
    colors.push(...new T.Color([0xffca52, 0xff5a2a, 0xffe9dc, 0xff9cac][Math.floor(j / 78)]).toArray());
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const sparks = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.29,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexColors: true,
      depthWrite: false,
      fog: false,
    })
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  return (route, d, t) => {
    const age = t % 7.8;
    sparks.visible = age < 3.1;
    if (!sparks.visible) return;
    for (let j = 0; j < count; j++) {
      const n = Math.floor(j / 78),
        u = Math.max(0, age - n * 0.367);
      const origin = route.frame(d + 68).offset(15 + n * 11, 19 + 7 * sin(n * 4) - 3 * u * u);
      origin.addScaledVector(dirs[j], 1 - Math.exp(-u * 2.141)).toArray(p, j * 3);
    }
    geo.attributes.position.needsUpdate = true;
    sparks.material.opacity = Math.min(1, (3.1 - age) * 0.93);
  };
}
export function landscapes(scene, kit, route) {
  const trip = route.trip,
    area = trip.index;
  prepare(kit, trip);
  const sections = new Map(),
    spark = area === 3 ? fireworks(scene) : null;
  const builder = [null, tropical, mountains, lakeside, seaBridge, mountains][area];
  return (d, t, level) => {
    const first = Math.floor(d / 40);
    const range = [3, 3, 4, 5][level];
    for (const [k, section] of sections)
      if (abs(k - first) > range + 1) {
        section.removeFromParent();
        section.traverse((obj) => {
          if (obj.isInstancedMesh) obj.dispose();
          else if (obj.isMesh) obj.geometry.dispose();
        });
        sections.delete(k);
      }
    for (let k = first - range; k <= first + range; k++) {
      if (sections.has(k)) continue;
      const root = group(scene),
        b = new CityBatch(root, kit),
        r = randomSeed(183354 + k * 377 + area * 431);
      ground(root, route, kit, k);
      builder(b, route, k, r);
      landmarks(b, route, k);
      detail(b, route, k, r);
      b.finish(true, true);
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        o.matrixAutoUpdate = false;
        if (o.isInstancedMesh) {
          o.computeBoundingSphere();
          o.userData.casts = o.castShadow;
        }
      });
      sections.set(k, root);
    }
    for (const [k, root] of sections) {
      const delta = abs(k * 40 + 20 - d);
      root.visible = delta < range * 40 + 20;
      for (const o of root.children) o.castShadow = !!o.userData.casts && delta < 34;
    }
    kit.fall.map.offset.y = t * 0.726;
    kit.water.map.offset.y = -t * 0.146;
    spark?.(route, d, t);
  };
}
