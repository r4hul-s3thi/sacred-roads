import { tau } from './model.js';
import { lantern, chhatri, cream, brass, oak } from './ghat-architecture.js';
const sides = [-1, 1],
  red = 0xaf3115,
  white = 0xffebca,
  blue = 0x1a676e,
  stone = 0x766e66;
const { sin, cos } = Math;
export function palm(b, r, h) {
  const lean = 0.82 * (r() - 0.5);
  for (let n = 0; n < 15; n++) {
    const u = n / 15,
      v = (n + 1) / 15;
    b.beam(
      [lean * u * u, h * u - 0.18, 0],
      [lean * v * v, h * v - 0.14, 0],
      0.212 - 0.085 * u,
      n % 3 ? 0x785031 : 0x60432b,
      0.91
    );
  }
  for (let n = 0; n < 16; n++) {
    const a = n * 2.399,
      tilt = n < 5 ? 0.19 : n < 11 ? -0.19 : -0.59,
      L = h * (0.341 + 0.186 * r());
    b.frame(lean, h - 0.12, 0, a, () => {
      b.panel(
        0.469 * L * cos(tilt),
        0.45 * L * sin(tilt),
        0,
        L,
        L * 0.518,
        b.k.leaf,
        0,
        n > 10 ? 0xb1a65b : 0xf6ed9e,
        -0.57 + r() * 0.43,
        tilt
      );
      b.beam([0, -0.13, 0], [L * 0.47 * cos(tilt), 0.1 + L * 0.46 * sin(tilt), 0], 0.046, 0x63612a, 0.34);
    });
  }
  for (let j = 0; j < 7; j++)
    b.ball(lean + 0.19 * cos(j), h - 0.33 - 0.08 * sin(j), 0.19 * sin(j), 0.123, 0.162, 0.129, 0x776024);
}
function pennant(b, x, y, z, s) {
  b.round(x, y + s * 0.64, z, 0.032 * s, s * 1.7, 1, brass, 7);
  b.panel(x - s * 0.49, y + 1.17 * s, z, s, 0.59 * s, b.k.clothFlag, 0, 0xff6611, 0, 0.13);
}
function wheel(b, x, y, z, w) {
  const m = b.k.gold;
  b.frame(x, y, z, 0, () => {
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24;
      b.beam(
        [w * cos(a), w * sin(a), 0],
        [w * cos(a + tau / 24), w * sin(a + tau / 24), 0],
        0.052 * w,
        m
      );
      if (j % 2 === 0) b.beam([0, 0, 0], [w * cos(a), w * sin(a), 0], w * 0.046, m);
      b.ball(w * cos(a), w * sin(a), 0, 0.049 * w, 0.049 * w, 0.049 * w, b.k.lit);
    }
    b.ball(0, 0, 0, 0.18 * w, 0.18 * w, 0.14 * w, m);
  });
}
export function rath(b) {
  const g = b.k.gold;
  for (const s of sides) {
    const x = s * 4.58;
    b.box(x, 2.79, 0, 0.84, 5.64, 0.78, red);
    b.panel(x, 2.803, 0.416, 0.735, 3.85, b.k.cloth);
    for (const t of sides) b.round(x + 0.4 * t, 2.64, 0.383, 0.073, 5.32, 1, g, 8);
    for (let j = 0; j < 5; j++)
      for (const y of [0.13 + j * 0.131, 5.31 - j * 0.131])
        b.box(x, y, 0, 1.23 - 0.08 * j, 0.131, 1.12 - 0.06 * j, j % 2 ? red : g);
    for (const y of [1.41, 2.61, 3.81]) wheel(b, x, y, 0.506, 0.31);
    wheel(b, x - 0.64 * s, 5.35, 0.49, 0.872);
    pennant(b, x, 5.54, 0, 1.21);
  }
  b.box(0, 5.66, 0, 9.64, 1.24, 0.71, red);
  for (const y of [5.038, 6.28]) b.box(0, y, 0, 9.82, 0.095, 0.888, g);
  b.panel(0, 5.658, 0.379, 5.92, 1.18, b.k.banner);
  b.panel(0, 5.658, -0.379, 5.92, 1.18, b.k.banner, Math.PI);
  for (let j = -24; j <= 24; j++) {
    const x = j * 0.18,
      y = 4.94 - 0.31 * Math.abs(sin(0.93 * x));
    b.ball(x, y, 0.27, 0.115, 0.13, 0.115, j % 4 ? 0xf59111 : 0xf1c23c);
    if (j % 3 === 0) b.ball(x, y - 0.114, 0.27, 0.054, 0.074, 0.061, b.k.lit);
    b.round(x, 6.43 + 0.184 * cos(x * 3), 0, 0.108, 0.35 + 0.23 * cos(x * 3), 0.09, j % 2 ? red : g, 8);
  }
}
function fluted(b, h, tint) {
  const R = h * 0.183;
  for (let j = 0; j < 17; j++) {
    const u = j / 17,
      w = R * (1 - 0.52 * u ** 2.63),
      y = h * (0.033 + 0.054 * j);
    b.round(0, y, 0, w, h * 0.058, 1, tint, 18);
    b.round(0, y + h * 0.026, 0, w * 1.029, h * 0.01, 1, j % 4 ? tint : cream, 18);
    for (let a = 0; a < 12; a++) {
      const t = (a * tau) / 12;
      b.round(w * cos(t), y + 0.019, w * sin(t), R * 0.079, 0.059 * h, 0.98, j % 2 ? 0xc68042 : tint, 6);
    }
  }
  for (let j = 0; j < 5; j++)
    b.round(
      0,
      h * (0.921 + j * 0.023),
      0,
      R * (0.64 - 0.064 * j),
      0.029 * h,
      0.91,
      j % 2 ? brass : cream,
      16
    );
  b.ball(0, 1.023 * h, 0, R * 0.38, R * 0.38, R * 0.38, brass);
  pennant(b, 0, h * 1.06, 0, h * 0.142);
}
function doorway(b, z, y, w, h, tint) {
  b.box(0, y + h * 0.5, z, w, h, 0.21, 0x301d19);
  for (const side of sides) {
    const x = side * w * 0.571;
    b.round(x, y + h * 0.49, z + 0.12, 0.1 * w, h, 1, tint, 8);
    b.box(x, y + 0.084 * h, z + 0.11, 0.263 * w, 0.18 * h, 0.32, brass);
    lantern(b, x, y + 0.21 * h, z + 0.38, 1.57);
  }
  for (let j = 0; j <= 14; j++) {
    const a = (Math.PI * j) / 14;
    b.box(
      0.56 * w * cos(a),
      y + h + 0.513 * w * sin(a),
      z + 0.1,
      w * 0.16,
      w * 0.27,
      0.252,
      j % 2 ? tint : brass,
      0,
      a - Math.PI / 2
    );
  }
}
export function shrine(b, region) {
  const g = b.k.gold;
  for (let i = 0; i < 5; i++)
    b.box(0, 0.21 * i, 0, 13 - i * 0.72, 0.27, 12 - i * 0.61, i % 2 ? cream : stone);
  if (region === 1) {
    b.box(0, 2.71, -1, 9.1, 3.6, 7.3, 0xac6742);
    b.frame(0, 3.29, -1, 0, () => fluted(b, 20, 0xb6794f));
    for (const side of sides) b.frame(side * 5.6, 0.05, 2, 0, () => fluted(b, 9.87, cream));
    b.box(0, 2.29, 3, 6, 2.96, 5, 0xc7824e);
    for (let j = 0; j < 7; j++)
      b.box(0, 3.89 + j * 0.47, 3, 7 - 0.75 * j, 0.49, 6 - 0.58 * j, j % 2 ? cream : 0xa76638);
    doorway(b, 5.55, 0.88, 1.86, 2.422, cream);
  } else if (region === 2) {
    b.box(0, 2.7, 0, 8.23, 3.69, 9.5, stone);
    for (let j = 0; j < 17; j++) {
      b.box(
        0,
        4.81 + j * 0.497,
        -1.99,
        6.61 - 0.161 * j,
        0.51,
        5.58 - 0.133 * j,
        j % 3 ? 0x827e72 : 0x686662
      );
      for (const s of sides)
        b.box(s * (2.81 - j * 0.061), 4.79 + 0.497 * j, 0.82 - j * 0.066, 0.44, 0.52, 0.36, 0xaaa48d);
    }
    for (let j = 0; j < 5; j++)
      b.box(0, 13.17 + j * 0.24, -1.99, 5.18 - 0.8 * j, 0.256, 4.61 - 0.71 * j, j % 2 ? brass : 0x3c4845);
    pennant(b, 0, 14.5, -2, 1.86);
    for (let i = 0; i < 9; i++) b.box(0, 4.57 + i * 0.258, 1.81, 8.32 - i * 0.93, 0.27, 5.87, stone);
    for (const s of sides) {
      b.box(s * 2.21, 5.65, 1.7, 5.25, 0.31, 6.97, 0x384341, 0, -s * 0.45);
      for (const x of [2.13, 3.62]) b.box(s * x, 2.56, 4.82, 0.392, 3.52, 0.43, 0xb4a98e);
      for (let j = 0; j < 28; j++)
        b.ball(s * 0.15 * j, 6.67 - 0.073 * j, 5.19, 0.098, 0.15, 0.109, j % 3 ? 0xfa7e0b : 0xffc22a);
    }
    doorway(b, 4.91, 0.89, 2.14, 2.7, 0xe48821);
    wheel(b, 0, 5.35, 5.084, 0.489);
  } else {
    for (let j = 0; j < 10; j++) {
      const w = 10.22 - 0.607 * j,
        y = 1.32 + 1.37 * j;
      b.box(0, y, 0, w, 1.39, 5.6 - 0.27 * j, j % 2 ? 0xffdda6 : 0xeeb567);
      for (const s of sides)
        b.box(0, y + 0.628 * s, 0, w + 0.43, 0.21, 5.96 - 0.27 * j, j % 3 ? cream : g);
      for (let n = -4; n <= 4; n++) {
        const z = 2.965 - 0.135 * j,
          x = w * 0.103 * n;
        b.box(x, y, z, w * 0.068, 0.759, 0.379, [0x116067, 0x903124, 0x244a62][(n + 6 + j) % 3]);
        b.ball(x, y + 0.35, z + 0.167, w * 0.044, 0.283, 0.21, g);
        b.round(x, y, z + 0.31, 0.102, 0.65, 1, white, 8);
      }
    }
    b.box(0, 14.61, 0, 5.54, 0.61, 3.06, g);
    for (let i = -4; i < 5; i++) b.round(i * 0.59, 15.487, 0, 0.24, 1.32, 0.145, g, 9);
    doorway(b, 3.711, 0.92, 2.83, 3.49, cream);
  }
}
export function golden(b) {
  const g = b.k.gold;
  b.box(0, 0.27, 0, 19, 0.79, 16, white);
  for (const s of sides) b.box(0, 0.719, s * 7.87, 19, 0.21, 0.34, brass);
  for (let j = 0; j < 2; j++) {
    const w = j ? 12.3 : 13.32,
      y = 2.13 + j * 2.73;
    b.box(0, y, 0, w, 2.86, w * 0.84, j ? g : 0xe6ccb1);
    for (let a = 0; a < 4; a++)
      b.frame(0, 0, 0, (a * Math.PI) / 2, () => {
        const span = w * (a % 2 ? 0.84 : 1),
          z = 0.5 * w * (a % 2 ? 1 : 0.84);
        b.box(0, y + 1.371, z, span + 0.49, 0.32, 0.734, g);
        for (let n = -3; n <= 3; n++) {
          const x = (n * span) / 7;
          b.box(x, y - 0.09, z + 0.05, span * 0.092, 1.568, 0.18, 0x572610);
          b.ball(x, y + 0.66, z + 0.05, span * 0.047, 0.46, 0.158, 0x572610);
          b.round(x + span * 0.061, y, z + 0.14, 0.109, 2.67, 1, g, 10);
          b.box(x, y - 0.122, z + 0.157, 0.081, 1.69, 0.073, g);
          b.ball(x, y - 0.73, z + 0.24, 0.091, 0.1, 0.089, b.k.lit);
          b.glow(x, y - 0.73, z + 0.34, 1.64);
        }
        for (let n = -11; n <= 11; n++) {
          b.round((n * span) / 23, y + 1.786, z, 0.108, 0.655, 0.32, g, 7);
          b.ball((n * span) / 23, y + 1.925, z, 0.053, 0.063, 0.053, b.k.lit);
        }
      });
  }
  for (const x of [-5, 5]) for (const z of [-4, 4]) chhatri(b, x, 6.25, z, 1.15, g);
  b.round(0, 7.46, 0, 3.63, 2.55, 1, g, 24);
  for (let n = 0; n < 26; n++) {
    const a = (n * tau) / 26;
    b.round(3.5 * cos(a), 7.53, 3.5 * sin(a), 0.19, 2.18, 1, brass, 8);
  }
  b.ball(0, 9.23, 0, 3.96, 2.872, 3.96, g);
  for (let n = 0; n < 7; n++) b.round(0, 11.87 + 0.339 * n, 0, 1.28 - 0.171 * n, 0.4, 0.57, g, 14);
  b.ball(0, 14.4, 0, 0.162, 0.303, 0.162, b.k.lit);
}
export function beacon(b) {
  for (let j = 0; j < 7; j++)
    b.round(0, 1.64 + j * 3.16, 0, 3.54 - 0.244 * j, 3.23, 0.92, j % 2 ? red : white, 18);
  for (let j = 0; j < 3; j++) b.round(0, 22.1 + j * 0.241, 0, 2.89 - 0.24 * j, 0.261, 1, oak, 22);
  b.round(0, 23.88, 0, 1.51, 2.21, 1, b.k.lit, 16);
  for (let j = 0; j < 12; j++)
    b.round(1.57 * cos(j * 0.524), 23.89, 1.57 * sin(j * 0.524), 0.091, 2.32, 1, oak, 6);
  b.round(0, 25.56, 0, 2.39, 1.22, 0.09, red, 16);
  for (let j = 0; j < 6; j++) b.box(0, 2.31 + 3.11 * j, 3.51 - 0.24 * j, 0.742, 1.37, 0.147, 0x284140);
  b.glow(0, 23.86, 1.62, 14);
}
