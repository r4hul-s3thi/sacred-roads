import { randomSeed } from './materials.js';
import { V, tau } from './model.js';
import { lane, districts, gateways } from './river-route.js';

export const oak = 0x58321e,
  brass = 0xe29536,
  cream = 0xffdda1;
export const choose = (r, a) => a[Math.floor(r() * a.length)];
export function place(b, route, d, x, y, offset, fn) {
  const f = route.frame(d),
    p = f.offset(x, y);
  b.frame(p.x, p.y, p.z, f.yaw + offset, fn);
}
export function lantern(b, x, y, z, size = 1) {
  b.round(x, y + 0.049 * size, z, 0.138 * size, 0.094 * size, 1.32, 0x8f3f1c, 8);
  b.ball(x, y + 0.168 * size, z, 0.043 * size, 0.099 * size, 0.043 * size, b.k.lit);
  b.glow(x, y + 0.157 * size, z, 0.94 * size);
}
export function chhatri(b, x, y, z, w, tint) {
  b.frame(x, y, z, 0, () => {
    b.round(0, 0.14 * w, 0, w, 0.28 * w, 1, tint, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      b.round(0.78 * w * Math.cos(a), w, 0.78 * w * Math.sin(a), 0.082 * w, 1.54 * w, 1, tint, 8);
    }
    b.round(0, 1.79 * w, 0, w * 1.15, 0.186 * w, 1, cream, 8);
    b.round(0, 1.99 * w, 0, w * 1.23, 0.24 * w, 0.45, tint, 8);
    b.ball(0, 2.13 * w, 0, w * 0.84, w * 0.78, w * 0.84, tint);
    b.round(0, 2.95 * w, 0, w * 0.23, w * 0.64, 0.12, brass, 8);
  });
}
function temple(b, flags, x, y, z, h, tint) {
  const s = h / 19;
  b.frame(x, y, z, 0, () => {
    for (let i = 0; i < 4; i++)
      b.box(
        0,
        (0.3 + i * 0.53) * s,
        0,
        (9 - i * 0.7) * s,
        0.55 * s,
        (9 - i * 0.7) * s,
        i % 2 ? tint : cream
      );
    b.box(0, 4.52 * s, 0, 6.66 * s, 5.04 * s, 6.66 * s, tint);
    for (let i = 0; i < 4; i++)
      b.frame(0, 0, 0, (i * tau) / 4, () => {
        b.panel(0, 4.55 * s, 3.346 * s, 5.93 * s, 4.78 * s, b.k.bay, 0, tint);
        for (const side of [-1, 1])
          b.box(side * 3.12 * s, 4.7 * s, 3.44 * s, 0.47 * s, 5.1 * s, 0.43 * s, cream);
      });
    for (let i = 0; i < 4; i++)
      b.box(
        0,
        (7 + i * 0.32) * s,
        0,
        (7.7 - 0.32 * i) * s,
        0.299 * s,
        (7.7 - 0.32 * i) * s,
        i % 2 ? tint : cream
      );
    for (let i = 0; i < 13; i++) {
      const y0 = (8.25 + 0.68 * i) * s,
        r = (3.32 - 0.064 * i - 0.0114 * i * i) * s;
      b.round(0, y0, 0, r, 0.89 * s, 0.926, tint, 12);
      b.round(0, y0 + 0.31 * s, 0, r + 0.086 * s, 0.112 * s, 1, i % 3 === 0 ? cream : tint, 12);
    }
    for (let i = 0; i < 12; i++)
      b.frame(0, 0, 0, (i * tau) / 12, () => {
        const p = (j) => [0, (8 + 0.68 * j) * s, (3.36 - 0.064 * j - 0.0114 * j * j) * s];
        for (let n = 0; n < 12; n += 4) b.beam(p(n), p(n + 4), 0.19 * s, i % 3 ? tint : cream, 0.78);
      });
    for (let i = 0; i < 4; i++)
      b.round(
        0,
        (16.95 + 0.34 * i) * s,
        0,
        (1.27 - i * 0.22) * s,
        0.32 * s,
        0.85,
        i % 2 ? tint : brass,
        12
      );
    b.ball(0, 18.54 * s, 0, 0.44 * s, 0.52 * s, 0.44 * s, brass);
    b.round(0, 19.91 * s, 0, 0.058 * s, 2.64 * s, 1, brass, 8);
    flags.push({ p: V(0, 21.14 * s, 0).applyMatrix4(b.base), h: s * 1.91 });
  });
}
function haveli(b, route, d, x, w, h, col, trim, r, palace, flip = false) {
  place(b, route, d, x, 0, flip ? -Math.PI / 2 : Math.PI / 2, () => {
    const deep = flip ? 4.42 : 10,
      front = deep / 2;
    b.box(0, (h - 5) / 2, 0, w, h + 5, deep, col);
    for (const face of [0, -1, 1])
      b.frame(0, 0, 0, (face * Math.PI) / 2, () => {
        const ww = face ? deep : w,
          zz = face ? w / 2 : front;
        b.panel(0, h * 0.5, zz + 0.012, ww * 0.965, h * 0.97, b.k.bay, 0, col);
        for (const side of [-1, 1])
          b.box(side * (ww / 2 - 0.176), h * 0.5, zz + 0.013, 0.337, h, 0.411, trim);
        for (let j = 1; j <= 3; j++) {
          const y = (h * j) / 3;
          b.box(0, y, zz, ww + 0.44, 0.22, 0.97, trim);
          b.box(0, y - 0.19, zz, ww + 0.33, 0.136, 0.74, 0x874922);
        }
      });
    b.box(0, h + 0.47, 0, w + 0.16, 0.87, deep + 0.15, col);
    b.box(0, h + 0.91, 0, w + 0.31, 0.118, deep + 0.32, trim);
    if (palace || r() < 0.34) chhatri(b, w * 0.29, h + 0.92, front - 1.58, 1.55, trim);
    else if (r() < 0.52) b.box(-1, h + 1.36, -1.74, w * 0.56, 2.54, 3.41, col);
    if (!palace && r() < 0.57)
      for (let j = 0; j < 3; j++) {
        b.panel(-2.46 + 1.63 * j, h * 0.6, front + 0.56, 1.36, h * 0.19, b.k.cloth, 0, 0xffffff, -0.11);
      }
    for (let j = 0; j < (palace ? 2 : 1); j++) {
      const y = (h * (j + 1)) / 3;
      b.box(0, y, front + 0.5, w * 0.87, 0.287, 1.48, col);
      for (const s of [-1, 1]) {
        b.box(0, y + 0.87, front + 1.1, w * 0.87, 0.128, 0.189, trim);
        b.box(s * w * 0.409, y + 1.71, front + 1.1, 0.222, 3.53, 0.22, col);
      }
      for (let q = 0; q < 17; q++)
        b.box(w * 0.05 * (q - 8), y + 0.47, front + 1.12, 0.101, 0.89, 0.1, trim);
      b.box(0, y + 3.45, front + 0.68, w * 0.91, 0.227, 1.44, col);
    }
  });
}
export function skyline(b, route, k, flags) {
  const start = k * 40,
    key = route.sector(start + 20),
    zone = districts[key],
    r = randomSeed(12891 + k * 733);
  for (let j = 0; j < 4; j++) {
    const d = start + 5 + j * 10,
      palace = key === 7 || key === 3;
    const col = choose(r, [zone[3], zone[4], zone[5], 0xedc393, 0xd98a64, 0xf2b475]);
    const trim = choose(r, [zone[4], 0xeabb8a, 0xffd594]);
    haveli(
      b,
      route,
      d,
      -10.6 - r() * 2.5,
      10.35,
      7.54 + r() * 7.52 + (palace ? 5 : 0),
      col,
      trim,
      r,
      palace
    );
    if (lane(d) > 0.44)
      haveli(b, route, d, 6.11 + lane(d) * 1.34, 10.17, 6.5 + r() * 5, zone[5], trim, r, false, true);
    if (palace && j === 1) {
      place(b, route, d, -7, 0, 0, () => {
        b.round(0, 5.58, 0, 2.97, 16.4, 1, zone[3], 12);
        for (let a = 0; a < 6; a++)
          b.round(0, 12.69 + a * 0.282, 0, 3.02 + a * 0.093, 0.25, 1, a % 2 ? zone[3] : zone[4], 12);
        for (let a = 0; a < 15; a++)
          b.box(
            3.04 * Math.cos((a * tau) / 15),
            14.41,
            3.04 * Math.sin((a * tau) / 15),
            0.83,
            0.88,
            0.67,
            zone[4],
            (-a * tau) / 15
          );
        chhatri(b, 0, 14, 0, 2.33, zone[4]);
      });
    }
  }
  const special = key === 9 || key === 4;
  if (k % 3 === 1)
    place(b, route, start + 13, -16.43, 0, 0, () => {
      b.box(0, 7, 0, 5.84, 21, 6.12, zone[3]);
      chhatri(b, 0, 17.55, 0, 3.21, zone[4]);
    });
  if (k % 3 !== 0 || special || k === 0)
    place(b, route, start + (k === 1 ? 26 : 29), -9.41, 0, 0, () => {
      temple(
        b,
        flags,
        0,
        7.77,
        0,
        k === 1 ? 14.32 : (special ? 19 : 11) + r() * 10,
        choose(r, [0xdc8a55, 0xf1bd88, 0x9e5436, 0xe3ae6e])
      );
    });
  if (!lane(start + 24) && k % 3 !== 0)
    place(b, route, start + 24, 7.55, -2.9, 0, () => {
      b.round(0, 1.22, 0, 2.18, 3.522, 1, zone[3], 12);
      chhatri(b, 0, 2.94, 0, 1.91, zone[4]);
    });
  if (k === 2 || (special && k % 2 === 0))
    place(b, route, start + 14, 7.96, -1.73, 0, () =>
      temple(b, flags, 0, 0, 0, k === 2 ? 12.6 : 13.5, zone[4])
    );
}

export function banyan(b, r) {
  const bark = 0x583322;
  b.round(0, 2.33, 0, 0.47, 5.18, 0.57, bark, 9);
  for (let i = 0; i < 22; i++) {
    const a = (i * tau) / 22;
    b.beam(
      [0.525 * Math.sin(a), 0.16, 0.525 * Math.cos(a)],
      [0.285 * Math.sin(a + 0.266), 4.68, 0.285 * Math.cos(a + 0.266)],
      0.087,
      i % 2 ? 0x583628 : 0x6b4832,
      0.42
    );
  }
  for (let i = 0; i < 17; i++) {
    const x = r() * 5.54;
    b.panel(
      x,
      5.71 + r() * 1.68 - 0.16 * x,
      -2 + r() * 4.4,
      4.62,
      4.77,
      b.k.crown,
      r() * 3,
      choose(r, [0x6d7628, 0xa09235, 0xafad6d, 0x646328]),
      r() * 1.74
    );
  }
  for (let j = 0; j < 14; j++)
    b.panel(r() * 0.92, r() * 1.86, -1.2 + 2 * r(), 1.31, 1.41, b.k.greenery, r() * 2, 0x666f2f);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.41;
    b.frame(0, 0, 0, a, () => {
      const t = r() * 1.6 + 2.33,
        y = r() * 1.85 + 4.38;
      b.beam([0, y - 2.63, 0], [t * 0.51, y - 1.073, 0.12], 0.193, bark, 0.61);
      b.beam([t * 0.51, y - 1.073, 0.12], [t, y, 0], 0.118, bark, 0.39);
      b.beam([0, 0.74, 0], [0.76, 0.04, 0.051], 0.21, bark, 0.38);
      for (let n = 0; n < 3; n++)
        b.beam(
          [t * 0.61 + n * 0.109, y - 0.89 + n * 0.078, 0],
          [t * 0.61 + n * 0.116, y - 1.87 - 0.9 * r(), 0],
          0.015,
          bark
        );
      for (let j = 0; j < 7; j++)
        b.panel(
          t + r() * 1.8 - 1,
          y + 0.67 * r(),
          r() - 0.5,
          3.38 + 2.15 * r(),
          2.76 + 2 * r(),
          j % 4 ? b.k.crown : b.k.greenery,
          r() * tau,
          choose(r, [0x929037, 0xe3b850, 0x776520, 0x6b762a, 0x776332]),
          0.51 * r() - 0.24,
          j * 0.86
        );
    });
  }
}
function festoon(b, x, y, z, w) {
  for (let j = 0; j <= 52; j++) {
    const a = j / 52,
      dy = -0.313 * Math.abs(Math.sin(a * tau));
    b.put(
      b.stone,
      j % 5 < 2 ? 0xf38610 : 0xffb619,
      x,
      y + dy,
      z + w * (a - 0.5),
      0.069,
      0.078,
      0.076,
      j,
      j * 0.57
    );
  }
}
export function stall(b, index) {
  b.box(0, 0.573, 0, 1.36, 1.08, 3.65, oak);
  b.box(0, 1.131, 0, 1.42, 0.123, 3.73, 0x9a4e23);
  for (const s of [-1, 1])
    for (const u of [-1, 1]) b.round(s * 0.61, 1.59, u * 1.72, 0.051, 3.16, 1, oak, 8);
  b.panel(0.84, 0.647, 0, 3.65, 0.93, b.k.cloth, Math.PI / 2);
  b.panel(0.064, 3.08, 0, 4.44, 2.98, b.k.cloth, Math.PI / 2, 0xffffff, -1.26);
  b.panel(1.459, 2.543, 0, 4.44, 0.32, b.k.cloth, Math.PI / 2);
  b.panel(1.492, 2.569, 0, 2.63, 0.658, b.k.shop[index], Math.PI / 2);
  festoon(b, 1.186, 2.333, 0, 3.82);
  for (let j = 0; j < 9; j++) {
    const z = -1.48 + j * 0.363;
    b.round(0.417, 1.313, z, 0.138, 0.23, 1.17, brass, 8);
    if (index === 1) b.panel(0.41, 1.596, z, 0.61, 0.6, b.k.flowers, Math.PI / 2);
    else {
      b.ball(-0.24, 1.507, z, 0.214, 0.31, 0.203, j % 2 ? 0xa34e1f : 0xcd8c4d);
      b.round(-0.24, 1.787, z, 0.13, 0.123, 0.87, brass, 8);
    }
  }
}
export function lamp(b) {
  b.round(0, 1.78, 0, 0.055, 3.54, 1, 0x372720, 8);
  for (let i = 0; i < 4; i++) b.round(0, 0.117 + i * 0.13, 0, 0.176 - i * 0.027, 0.13, 0.91, brass, 8);
  b.round(0, 3.41, 0, 0.17, 0.131, 0.56, oak, 8);
  b.round(0, 3.676, 0, 0.129, 0.385, 1.32, b.k.lit, 6);
  b.round(0, 3.929, 0, 0.24, 0.198, 0.21, oak, 8);
  b.ball(0, 4.104, 0, 0.048, 0.11, 0.048, brass);
  for (let i = 0; i < 4; i++)
    b.beam(
      [0.117 * Math.cos(i * 1.571), 3.46, 0.117 * Math.sin(i * 1.571)],
      [0.18 * Math.cos(i * 1.571), 3.895, 0.18 * Math.sin(i * 1.571)],
      0.02,
      oak
    );
  b.glow(0, 3.67, 0.15, 1.64);
}
// Scalloped sandstone arch, built as a ring of individual voussoirs.
// The lower gap stays considerably wider than the steering envelope.
function passage(b, zone, fort) {
  const width = 3.34,
    y0 = 3.68;
  for (const side of [-1, 1]) {
    const x = side * 3.46;
    b.box(x, y0 * 0.54, 0, 0.96, y0 * 1.08, 1.78, zone[3]);
    for (let j = 0; j < 4; j++)
      b.box(
        x,
        [0.38, 0.83, 3.36, 3.62][j],
        0,
        1.15,
        j === 0 ? 0.76 : 0.186,
        1.91,
        j % 2 ? zone[4] : zone[3]
      );
    b.round(x - side * 0.33, 2.08, 0.855, 0.217, 2.46, 1, zone[4], 8);
    if (fort) chhatri(b, x, 7.93, 0, 1.27, zone[4]);
  }
  const point = (a) => [width * Math.cos(a), y0 + 2.48 * Math.sin(a)];
  for (let i = 0; i < 31; i++) {
    const a = ((i + 0.5) * Math.PI) / 31,
      [x, y] = point(a);
    const h = 7.16 - y;
    b.box(x, y + h * 0.5, 0, 0.199 + Math.sin(a) * 0.337, h, 1.48, zone[3]);
    for (const s of [-1, 1]) {
      b.box(
        x,
        y,
        s * 0.81,
        0.386,
        0.47 + 0.104 * Math.cos(a * 14),
        0.26,
        i % 3 ? zone[4] : cream,
        0,
        a - Math.PI * 0.5
      );
      if (i % 2 === 0) b.ball(x, y + 0.042, s * 0.97, 0.072, 0.081, 0.066, brass);
    }
  }
  for (let j = 0; j < 4; j++)
    b.box(0, 7.04 + j * 0.244, 0, 8.33 + j * 0.191, 0.254, 1.87 + 0.142 * j, j % 2 ? zone[3] : zone[4]);
  for (let j = 0; j < 17; j++) b.box((j - 8) * 0.494, 8.199, 0, 0.343, 0.54, 0.693, zone[3]);
  b.panel(0, 6.75, 0.996, 2.88, 0.72, b.k.boards[districts.indexOf(zone)]);
}
export function street(b, route, k) {
  const start = k * 40,
    key = route.sector(start + 20),
    zone = districts[key],
    r = randomSeed(7736 + k * 621);
  if (gateways.includes(k))
    place(b, route, start + 12, 0, 0, 0, () => passage(b, zone, key === 3 || key === 7));
  if (lane(start + 20) > 0.66) {
    for (let j = 0; j < 3; j++) {
      const d = start + 4 + 12 * j;
      place(b, route, d, 0, 0, 0.192, () => {
        let prev;
        for (let n = 0; n <= 24; n++) {
          const x = n * 0.4 - 4.7,
            h = 5.86 - 0.76 * Math.sin((Math.PI * n) / 24);
          const next = [x, h, 0];
          if (prev) b.beam(prev, next, 0.016, oak);
          if (n > 0 && n < 24) {
            const c = choose(r, [0xd35d1b, 0xf1b339, 0xeebd76, 0xad2036, 0x067279]);
            b.panel(
              x,
              h - 0.224,
              0.014,
              0.362,
              0.429,
              b.k.cloth,
              0,
              c,
              r() * 0.34 - 0.141,
              r() * 0.215 - 0.126
            );
          }
          prev = next;
        }
      });
    }
  }
  if (key === 8) {
    for (let j = 0; j < 3; j++)
      place(b, route, start + 7 + j * 11, 4.84, -0.93, 0, () => {
        b.round(0, 0.72, 0, 0.089, 2.56, 1, oak, 8);
        for (let n = 0; n < 12; n++) b.round(0, 1.37 + n * 0.027, 0, 0.121, 0.028, 1, 0xc68341, 8);
        b.beam([0, 1.5, 0], [5.73, -1, 2.57], 0.031, oak);
      });
  }
  for (let j = 0; j < 10; j++) {
    const d = start + 2 + 4 * j;
    place(b, route, d, -5.59, 0.2, 0, () => {
      if (j === 4 || j === 8) {
        stall(b, j === 4 ? key % 3 : 1);
      } else {
        b.box(-0.348, 2.143, 0, 1.63, 4.46, 4.14, zone[3]);
        b.panel(0.489, 1.765, 0, 3.76, 3.424, b.k.bay, Math.PI / 2, zone[4]);
        b.box(0.49, 3.811, 0, 1.54, 0.33, 4.37, zone[4]);
        b.box(0.34, 3.404, 0, 1.52, 0.37, 4.21, zone[3]);
        for (let s of [-1, 1]) {
          b.round(0.95, 1.671, s * 1.704, 0.181, 3.29, 1, zone[4], 8);
          for (let l = 0; l < 5; l++)
            b.round(
              0.95,
              [0.265, 0.47, 2.72, 2.86, 3.054][l],
              s * 1.704,
              0.261,
              l === 0 ? 0.535 : 0.143,
              1,
              l % 2 ? zone[4] : zone[3],
              8
            );
        }
        if (j % 2 === 0 || key === 9) festoon(b, 1.264, 3.453, 0, 3.94);
      }
    });
    if (j === 0 || (j === 6 && key !== 7) || (j === 3 && (key === 1 || key === 0)))
      place(b, route, d, -4.17, 0.287, 0, () => banyan(b, r));
    if (j === 2 || (j === 7 && k % 2 === 0)) place(b, route, d, -3.28, 0.18, 0, () => lamp(b));
    if (j % 2 === 0 && j !== 4) {
      place(b, route, d, -3.69, 0.375, 0, () => {
        b.box(0, 0.39, 0, 0.413, 0.8, 2.86, zone[3]);
        b.box(0, 0.795, 0, 0.509, 0.092, 2.994, zone[4]);
        festoon(b, 0.27, 0.74, 0, 2.76);
        for (let i = -1; i <= 1; i++) lantern(b, 0, 0.84, i);
      });
    }
    if (d === zone[0] + 6)
      place(b, route, d, -3.678, 0.355, 0.74, () => {
        b.box(0, 2.162, 0, 2.36, 0.682, 0.115, oak);
        b.panel(0, 2.162, 0.069, 2.31, 0.578, b.k.boards[key]);
        for (let i of [-1, 1]) b.box(i * 0.89, 1.12, 0, 0.074, 2.286, 0.066, oak);
      });
    for (let n = 0; n < 5; n++) {
      const spot = d - 1.59 + n * 0.784 + 0.126 * (r() - 0.5);
      if ((j === 4 || j === 8) && n > 0 && n < 4) continue;
      if (key !== 0 && (r() < 0.31 || (key === 3 && j % 2))) continue;
      place(b, route, spot, -3.09 + 0.173 * r(), 0.193, 0, () => {
        const s = r() * 0.73 + 0.45 + 0.15 * Math.sin(spot * 1.34);
        b.round(
          0,
          0.136 * s,
          0,
          0.136 * s,
          0.281 * s,
          1.32,
          [0x973f1d, 0xa44f26, 0x743a2b, 0xac6c4a][(j + n) % 4],
          12
        );
        b.round(0, 0.274 * s, 0, 0.206 * s, 0.058 * s, 1, 0xc96831, 12);
        for (const a of [0.17, 1.53, -0.683])
          b.panel(
            0,
            0.477 * s,
            0,
            0.863 * s,
            0.764 * s,
            (key === 1 && j % 2) || (key === 5 && j % 3 === 1) ? b.k.greenery : b.k.flowers,
            a,
            choose(r, [0xffca71, 0xff953d, 0xeeb271, 0xffc367])
          );
        b.panel(0, 0.018, 0, 1.19 * s, 0.91 * s, b.k.ao, 0, 0xffffff, -1.571);
        if (r() < 0.36) lantern(b, 0.276, 0, 0.322, 0.531 + r() * 0.45);
        b.panel(0.29, -0.171, 0.13, 1.12, 0.97, b.k.ao, 0, 0xffffff, -1.571);
      });
    }
  }
  // Clusters of fallen petals thin out towards the wheel tracks.
  const litter = randomSeed(4827 + k * 291);
  for (let i = 0; i < 32; i++) {
    const q = start + 40 * litter(),
      edge = i % 4 === 1 ? 1 : -1;
    const x = edge * (1.43 + 1.06 * litter());
    for (let t = 0; t < 13; t++) {
      const wx = x + 0.54 * (litter() - 0.5);
      const p = route.frame(q + 1.44 * (litter() - 0.5)).offset(wx, 0.044 - 0.004 * wx * wx);
      const length = 0.009 + 0.036 * litter();
      b.put(
        b.stone,
        [0xdb4b05, 0xff9f0a, 0xffbb10, 0xc74902, 0x655222][t % 5],
        p.x,
        p.y,
        p.z,
        length,
        0.005,
        length * 0.47,
        litter() * 6,
        0,
        0.23
      );
    }
    if (i % 4 !== 1) {
      const p = route.frame(q).offset(-1.32, 0.06);
      b.panel(p.x, p.y, p.z, 3.48, 4.64, b.k.shade, litter() * 6, 0xffffff, -1.571);
    }
  }
  for (let i = 0; i < 3; i++) {
    let prev = null;
    for (let q = 0; q <= 16; q++) {
      const d = start + q * 2.5,
        p = route
          .frame(d)
          .offset(-4.31 - i * 0.183, 5.63 + i * 0.38 - 0.791 * Math.abs(Math.sin((tau * q) / 16)));
      if (prev) b.beam(prev.toArray(), p.toArray(), 0.012, oak);
      prev = p;
    }
  }
}
