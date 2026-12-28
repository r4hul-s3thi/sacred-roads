import * as T from '../vendor/three.module.min.js';
import { randomSeed } from './materials.js';
import { tau } from './model.js';
import { lane, districts } from './river-route.js';
import { choose, oak, brass, cream, place, lantern } from './ghat-architecture.js';
export function promenade(b, route, k) {
  const start = k * 40,
    r = randomSeed(9893 + k * 37);
  const key = route.sector(start + 20),
    district = districts[key];
  for (let i = 0; i < 24; i++) {
    const step = 40 / 24,
      d = start + (i + 0.5) * step,
      F = route.frame(d);
    const brick = i % 2 ? 0xc18d65 : 0xb17c57;
    place(b, route, d, -3.9, 0.02, 0, () => {
      b.box(0, 0.084, 0, 2.49, 0.164, step + 0.066, i % 2 ? 0xca9876 : 0xc79266);
      b.box(-0.71, 0.242, 0, 1.82, 0.24, step + 0.13, brick);
    });
    const width = 3.72 + lane(d) * 8;
    if (((i < 9 || i >= 19) && key !== 4) || lane(d) > 0.2) {
      place(b, route, d, 2.74, 0, 0, () => {
        b.box(0, 0.164, 0, 0.346, 0.36, step + 0.062, brick);
        b.box(0, 0.366, 0, 0.42, 0.091, step + 0.074, 0xe5ba84);
        if (i % 4 === 0) {
          b.box(0, 0.42, 0, 0.482, 0.28, 0.48, brick);
          b.box(0, 0.59, 0, 0.55, 0.087, 0.538, 0xe0b880);
          if (i % 8 === 0) lantern(b, 0, 0.63, 0, 0.893);
          else b.round(0, 0.734, 0, 0.191, 0.258, 0.5, district[4], 8);
        }
      });
    } else if (i % 3 === 0) {
      place(b, route, d, width - 0.45, 0.008, 0, () => lantern(b, 0, 0, 0, 1.4));
    }
    if (i === 17 && key !== 4 && lane(d) < 0.2) {
      place(b, route, d, 5.31, -0.481, 0, () => {
        b.round(0, -0.566, 0, 1.69, 1.15, 1, brick, 10);
        b.round(0, 0.014, 0, 1.83, 0.079, 1, 0xe8ad76, 10);
        b.round(0, 1.51, 0, 0.051, 3.05, 1, oak, 8);
        b.round(0, 3.136, 0, 1.728, 0.53, 0.14, k % 2 ? 0xea7a19 : 0xe1b16a, 12);
        b.round(0, 2.87, 0, 1.72, 0.123, 1, 0xbc3317, 12);
        b.ball(0, 3.518, 0, 0.092, 0.195, 0.092, brass);
        for (let z = 0; z < 12; z++)
          b.beam(
            [1.73 * Math.cos((z * tau) / 12), 2.88, 1.73 * Math.sin((z * tau) / 12)],
            [0, 3.47, 0],
            0.034,
            cream
          );
      });
    }
  }
  const floats = key === 9 || key === 4 ? 68 : 20;
  for (let i = 0; i < floats; i++) {
    const f = route.frame(start + 40 * r()),
      p = f.offset(11 + r() ** 2 * 13 + 8 * lane(start + 20));
    lantern(b, p.x, 0.017, p.z, 0.58 + r() * 0.46);
  }
  for (let i = 0; i < 246; i++) {
    const d = start + 40 * r(),
      x = (i % 4 ? -1 : 1) * (2.86 - r() ** 3 * 2.66),
      f = route.frame(d),
      p = f.offset(x, 0.046 - 0.005 * x * x),
      a = 0.01 + r() * 0.033;
    b.put(
      b.stone,
      choose(r, [0xde6024, 0xff9225, 0xffb209, 0x5c5b20, 0x7a6220]),
      p.x,
      p.y,
      p.z,
      a * 0.61,
      0.007,
      a,
      r() * tau,
      0,
      f.slope
    );
  }
}
// Connect each landing with a continuous stepped ribbon. Each course has its own
// riser and shadowed lip, all submitted as one mesh per section.
export function paving(root, route, kit, k) {
  const start = k * 40,
    area = route.sector(start + 20);
  const rows = [
    [-13, -0.04, 0.28],
    [-5, -0.04, 0.33],
    [-2.85, -0.01, 0.51],
    [-2.5, 0.002, 0.68],
    [-1.9, 0.016, 0.89],
    [-1, 0.027, 0.91],
    [0, 0.034, 1],
    [1, 0.027, 0.96],
    [2.18, 0.01, 0.84],
    [2.75, 0.002, 0.65],
  ];
  rows.push([3.61, 0.001, 0.89]);
  for (let i = 0; i < 18; i++) {
    const x = 3.61 + i * 0.367,
      y = -(i + 1) * 0.161;
    rows.push([x, y, 0.32], [x + 0.352, y, 0.94 - i * 0.012], [x + 0.367, y, 0.96]);
  }
  rows.push([10.3, -4.81, 0.21]);
  const n = rows.length,
    vertices = [],
    colors = [],
    uv = [],
    idx = [];
  const tint = new T.Color();
  for (let i = 0; i <= 40; i++) {
    const d = start + i,
      f = route.frame(d),
      inland = lane(d);
    for (let j = 0; j < n; j++) {
      let [x, y, light] = rows[j];
      if (x > 3) x += inland * 8;
      if (j >= 11) y *= (f.p.y + 0.38) / 2.3;
      const p = f.offset(x, y);
      vertices.push(p.x, p.y, p.z);
      uv.push(x / 5.46, d / 10.92);
      tint.setRGB(light, light * 0.96, light * 0.89);
      if (area === 4 && j >= 11)
        tint.multiply(
          new T.Color(
            (j - 11) % 3 === 0 ? (Math.floor((j - 11) / 3) % 2 ? 0xb12410 : 0xfffaf4) : 0xffdfc6
          )
        );
      tint.multiplyScalar(1 - inland * 0.49);
      if (j <= 10) {
        // Ambient contact shading under arcades and at the foot of the wall.
        const wall = Math.max(0, 1 - Math.abs(x - 2.7) * 2);
        const branch = Math.max(0, Math.cos(d * 0.317 - 0.67 - x * 0.47));
        tint.multiplyScalar((1 - 0.292 * wall) * (1 - 0.43 * branch * Math.max(0, 0.5 - 0.263 * x)));
      }
      colors.push(...tint.toArray());
      const a = i * n + j;
      if (i && j) idx.push(a - n - 1, a - n, a, a - n - 1, a, a - 1);
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, array, count] of [
    ['position', vertices, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(array, count));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ground = new T.Mesh(geo, kit.road);
  ground.receiveShadow = true;
  ground.layers.enable(1);
  root.add(ground);
}
