import * as T from '../vendor/three.module.min.js';
import { V, part, oval, rod, pipe, loft, finishes, group } from './model.js';
import { face } from './rider.js';

// Bake colour per vertex so all parts of one joint can be submitted together.
function bake(build) {
  const g = new T.Group();
  build(g);
  g.updateMatrixWorld();
  const pos = [],
    norm = [],
    color = [],
    uv = [],
    ix = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld),
      attr = geo.attributes;
    // Weld sub-pixel face and clothing detail within each material for street-distance instances.
    const remap = [],
      cells = new Map(),
      factor = 280;
    const { r, g, b } = o.material.color;
    for (let i = 0; i < attr.position.count; i++) {
      const x = attr.position.getX(i),
        y = attr.position.getY(i),
        z = attr.position.getZ(i);
      const cell =
        (Math.round(x * factor) * 1024 + Math.round(y * factor)) * 1024 + Math.round(z * factor);
      if (cells.has(cell)) {
        remap.push(cells.get(cell));
        continue;
      }
      const idx = pos.length / 3;
      cells.set(cell, idx);
      remap.push(idx);
      pos.push(x, y, z);
      norm.push(attr.normal.getX(i), attr.normal.getY(i), attr.normal.getZ(i));
      uv.push(attr.uv.getX(i), attr.uv.getY(i));
      color.push(r, g, b);
    }
    const indices = geo.index.array;
    for (let j = 0; j < indices.length; j += 3) {
      const a = remap[indices[j]],
        b = remap[indices[j + 1]],
        d = remap[indices[j + 2]];
      if (a !== b && b !== d && a !== d) ix.push(a, b, d);
    }
    geo.dispose();
  });
  const geo = new T.BufferGeometry();
  for (const [key, values] of Object.entries({ position: pos, normal: norm, uv, color }))
    geo.setAttribute(key, new T.Float32BufferAttribute(values, key === 'uv' ? 2 : 3));
  geo.setIndex(ix);
  return geo;
}
const { sin, cos, PI, abs } = Math;
const drape = (p, a, v) => {
  const fold = 0.006 * sin(a * 12 + 3 * v) + 0.003 * sin(21 * a - 5 * v) + 0.005 * cos(5 * a + 14 * v);
  p.x += fold * sin(a);
  p.z += fold * cos(a);
  p.y += 0.004 * cos(4 * a + 6 * v);
};
export function walkers(scene, clothes, ao) {
  const m = finishes(),
    mat = new T.MeshStandardMaterial({
      vertexColors: true,
      map: m.linen.map,
      roughness: 0.86,
      side: T.DoubleSide,
    });
  const pools = [],
    dummy = new T.Object3D(),
    body = new T.Object3D();
  function batch(geo, material = mat) {
    const mesh = new T.InstancedMesh(geo, material, 64);
    mesh.count = 0;
    mesh.frustumCulled = true;
    mesh.castShadow = mesh.receiveShadow = material === mat;
    scene.add(mesh);
    pools.push(mesh);
    return (x, y, z, ax = 0, ay = 0, az = 0, s = 1, sy = s, sz = s) => {
      if (mesh.count >= 64) return;
      dummy.position.set(x, y, z);
      dummy.rotation.set(ax, ay, az, 'YXZ');
      dummy.scale.set(s, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count++, dummy.matrix.premultiply(body.matrix));
    };
  }
  const contact = batch(new T.PlaneGeometry(0.35, 0.48).rotateX(-PI / 2), ao);
  const shoe = batch(
    bake((g) => {
      oval(g, m.strap, 0, 0.016, -0.05, 0.052, 0.016, 0.122);
      oval(g, m.brown, 0, 0.043, -0.05, 0.053, 0.03, 0.114);
      oval(g, m.strap, 0, 0.058, 0.003, 0.049, 0.043, 0.068);
      for (let a = 0; a < 3; a++)
        rod(
          g,
          m.dark,
          [-0.029, 0.069 + a * 0.004, -0.087 + a * 0.015],
          [0.029, 0.069 + a * 0.004, -0.087 + a * 0.015],
          0.003
        );
    })
  );
  const pants = [m.dark, m.trouser].map((fabric) => [
    batch(
      bake((g) =>
        loft(
          g,
          fabric,
          [
            [-1.09, 0.065, 0.057],
            [-0.98, 0.071, 0.065],
            [-0.89, 0.068, 0.064],
            [-0.69, 0.077, 0.075],
            [-0.36, 0.083, 0.091],
            [-0.13, 0.092, 0.097],
            [0.09, 0.091, 0.094],
          ],
          20,
          drape
        )
      )
    ),
    batch(
      bake((g) =>
        loft(
          g,
          fabric,
          [
            [-1.04, 0.064, 0.068],
            [-0.97, 0.06, 0.06],
            [-0.93, 0.066, 0.07],
            [-0.89, 0.056, 0.055],
            [-0.72, 0.062, 0.061],
            [-0.41, 0.072, 0.073],
            [-0.26, 0.074, 0.066],
            [-0.15, 0.067, 0.06],
            [0.081, 0.064, 0.064],
          ],
          20,
          drape
        )
      )
    ),
  ]);
  const styles = clothes.map((color, i) => {
    const sari = [2, 4, 5].includes(i),
      shirt = [3, 6].includes(i);
    const skin = m.paint(
        [0x7f412b, 0x9f583b, 0xb56d49, 0x864a31, 0x924a31, 0x7e432c, 0xa76642, 0xae6840][i]
      ),
      fabric = m.cloth(color),
      band = m.cloth(sari ? 0xd78f2c : 0x943e22);
    const torso = batch(
      bake((g) => {
        const skull = face(g, { ...m, skin, hair: i === 7 ? m.paint(0xb0a59c) : m.hair }, i);
        skull.position.set(0, 1.589, -0.023);
        skull.scale.set(0.92 + 0.044 * cos(i), 0.92 + 0.035 * sin(i * 4), 0.92);
        skull.rotation.y = 0.11 * sin(i * 3);
        rod(g, skin, [0, 1.407, 0], [0, 1.576, -0.024], 0.065, 0.055);
        loft(
          g,
          fabric,
          [
            [sari ? 0.891 : shirt ? 0.866 : 0.675, 0.21, 0.167],
            [0.907, 0.207, 0.152],
            [1.028, 0.168, 0.123],
            [1.062, 0.157, 0.117],
            [1.08, 0.16, 0.124],
            [1.165, sari ? 0.139 : 0.151, 0.112],
            [1.272, 0.16, 0.117, -0.006],
            [1.339, 0.173, sari ? 0.144 : 0.123, -0.016],
            [1.387, 0.214, 0.113],
            [1.413, 0.182, 0.101],
            [1.474, 0.083, 0.071],
            [1.478, 0.056, 0.049],
          ],
          42,
          drape
        );
        if (sari) {
          const wrap = group(g, 0.008, 1.208, -0.143);
          wrap.rotation.z = -0.633;
          loft(
            wrap,
            band,
            [
              [-0.303, 0.075, 0.027, 0.096],
              [-0.26, 0.087, 0.022, 0.046],
              [-0.121, 0.085, 0.025, 0.005],
              [0.061, 0.077, 0.025, -0.023],
              [0.222, 0.071, 0.027, -0.01],
              [0.292, 0.067, 0.023, 0.092],
              [0.313, 0.058, 0.016, 0.155],
            ],
            28,
            drape
          );
          loft(
            g,
            band,
            [
              [0.631, 0.084, 0.021, 0.164, 0.121],
              [1.042, 0.071, 0.023, 0.135, 0.113],
              [1.39, 0.071, 0.021, 0.085, 0.127],
              [1.467, 0.061, 0.025, -0.005, 0.154],
            ],
            28,
            drape
          );
          for (let a of [-1, 1])
            pipe(
              wrap,
              m.brass,
              [
                [a * 0.052, -0.258, 0.033],
                [a * 0.065, -0.121, -0.016],
                [a * 0.061, 0.061, -0.041],
                [a * 0.057, 0.19, -0.024],
                [a * 0.04, 0.291, 0.08],
              ],
              0.0035,
              16,
              6
            );
        } else {
          loft(g, fabric, [
            [1.445, 0.094, 0.085],
            [1.49, 0.081, 0.072],
            [1.504, 0.071, 0.069],
            [1.501, 0.06, 0.055],
          ]);
          for (let k = 0; k < 5; k++)
            oval(
              g,
              m.strap,
              0,
              1.429 - k * 0.055,
              -0.14 + 0.003 * (k - 1) ** 2,
              0.005,
              0.005,
              0.005,
              true
            );
          if (shirt) {
            pipe(
              g,
              m.strap,
              [
                [0.052, 1.308, -0.129],
                [0.096, 1.296, -0.109],
                [0.131, 1.303, -0.083],
              ],
              0.0025
            );
            for (let side of [-1, 1]) {
              const fold = group(g, side * 0.054, 1.432, -0.09);
              fold.rotation.z = side * 0.32;
              loft(
                fold,
                fabric,
                [
                  [-0.046, 0.003, 0.004, -0.052],
                  [0.014, 0.037, 0.013, -0.006],
                  [0.059, 0.025, 0.014, 0.023],
                ],
                12
              );
            }
          }
          if (!shirt)
            for (let s of [-1, 1])
              loft(
                g,
                band,
                [
                  [s > 0 ? 0.722 : 0.895, 0.049, 0.012, -0.148, 0.118 * s],
                  [1.12, 0.046, 0.018, -0.126, 0.119 * s],
                  [1.37, 0.044, 0.016, -0.148, 0.102 * s],
                  [1.477, 0.042, 0.021, -0.053, 0.083 * s],
                ],
                21,
                drape
              );
        }
      })
    );
    const skirt = sari
      ? batch(
          bake((g) => {
            loft(
              g,
              fabric,
              [
                [0.107, 0.203, 0.207],
                [0.13, 0.203, 0.205],
                [0.26, 0.196, 0.197],
                [0.54, 0.18, 0.151],
                [0.76, 0.186, 0.142],
                [0.919, 0.184, 0.137],
                [1.088, 0.156, 0.122],
              ],
              56,
              drape
            );
            loft(
              g,
              band,
              [
                [0.106, 0.214, 0.224],
                [0.123, 0.216, 0.229],
                [0.137, 0.215, 0.229],
                [0.155, 0.213, 0.229],
              ],
              56,
              drape
            );
            for (let a = -3; a <= 3; a++)
              pipe(
                g,
                fabric,
                [
                  [a * 0.022, 0.128, -0.199],
                  [a * 0.015, 0.479, -0.16],
                  [a * 0.009, 0.883, -0.143],
                  [a * 0.005, 1.065, -0.117],
                ],
                0.012,
                12,
                5
              );
          })
        )
      : null;
    const arm = batch(
      bake((g) => {
        loft(
          g,
          fabric,
          [
            [-0.315, 0.05, 0.05],
            [-0.303, 0.057, 0.055],
            [-0.295, 0.054, 0.051],
            [-0.28, 0.057, 0.056],
            [-0.268, 0.052, 0.051],
            [-0.232, 0.052, 0.057],
            [-0.146, 0.06, 0.062],
            [-0.048, 0.065, 0.067],
            [0.006, 0.058, 0.055],
            [0.036, 0.043, 0.041],
            [0.055, 0.017, 0.022],
            [0.06, 0, 0],
          ],
          18,
          drape
        );
        const forearm = group(g, 0, -0.281, 0);
        forearm.rotation.x = [0.17, 0.24, 0.18, 0.4, 0.22, 0.19, 0.36, 0.15][i];
        const lower = group(forearm, 0, 0.281, 0);
        loft(
          lower,
          skin,
          [
            [-0.565, 0.031, 0.03, -0.051],
            [-0.498, 0.035, 0.032, -0.024],
            [-0.372, 0.046, 0.045, 0.009],
            [-0.319, 0.044, 0.045, 0.014],
            [-0.269, 0.044, 0.04],
          ],
          14
        );
        loft(
          lower,
          skin,
          [
            [-0.642, 0.018, 0.031, -0.077],
            [-0.624, 0.022, 0.038, -0.073],
            [-0.59, 0.024, 0.036, -0.066],
            [-0.558, 0.026, 0.029, -0.052],
            [-0.546, 0.027, 0.03, -0.047],
          ],
          14
        );
        for (let j = 0; j < 4; j++)
          pipe(
            lower,
            skin,
            [
              [0, -0.621, -0.102 + j * 0.018],
              [0.001, -0.66, -0.114 + j * 0.018],
              [0.009, -0.687 + abs(j - 1.4) * 0.008, -0.117 + j * 0.018],
              [0.014, -0.698 + abs(j - 1.4) * 0.012, -0.12 + j * 0.018],
            ],
            0.008,
            6,
            5
          );
        oval(lower, skin, 0.006, -0.6, -0.102, 0.011, 0.034, 0.013).rotation.x = 0.64;
        rod(lower, sari ? m.brass : m.strap, [0, -0.557, -0.05], [0, -0.539, -0.044], 0.034);
      })
    );
    return { sari, arm, torso, skirt };
  });
  return {
    begin() {
      for (const mesh of pools) mesh.count = 0;
    },
    draw(p, yaw, i, phase, move, size, time) {
      const { arm, torso, skirt, sari } = styles[i];
      body.position.copy(p);
      body.scale.setScalar(size);
      body.rotation.y = yaw;
      body.updateMatrix();
      const moving = move > 0.035,
        amp = moving ? move : 0,
        breathe = 0.004 * sin(2 * time + i);
      const bob = breathe - 0.018 * amp * cos(phase * 2),
        twist = 0.036 * sin(0.81 * time + i) + 0.087 * amp * sin(phase);
      torso(0, bob, 0, 0, twist, 0.012 * sin(time + i), 1, 1 + breathe, 1);
      if (skirt) skirt(0, bob * 0.4, 0, 0, twist * 0.5, 0, 1, 1, 1 + 1.1 * amp);
      for (const side of [-1, 1]) {
        const a = phase + (side < 0 ? PI : 0),
          swing = sin(a),
          lift = amp * Math.max(0, -cos(a)) ** 2;
        const x = side * (sari ? 0.067 : 0.095),
          z = moving
            ? ((sari ? 0.23 : 0.35) * amp * Math.asin(swing)) / size
            : 0.046 * sin(i * 2.6) * side,
          ay = 0.073 + 0.105 * lift;
        const dy = 0.891 + bob - ay,
          len = Math.hypot(dy, z);
        const knee = 0.027 + amp * (0.014 + lift * 0.105);
        const ky = 0.891 + bob - dy * 0.5 - (knee * z) / len,
          kz = z * 0.5 - (knee * dy) / len;
        if (!sari) {
          const [thigh, calf] = pants[i % 2];
          thigh(
            x,
            0.891 + bob,
            0,
            Math.atan2(-kz, 0.891 + bob - ky),
            0,
            0,
            1,
            Math.hypot(0.891 + bob - ky, kz),
            1
          );
          calf(x, ky, kz, Math.atan2(kz - z, ky - ay), 0, 0, 1, Math.hypot(ky - ay, kz - z), 1);
        }
        shoe(x, ay - 0.073, z, -lift * 0.18, -side * 0.086);
        contact(x, 0.01, z - 0.036, 0, 0, 0, 1 - 0.42 * lift);
        arm(
          0.181 * side,
          1.37 + bob,
          -side * 0.18 * twist,
          0.43 * swing * amp + 0.046 * sin(i + 0.87 * time) + 0.072 * side - 0.115,
          0,
          side * (0.126 + 0.023 * sin(i + time))
        );
      }
    },
    end() {
      for (const mesh of pools) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) {
          mesh.instanceMatrix.needsUpdate = true;
          mesh.computeBoundingSphere();
        }
      }
    },
  };
}
