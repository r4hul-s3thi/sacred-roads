import * as T from '../vendor/three.module.min.js';
import { Batch, randomSeed, makeMaterials } from './materials.js';
import { flowerTexture } from './garden.js';
import { tau } from './model.js';
import { glowMap } from './vista.js';

export function paint(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function wear(c, w, h, r, strength) {
  c.save();
  c.globalCompositeOperation = 'overlay';
  for (let k = 8; k <= w; k *= 2) {
    const a = document.createElement('canvas');
    a.width = k;
    a.height = Math.round((k * h) / w);
    const ctx = a.getContext('2d'),
      map = ctx.createImageData(k, a.height);
    for (let i = 0; i < map.data.length; i += 4) {
      const v = 255 * r();
      map.data[i] = map.data[i + 1] = map.data[i + 2] = v;
      map.data[i + 3] = 255;
    }
    ctx.putImageData(map, 0, 0);
    c.globalAlpha = strength * (k < 32 ? 0.73 : 1);
    c.drawImage(a, 0, 0, w, h);
  }
  c.restore();
}
function paving() {
  const r = randomSeed(68532);
  const path = paint(1024, 2048, (c, w, h) => {
    c.fillStyle = '#513e30';
    c.fillRect(0, 0, w, h);
    let y = 0;
    for (let j = 0; j < 32; j++) {
      const dy = j === 31 ? h - y : 52 + Math.floor(23 * r());
      let x = 0;
      while (x < w) {
        let dx = 65 + Math.floor(r() * 102);
        if (x + dx > w - 82) dx = w - x;
        const hue = 21 + 12 * r(),
          l = 46 + r() * 20;
        c.beginPath();
        c.roundRect(x + 1, y + 1, dx - 2, dy - 2, 2 + r() * 5);
        c.fillStyle = 'hsl(' + hue + ', ' + (17 + 14 * r()) + '%, ' + l + '%)';
        c.fill();
        c.save();
        c.clip();
        c.strokeStyle = '#3521136b';
        c.lineWidth = 4;
        c.stroke();
        c.fillStyle = 'rgba(255,231,191,.61)';
        c.fillRect(x + 3, y + 3, dx - 6, 1.8);
        c.fillRect(x + 3, y + 3, 1.6, dy - 6);
        for (let i = 0; i < 29; i++) {
          const u = x + r() * dx,
            v = r() < 0.5 ? y + dy : y;
          c.fillStyle = r() > 0.3 ? '#351a0c65' : '#d3bd9b92';
          c.fillRect(u, v - r() * 6, 1 + 6 * r(), r() * 7);
        }
        if (r() < 0.21) {
          c.beginPath();
          let x0 = x + dx * r();
          c.moveTo(x0, y);
          for (let u = 1; u <= 13; u++) c.lineTo((x0 += r() * 11 - 6), y + (dy * u) / 13);
          c.strokeStyle = '#38281390';
          c.lineWidth = 1.5;
          c.stroke();
        }
        c.restore();
        x += dx;
      }
      y += dy;
    }
    wear(c, w, h, r, 0.255);
    for (let i = 0; i < 73000; i++) {
      const x = r() * w,
        y = r() * h;
      c.fillStyle = r() < 0.45 ? '#361f1740' : '#eedaba47';
      c.fillRect(x, y, r() * 3 + 0.5, r() * 2 + 0.5);
    }
  });
  const material = new T.MeshStandardMaterial({
    map: path,
    roughness: 0.9,
    bumpMap: path,
    bumpScale: 0.125,
    vertexColors: true,
  });
  // Glancing light is strongest on the worn, polished high spots between joints.
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor = clamp(.78 - diffuseColor.r*.88,.315,.91);
   `
      )
      .replace(
        '#include <shadowmap_pars_fragment>',
        '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>'
      )
      .replace(
        '#include <opaque_fragment>',
        `
   float shade=getShadowMask();
   outgoingLight *= mix(vec3(.55,.62,.72),vec3(1.),shade);
   outgoingLight += vec3(.42,.19,.053) * shade * pow(max(.0,dot(reflect(-normalize(vViewPosition),normal),normalize(mat3(viewMatrix)*vec3(.265,.065,-1.)))),52.) * min(1.,diffuseColor.r*3.);
   #include <opaque_fragment>`
      );
  };
  return material;
}
function shopFront() {
  const r = randomSeed(2381);
  return paint(1024, 1024, (c, w, h) => {
    c.fillStyle = '#f4e1c6';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 850; i++) {
      const x = r() * w,
        y = r() * h;
      c.fillStyle = r() < 0.5 ? '#65301917' : '#fff4d632';
      c.fillRect(x, y, 2 + r() * 28, r() * 92);
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(i * 256, j * 342);
        const darken = c.createLinearGradient(0, 0, 0, 170);
        darken.addColorStop(0, '#240f01af');
        darken.addColorStop(1, '#4c260200');
        c.fillStyle = darken;
        c.fillRect(0, 0, 256, 170);
        c.translate(128, 266);
        for (let k = 0; k < 4; k++) {
          const size = 1 - k * 0.067;
          c.save();
          c.scale(size, size);
          c.fillStyle = ['#86512f', '#ffe4b6', '#7b482a', '#311b16'][k];
          c.beginPath();
          c.moveTo(-82, 0);
          c.lineTo(-82, -155);
          c.bezierCurveTo(-86, -182, -67, -184, -59, -189);
          c.quadraticCurveTo(-62, -205, -32, -209);
          c.quadraticCurveTo(-15, -211, 0, -231);
          c.quadraticCurveTo(15, -211, 32, -209);
          c.quadraticCurveTo(62, -205, 59, -189);
          c.bezierCurveTo(67, -184, 86, -182, 82, -155);
          c.lineTo(82, 0);
          c.closePath();
          c.fill();
          c.restore();
        }
        c.fillStyle = r() < 0.23 ? '#ffc668' : '#241915';
        c.fillRect(-55, -122, 110, 118);
        for (let u = -60; u < 62; u += 11) {
          c.fillStyle = '#261411';
          c.fillRect(u, -127, 4, 129);
        }
        for (let u = -120; u < 0; u += 36) {
          c.fillStyle = '#503124';
          c.fillRect(-64, u, 128, 6);
        }
        for (let s of [-1, 1]) {
          c.fillStyle = '#724531';
          c.fillRect(s * 73 - 12, -136, 24, 142);
          for (let f = 0; f < 12; f++) {
            c.fillStyle = '#c98757';
            c.fillRect(s * 73 - 11, -133 + 11 * f, 21, 4);
          }
          c.fillStyle = '#fff1bf';
          c.fillRect(s * 101 - 6, -198, 12, 206);
          c.fillStyle = '#9e6649';
          c.fillRect(s * 101 + 6, -198, 4, 206);
        }
        c.fillStyle = '#623d29';
        c.fillRect(-116, 0, 232, 18);
        c.fillStyle = '#f9ddaa';
        c.fillRect(-123, -3, 246, 9);
        for (let n = -105; n <= 105; n += 30) {
          c.fillStyle = '#926046';
          c.fillRect(n, 17, 16, 29);
          c.fillStyle = '#6f4630';
          c.fillRect(n + 8, 17, 10, 29);
        }
        c.restore();
      }
    wear(c, w, h, r, 0.135);
  });
}

export function letterBoard(hi, en, fill) {
  return new T.MeshBasicMaterial({
    map: paint(768, 192, (c, w, h) => {
      const r = randomSeed(22);
      c.fillStyle = fill;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f9c36a';
      c.lineWidth = 5;
      c.strokeRect(9, 10, w - 18, h - 20);
      c.strokeStyle = '#ffd47f';
      c.lineWidth = 2;
      c.strokeRect(17, 18, w - 34, h - 36);
      for (const x of [43, 725]) {
        c.beginPath();
        c.arc(x, 96, 11, 0, tau);
        c.fillStyle = '#fac36d';
        c.fill();
      }
      c.fillStyle = '#ffdf96';
      c.textAlign = 'center';
      c.font = 'bold 83px Nirmala UI, sans-serif';
      c.fillText(hi, w / 2, 103, 631);
      c.fillStyle = '#fff1d4';
      c.font = 'bold 42px Georgia';
      c.fillText(en, w / 2, 158, 624);
      wear(c, w, h, r, 0.1);
    }),
  });
}
function bouquet(flower) {
  const r = randomSeed(842);
  return paint(512, 512, (c) => {
    for (let i = 0; i < 34; i++) {
      const x = 33 + r() * 446,
        y = 61 + r() * 284;
      c.beginPath();
      c.moveTo(256, 512);
      c.lineTo(x, y);
      c.strokeStyle = '#45501e';
      c.lineWidth = 3;
      c.stroke();
      for (let k = 0; k < 9; k++) {
        const f = k / 10;
        c.save();
        c.translate(x * (1 - f) + 256 * f, y * (1 - f) + 512 * f);
        c.rotate((k % 2 ? 1 : -1) * (0.56 + r() * 0.97));
        c.fillStyle = ['#69802b', '#425821', '#96a03d', '#213415'][k % 4];
        c.beginPath();
        c.ellipse(0, -23, 10, 29, 0, 0, tau);
        c.fill();
        c.restore();
      }
      const size = 47 + r() * 58;
      c.drawImage(flower[i % 2].image, x - size / 2, y - size / 2, size, size);
    }
  });
}

// One reusable set of geometry buffers shared across the rolling window.
export function cityKit() {
  const mats = makeMaterials(),
    glow = glowMap();
  const bloom = [flowerTexture(379, true).map, flowerTexture(219, false).map];
  const lit = new T.MeshBasicMaterial({ color: new T.Color(9, 3, 0.42) });
  const wind = { value: 0 };
  const foliage = (map) => {
    const m = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.42 });
    m.onBeforeCompile = (s) => {
      s.uniforms.wind = wind;
      s.vertexShader =
        'uniform float wind;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
      vec3 transformed=position;
      transformed.x+=.035*uv.y*sin(wind*1.43+instanceMatrix[3].z+uv.x*1.8);
      vec3 anchor=instanceMatrix[3].xyz;
      // A branch between the overhead lens and the saddle must not fill the frame.
      float distanceToEye=length(cameraPosition.xyz-anchor);
      float clearance=length(instanceMatrix[1].xyz)>1.68?5.65:1.57;
      if(distanceToEye<clearance && projectionMatrix[2][3]<0.)transformed=vec3(.0);
      `
        );
    };
    return m;
  };
  const flat = (map, opacity, color) =>
    new T.MeshBasicMaterial({
      map,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: T.DoubleSide,
    });
  const canvas = paint(128, 128, (c, w, h) => {
    c.fillStyle = '#ebc588';
    c.fillRect(0, 0, w, h);
    for (let n = 0; n < 128; n += 32) {
      c.fillStyle = '#a32410';
      c.fillRect(n, 0, 19, 128);
      c.fillStyle = '#f8e095';
      c.fillRect(n + 2, 0, 1, 128);
    }
    wear(c, w, h, randomSeed(212), 0.15);
  });
  const cloth = new T.MeshStandardMaterial({ map: canvas, side: T.DoubleSide });
  const wall = new T.MeshStandardMaterial({ map: mats.stone, roughness: 0.9 });
  const wood = new T.MeshStandardMaterial({ map: mats.wood, roughness: 0.73 });
  const bay = new T.MeshStandardMaterial({ map: shopFront(), roughness: 0.8 });
  const boards = [
    ['अस्सी घाट', 'ASSI GHAT'],
    ['तुलसी घाट', 'TULSI GHAT'],
    ['शिवाला घाट', 'SHIVALA GHAT'],
    ['चेत सिंह घाट', 'CHET SINGH GHAT'],
    ['केदार घाट', 'KEDAR GHAT'],
    ['चौकी घाट', 'CHAUKI GHAT'],
    ['पांडेय घाट', 'PANDEY GHAT'],
    ['दरभंगा घाट', 'DARBHANGA GHAT'],
    ['मुंशी घाट', 'MUNSHI GHAT'],
    ['दशाश्वमेध घाट', 'DASHASHWAMEDH GHAT'],
  ].map(([h, e]) => letterBoard(h, e, '#62301b'));
  const shop = [
    letterBoard('बनारसी चाय', 'BANARAS CHAI', '#8e2811'),
    letterBoard('फूल माला', 'FLOWERS & GARLANDS', '#26463d'),
    letterBoard('काशी लस्सी', 'KASHI LASSI', '#145167'),
  ];
  const halo = flat(glow, 0.96, 0xff8420);
  halo.blending = T.AdditiveBlending;
  const greenery = foliage(mats.foliage[1].map);
  const crown = foliage(mats.foliage[0].map);
  return {
    mats,
    glow,
    boards,
    shop,
    bloom,
    lit,
    wind,
    greenery,
    crown,
    halo,
    cloth,
    wall,
    wood,
    bay,
    road: paving(),
    flowers: foliage(bouquet(bloom)),
    shade: flat(mats.foliage[0].map, 0.29, 0x2e1b23),
    ao: flat(glow, 0.66, 0x170a07),
    cube: new T.BoxGeometry(),
    orb: new T.SphereGeometry(1, 8, 5),
    plane: new T.PlaneGeometry(),
    stone: new T.IcosahedronGeometry(1, 0),
    tubes: new Map(),
  };
}
export class CityBatch extends Batch {
  constructor(root, kit) {
    super(root, kit.mats);
    this.k = kit;
    for (const id of ['cube', 'orb', 'plane', 'stone', 'tubes']) this[id] = kit[id];
  }
  put(geo, m, x, y, z, sx, sy, sz, ry = 0, rz = 0, rx = 0, tint = 0xffffff) {
    if (!m.isMaterial) {
      tint = m;
      m = geo === this.k.stone && this.k.rock ? this.k.rock : this.k.wall;
    }
    super.put(geo, m, x, y, z, sx, sy, sz, ry, rz, rx, tint);
  }
  panel(x, y, z, w, h, mat, yaw = 0, color = 0xffffff, rx = 0, rz = 0) {
    this.put(this.plane, mat, x, y, z, w, h, 1, yaw, rz, rx, color);
  }
  glow(x, y, z, size) {
    this.panel(x, y, z, size, size, this.k.halo);
  }
  finish(shadow = false, mirror = false) {
    super.finish(false);
    for (const o of this.scene.children) {
      if (!o.isInstancedMesh) continue;
      const m = o.material;
      o.receiveShadow = !m.isMeshBasicMaterial;
      o.castShadow =
        shadow &&
        !m.transparent &&
        m !== this.k.lit &&
        m !== this.k.flowers &&
        o.geometry !== this.stone;
      // Small petals, garlands and ground contact decals already have baked shade.
      if (o.geometry === this.stone) o.receiveShadow = false;
      if (mirror && !m.transparent && (o.geometry === this.cube || m === this.k.bay || o.count >= 16))
        o.layers.enable(1);
    }
  }
}
