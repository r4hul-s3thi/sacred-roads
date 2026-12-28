import { walkers } from './pedestrians.js';
import * as T from '../vendor/three.module.min.js';
import { V } from './model.js';

import { CityBatch } from './ghat-materials.js';
import { lane } from './river-route.js';

// Collapse a material-tinted set of instances into a single reusable prop.
// Instances of a complete boat, human or animal can then share one draw.
export function prop(kit, draw) {
  const b = new CityBatch(null, kit);
  draw(b);
  const pos = [],
    uv = [],
    normals = [],
    colors = [],
    indices = [];
  const v = V(),
    n = new T.Matrix3();
  for (const { geo, mat, items } of b.parts.values()) {
    const attr = geo.attributes;
    for (const [matrix, tint] of items) {
      const begin = pos.length / 3;
      n.getNormalMatrix(matrix);
      for (let i = 0; i < attr.position.count; i++) {
        v.fromBufferAttribute(attr.position, i).applyMatrix4(matrix);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(attr.normal, i).applyNormalMatrix(n);
        normals.push(v.x, v.y, v.z);
        colors.push(tint.r, tint.g, tint.b);
        uv.push(attr.uv.getX(i), attr.uv.getY(i));
      }
      if (geo.index) for (const i of geo.index.array) indices.push(begin + i);
      else for (let i = 0; i < attr.position.count; i++) indices.push(begin + i);
    }
  }
  const geometry = new T.BufferGeometry();
  for (const [key, array, count] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geometry.setAttribute(key, new T.Float32BufferAttribute(array, count));
  geometry.setIndex(indices);
  return geometry;
}
function boats(kit, canopy) {
  const oak = 0x7e3f24,
    blue = canopy ? 0xa53d20 : 0x197082,
    wood = 0xc1885a;
  return prop(kit, (b) => {
    const point = (u, s, h) => [
      u * (2.77 + h * 0.28),
      -0.16 + h * 0.72 + Math.abs(u) ** 3 * (0.26 + 0.17 * h),
      s * (0.52 + 0.36 * h) * (1 - Math.abs(u) ** 2.5),
    ];
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const g = new T.BufferGeometry(),
          p = [],
          idx = [],
          uv = [];
        for (let i = 0; i <= 24; i++) {
          const u = i / 12 - 1;
          p.push(...point(u, s, j / 5), ...point(u, s, (j + 1) / 5));
          uv.push(i / 7, 0, i / 7, 1);
          const a = i * 2;
          if (i) idx.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
        }
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        b.put(g, [oak, blue, blue, 0xebba65, blue][j], 0, 0, 0, 1, 1, 1);
      }
      for (let i = 0; i < 18; i++) {
        const u = i / 9 - 1;
        b.beam(point(u, s, 1), point(u + 1 / 9, s, 1), 0.048, oak);
        if (i % 2 === 1) b.beam(point(u, s, 0.13), point(u, s, 1), 0.036, wood);
      }
    }
    for (let i = -9; i <= 9; i++)
      b.box(
        i * 0.269,
        0.07 + 0.12 * (i / 10) ** 4,
        0,
        0.265,
        0.12,
        1.19 * (1 - Math.abs(i / 10) ** 2.55),
        oak
      );
    for (const x of [-2, -1, 0, 1, 2])
      b.box(x, 0.437, 0, 0.36, 0.062, 1.46 * (1 - Math.abs(x / 3) ** 2.5), wood);
    if (canopy) {
      for (let j = 0; j < 5; j++) {
        const a = (j - 2) * 0.336;
        b.box(
          0,
          1.92 + 0.46 * Math.cos(a),
          Math.sin(a) * 1.28,
          3.9,
          0.066,
          0.469,
          j % 2 ? 0xe0a030 : 0xc0350e,
          0,
          0,
          a * 0.48
        );
      }
      for (const s of [-1, 1]) {
        for (const x of [-1.69, 0, 1.69]) b.round(x, 1.31, s * 0.7, 0.027, 1.97, 1, 0x744b27, 6);
        for (let j = 0; j < 33; j++)
          b.put(
            b.stone,
            j % 5 ? 0xff8c03 : 0xb33814,
            -1.8 + 0.113 * j,
            2.18 - 0.26 * Math.abs(Math.sin(j * 0.205)),
            s * 0.86,
            0.095,
            0.107,
            0.086,
            j
          );
      }
    }
  });
}
const clothes = [0xd67129, 0xf3e5c8, 0x228f9b, 0x943c28, 0xf9bd36, 0x993454, 0x327f75, 0xe3d3bd];
function person(kit, index, sitting) {
  const sari = index === 2 || index === 4 || index === 5;
  const top = clothes[index],
    skin = index % 3 ? 0x9e5939 : 0x7e452c,
    hair = index === 7 ? 0xb8a59e : 0x2c1c16;
  return prop(kit, (b) => {
    b.ball(0, 1.207, 0, 0.204, 0.323, 0.149, top);
    b.round(0, 1.06, 0, 0.197, 0.284, 0.947, top, 10);
    if (!sitting) b.round(0, 0.928, 0, 0.208, 0.061, 1.09, index % 3 ? 0xd38841 : top, 10);
    b.ball(0, 1.396, 0, 0.228, 0.113, 0.142, top);
    b.round(0, 1.501, 0, 0.061, 0.15, 1, skin, 8);
    b.ball(0, 1.637, -0.018, 0.093, 0.127, 0.103, skin);
    b.ball(0, 1.706, 0.012, 0.101, 0.09, 0.113, hair);
    b.ball(0, 1.636, -0.126, 0.022, 0.038, 0.023, skin);
    for (const sign of [-1, 1]) {
      b.ball(sign * 0.045, 1.652, -0.124, 0.018, 0.009, 0.009, 0x26190f);
      b.ball(sign * 0.055, 1.669, -0.116, 0.027, 0.006, 0.01, hair);
    }
    if (sari) {
      b.ball(0, 1.623, 0.123, 0.081, 0.094, 0.069, hair);
      b.round(0, 0.563, 0, 0.284, 0.94, 0.69, top, 10);
      b.round(0, 0.142, 0, 0.251, 0.041, 0.99, 0xffb942, 10);
      b.beam([0.168, 1.45, -0.1], [-0.165, 0.96, -0.137], 0.075, 0xf6a547);
      b.beam([0.138, 1.46, 0.086], [0.196, 0.51, 0.141], 0.098, 0xe67c2a);
    } else {
      if (!sitting) b.round(0, 0.907, 0, 0.251, 0.38, 0.73, top, 10);
      b.round(0, 1.477, 0, 0.127, 0.064, 1.13, index === 7 ? 0xf48315 : 0x833721, 8);
      if (index === 1 || index === 0)
        b.ball(0, 1.753, 0, 0.115, 0.07, 0.125, index ? 0xe9d3ab : 0xff9328);
    }
    for (const s of [-1, 1]) {
      b.ball(s * 0.088, 1.626, -0.016, 0.027, 0.035, 0.032, skin);
      b.beam([s * 0.208, 1.396, 0], [s * 0.235, 1.1, 0.024], 0.071, top, 0.85);
      b.beam([s * 0.235, 1.1, 0.024], [s * 0.247, 0.852, -0.036], 0.047, skin, 0.73);
      b.ball(s * 0.247, 0.814, -0.053, 0.043, 0.062, 0.049, skin);
      if (sitting) {
        b.beam([s * 0.11, 0.974, 0], [s * 0.135, 0.96, -0.365], 0.096, 0xe7cfaa);
        b.beam([s * 0.135, 0.969, -0.365], [s * 0.157, 0.559, -0.394], 0.076, 0xe7cfaa, 0.76);
      }
    }
  });
}
function dog(kit) {
  return prop(kit, (b) => {
    const f = 0xc5894f;
    b.ball(0, 0.441, 0, 0.149, 0.17, 0.341, f);
    b.ball(0, 0.446, -0.199, 0.153, 0.209, 0.169, 0xe1bb8a);
    b.beam([0, 0.483, -0.198], [0, 0.613, -0.318], 0.126, f);
    b.ball(0, 0.66, -0.338, 0.123, 0.132, 0.123, f);
    b.ball(0, 0.626, -0.439, 0.073, 0.061, 0.115, 0xdeb784);
    b.ball(0, 0.632, -0.557, 0.049, 0.043, 0.032, 0x312012);
    for (const s of [-1, 1]) {
      b.round(s * 0.079, 0.815, -0.32, 0.061, 0.181, 0.05, 0x874627, 6);
      b.ball(s * 0.07, 0.695, -0.423, 0.019, 0.016, 0.017, 0x291e14);
      for (const z of [-0.204, 0.192]) {
        b.beam([0.079 * s, 0.448, z], [0.09 * s, 0.194, z + 0.044], 0.062, f, 0.63);
        b.beam([0.09 * s, 0.217, z + 0.044], [0.091 * s, 0.045, z], 0.034, 0xdfaf79);
        b.ball(0.09 * s, 0.045, z - 0.023, 0.048, 0.042, 0.072, 0xe5c797);
      }
    }
  });
}
export function life(scene, kit, route) {
  const tmp = new T.Object3D(),
    pools = [];
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    map: kit.mats.wood,
    side: T.DoubleSide,
    roughness: 0.83,
  });
  function pool(geo, count = 48, mat = surface, reflect = false) {
    const m = new T.InstancedMesh(geo, mat, count);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.count = 0;
    m.receiveShadow = mat === surface;
    if (reflect) m.layers.enable(1);
    scene.add(m);
    pools.push(m);
    return (p, yaw = 0, s = 1, a = 0, z = 0) => {
      if (m.count >= count) return;
      tmp.position.copy(p);
      tmp.scale.setScalar(s);
      tmp.rotation.set(a, yaw, z, 'YXZ');
      tmp.updateMatrix();
      m.setMatrixAt(m.count++, tmp.matrix);
    };
  }
  const hulls = [false, true].map((v) => pool(boats(kit, v), 22, surface, true));
  const oar = pool(
    prop(kit, (b) => {
      b.beam([-0.5, 0, 0], [1.94, 0, 0], 0.031, 0x813711);
      b.ball(1.91, 0, 0, 0.367, 0.031, 0.092, 0x7d3b21);
    })
  );
  const heads = clothes.map((_, i) => pool(person(kit, i, false)));
  const seated = pool(person(kit, 7, true), 48, surface, true);
  const legs = [0x463931, 0xf2d9b2].map((c) =>
    pool(
      prop(kit, (b) => {
        b.round(0, -0.251, 0, 0.084, 0.487, 1.19, c, 8);
        b.round(0, -0.66, 0, 0.061, 0.455, 1.34, c, 8);
        b.ball(0, -0.877, -0.04, 0.061, 0.051, 0.128, 0x482618);
      }),
      174
    )
  );
  const shadows = pool(new T.PlaneGeometry(1.54, 0.91).rotateX(-Math.PI / 2), 178, kit.ao);
  const hills = [2, 5].includes(route.trip?.index);
  // Chital on the verge. A separate neck pivots from the shoulders to graze.
  const coat = 0xb86a30,
    cream = 0xffdfb5,
    umber = 0x402218;
  const chital =
    hills &&
    pool(
      prop(kit, (b) => {
        b.ball(0, 0.76, 0, 0.169, 0.217, 0.475, coat);
        b.ball(0, 0.686, 0, 0.159, 0.155, 0.39, cream);
        b.beam([0, 0.84, 0.38], [0, 0.703, 0.543], 0.044, cream, 0.48);
        for (const side of [-1, 1]) {
          for (const z of [-0.28, 0.28]) {
            const x = side * 0.091;
            b.ball(x, 0.702, z, 0.091, 0.202, 0.124, coat);
            b.beam([x, 0.72, z], [x, 0.387, z + 0.06], 0.063, coat, 0.55);
            b.beam([x, 0.403, z + 0.06], [x, 0.048, z - 0.013], 0.032, 0xd69350, 0.68);
            b.ball(x, 0.039, z - 0.024, 0.033, 0.039, 0.057, umber);
          }
          for (let n = 0; n < 19; n++) {
            const z = 0.034 * n - 0.31,
              y = 0.813 + 0.078 * Math.sin(n * 2.65);
            b.ball(
              side * 0.17 * Math.sqrt(Math.max(0.09, 1 - (z / 0.475) ** 2 - ((y - 0.76) / 0.217) ** 2)),
              y,
              z,
              0.015,
              0.016,
              0.022,
              cream
            );
          }
        }
      }),
      8
    );
  const neck =
    hills &&
    pool(
      prop(kit, (b) => {
        b.beam([0, 0, 0], [0, 0.39, -0.205], 0.118, coat, 0.62);
        b.beam([0, -0.017, -0.078], [0, 0.373, -0.26], 0.069, cream, 0.58);
        b.ball(0, 0.399, -0.222, 0.105, 0.129, 0.141, coat);
        b.ball(0, 0.345, -0.325, 0.071, 0.07, 0.119, cream);
        b.ball(0, 0.367, -0.422, 0.057, 0.038, 0.036, umber);
        for (const s of [-1, 1]) {
          b.beam([s * 0.047, 0.465, -0.194], [s * 0.193, 0.619, -0.157], 0.045, coat, 0.32);
          b.beam([s * 0.07, 0.48, -0.213], [s * 0.177, 0.603, -0.182], 0.027, cream, 0.22);
          b.ball(s * 0.078, 0.423, -0.305, 0.018, 0.022, 0.026, 0x17100c);
        }
      }),
      8
    );
  const kites =
    [0, 1, 4].includes(route.trip?.index) &&
    [0xe73519, 0xffbe27, 0x2983b2].map((tint) =>
      pool(
        prop(kit, (b) => {
          b.put(kit.cube, tint, 0, 0, 0, 0.91, 0.91, 0.012, 0, Math.PI / 4);
          b.put(kit.cube, 0xffdd94, 0, 0.14, 0.011, 0.59, 0.59, 0.012, 0, Math.PI / 4);
          b.beam([0, 0.65, 0.03], [0, -0.64, 0.03], 0.015, 0x442416);
          for (let j = 0; j < 6; j++) {
            const y = -0.64 - 0.23 * j;
            b.beam([0.12 * Math.sin(j), y, 0], [0.12 * Math.sin(j + 1), y - 0.23, 0], 0.011, cream);
            b.put(kit.cube, j % 2 ? cream : tint, 0.12 * Math.sin(j), y, 0, 0.18, 0.077, 0.02, 0, j);
          }
        }),
        8
      )
    );
  const hound = pool(dog(kit));
  const tail = pool(prop(kit, (b) => b.beam([0, 0, 0], [0, 0.294, 0.163], 0.028, 0xc68854, 0.45)));
  const wing = pool(
    prop(kit, (b) => {
      b.beam([0, 0, 0], [0.36, 0.061, 0], 0.052, 0x4b3128);
      b.beam([0.353, 0.063, 0], [0.694, -0.025, 0.117], 0.046, 0x392622, 0.14);
      b.ball(0.31, 0.027, 0.046, 0.31, 0.028, 0.133, 0x725141);
    }),
    72
  );
  const sin = Math.sin;
  const near = walkers(scene, clothes, kit.ao);
  let riderPosition, clock, cut;
  function walker(p, yaw, index, phase, move, s) {
    if (!riderPosition || p.distanceToSquared(riderPosition) < cut) {
      near.draw(p, yaw, index, phase, move, s, clock);
      shadows(p.clone().add(V(0, 0.013, 0)), yaw, s);
      return;
    }
    heads[index](p, yaw, s);
    for (const sign of [-1, 1]) {
      const a = move * sign * 0.414 * sin(phase);
      const hip = V(sign * 0.096, 0.91, 0)
        .multiplyScalar(s)
        .applyAxisAngle(tmp.up, yaw)
        .add(p);
      legs[index % 2](hip, yaw, s, a);
    }
    shadows(p.clone().add(V(0, 0.013, 0)), yaw, s);
  }
  return (d, t, level) => {
    for (const m of pools) m.count = 0;
    clock = t;
    riderPosition = route.at?.(d);
    cut = [49, 81, 196, 289][level];
    near.begin();
    const center = Math.floor(d / 40);
    for (let k = center - 3; k <= center + 3; k++) {
      const begin = 40 * k;
      const area = route.trip?.index;
      if (area) {
        if (area === 1 || area === 4) {
          for (let j = 0; j < 4; j++) {
            const q = begin + 6 + 10 * j + 2 * sin(k + j),
              f = route.frame(q);
            const side = area === 1 ? -1 : j % 2 ? 1 : -1;
            const x = side * (area === 1 ? 20 + 6 * j + sin(q) * 2 : 11 + 6 * j);
            const p = f.offset(x, -f.p.y + 0.052 * sin(q + t * 1.3));
            const yaw = f.yaw + 1.1 * sin(k + j) + 0.05 * sin(t + q);
            hulls[Number(j === 3 && k % 2 === 0)](p, yaw, 1.12, 0.051 * sin(t + k), 0.042 * sin(t + j));
            seated(V(-1.03, -0.5, 0).applyAxisAngle(tmp.up, yaw).add(p), yaw + 1.57, 1.05);
          }
        }
        if (Math.abs(begin + 20 - d) > 65) continue;
        const n = [0, 22, 3, 8, 2, 4][area];
        for (let i = 0; i < n; i++) {
          const moving = i === 0 || (area === 1 && i % 6 === 1),
            q =
              begin +
              (moving
                ? 21 + 13 * sin(0.096 * t + 2 * k + i)
                : (5 + 7.795 * i + 2.1 * sin(k * 4 + i)) % 39);
          const f = route.frame(q),
            x =
              area === 1
                ? i % 7 === 6
                  ? -3.33
                  : 3.05 + 0.89 * (0.5 + 0.5 * sin(i * 5 + k))
                : area === 3
                  ? i % 3 === 0
                    ? 3.13
                    : -3.33
                  : area === 4
                    ? -2.72
                    : i % 2
                      ? -2.55
                      : 2.62;
          const yaw =
            f.yaw +
            (moving
              ? Math.PI * (1 - T.MathUtils.smoothstep(Math.cos(0.096 * t + 2 * k + i), -0.085, 0.085))
              : i * 1.67);
          walker(
            f.offset(x, 0.028),
            yaw,
            Math.abs(9 * k + 7 * i) % 8,
            ([2, 4, 5].includes(Math.abs(9 * k + 7 * i) % 8) ? 7.12 : 4.68) * t + i,
            moving ? 0.762 * Math.abs(Math.cos(0.096 * t + 2 * k + i)) : 0.025,
            0.945 + 0.073 * sin(i * 2.14 + k)
          );
        }
        if ((area === 2 || area === 5) && k % 2 === 0) {
          const f = route.frame(begin + 31),
            p = f.offset(2.87, 0.019);
          hound(p, f.yaw + 0.58, 0.91);
          tail(
            p.clone().add(V(0, 0.413, 0.202).applyAxisAngle(tmp.up, f.yaw + 0.58)),
            f.yaw + 0.58 + 0.67 * sin(4 * t),
            0.89
          );
        }
        continue;
      }
      for (let j = 0; j < 5; j++) {
        const q = begin + [14, 22.5, 31, 34, 37][j] + 2.31 * sin(5 * k + j),
          dx = [11, 12.74, 46, 21, 36][j] + lane(q) * 12;
        if (Math.abs(q - d) > [57, 73, 95, 101][level] || lane(q) > 0.6 || (j === 2 && level < 2))
          continue;
        const F = route.frame(q),
          p = F.offset(
            dx + (j === 0 && (k === 2 || [4, 9].includes(route.sector(q))) ? 5 : 0),
            -F.p.y + 0.033 * sin(t * 1.17 + q)
          );
        const yaw =
          F.yaw + [1.03, -0.18, 0.8, 1.42, -0.39][j] + 0.088 * sin(k + q) + 0.058 * sin(t * 0.41 + q);
        const canopy = Number((j === 3 && k % 2 === 0) || (j === 0 && k % 3 === 0));
        const size = canopy ? 1.16 : 0.91;
        hulls[canopy](p, yaw, size, 0.034 * sin(t * 1.22 + k), 0.019 * sin(t + q));
        if (j !== 2) {
          const seat = (x, z) => V(x, -0.446, z).multiplyScalar(size).applyAxisAngle(tmp.up, yaw).add(p);
          seated(seat(-1.07, 0), yaw + 1.57, size);
          if (canopy) {
            seated(seat(0, 0.18), yaw - 0.73, size * 0.87);
            seated(seat(1, -0.13), yaw + 1.48, size * 0.95);
          }
          oar(
            seat(-1, 0.14).add(V(0, 1.14 * size, 0)),
            yaw - 1.47,
            size,
            0,
            -0.32 + 0.16 * sin(t * 1.47 + q)
          );
        }
      }
      if (Math.abs(begin + 20 - d) > [44, 54, 68, 73][level]) continue;
      const crowded = route.sector(begin + 20) === 9;
      for (let j = 0; j < (crowded ? 24 : 12); j++) {
        const q = begin + ((13 * j + 8 + 7 * sin(k * 4 + j)) % 39),
          f = route.frame(q);
        const step = 1 + (j % 7);
        if (
          (lane(q) > 0.41 && j % 3 === 1) ||
          j % 3 === 2 ||
          (j % 3 === 0 && Math.abs(q - begin - 28) < 1.4)
        )
          continue;
        // Leave the steps at the pavilions, shrines and parasols clear.
        if (
          (k % 3 !== 0 && Math.abs(q - begin - 24) < 2.5) ||
          ((route.sector(begin + 20) === 4 || crowded || k === 2) &&
            k % 2 === 0 &&
            Math.abs(q - begin - 14) < 4.2)
        )
          continue;
        const x = j % 3 === 1 ? 3.61 + step * 0.367 - 0.136 : j % 3 === 2 ? -3.81 : 3.32;
        const p = f.offset(
          x,
          j % 3 === 1 ? (-0.161 * step * (f.p.y + 0.38)) / 2.3 + 0.024 : j % 3 === 2 ? 0.36 : 0.013
        );
        const yaw = f.yaw + (x < 0 ? -1.37 : 1.47) + sin(27 * j + k) * 1.25;
        walker(p, yaw, Math.abs(9 * k + 7 * j) % 8, t + j, 0.02, 0.81 + 0.14 * Math.cos(13 * j + k));
      }
      const q = begin + 20 + 12 * sin(t * 0.077 + 2 * k),
        f = route.frame(q);
      walker(
        f.offset(-2.34, 0.011),
        f.yaw + Math.PI * (1 - T.MathUtils.smoothstep(Math.cos(t * 0.077 + 2 * k), -0.104, 0.104)),
        Math.abs(k * 3 + 3) % 8,
        t * ([2, 4, 5].includes(Math.abs(k * 3 + 3) % 8) ? 7.12 : 4.68) + k,
        0.564 * Math.abs(Math.cos(t * 0.077 + 2 * k)),
        0.946
      );
      if (k % 2 === 0) {
        const h = route.frame(begin + 25),
          p = h.offset(2.27, 0.012);
        hound(p, h.yaw + 0.58, 0.85);
        tail(
          p.clone().add(V(0, 0.413, 0.202).applyAxisAngle(tmp.up, h.yaw + 0.58)),
          h.yaw + 0.58 + 0.67 * sin(t * 4),
          0.89
        );
        shadows(p.clone().add(V(0, 0.019, 0)), h.yaw + 0.58, 0.91);
      }
    }
    if (hills) {
      for (let k = Math.floor(d / 113) - 1; k <= Math.floor(d / 113) + 1; k++) {
        const q = k * 113 + 10.9;
        if (Math.abs(q - d) > 58) continue;
        for (const i of [0, 1]) {
          const side = route.trip.index === 2 ? 1 : -1;
          const f = route.frame(q + i * 2.33),
            p = f.offset(side * (2.938 - 0.15 * i), 0.032);
          const yaw = f.yaw + side * (1.35 - 0.41 * i),
            size = i ? 0.72 : 1.07;
          const tilt = -0.57 + 0.79 * sin(t * 0.92 + 2 * i + k);
          chital(p, yaw, size);
          const pivot = V(0, 0.835, -0.302).multiplyScalar(size).applyAxisAngle(tmp.up, yaw).add(p);
          neck(pivot, yaw, size, tilt);
          shadows(p.clone().add(V(0, 0.019, 0)), yaw, size);
        }
      }
    }
    if (kites)
      for (let k = Math.floor(d / 90) - 1; k <= Math.floor(d / 90) + 1; k++) {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.41 + i * 7.39 + k,
            f = route.frame(90 * k + 54 + 6 * i);
          const p = f.offset(
            (route.trip.index === 1 ? -1 : 1) * (9 + 7 * i + 3 * sin(a)),
            9 + 1.36 * i + 1.66 * sin(a * 0.71)
          );
          kites[i](p, f.yaw + 0.33 * sin(a), 1.13, 0.35 + 0.34 * sin(a), 0.57 * sin(a * 1.76));
        }
      }
    const origin = route.at(d);
    for (let i = 0; i < (level === 0 ? 12 : 24); i++) {
      const a = t * (0.12 + 0.026 * sin(i)) + i * 2.431;
      const p = origin
        .clone()
        .add(
          V(
            (route.trip?.index === 1 ? -1 : 1) * (16 + i * 0.83 + 15 * Math.cos(a)),
            7 + ((i * 7.9) % 12) + sin(t * 0.41 + i),
            -37 + 24 * sin(a) + 19 * sin(9 * i)
          )
        );
      const yaw = 0.86 * sin(a + 0.46);
      const flap = 0.73 * sin(t * 5.74 + i) * Math.max(0, sin(0.9 * t + i)) + 0.14;
      for (const sign of [-1, 1])
        wing(p, yaw + (sign === 1 ? 0 : Math.PI), 0.64 + 0.42 * sin(6.15 * i) ** 2, 0, flap);
    }
    near.end();
    for (const m of pools) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
    }
  };
}
