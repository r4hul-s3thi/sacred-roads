import * as T from '../vendor/three.module.min.js';
import { Batch, randomSeed } from './materials.js';

export function flowerTexture(seed, orange) {
  const rng = randomSeed(seed);
  const el = document.createElement('canvas');
  el.width = el.height = 256;
  const c = el.getContext('2d');
  c.translate(128, 128);
  for (let ring = 9; ring >= 0; ring--) {
    const count = ring * 5 + 6;
    for (let i = 0; i < count; i++) {
      const theta = (6.283 * (i + rng() * 0.45)) / count;
      const r = ring * 10 + rng() * 8;
      const rise = Math.cos(theta);
      const hue = (orange ? 10 : 24) + rng() * 8;
      const value = 27 + rng() * 23 + 20 * rise * (ring / 9);
      const width = 6 + rng() * 7;
      const height = 10 + rng() * 9;
      c.save();
      c.rotate(theta);
      c.translate(0, -r);
      c.rotate((rng() - 0.5) * 1.3);
      const g = c.createLinearGradient(0, -height, 0, 9);
      g.addColorStop(0, 'hsl(' + (hue + 13) + ',100%,' + Math.min(89, value + 20) + '%)');
      g.addColorStop(0.32, 'hsl(' + hue + ',100%,' + value + '%)');
      g.addColorStop(1, 'hsl(' + (hue - 8) + ',100%,' + value * 0.29 + '%)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-2, 12);
      c.quadraticCurveTo(-width * 1.5, -height * 0.93, -width * 0.56, -height);
      c.bezierCurveTo(-width * 0.27, -height * 0.8, 0, -height * 1.11, width * 0.44, -height * 0.85);
      c.quadraticCurveTo(width * 1.5, -height * 0.7, 2, 12);
      c.fill();
      c.restore();
    }
  }
  const shade = c.createRadialGradient(-44, -58, 21, -20, -29, 141);
  shade.addColorStop(0, 'rgba(255,182,33,.08)');
  shade.addColorStop(0.66, 'rgba(131,21,0,.18)');
  shade.addColorStop(1, 'rgba(46,10,0,.88)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = shade;
  c.fillRect(-128, -128, 256, 256);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.46 });
}
export function garden(scene, mats, glow) {
  const rng = randomSeed(815),
    corners = [];
  function corner(sx, sy) {
    const layer = new T.Group();
    layer.matrixAutoUpdate = false;
    corners.push({ layer, sx, sy });
    scene.add(layer);
    return new Batch(layer, mats);
  }
  let b = corner(1, 1);
  const flowers = [flowerTexture(456, false), flowerTexture(555, true), flowerTexture(810, false)];
  const dark = mats.get(0x362513, 'wood');
  function spray(x, y, z, size, tint, angle) {
    b.put(
      b.plane,
      mats.foliage[1],
      x,
      y,
      z,
      size,
      size,
      1,
      rng() * 0.72 - 0.36,
      angle,
      rng() * 0.6 - 0.3,
      tint
    );
  }
  function twig(x, y, z, len, angle, depth) {
    const X = x + Math.cos(angle) * len,
      Y = y + Math.sin(angle) * len,
      Z = z + (rng() - 0.5) * 0.14;
    b.beam([x, y, z], [X, Y, Z], 0.024 * len, dark, 0.56);
    if (depth > 0) {
      twig(X, Y, Z, len * 0.71, angle + 0.42 * rng(), depth - 1);
      twig(X, Y, Z, len * 0.62, angle - 0.72 * rng(), depth - 1);
      twig(X, Y, Z, len * 0.54, angle + 1.1 * rng(), depth - 1);
    }
    if (depth < 2) {
      const v = rng() ** 2 * 0.26 + 0.037;
      spray(X, Y, Z, 0.25 + rng() * 0.39, new T.Color(v * 1.19, v, 0.73 * v), angle + 1);
    }
  }
  twig(4.3, 5.95, -3.8, 1.05, 3.44, 3);
  twig(4.13, 5.85, -3.54, 0.8, 3.79, 3);
  twig(3.63, 5.19, -3.74, 0.73, 3.18, 3);
  twig(3.98, 5.41, -3.85, 0.84, 3.23, 3);
  b.finish(false);
  const bells = corner(1, 1);
  const brass = mats.get(0xffbd4d, 'gold'),
    band = mats.get(0xa45b18, 'gold');
  function bell(x, y, z, r) {
    const shape = [
      [0.23, 1.34],
      [0.53, 1.22],
      [0.61, 1.09],
      [0.67, 0.95],
      [0.69, 0.65],
      [0.82, 0.28],
      [1, 0.1],
      [1.01, 0],
      [0.91, -0.02],
      [0.68, 0.21],
      [0.38, 0.69],
      [0, 0.8],
    ];
    const shell = new T.LatheGeometry(
      shape.map(([a, h]) => new T.Vector2(a, h)),
      32
    );
    bells.put(shell, brass, x, y, z, r, r, r);
    for (const [w, h, d] of [
      [1, 0.05, 0.048],
      [0.85, 0.28, 0.042],
      [0.79, 0.39, 0.027],
      [0.67, 1, 0.071],
      [0.42, 1.33, 0.09],
      [0.29, 1.43, 0.14],
    ]) {
      bells.round(x, y + h * r, z, w * r, d * r, 1, band, 32);
    }
    bells.ball(x, y - 0.08 * r, z, r * 0.21, r * 0.32, r * 0.21, brass);
    bells.round(x, y + 0.15 * r, z, 0.042 * r, r, 1, dark);
    bells.round(x, y + 1.56 * r + 0.43, z, 0.012, 0.89, 1, dark);
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4;
      const size = 0.035 + rng() * 0.013;
      bells.put(
        bells.stone,
        i % 7 < 3 ? 0xc74110 : 0xff9c00,
        x + 0.012 * Math.sin(a),
        y + r * 1.7 + i * 0.038,
        z + 0.012 * Math.cos(a),
        size,
        size,
        size,
        a
      );
    }
  }
  bell(2.55, 4.08, -3.89, 0.138);
  bell(2.53, 4.36, -4.45, 0.088);
  bells.finish(false);
  b = corner(-1, 1);
  twig(-4.03, 5.35, -3.5, 1.03, -0.15, 3);
  b.finish(false);

  for (const side of [-1, 1]) {
    b = corner(side, -1);
    for (let j = 0; j < 158; j++) {
      const k = rng(),
        x = side * (0.864 - k * 0.545),
        z = 3.75 + rng() * 0.65;
      const y = -0.198 - 0.234 * k - (j > 75 ? 0.094 : 0.0) - rng() * 0.123;
      const X = x * z,
        Y = 3.55 + y * z;
      const tint = 0.034 + rng() * 0.195;
      spray(X, Y - 0.19, -z, 0.43 + rng() * 0.32, new T.Color(tint * 0.83, tint, 0.72 * tint), j);
      if (j % 5 === 0) continue;
      const size = (0.019 + 0.032 * rng()) * z;
      b.beam([X + 0.08, Y - 0.43, -z], [X, Y, -z], 0.009, 0x6b6c27);
      const v = 0.37 + rng() * 0.88;
      b.put(
        b.plane,
        flowers[j % 3],
        X * 0.87,
        Y * 0.87 + 0.462,
        -z * 0.87,
        size,
        size * 0.91,
        1,
        0.4 * rng(),
        rng() * 0.92 - 0.51,
        -0.4,
        new T.Color(v, v * 0.91, v * 0.66)
      );
    }
    b.finish(false);
  }
  // Dust catches the light only near the viewer, and drifts across the banks.
  const count = 65,
    geom = new T.BufferGeometry();
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geom.setAttribute('position', p);
  const seeds = Array.from({ length: count }, () => [
    rng() * 15 - 7.5,
    rng() * 6.5,
    rng() * -8 - 2,
    rng() * 10,
  ]);
  const motes = new T.Points(
    geom,
    new T.PointsMaterial({
      map: glow,
      color: 0xffc355,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      size: 0.15,
    })
  );
  motes.frustumCulled = false;
  scene.add(motes);
  return (t, cam, preset) => {
    // A small change in the viewing angle gives the boughs parallax. Use the
    // actual frustum edges so the near bank stays continuous on tall screens.
    const m = cam.projectionMatrix.elements;
    const k = Math.min(1, 1.7 / m[0], 2.55 / m[5]);
    for (const { layer, sx, sy } of corners) {
      const left = (sx + m[8]) / m[0],
        top = (sy + m[9]) / m[5];
      const dx = left - sx * 0.75 * k,
        dy = top - (sy * 0.422 - 0.049) * k;
      const sway = sy > 0 ? 0.003 * Math.sin(t * 0.79 + sx) : 0.001 * Math.sin(t * 0.47 + sx);
      layer.matrix.set(k, 0, -dx + sway, 0, 0, k, -dy, 3.55 * (1 - k), 0, 0, 1, 0, 0, 0, 0, 1);
      layer.matrixWorldNeedsUpdate = true;
    }
    seeds.forEach(([x, y, z, s], i) =>
      p.setXYZ(i, x + Math.sin(t * 0.26 + s) * 0.81, y + Math.cos(s + t * 0.42) * 0.54, z)
    );
    p.needsUpdate = true;
    geom.setDrawRange(0, Math.ceil(count * preset.detail));
  };
}
