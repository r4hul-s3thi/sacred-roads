import * as T from '../vendor/three.module.min.js';
import { V, tau, group, part, ring } from './model.js';
import { cityKit, CityBatch } from './ghat-materials.js';
import { randomSeed } from './materials.js';
import { cuspedArch } from './sanctuary.js';
import { fleet } from './fleet.js';
const gold = 0xf8b448,
  rose = 0xa4481e,
  pale = 0xffd498,
  deep = 0x623019;
function texture(n, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  paint(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function inlay() {
  return texture(1024, (c, n) => {
    const r = randomSeed(46231);
    c.fillStyle = '#603423';
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 12; i++) {
        const x = (i * n) / 12,
          y = (j * n) / 12;
        c.fillStyle = 'hsl(' + (18 + 11 * r()) + ',30%,' + (33 + 13 * r()) + '%)';
        c.fillRect(x + 1, y + 1, n / 12 - 2, n / 12 - 2);
        c.strokeStyle = '#ffe7a454';
        c.strokeRect(x + 2, y + 2, n / 12 - 4, n / 12 - 4);
      }
    c.translate(512, 512);
    c.lineWidth = 2;
    for (const radius of [29, 121, 129, 137, 291, 308, 315, 411, 417, 438, 444, 459, 483, 489, 500]) {
      c.strokeStyle = radius % 2 ? '#ffc36d' : '#401908';
      c.beginPath();
      c.arc(0, 0, radius, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 40; i++) {
      c.rotate(tau / 40);
      c.fillStyle = i % 2 ? '#32171465' : '#ffb94666';
      c.strokeStyle = '#f6b460';
      c.beginPath();
      c.moveTo(0, -408);
      c.quadraticCurveTo(94, -301, 0, -140);
      c.quadraticCurveTo(-94, -301, 0, -408);
      c.stroke();
      c.fill();
      c.beginPath();
      c.arc(0, -471, 7, 0, tau);
      c.stroke();
      c.beginPath();
      c.arc(0, -380, 4, 0, tau);
      c.fill();
    }
    for (let i = 0; i < 140000; i++) {
      c.fillStyle = i % 2 ? '#fff0b936' : '#210a0645';
      c.fillRect(1024 * r() - 512, 1024 * r() - 512, 1 + r() * 4, r() * 2);
    }
  });
}
function hall(scene, k) {
  const arch = cuspedArch(),
    b = new CityBatch(group(scene), k),
    rng = randomSeed(2476);
  const metal = k.mats.get(gold, 'gold');
  const rope = (x, y, z, w, n, drop) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        h = y - drop * Math.sin(Math.PI * u);
      b.put(
        k.stone,
        i % 7 < 2 ? 0xa91b08 : i % 5 ? 0xff8a03 : 0xffbf32,
        x + w * (u - 0.5),
        h,
        z,
        0.046,
        0.056,
        0.044,
        i,
        4 * i
      );
      if (i % 16 === 0) {
        b.beam([x + w * (u - 0.5), h, z], [x + w * (u - 0.5), h - 0.16, z], 0.013, metal);
        b.round(x + w * (u - 0.5), h - 0.146, z, 0.049, 0.084, 0.39, metal, 8);
      }
    }
  };
  function column(x, z) {
    b.round(x, 1.59, z, 0.198, 3.24, 0.831, rose, 12);
    for (let j = 0; j < 6; j++) {
      const y = 0.838 + j * 0.18;
      b.ball(x, y, z + 0.187, 0.032, 0.048, 0.019, metal);
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        b.ball(
          x + 0.053 * Math.sin(a),
          y + 0.064 * Math.cos(a),
          z + 0.18,
          0.017,
          0.021,
          0.012,
          j % 2 ? 0xfcbb57 : 0xe48033
        );
      }
    }
    for (let a = 0; a < 12; a++)
      b.round(
        x + 0.18 * Math.cos((a * tau) / 12),
        1.5,
        z + 0.18 * Math.sin((a * tau) / 12),
        0.024,
        2.91,
        1,
        a % 2 ? deep : 0xcd8545,
        6
      );
    for (const e of [-1, 1])
      for (let j = 0; j < 9; j++) {
        const r = 0.216 + 0.138 * (1 - j / 8) + 0.021 * (j % 2),
          y = 1.51 + e * (1.66 - 0.095 * j);
        if (j < 2) b.box(x, y, z, 2 * r, 0.146, 2 * r, rose);
        else b.round(x, y, z, r, 0.105, 1, j % 3 === 0 ? metal : j % 2 ? deep : 0xc98649, 12);
      }
  }
  function portico(x, z, w) {
    for (let j = 0; j < 5; j++)
      b.put(
        arch,
        [deep, pale, rose, metal, deep][j],
        x,
        1.576 + j * 0.038,
        z - 0.386 + j * 0.051,
        w + 0.11 * j,
        1.44 + j * 0.049,
        0.463
      );
    if (w < 3) rope(x, 2.72, z + 0.351, w, Math.round(w * 18), 0.622);
    else
      for (const side of [-1, 1]) {
        rope(side * 1.28, 2.618, z + 0.34, 1.09, 32, 0.57);
        rope(side * 1.489, 2.63, z + 0.36, 1.12, 29, 0.88);
        for (let j = 0; j < 5; j++) {
          const xx = side * (1.52 + j * 0.081);
          const len = 8 + ((j * 7) % 10);
          for (let i = 0; i < len; i++)
            b.put(
              k.stone,
              i % 4 ? 0xff8001 : 0xfbb727,
              xx,
              2.18 - i * 0.041,
              z + 0.36,
              0.039,
              0.041,
              0.039,
              i,
              j
            );
          b.round(xx, 2.12 - len * 0.041, z + 0.36, 0.048, 0.091, 0.381, metal, 8);
        }
      }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = sign * (2.03 + j * 2.51);
      column(x, -4.62);
      column(x, -7.66);
      portico(x + sign * 1.255, -4.62, 2.18);
      portico(x + sign * 1.255, -7.66, 2.18);
    }
    for (let j = 0; j < 4; j++) {
      const z = -3.86 + j * 2.02;
      column(sign * 3.56, z);
      b.box(sign * 4.14, 1.446, z, 0.44, 4.26, 2.11, deep);
      b.panel(sign * 3.901, 1.437, z, 2.04, 3.39, k.bay, (-sign * Math.PI) / 2, 0xd4945c);
      for (let t = 0; t < 5; t++)
        b.box(sign * 3.67, 0.042 * t - 0.17, z, 0.48 - 0.072 * t, 0.076, 2.11, rose);
    }
    for (let j = 0; j < 4; j++) {
      const x = sign * (1.605 + j * 0.564),
        z = -4.164 + j * 0.276,
        y = 1.975 + 0.241 * Math.cos(j * 4.71);
      b.beam([x, y, z], [x, 3.16, z], 0.009, metal);
      b.round(x, y, z, 0.079, 0.198, 0.822, k.lit, 6);
      for (const e of [-1, 1]) b.round(x, y + e * 0.128, z, 0.112, 0.061, 0.47, metal, 8);
      for (let q = 0; q < 6; q++)
        b.round(
          x + 0.077 * Math.sin(q * 1.047),
          y,
          z + 0.077 * Math.cos(q * 1.047),
          0.008,
          0.203,
          1,
          deep,
          6
        );
      b.glow(x, y, z + 0.079, 0.966);
    }
    for (let j = 0; j < 15; j++) {
      const x = sign * (2.09 + rng() * 1.42),
        z = -4.13 + rng() * 2.28,
        h = 0.183 + rng() * 0.22;
      b.round(x, -0.21 + h / 2, z, 0.127, h, 1.28, rose, 10);
      b.round(x, h - 0.213, z, 0.193, 0.056, 1, 0xc55c2a, 12);
      for (let t = 0; t < 3; t++) b.panel(x, h + 0.024, z, 0.66, 0.61, k.flowers, t * 1.29);
      if (j % 3 === 0)
        for (let t = 0; t < 4; t++) b.panel(x, h + 0.4, z, 1.07, 1.21, k.greenery, t * 0.86, 0x839451);
    }
    for (let j = 0; j < 6; j++) {
      b.box(sign * (3.86 + j * 0.16), 1.543, -2.01, 0.048, 3.77, 4.88, j % 2 ? deep : rose);
      if (j > 0) break;
    }
  }
  portico(0, -4.62, 3.74);
  b.box(0, 3.136, -4.62, 24, 0.549, 0.998, deep);
  for (const sign of [-1, 1]) {
    rope(sign * 1.587, 2.94, -3.69, 1.016, 26, 0.559);
    rope(sign * 2.585, 3.066, -3.57, 1.335, 33, 0.76);
  }
  // Layered gateway tower seen through the central courtyard arch.
  for (const sign of [-1, 1]) {
    b.box(sign * 1.432, 0.54, -23, 1.45, 2.09, 2.56, 0xcf895f);
    b.box(sign * 5.33, 0.37, -23, 6.5, 1.38, 1.58, rose);
    b.panel(sign * 5.36, 0.433, -22.173, 6.57, 1.47, k.bay, 0, pale);
  }
  for (let j = 0; j < 8; j++) {
    const width = 4.51 - 0.321 * j,
      y = 1.344 + j * 0.352;
    b.box(0, y, -23, width, 0.302, 2, 0x687985);
    for (const s of [-1, 1])
      b.box(0, y + 0.151 * s, -23, width + 0.21, 0.064, 2.45, j % 2 ? gold : 0xe8b589);
    for (let i = -5; i <= 5; i++) {
      const x = (i * width) / 11;
      b.box(x, y, -21.927, 0.091, 0.316, 0.276, pale);
      b.ball(
        x,
        y + 0.117,
        -21.812,
        0.108,
        0.134,
        0.109,
        [0xa44337, 0x24778a, gold, 0x5c6d7a][(i + 5 + j) % 4]
      );
      b.ball(x, y + 0.214, -21.822, 0.05, 0.08, 0.053, gold);
    }
  }
  b.box(0, 4.189, -23, 2.282, 0.231, 2.42, rose);
  for (let i = -4; i <= 4; i++) b.round(0.229 * i, 4.475, -22.63, 0.101, 0.381, 0.151, gold, 8);
  for (let level = 0; level < 6; level++) {
    const baseY = 1.28 + level * 0.35;
    const w = 4.41 - level * 0.32;
    b.box(0, baseY, -21.779, w, 0.05, 0.125, level % 2 ? 0x206068 : 0xad3028);
    for (let i = -3; i <= 3; i++) {
      const x = (i * w) / 7;
      b.box(x, baseY + 0.106, -21.711, 0.158, 0.22, 0.161, 0x203341);
      for (const s of [-1, 1]) b.round(x + 0.097 * s, baseY + 0.115, -21.572, 0.024, 0.196, 1, pale, 6);
      b.ball(x, baseY + 0.194, -21.633, 0.134, 0.113, 0.081, i % 2 ? 0x982e1a : 0x135666);
      b.ball(x, baseY + 0.172, -21.542, 0.058, 0.067, 0.041, gold);
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = s * (0.93 + j * 0.167);
      b.round(x, 0.539, -21.52, 0.079, 1.536, 0.86, j % 2 ? deep : gold, 8);
      for (let a = 0; a < 4; a++) b.round(x, 0.055 + 0.33 * a, -21.52, 0.094, 0.055, 1, pale, 8);
    }
    for (let j = 0; j < 12; j++) {
      const z = -8 - j * 0.93,
        x = s * (1.29 + (j % 3) * 0.42);
      b.round(x, 0.019, z, 0.117, 0.428, 0.7, deep, 8);
      b.round(x, 0.239, z, 0.164, 0.13, 0.66, metal, 8);
      b.glow(x, 0.35, z, 0.52);
    }
  }
  for (let j = 0; j < 41; j++) {
    const x = (rng() * 11 + 3.07) * (j % 2 ? -1 : 1),
      z = -13 - rng() * 14,
      h = 2.073 + rng() * 2.82;
    b.beam([x, -0.258, z], [x + 0.236, h, z], 0.117, deep, 0.61);
    for (let n = 0; n < 8; n++)
      b.panel(
        x + 0.61 * Math.sin(n * 3),
        h + rng() * 0.7,
        z + 0.6 * Math.cos(n * 3),
        2.64,
        2.52,
        k.crown,
        rng() * 3,
        0xbdbe61,
        0.31,
        rng()
      );
  }
  // Layered garden through the passage beyond the tower.
  for (let j = -9; j <= 9; j++) {
    const x = j * 0.39,
      z = -29 - rng() * 3,
      h = 1.26 + rng() * 1.22;
    b.beam([x, -0.28, z], [x + 0.1, h, z], 0.064, deep, 0.61);
    for (let n = 0; n < 3; n++)
      b.panel(x + 0.27 * n, h + rng() * 0.42, z, 1.88, 1.96, k.crown, n * 0.96, 0x7c873e, 0.15, rng());
    b.panel(x, 0.253, z + 0.42, 1.35, 1.02, k.greenery, 0, 0x89974d);
  }
  b.finish(true);
  const paving = k.road.clone();
  paving.vertexColors = false;
  paving.roughness = 0.38;
  paving.map.repeat.set(9, 5);
  const ground = part(scene, new T.PlaneGeometry(54, 48), paving, 0, -0.202, -13);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
}

function lighting(scene) {
  scene.background = texture(512, (c, n) => {
    const sky = c.createLinearGradient(0, 0, 0, 315);
    for (const [p, color] of [
      [0, '#5899ce'],
      [0.29, '#b0d0df'],
      [0.59, '#ffe3bc'],
      [1, '#ffa157'],
    ])
      sky.addColorStop(p, color);
    c.fillStyle = sky;
    c.fillRect(0, 0, n, n);
    const r = randomSeed(137);
    for (let j = 0; j < 124; j++) {
      c.fillStyle = '#fff1d81a';
      c.beginPath();
      c.ellipse(r() * 512, 63 + r() * 127, r() * 47, r() * 7, 0.013, 0, tau);
      c.fill();
    }
  });
  const map = texture(256, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    for (const [v, color] of [
      [0, '#241817'],
      [0.37, '#643922'],
      [0.5, '#efb56a'],
      [0.55, '#100f17'],
      [0.76, '#242428'],
      [1, '#594031'],
    ])
      g.addColorStop(v, color);
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (const x of [3, 26, 34, 58, 98, 102, 141, 185, 227]) {
      c.fillStyle = x % 2 ? '#ffdd9c' : '#fff4de';
      c.fillRect(x, 63, (x % 13) + 1, 70);
    }
  });
  map.mapping = T.EquirectangularReflectionMapping;
  scene.environment = map;
  scene.environmentIntensity = 0.677;
  const sun = new T.DirectionalLight(0xffda9f, 3.67);
  sun.position.set(3.4, 5.81, -5.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1536);
  Object.assign(sun.shadow.camera, {
    left: -4.2,
    right: 4.2,
    bottom: -4.2,
    top: 4.2,
    near: 0.1,
    far: 22,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00026;
  sun.shadow.normalBias = 0.005;
  const soft = new T.DirectionalLight(0xffecd6, 1.11);
  soft.position.set(-3.66, 3.69, 3.18);
  const rim = new T.DirectionalLight(0xffcb82, 0.89);
  rim.position.set(3, 1, 2);
  scene.add(sun, sun.target, soft, rim, new T.HemisphereLight(0xfff8eb, 0xc17d55, 1.088));
  scene.fog = new T.FogExp2(0xffd198, 0.024);
}
function base(parent, k, main) {
  const bronze = k.mats.get(0xab622f, 'gold'),
    light = new T.MeshBasicMaterial({ color: new T.Color(3, 1.34, 0.235) });
  const slab = part(
    parent,
    new T.CylinderGeometry(1.61, 1.68, 0.161, 96, 1, true),
    bronze,
    0,
    -0.094,
    0
  );
  for (let j = 0; j < 6; j++) {
    const edge = ring(
      parent,
      j === 2 || j === 5 ? light : bronze,
      0,
      -0.17 + j * 0.032,
      0,
      1.671 - j * 0.016,
      0.018,
      96
    );
    edge.rotation.set(Math.PI / 2, 0, 0);
    edge.castShadow = false;
  }
  const floor = new T.MeshStandardMaterial({
    map: (k.floorMap ??= inlay()),
    color: 0xffcf92,
    roughness: 0.24,
    metalness: 0.33,
    transparent: main,
    opacity: main ? 0.72 : 1,
  });
  const disk = part(parent, new T.CircleGeometry(1.62, 96), floor, 0, -0.006, 0);
  disk.rotation.x = -Math.PI / 2;
  disk.castShadow = false;
  disk.renderOrder = 2;
  const shadow = texture(256, (c, n) => {
    c.translate(128, 128);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 128);
    g.addColorStop(0, '#180900fc');
    g.addColorStop(0.45, '#190901ac');
    g.addColorStop(1, '#100b0200');
    c.fillStyle = g;
    c.fillRect(-128, -128, n, n);
  });
  const ao = part(
    parent,
    new T.PlaneGeometry(2.53, 1.04),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    0,
    0.002,
    0
  );
  ao.rotation.x = -Math.PI / 2;
  ao.castShadow = false;
  ao.renderOrder = 3;
}
export function showroom(renderer, models, wallet) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.04, 80);
  const kit = cityKit(),
    display = new T.Scene(),
    stage = group(display),
    pivot = group(stage),
    reflection = group(stage);
  // Only the turntable moves. Rebuild the courtyard's color buffer on composition changes.
  const layer = document.createElement('canvas'),
    backdrop = new T.CanvasTexture(layer);
  backdrop.colorSpace = T.SRGBColorSpace;
  backdrop.generateMipmaps = false;
  backdrop.minFilter = T.LinearFilter;
  display.background = backdrop;
  let lastView = '';
  reflection.scale.y = -1;
  lighting(scene);
  hall(scene, kit);
  base(stage, kit, true);
  // Only show mirrored geometry through the inlaid surface.
  const mask = part(
    stage,
    new T.RingGeometry(1.635, 60, 128),
    new T.MeshBasicMaterial({ colorWrite: false }),
    0,
    -0.058,
    0
  );
  mask.rotation.x = -Math.PI / 2;
  mask.renderOrder = -1;
  mask.castShadow = false;
  // Cool overhead strip reflected in the tank, warmer edge light from the arcade.
  const strip = new T.DirectionalLight(0xc7e3ff, 1.15);
  strip.position.set(-1, 4, -2);
  display.add(strip);
  display.environment = scene.environment;
  display.environmentIntensity = 0.88;
  display.fog = scene.fog;
  for (const light of scene.children.filter((o) => o.isLight)) {
    const copy = light.clone();
    copy.castShadow = false;
    display.add(copy);
  }
  const contactMaterial = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(128, (c, n) => {
      const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, '#110500fa');
      grad.addColorStop(0.45, '#210a05ab');
      grad.addColorStop(1, '#21090000');
      c.fillStyle = grad;
      c.fillRect(0, 0, n, n);
    }),
  });
  function contact(x, z) {
    const o = part(pivot, new T.PlaneGeometry(0.41, 0.53), contactMaterial, x, 0.004, z);
    o.rotation.x = -Math.PI / 2;
    o.renderOrder = 5;
  }
  const collection = [];
  for (const [i, index] of [1, 0, 4, 5, 10, 6].entries()) {
    const s = i < 3 ? -1 : 1,
      j = i % 3;
    const pad = group(scene, s * [2.022, 1.494, 0.878][j], -0.105, [-1.279, -2.431, -3.788][j]);
    const scale = [0.578, 0.474, 0.398][j];
    pad.scale.setScalar(scale);
    const plinth = group(pad);
    plinth.scale.x = plinth.scale.z = 0.74;
    base(plinth, kit, false);
    const spot = group(pad);
    spot.rotation.y = s * 2.24;
    const body = models(fleet[index], wallet.data.colors[fleet[index].id]).root.clone();
    body.scale.setScalar(fleet[index].three ? 0.819 : 1);
    spot.add(body);
    collection.push({ pad, index });
  }
  let selected,
    angle = -2.585,
    zoom = 1,
    rotating = true,
    aspect = 1;
  function resize(level = 2, qualityScale = 1) {
    lastView = '';
    aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.fov = 32;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      qualityScale *
        Math.min(
          devicePixelRatio,
          [1, 1.2, 1.4, 1.7][level],
          Math.sqrt([960000, 1370000, 1900000, 2400000][level] / (innerWidth * innerHeight))
        )
    );
    renderer.setSize(innerWidth, innerHeight, false);
  }
  function select(v) {
    selected = v;
    lastView = '';
    pivot.clear();
    reflection.clear();
    angle = -2.585;
    zoom = 1;
    const model = models(v, wallet.data.colors[v.id]);
    model.animate(0, 0.64, 0, false);
    pivot.add(model.root);
    pivot.scale.setScalar(v.three ? 0.66 : v.pedal ? 1.05 : 1);
    pivot.position.z = v.three ? -0.119 : 0;
    reflection.add(pivot.clone());
    contact(0, -v.axle);
    if (v.three) {
      contact(-0.544, 0.872);
      contact(0.544, 0.872);
    } else contact(0, v.axle);
    reflection.traverse((o) => {
      o.castShadow = false;
    });
  }
  function render(dt, exposure) {
    const skinny = aspect < 0.95,
      small = innerHeight < 515;
    if (rotating) angle += dt * 0.075;
    pivot.rotation.y = angle;
    reflection.children[0].rotation.y = angle;
    const distance = 4.32;
    // Fit the width between the data panel and the paint controls on small screens.
    const fit = skinny
      ? Math.min(0.59, aspect / 1.07)
      : Math.min(1, aspect / 1.54) * (small ? 0.589 : 0.708);
    const scale = fit * zoom;
    stage.scale.setScalar(scale);
    stage.position.set(skinny ? 0 : 0.082, -0.055, 0);
    camera.position.set(0, skinny ? 0.79 : 0.879, distance);
    camera.lookAt(0, skinny ? 0.57 * fit - 0.146 : small ? 0.349 : 0.397, 0);
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      skinny ? innerHeight * 0.113 : 0,
      innerWidth,
      innerHeight
    );
    for (const { pad, index } of collection) pad.visible = aspect > 1.18 && fleet[index] !== selected;
    kit.wind.value += dt;
    renderer.toneMappingExposure = exposure / 100;
    const view = [renderer.domElement.width, renderer.domElement.height, aspect, exposure].join('/');
    if (view !== lastView) {
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      const source = renderer.domElement;
      if (layer.width !== source.width || layer.height !== source.height) backdrop.dispose();
      layer.width = source.width;
      layer.height = source.height;
      layer.getContext('2d', { alpha: false }).drawImage(source, 0, 0);
      backdrop.needsUpdate = true;
      lastView = view;
    }
    stage.position.y += 0.54 * (fit - scale);
    renderer.render(display, camera);
  }
  const photo = new T.Scene(),
    eye = new T.PerspectiveCamera(30, 1.55, 0.05, 22);
  photo.environment = scene.environment;
  photo.add(new T.HemisphereLight(0xfff8e6, 0xe8ae90, 1.71));
  for (const x of [-1, 1]) {
    const l = new T.DirectionalLight(x === 1 ? 0xffd385 : 0xfff2e2, 2.926);
    l.position.set(x * 2, 3, -x * 3);
    photo.add(l);
  }
  function thumbnail(v, canvas) {
    const copy = models(v, wallet.data.colors[v.id]).root.clone();
    const scale = v.three ? 0.638 : 1;
    copy.scale.setScalar(scale);
    copy.rotation.y = -1.988;
    photo.add(copy);
    const d = v.three ? 2.933 : 2.946;
    eye.position.set(0, 0.952, d);
    eye.lookAt(0, 0.591, 0);
    const prev = renderer.getViewport(new T.Vector4()),
      bg = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x201a17, 1);
    const w = 240,
      h = 154,
      ratio = renderer.getPixelRatio();
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.render(photo, eye);
    canvas.width = w;
    canvas.height = h;
    canvas
      .getContext('2d')
      .drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
    renderer.setViewport(prev);
    renderer.setClearColor(bg, alpha);
    photo.remove(copy);
  }
  return {
    resize,
    render,
    select,
    thumbnail,
    spin: (on) => (rotating = on),
    rotate: (d) => (angle += d),
    zoom: (d) => (zoom = T.MathUtils.clamp(zoom * d, 0.76, 1.293)),
  };
}
