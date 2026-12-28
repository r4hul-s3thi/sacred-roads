import * as T from '../vendor/three.module.min.js';
import { randomSeed } from './materials.js';
import { paint, wear, letterBoard } from './ghat-materials.js';
const { sin, cos, abs } = Math;
// A seamless field of split stones, with smaller chips packed into the joints.
function scree(c, n, r) {
  const count = 19,
    step = n / count,
    grid = Array.from({ length: count * count }, () => [r(), r(), r()]);
  const image = c.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / step + 0.021 * sin(y * 0.117) + 0.014 * sin(y * 0.45) + r() * 0.04,
        v = (y / step) * 1 + 0.026 * sin(x * 0.26) + 0.012 * sin(x * 0.45) + r() * 0.04;
      let best = 10,
        next = 10,
        tone = 0,
        dir = 0,
        dx = 0,
        dy = 0;
      const a = Math.floor(u),
        b = Math.floor(v);
      for (let j = b - 1; j <= b + 1; j++)
        for (let i = a - 1; i <= a + 1; i++) {
          const cell = grid[((j + count) % count) * count + ((i + count) % count)],
            nx = u - i - cell[0],
            ny = v - j - cell[1],
            dist = nx * nx + ny * ny;
          if (dist < best) {
            next = best;
            best = dist;
            tone = cell[2];
            dx = nx;
            dy = ny;
          } else next = Math.min(next, dist);
        }
      const edge = Math.min(1, (next - best) * 7);
      dir = (dx - dy) * (1 - edge);
      const value = 67 + (29 + tone * 52) * edge + dir * 72 + 27 * (r() - 0.5);
      const k = (x + y * n) * 4;
      image.data[k] = value * 1.04;
      image.data[k + 1] = value * (0.9 + 0.07 * tone);
      image.data[k + 2] = value * (0.76 + 0.16 * tone);
      image.data[k + 3] = 255;
    }
  c.putImageData(image, 0, 0);
  for (let i = 0; i < 4000; i++) {
    const x = r() * n,
      y = r() * n,
      w = 0.5 + 4 * r() ** 3;
    c.fillStyle = '#271a108f';
    c.beginPath();
    c.ellipse(x + 1, y + 1, w, w * 0.61, 0, 0, 7);
    c.fill();
    c.fillStyle = i % 3 ? '#998166' : '#c5b294';
    c.beginPath();
    c.ellipse(x, y, w, w * 0.56, 0, 0, 7);
    c.fill();
  }
  wear(c, n, n, r, 0.39);
}

function meadow() {
  return paint(512, 380, (c) => {
    const r = randomSeed(246);
    for (let i = 0; i < 460; i++) {
      const x = r() * 512,
        h = 55 + r() * 160,
        lean = r() * 94 - 47;
      c.fillStyle = 'hsl(' + (54 + r() * 37) + ',42%,' + (14 + r() * 35) + '%)';
      c.beginPath();
      c.moveTo(x - 6, 380);
      c.quadraticCurveTo(x + lean * 0.6, 345, x + lean, 380 - h);
      c.lineTo(x + 3, 380);
      c.fill();
    }
    for (let i = 0; i < 83; i++) {
      const x = 37 + 440 * r(),
        y = 57 + 227 * r(),
        d = 3 + 6 * r();
      c.strokeStyle = '#7a883c';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + 17, 366);
      c.lineTo(x, y);
      c.stroke();
      c.fillStyle = ['#eabbff', '#ac86e0', '#7842af', '#fff0dc', '#ffcb35'][i % 5];
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.arc(x + cos(j * 1.257) * d, y + sin(j * 1.257) * d, d * 0.71, 0, 7);
        c.fill();
      }
      c.fillStyle = '#ffb944';
      c.beginPath();
      c.arc(x, y, d * 0.59, 0, 7);
      c.fill();
    }
  });
}

function torrent(c) {
  const r = randomSeed(8);
  for (let i = 0; i < 1450; i++) {
    const u = r(),
      x = 256 * u,
      y = r() * 512 - 82,
      h = 12 + r() ** 2 * 147;
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#d0f0ff00');
    g.addColorStop(0.42, i % 3 ? '#edfbff61' : '#85acc45a');
    g.addColorStop(1, '#e1faff00');
    c.globalAlpha = Math.sin(Math.PI * u) ** 0.8;
    c.strokeStyle = g;
    c.lineWidth = 0.82 + 7 * r();
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 18 * r() - 9, y + h * 0.51, x + 8 * r() - 4, y + h);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function surface(id) {
  return paint(768, 768, (c, n) => {
    const r = randomSeed(id * 1361);
    const marble = id === 3,
      rock = id === 2 || id === 5;
    c.fillStyle = marble ? '#7c654e' : rock ? '#615644' : id === 1 ? '#555459' : '#847771';
    c.fillRect(0, 0, n, n);
    if (id === 2) scree(c, n, r);
    else if (id === 1) wear(c, n, n, r, 0.18);
    else if (marble || rock) {
      const tiles = marble ? 6 : 10;
      for (let i = 0; i < tiles; i++)
        for (let j = 0; j < tiles; j++) {
          const w = n / tiles,
            x = w * i - (rock && j % 2 ? w * 0.5 : 0),
            y = j * w;
          for (const off of [0, n]) {
            c.fillStyle = marble
              ? 'hsl(36,32%,' + (81 + 12 * r()) + '%)'
              : 'hsl(' + (23 + 9 * r()) + ',17%,' + (37 + 27 * r()) + '%)';
            c.beginPath();
            c.roundRect(x + off + 1, y + 1, w - 2, w - 2, marble ? 0 : 6 * r());
            c.fill();
            c.strokeStyle = '#fff4dd52';
            c.lineWidth = 1.4;
            c.stroke();
            if (marble) {
              c.strokeStyle = '#79593637';
              c.strokeRect(x + off + 6, y + 6, w - 12, w - 12);
            }
          }
        }
    }
    for (let i = 0; i < 138000; i++) {
      c.fillStyle = i % 2 ? '#f2dbc025' : '#140c0738';
      c.fillRect(n * r(), n * r(), 1 + 2 * r(), 2 * r());
    }
    for (let i = 0; i < 77; i++) {
      c.beginPath();
      let x = r() * n,
        y = r() * n;
      c.moveTo(x, y);
      for (let t = 0; t < 17; t++) {
        x += r() * 5 - 1;
        y += r() * 11 - 6;
        c.lineTo(x, y);
      }
      c.strokeStyle = marble ? '#77644c21' : '#180b062e';
      c.lineWidth = r() * 1.6;
      c.stroke();
    }
  });
}
function leaf() {
  return paint(512, 256, (c) => {
    const r = randomSeed(665);
    for (let i = 1; i < 171; i++) {
      const x = i * 3,
        u = x / 512,
        y = 92 + 115 * u * u - 62 * Math.sin(u * 3.15);
      const a = (0.21 + 0.79 * Math.sin(u * 3.14) ** 0.6) * (44 + 50 * r());
      for (const s of [-1, 1]) {
        c.fillStyle = 'hsl(' + (67 + 34 * r()) + ',53%,' + (23 + 29 * r()) + '%)';
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 24, y + s * a * 0.5, x + 52, y + s * a + 0.17 * a);
        c.lineTo(x + 5, y + 3);
        c.fill();
      }
    }
    c.strokeStyle = '#a88b39';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 92);
    c.quadraticCurveTo(239, -16, 512, 207);
    c.stroke();
  });
}
function fir() {
  return paint(384, 768, (c) => {
    const r = randomSeed(511);
    c.fillStyle = '#40301f';
    c.fillRect(186, 78, 11, 690);
    for (let i = 0; i < 92; i++) {
      const y = 669 - i * 7,
        side = i % 2 ? 1 : -1,
        w = (0.24 + 0.76 * r()) * y * 0.267;
      for (let j = 0; j < 43; j++) {
        const u = j / 43,
          x = 192 + side * u * w,
          h = y + w * (0.5 * u - 0.34 * u * u) - w * 0.11;
        const a = (0.68 + 1.2 * r()) * (1 - u * 0.78) * (12 + w * 0.24);
        c.fillStyle = 'hsl(' + (127 + 44 * r()) + ',30%,' + (9 + 16 * r() + 6 * u) + '%)';
        c.beginPath();
        c.moveTo(x, h - 7);
        c.lineTo(x + side * a * 0.7, h + a);
        c.lineTo(x - side * 11, h + a * 0.4);
        c.fill();
      }
    }
  });
}
export function prepare(k, j) {
  const map = surface(j.index);
  if (j.index === 3) {
    k.goldLight = true;
  }
  k.trail = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: j.index === 2 ? 0.29 : 0.068,
    vertexColors: true,
    roughness: j.index === 3 ? 0.28 : 0.78,
  });
  if (j.index === 2) {
    k.meadow = new T.MeshBasicMaterial({ map: meadow(), side: T.DoubleSide, alphaTest: 0.41 });
    k.stone = new T.IcosahedronGeometry(1, 1);
    const pos = k.stone.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const scale = 1 + 0.153 * sin(17 * x + 11 * y) * cos(z * 10 - y * 8);
      pos.setXYZ(i, x * scale, y * scale, z * scale);
    }
    k.stone.computeVertexNormals();
    k.rock = new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.27,
      roughness: 0.87,
      color: new T.Color(3.6, 3.7, 3.85),
    });
  }
  k.slope = new T.MeshStandardMaterial({
    map: j.index === 2 ? map : k.mats.stone,
    color: j.index === 2 ? new T.Color(2.3, 2.3, 2.3) : 0xffffff,
    vertexColors: true,
    side: T.DoubleSide,
  });
  k.posters = j.stations.map(([d, n]) =>
    letterBoard(
      n,
      j.name.toUpperCase() + '    •    ' + (d / 1000).toFixed(2) + ' KM',
      j.index === 2 ? '#214442' : '#7c2e13'
    )
  );
  k.shop = [
    letterBoard('Chai', 'TEA  •  SNACKS', '#1d6057'),
    letterBoard('Marigolds', 'FLOWER MARKET', '#922911'),
    letterBoard('Crafts', j.name.toUpperCase(), '#154d6e'),
  ];
  k.banner = letterBoard(
    j.index === 1 ? 'RATH YATRA' : j.name.toUpperCase(),
    j.index === 1 ? 'P U R I     •     O D I S H A' : j.sub.toUpperCase(),
    '#981d0a'
  );
  k.leaf = new T.MeshBasicMaterial({ map: leaf(), alphaTest: 0.31, side: T.DoubleSide });
  k.fir = new T.MeshBasicMaterial({ map: fir(), alphaTest: 0.33, side: T.DoubleSide });
  k.gold = k.mats.get(0xffb431, 'gold');
  if (j.index === 3) {
    k.gold.emissive.set(0xff8611);
    k.gold.emissiveIntensity = 0.645;
    k.gold.metalness = 0.32;
  }
  k.water = new T.MeshStandardMaterial({
    color: 0x8ad8dc,
    roughness: 0.22,
    metalness: 0.19,
    vertexColors: true,
    map: k.mats.stone.clone(),
    side: T.DoubleSide,
  });
  k.water.map.wrapS = k.water.map.wrapT = T.RepeatWrapping;
  k.fall = new T.MeshBasicMaterial({
    map: paint(256, 512, torrent),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.96,
  });
  k.mist = new T.MeshBasicMaterial({
    map: k.glow,
    color: 0xd2e7f7,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: T.DoubleSide,
  });
  k.clothFlag = new T.MeshStandardMaterial({ map: k.mats.stone, side: T.DoubleSide });
  k.clothFlag.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*.98;\n#include <opaque_fragment>'
    );
    s.uniforms.wind = k.wind;
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed=position;transformed.z+=.138*sin(4.*uv.x+wind*2.7+instanceMatrix[3].x)*(1.-uv.y);'
      );
  };
}
function strip(root, route, k, cols, material, sample, scale = 5) {
  const pos = [],
    uv = [],
    colors = [],
    indices = [],
    n = cols.length,
    C = new T.Color();
  for (let i = 0; i <= 40; i++) {
    const d = k * 40 + i,
      f = route.frame(d);
    for (let j = 0; j < n; j++) {
      const x = cols[j],
        [y, color, light = 1] = sample(x, d, f, j),
        p = f.offset(x, y);
      pos.push(p.x, p.y, p.z);
      uv.push(x / scale, d / scale);
      colors.push(...C.set(color).multiplyScalar(light).toArray());
      const a = i * n + j;
      if (i && j) indices.push(a - n - 1, a - n, a, a - n - 1, a, a - 1);
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, array, size] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(array, size));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.Mesh(g, material);
  m.receiveShadow = true;
  m.layers.enable(1);
  root.add(m);
}
export const bridge = (k) => ((k % 6) + 6) % 6 === 1;
export function ground(root, route, kit, k) {
  const i = route.trip.index,
    hill = i === 2 || i === 5;
  const w = [0, 4.84, 3.15, 4.31, 3.42, 3.36][i];
  strip(
    root,
    route,
    k,
    [-w, -w + 0.22, -2.4, -1.82, -1, 0, 1, 1.82, 2.4, w - 0.22, w],
    kit.trail,
    (x, d) => {
      const u = abs(x),
        track = u > 1 && u < 2;
      const shadow = hill ? 0.87 + 0.13 * sin(d * 0.47 + x * 0.71) * cos(d * 0.26 - x) : 1;
      return [
        Math.max(0.005, 0.034 - 0.005 * u * u),
        i === 5 ? 0xf5ce9b : i === 2 ? 0xcac6bb : 0xffffff,
        shadow * (u >= w - 0.22 ? 0.58 : track ? 0.89 : 1),
      ];
    },
    i === 2 ? 4.7 : 7
  );
  if (i === 1 || i === 3 || i === 4) {
    strip(
      root,
      route,
      k,
      i === 1
        ? [-22, -16, -12, -9, -7, -4.84, 4.84, 10, 22]
        : i === 3
          ? [-33, -4.32, 4.31, 4.9, 5.3, 5.6]
          : [-3.42, -3.41, 3.41, 3.42],
      kit.slope,
      (x, d, f) => {
        if (i === 1 && x < -5)
          return [Math.max(-f.p.y - 0.53, 0.19 * (x + 5)) + 0.09 * sin(d + x), 0xe2b980];
        if (i === 3) return [x <= 4.31 ? -0.03 : -(x - 4.31) * 1.1, 0xe6d6b9];
        if (i === 4) return [abs(x) > 3.41 ? -0.64 : -0.013, 0x82624b];
        return [-0.031, 0xb98b63];
      }
    );
    return;
  }
  const stream = i === 2 || bridge(k) || (i === 5 && k % 4 === 2);
  if (stream)
    strip(
      root,
      route,
      k,
      i === 5
        ? [-20, -15, -11, -8, -6, -4, 0, 3.1, 4.5, 6.3]
        : [-25, -20, -13, -8, -6, -4, 0, 5, 10, 15, 19],
      kit.water,
      (x, d) => [-2.15 + 0.12 * sin(x * 0.77 + d * 0.48) + 0.036 * cos(d * 3), 0x93c7cb],
      3
    );
  for (const side of [-1, 1]) {
    const xs = [w, w + 0.5, 4.9, 6, 8, 11, 14, 17, 21, 25, 30, 36];
    strip(
      root,
      route,
      k,
      side === 1 ? xs : xs.map((v) => -v).reverse(),
      kit.slope,
      (x, d) => {
        const u = abs(x),
          edge = Math.min(1, Math.max(0, (u - w) / 4)),
          r = sin(x * 1.18 + d * 0.111) + 0.66 * cos(x * 0.73 - d * 0.18) + 0.31 * sin(d * 2.06 + x);
        let y =
          i === 2
            ? side === 1
              ? (u - 4) * 0.59
              : Math.max(-3.52, (u - 16) * 0.61 - 3.76)
            : side === -1
              ? (u - 5) * 0.66
              : -(u - 3) * 0.91;
        if ((bridge(k) && u < 10) || (side === -1 && i === 5 && k % 4 === 2 && u < 17))
          y += (-3.33 - y) * Math.min(1, (d - k * 40) / 4, (k * 40 + 40 - d) / 4);
        return [
          edge * (y + r) - 0.066,
          y > 3 ? 0x756d59 : r > 0.22 ? 0x748438 : 0x51592b,
          0.95 + 0.21 * cos(d * 0.58 + x),
        ];
      },
      3.5
    );
  }
}
