import { group, loft, oval, pipe, rod, ring, weld, tau } from './model.js';

// Soft-sided waxed canvas. The horizontal cross sections follow the curve of the rider's back.
export function rucksack(body, m) {
  const pack = group(body, 0, 1.305, 0.228);
  pack.rotation.x = -0.355;
  const canvas = m.cloth(0x404242),
    piping = m.leather(0x251c18);
  function pouch(mat, x, y, z, w, h, d) {
    const rows = [
      [-1, 0.03],
      [-0.98, 0.71],
      [-0.9, 0.93],
      [-0.73, 0.98],
      [-0.61, 0.94],
      [-0.52, 0.99],
      [-0.35, 1],
      [-0.11, 0.99],
      [0.12, 0.97],
      [0.48, 1],
      [0.68, 0.99],
      [0.84, 0.92],
      [0.95, 0.74],
      [1, 0.42],
      [1.01, 0.01],
    ];
    loft(
      pack,
      mat,
      rows.map(([a, f]) => [y + a * h, w * f, d * f, z, x]),
      36,
      (p, a, t) => {
        const bulge = (u) => Math.sign(u) * Math.abs(u) ** 0.62;
        p.x = x + (p.x - x) * 0.55 + 0.45 * w * bulge(Math.sin(a)) * Math.sin(Math.PI * t) ** 0.29;
        p.z =
          z +
          (p.z - z) * 0.48 +
          0.52 * d * bulge(Math.cos(a)) * Math.sin(Math.PI * t) ** 0.26 +
          0.003 * Math.sin(9 * a + 21 * t) * Math.cos(4 * a - 16 * t);
      }
    );
  }
  pouch(canvas, 0, 0, 0, 0.176, 0.238, 0.108);
  pouch(piping, 0, -0.196, 0.002, 0.173, 0.052, 0.101);
  pouch(canvas, 0, -0.084, 0.094, 0.133, 0.091, 0.045);
  pouch(piping, 0, 0.132, 0.073, 0.169, 0.085, 0.049);
  pouch(m.strap, 0, 0.13, 0.083, 0.165, 0.079, 0.045);
  pipe(
    pack,
    piping,
    [
      [-0.055, 0.201, 0],
      [-0.045, 0.264, 0.005],
      [0.045, 0.264, 0.005],
      [0.055, 0.201, 0],
    ],
    0.011
  );
  pipe(
    pack,
    m.brown,
    [
      [-0.117, -0.145, 0.121],
      [-0.11, -0.018, 0.131],
      [0, 0.004, 0.137],
      [0.11, -0.018, 0.131],
      [0.117, -0.145, 0.121],
    ],
    0.0035
  );
  for (const side of [-1, 1]) {
    const X = side * 0.095;
    pouch(canvas, side * 0.159, -0.09, -0.007, 0.044, 0.107, 0.068);
    pipe(
      pack,
      piping,
      [
        [X, 0.181, -0.046],
        [0.137 * side, 0.238, -0.163],
        [0.168 * side, 0.161, -0.297],
        [0.168 * side, 0.03, -0.299],
        [0.163 * side, -0.133, -0.171],
        [0.15 * side, -0.189, -0.054],
      ],
      0.021
    );
    const belt = [
      [X, 0.204, -0.022],
      [X, 0.181, 0.101],
      [X, 0.136, 0.126],
      [X, 0.084, 0.124],
      [X, 0.054, 0.114],
      [X, 0.015, 0.111],
      [X, -0.03, 0.138],
      [X, -0.116, 0.14],
      [X, -0.196, 0.101],
      [X, -0.218, 0.082],
      [X, -0.241, 0.03],
    ];
    const strip = pipe(pack, m.brown, belt, 0.016, 36);
    strip.scale.x = 2.15;
    strip.position.x = -X * 1.15;
    // Restore the curve after flattening only the strap's cross section.
    const pos = strip.geometry.attributes.position;

    for (let j = 0; j < pos.count; j++) {
      const center = strip.geometry.parameters.path.getPointAt(Math.floor(j / 9) / 36);
      pos.setZ(j, center.z + (pos.getZ(j) - center.z) * 0.44);
    }
    strip.geometry.computeVertexNormals();
    for (const dx of [-0.022, 0.022])
      pipe(
        pack,
        piping,
        belt.map(([x, y, z]) => [x + dx, y, z + 0.005]),
        0.002,
        24,
        4
      );
    for (const y of [0.02, 0.067])
      rod(pack, m.brass, [X - 0.025, y, 0.132], [X + 0.025, y, 0.132], 0.0035);
    for (const dx of [-0.023, 0.023])
      rod(pack, m.brass, [X + dx, 0.02, 0.132], [X + dx, 0.067, 0.132], 0.0035);
    for (const y of [-0.108, -0.081, 0.154])
      oval(pack, m.brass, X, y, 0.149 - (y > 0 ? 0.02 : 0), 0.005, 0.005, 0.003, true);
  }
  oval(pack, m.strap, 0, 0.13, 0.128, 0.041, 0.025, 0.004);
  ring(pack, m.brass, 0, 0.131, 0.132, 0.014, 0.002).rotation.y = 0;
  weld(pack);
  return pack;
}

export function bedroll(g, m) {
  const roll = group(g, 0, 0.841, 0.629),
    cloth = m.cloth(0x996243);
  for (const side of [-1, 1]) {
    const x = side * 0.185;
    pipe(
      roll,
      m.steel,
      [
        [x, -0.247, -0.161],
        [x, -0.134, -0.075],
        [x, -0.116, 0.084],
        [x, -0.052, 0.13],
        [x, 0.036, 0.13],
      ],
      0.011
    );
    ring(roll, m.strap, side * 0.128, 0, 0, 0.11, 0.013);
    for (const dx of [-0.015, 0.015]) ring(roll, m.brown, side * 0.128 + dx, 0, 0, 0.111, 0.005);
    rod(
      roll,
      m.brass,
      [side * 0.128 - 0.023, 0.024, 0.115],
      [side * 0.128 + 0.023, 0.024, 0.115],
      0.006
    );
    const spiral = Array.from({ length: 90 }, (_, i) => {
      const a = (i * tau) / 20,
        r = 0.006 + 0.00108 * i;
      return [side * 0.246, r * Math.sin(a), r * Math.cos(a)];
    });
    pipe(roll, m.strap, spiral, 0.004, 92, 5);
  }
  rod(roll, cloth, [-0.245, 0, 0], [0.245, 0, 0], 0.108, 0.108, 40);
  for (const y of [-0.103, 0.026]) rod(roll, m.steel, [-0.185, y, 0.129], [0.185, y, 0.129], 0.01);
}
