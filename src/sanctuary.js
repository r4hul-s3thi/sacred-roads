import * as T from '../vendor/three.module.min.js';
import { Batch, randomSeed } from './materials.js';

const sand = 0xffc08d,
  pale = 0xffd7a0,
  dark = 0x71362e,
  terra = 0xdb7747,
  trim = 0xffb550;
const tau = Math.PI * 2;
export function cuspedArch() {
  const s = new T.Shape();
  s.moveTo(-0.5, 1);
  s.lineTo(-0.5, 0);
  s.quadraticCurveTo(-0.3, 0.025, -0.34, 0.23);
  s.quadraticCurveTo(-0.13, 0.19, -0.16, 0.43);
  s.quadraticCurveTo(-0.05, 0.43, 0, 0.64);
  s.quadraticCurveTo(0.05, 0.43, 0.16, 0.43);
  s.quadraticCurveTo(0.13, 0.19, 0.34, 0.23);
  s.quadraticCurveTo(0.3, 0.025, 0.5, 0);
  s.lineTo(0.5, 1);
  s.lineTo(-0.5, 1);
  return new T.ExtrudeGeometry(s, { bevelEnabled: false, depth: 1, curveSegments: 4 });
}
export function sanctuary(scene, materials, islandOnly = false) {
  const rand = randomSeed(716254),
    b = new Batch(scene, materials),
    arch = cuspedArch();
  const gold = materials.get(0xffc14c, 'gold'),
    timber = materials.get(0x743e26, 'wood');
  const lamp = materials.get(new T.Color(8, 2.4, 0.35), 'lit');
  const foliage = materials.foliage[0];
  // Slightly eroded, smooth river stones break up the water's edge.
  if (islandOnly) b.orb = new T.SphereGeometry(1, 8, 5);
  const riverStone = new T.IcosahedronGeometry(1, islandOnly ? 0 : 2);
  const pos = riverStone.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const k =
      1 +
      0.124 * Math.cos(x * 4 + z) * Math.sin(y * 5 + 2 * z) +
      0.041 * Math.sin(9 * (x + z)) * Math.cos(13 * y);
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  const flags = [],
    lights = [];
  function fire(x, y, z, size = 0.4) {
    b.ball(x, y, z, 0.052 * size, 0.129 * size, 0.052 * size, lamp);
    const v = new T.Vector3(x, y, z).applyMatrix4(b.base);
    lights.push([v.x, v.y, v.z, size]);
  }
  function tree(x, y, z, size, shade = 1) {
    b.beam([x, y, z], [x + 0.03 * size, y + 0.68 * size, z], 0.046 * size, timber, 0.55);
    const angle = rand() * 6;
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4 + angle,
        r = (j === 0 ? 0 : 0.1 + 0.23 * rand()) * size;
      const xx = x + r * Math.cos(a),
        zz = z + r * Math.sin(a),
        yy = y + size * (0.93 + 0.1 * rand() - (r / size) * 0.8);
      b.beam([x, y + size * (0.25 + 0.21 * rand()), z], [xx, yy, zz], size * 0.018, timber, 0.22);
      for (let i = 0; i < 3; i++) {
        const scale = size * (0.32 + rand() * 0.37);
        const brightness = (0.13 + 0.55 * rand()) * (j === 0 ? 1 : 0.49) * shade;
        const c = new T.Color(1.06, 0.96, 0.83).multiplyScalar(brightness);
        b.put(
          b.plane,
          foliage,
          xx + rand() * size * 0.1,
          yy + rand() * 0.1 * size,
          zz,
          scale,
          scale * 0.88,
          1,
          (i - 1) * 1.04,
          rand() - 0.5,
          rand() - 0.5,
          c
        );
      }
    }
  }
  function pinnacle(x, y, z, r, h) {
    b.round(x, y + h * 0.19, z, r * 0.73, h * 0.39, 0.3, gold);
    b.ball(x, y + 0.43 * h, z, r * 0.65, h * 0.18, r * 0.65, gold);
    b.round(x, y + h * 0.77, z, r * 0.36, h * 0.61, 0, gold);
    b.round(x, y + h * 0.59, z, r * 0.5, h * 0.05, 0.95, dark);
  }
  function mast(x, y, z, h) {
    b.round(x, y + h * 0.5, z, 0.042, h, 1, timber, 8);
    b.ball(x, y + h, z, 0.092, 0.144, 0.092, gold);
    flags.push({ p: new T.Vector3(x, y + h - 0.09, z).applyMatrix4(b.base), h });
  }
  function column(x, y, z, r, h, c) {
    b.round(x, y + h * 0.5, z, r * 0.86, h, 0.81, c, 8);
    for (const [a, w, l] of [
      [0.06, 1.46, 0.12],
      [0.15, 1.17, 0.048],
      [0.77, 1.07, 0.045],
      [0.87, 1.25, 0.12],
      [0.97, 1.68, 0.08],
    ]) {
      b.round(x, y + h * a, z, r * w, h * l, 0.95, c, 8);
    }
  }
  function hall(x, y, z, w, h, d, count, wall, open = false) {
    const cell = w / count;
    if (!open) b.box(x, y + h * 0.47, z - 0.14, w * 0.95, h * 0.94, d * 0.7, wall);
    b.box(x, y + 0.065 * h, z, w, 0.13 * h, d, sand);
    b.box(x, y + h * 0.93, z, w * 1.01, h * 0.12, d * 1.01, wall);
    b.box(x, y + h, z, w * 1.1, h * 0.061, d * 1.1, pale);
    b.box(x, y + h * 1.055, z, w * 1.045, h * 0.048, d * 1.045, terra);
    for (let k = 0; k < 4; k++)
      b.frame(x, y, z, (k * Math.PI) / 2, () => {
        const width = k % 2 ? d : w,
          depth = k % 2 ? w : d;
        const steps = k % 2 ? Math.max(1, Math.round(width / cell)) : count;
        const span = width / steps;
        for (let i = 0; i < steps; i++) {
          const X = -width / 2 + span * (i + 0.5);
          column(X - span * 0.5, 0, depth * 0.47, span * 0.085, h, wall);
          b.put(arch, wall, X, h * 0.49, depth * 0.44, span, h * 0.42, 0.15);
          if (!open) {
            b.box(X, h * 0.47, depth * 0.423, span * 0.89, h * 0.73, 0.16, dark);
            b.box(X, h * 0.43, depth * 0.441, span * 0.63, h * 0.61, 0.12, 0x3a1920);
            b.box(X, h * 0.19, depth * 0.51, span * 0.84, h * 0.067, 0.37, terra);
            if (k === 0 && i % 2 === 0) fire(X, h * 0.26, depth * 0.565, 0.88);
          }
          for (let j = -1; j <= 1; j++)
            b.box(X + span * j * 0.285, h * 0.895, depth * 0.512, span * 0.079, h * 0.13, 0.22, sand);
        }
      });
  }
  function pavilion(x, y, z, r, h, wall, withFlag = false) {
    const roof = y + 0.68 * h;
    b.round(x, y + 0.06 * h, z, 1.22 * r, h * 0.12, 1, wall, 8);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      column(
        x + Math.sin(a) * r * 0.89,
        y + 0.12 * h,
        z + Math.cos(a) * r * 0.89,
        r * 0.091,
        h * 0.55,
        wall
      );
    }
    b.round(x, roof, z, r * 1.29, h * 0.067, 0.89, pale, 8);
    b.round(x, roof + h * 0.05, z, r * 1.03, h * 0.078, 1, terra, 8);
    b.ball(x, roof + h * 0.088, z, r * 0.87, h * 0.194, r * 0.87, wall);
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16;
      b.round(
        x + Math.sin(a) * r * 0.91,
        roof + h * 0.13,
        z + Math.cos(a) * r * 0.91,
        r * 0.094,
        h * 0.14,
        0.04,
        pale,
        8
      );
    }
    pinnacle(x, y + h * 0.965, z, r * 0.3, h * 0.17);
    if (withFlag) mast(x, y + h * 1.08, z, h * 0.56);
  }
  function spire(x, y, z, r, h, c, hero = false) {
    const levels = hero ? 27 : 14;
    const profile = (t) => 1 - 0.17 * t - 0.55 * t * t;
    for (let j = 0; j < levels; j++) {
      const t = j / levels,
        rad = r * profile(t),
        yy = y + t * h,
        hh = h / levels;
      b.round(x, yy + hh * 0.5, z, rad, hh * 1.04, 0.977, c, 12);
      for (let k = 0; k < 12; k++) {
        const a = (k * tau) / 12;
        const R = rad * (k % 3 === 0 ? 1.025 : 0.966);
        b.box(
          x + R * Math.sin(a),
          yy + hh * 0.46,
          z + R * Math.cos(a),
          rad * (k % 3 === 0 ? 0.425 : 0.195),
          hh * 0.89,
          rad * 0.18,
          c,
          a
        );
        if (k % 3 === 0) {
          b.box(
            x + R * 1.095 * Math.sin(a),
            yy + hh * 0.43,
            z + R * 1.095 * Math.cos(a),
            rad * 0.255,
            hh * 0.68,
            rad * 0.095,
            j % 5 === 0 ? pale : sand,
            a
          );
          if (hero)
            b.ball(
              x + R * 1.152 * Math.sin(a),
              yy + hh * 0.37,
              z + R * 1.152 * Math.cos(a),
              rad * 0.053,
              hh * 0.365,
              rad * 0.053,
              trim
            );
        }
      }
      if (j % 5 === 0) b.round(x, yy, z, rad * 1.051, hh * 0.245, 0.994, terra, 16);
    }
    const top = y + h;
    b.round(x, top, z, 0.38 * r, 0.043 * h, 0.93, terra);
    b.round(x, top + 0.042 * h, z, 0.414 * r, 0.048 * h, 0.91, pale, 28);
    for (let k = 0; k < 22; k++)
      b.ball(
        x + 0.38 * r * Math.sin((tau * k) / 22),
        top + 0.042 * h,
        z + 0.38 * r * Math.cos((tau * k) / 22),
        r * 0.066,
        h * 0.033,
        r * 0.066,
        sand
      );
    pinnacle(x, top + 0.059 * h, z, r * 0.32, h * 0.192);
    if (hero || h > 7.2) mast(x, top + h * 0.212, z, h * 0.245);
  }
  function shrine(x, y, z, w, h, hero = false) {
    hall(x, y, z, w, h * 0.276, w, 3, hero ? sand : terra);
    for (let i = 0; i < 5; i++)
      b.box(
        x,
        y + h * (0.285 + 0.014 * i),
        z,
        w * (1.11 - i * 0.06),
        h * 0.02,
        w * (1.11 - i * 0.06),
        i % 2 ? terra : pale
      );
    spire(x, y + h * 0.331, z, w * 0.416, h * 0.638, sand, hero);
    if (hero)
      for (let j = 0; j < 4; j++) {
        const a = (tau * j) / 4 + 0.785;
        spire(
          x + w * 0.52 * Math.sin(a),
          y + h * 0.34,
          z + w * 0.52 * Math.cos(a),
          w * 0.117,
          h * 0.242,
          terra
        );
      }
  }
  // The opening vista has its own island, independent of the rideable trails.
  function garland(x, y, z, w, drop) {
    const length = Math.ceil(w * 8);
    for (let i = 0; i <= length; i++) {
      const u = i / length;
      b.put(
        b.stone,
        i % 6 < 2 ? 0xa92a0b : 0xff9503,
        x + w * u,
        y - drop * 4 * u * (1 - u),
        z,
        0.097,
        0.12,
        0.09,
        2 * i
      );
    }
  }
  function urn(x, y, z, s) {
    b.round(x, y + 0.23 * s, z, 0.32 * s, 0.47 * s, 1.46, terra, 12);
    b.round(x, y + 0.51 * s, z, 0.51 * s, 0.096 * s, 0.98, pale, 12);
    b.round(x, y + 0.62 * s, z, 0.41 * s, 0.19 * s, 0.65, gold);
    b.ball(x, y + 0.85 * s, z, 0.31 * s, 0.27 * s, 0.31 * s, gold);
    b.round(x, y + 1.19 * s, z, 0.19 * s, 0.48 * s, 0.05, gold);
  }
  b.frame(28, 0, -75, -0.24, () => {
    for (let i = 0; i < (islandOnly ? 18 : 52); i++) {
      const x = -12 + rand() * 59,
        z = -8 - rand() * 19;
      tree(x, 1.1, z, 2 + rand() * (x < 10 ? 6.5 : 11), 0.51);
    }
    b.box(5, 1.98, -1, 40, 4.3, 18, terra);
    b.box(5, 4.09, -1, 41, 0.38, 18.52, pale);
    b.box(1, 4.63, -2, 24, 1.13, 14, terra);
    b.box(1, 5.28, -2, 24.6, 0.28, 14.48, pale);
    shrine(-2, 5.4, -1, 8.6, 18.1, true);
    shrine(-10, 4.29, -2, 5.24, 11.5);
    shrine(7.1, 4.29, -0.1, 5.46, 12.1);
    towerPorch(-2, 5.32, 5.26, 7.05, 4.25);
    for (let i = 0; i < 3; i++) {
      const x = -5.525 + 2.35 * i;
      garland(x, 9.23, 7.29, 2.35, 0.72);
      garland(x, 9.47, 7.28, 2.35, 0.42);
    }
    for (let i = 0; i < 5; i++) garland(10.475 + 2.13 * i, 7.34, 3.6, 2.13, 0.52);
    for (const x of [-10.12, 7.08]) {
      for (let k = 0; k < 3; k++) garland(x - 2.99 + k * 2, 3.41, 9.91, 2, 0.53);
    }
    hall(15.8, 4.28, 0.15, 10.65, 3.33, 6.2, 5, sand);
    pavilion(15.8, 7.92, 0, 2.82, 4.9, sand, true);
    for (let j = 0; j < 2; j++) {
      const x = j === 0 ? -10.12 : 7.08;
      pavilion(x, 4.17, 6.75, 1.74, 5.18, pale, true);
      hall(x, 1.13, 8.38, 6.3, 2.65, 2.7, 3, sand);
    }
    hall(18.48, 1.19, 7.1, 13.37, 2.78, 3.4, 7, terra);
    for (let j = 0; j < 24; j++) {
      const y = 0.17 * j,
        z = 17 - j * 0.375;
      for (let k = 0; k < 22; k++) {
        const tone = [0xe99865, 0xf1af7c, 0xffb678, 0xfbad70, 0xe8a976, 0xffbd8b][Math.floor(rand() * 6)];
        b.box(-14.7 + 1.59 * k, y - 0.11 + rand() * 0.017, z + rand() * 0.03, 1.582, 0.264, 0.687, tone);
      }
      if (j < 9) b.box(2, y - 0.18, z + 0.305, 35, 0.051, 0.11, dark);
    }
    for (const x of [-15.1, -7.45, 3.3, 12.8, 19]) {
      for (let j = 0; j < 6; j++) {
        b.box(x, 0.34 * j + 0.24, 16.8 - j * 1.5, 1.05, j * 0.68 + 0.74, 1.7, terra);
        b.box(x, 0.68 * j + 0.66, 16.8 - j * 1.5, 1.19, 0.136, 1.82, pale);
        fire(x, 0.68 * j + 0.834, 16.8 - j * 1.5, 0.91);
      }
    }
    for (let j = 0; j < 48; j++) fire(-15 + j * 0.722, 0.273, 16.93, 0.53);
    for (const x of [-15.1, -7.45, 3.3, 12.8, 19]) {
      for (const j of [0, 3, 5]) urn(x, 0.736 + 0.68 * j, 16.15 - j * 1.5, j === 5 ? 1.13 : 0.65);
    }
    for (let i = 0; i < 20; i++) {
      const x = -10.3 + 0.288 * i;
      b.box(x, 4.35, 10.13, 0.156, 0.68, 0.152, sand);
    }
    b.box(-7.56, 4.72, 10.12, 5.86, 0.12, 0.36, pale);
    for (let j = -4; j <= 4; j++) {
      const x = -2 + j * 0.93;
      for (let i = 0; i < 10; i++) b.box(x, 4.154 + i * 0.131, 9.88 - i * 0.245, 1.02, 0.239, 0.48, sand);
    }
    for (let i = 0; i < 180; i++) {
      const side = rand() > 0.35 ? 1 : -1;
      const x = side > 0 ? 20 + rand() * 34 : -15.7 - rand() * 6.6;
      const z = -8 + rand() * 24;
      const r = 0.36 + rand() * 2.3;
      b.put(
        riverStone,
        rand() > 0.55 ? 0x855142 : 0x463632,
        x,
        -0.21 + rand(),
        z,
        r,
        r * 0.77,
        r * 1.1,
        rand() * 5,
        rand()
      );
      if (i % (islandOnly ? 12 : 4) === 0) tree(x, 0.45, z, 0.95 + rand() * 3.26);
    }
    for (let j = 0; j < 9; j++) tree(24 + rand() * 16, 2.6, 5 + rand() * 6, 5 + 11 * rand());
    tree(-15.3, 2.2, 0.15, 4.35);
    tree(12.37, 4.2, 2.2, 5.62);
  });
  function towerPorch(x, y, z, w, h) {
    hall(x, y, z, w, h, 3.4, 3, pale, true);
    b.box(x, y + h * 0.36, z - 0.93, 2.6, h * 0.79, 0.32, 0x381721);
    for (let i = 0; i < 9; i++) {
      b.box(
        x,
        y + h * (1.11 + 0.062 * i),
        z,
        w * (1.04 - i * 0.098),
        h * 0.073,
        4.1 - i * 0.39,
        i % 2 ? pale : sand
      );
    }
    pinnacle(x, y + h * 1.62, z, 0.54, 1.42);
  }
  if (islandOnly) {
    b.finish(false);
    return { lights, flags };
  }
  // Across the inlet, smaller forms lose contrast in the morning haze.
  for (let i = 0; i < 3; i++) {
    b.frame([-66, -28, 78][i], 0, -[125, 150, 146][i], 0.25, () => {
      b.box(0, 0.91, 0, 36, 2.5, 11, sand);
      hall(1, 2.2, 0, 22, 3.4, 6, 9, sand);
      shrine(0, 5.89, -1, 7.1, 11.5 + i * 2.6);
      pavilion(9, 5.89, 0, 2.72, 5.12, terra, true);
      for (let j = 0; j < 18; j++) {
        const x = 52 * (rand() - 0.5);
        tree(x, 0.34, -9 + rand() * 5, 2 + rand() * (Math.abs(x) < 11 ? 2 : 8), 0.47);
      }
    });
  }
  for (let i = 0; i < 22; i++) {
    const x = -47 + i * 1.7;
    b.put(b.stone, 0x886548, x, -0.28, -155 + rand() * 6, 3.6, 0.96, 3.4, i);
    tree(x, 0.43, -156 + rand() * 5, 0.7 + rand() * 2, 0.38);
  }
  for (let i = 0; i < 44; i++) {
    const z = -12 - 1.54 * i,
      x = -11 - i * 0.52 + Math.sin(i * 0.29) * 2;
    b.put(riverStone, dark, x - 0.6, 0, z, 3.6, 0.84, 3.4, i * 0.41);
    for (let j = 0; j < 15; j++) {
      const r = 0.18 + rand() * 0.75;
      b.put(
        riverStone,
        rand() < 0.5 ? 0x63544b : 0x976553,
        x + 2.4 + rand() * 1.7,
        rand() * 0.5 - 0.13,
        z + rand() * 2,
        r,
        r * 0.78,
        r,
        rand() * 6,
        rand()
      );
    }
    for (let j = 0; j < 4; j++) tree(x + 2.7 * rand(), 0.2, z + rand(), 0.56 + rand() * 2.6, 0.48);
    tree(x, 0, z, 3 + rand() * 10, 0.43);
  }
  // Low brush grows through pockets in the rocks along the near bank.
  for (let j = 0; j < 280; j++) {
    const i = rand() * 18;
    const x = -7.31 - i * 0.52 + Math.sin(i * 0.29) * 2;
    const z = -12 - 1.54 * i;
    const s = rand() * 0.82 + 0.21;
    b.put(
      b.plane,
      foliage,
      x - rand() * 0.68,
      0.21 + rand() * 0.44,
      z,
      s,
      s * 0.86,
      1,
      rand(),
      rand() * 3,
      0.18,
      new T.Color(0.29, 0.29, 0.14)
    );
  }
  b.finish();
  return { lights: lights.filter(([, , z]) => z > -105), flags };
}
