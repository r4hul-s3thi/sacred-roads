import * as T from '../vendor/three.module.min.js';

export function randomSeed(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function painted(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
function surface(random, wood) {
  return painted(512, (ctx, n) => {
    ctx.fillStyle = '#d6c9b9';
    ctx.fillRect(0, 0, n, n);
    for (let k = 4; k <= n; k *= 2) {
      const patch = document.createElement('canvas');
      patch.width = k;
      patch.height = wood ? Math.max(k >> 1, 2) : k;
      const p = patch.getContext('2d');
      const pix = p.createImageData(k, patch.height);
      for (let i = 0; i < pix.data.length; i += 4) {
        const v = 45 + 210 * random();
        pix.data.set([v, v, v, 255], i);
      }
      p.putImageData(pix, 0, 0);
      ctx.globalAlpha = 0.145;
      ctx.drawImage(patch, 0, 0, n, n);
    }
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = random() < 0.5 ? '#fff7eb' : '#150a07';
      ctx.globalAlpha = random() * 0.175;
      const l = wood ? random() * 210 : random() * 9;
      ctx.fillRect(random() * n, random() * n, l, random() * 2);
    }
    if (!wood)
      for (let j = 0; j < 8; j++) {
        const y = (j * n) / 8;
        for (let i = -1; i < 4; i++) {
          const x = ((i + (j % 2) * 0.5) * n) / 4;
          ctx.fillStyle = '#180a02';
          ctx.globalAlpha = random() * 0.14;
          ctx.fillRect(x, y, 128, 64);
          ctx.globalAlpha = 0.39;
          ctx.fillRect(x, y, 128, 1.6);
          ctx.fillRect(x, y, 1.7, 64);
          ctx.fillStyle = '#ffedd0';
          ctx.fillRect(x, y + 2, 128, 1);
          ctx.fillRect(x + 2, y, 1, 64);
        }
      }
  });
}

// Branchlets are painted individually into reusable, cutout sprays. Larger
// crowns use intersecting sprays with independent placement and tint.
export function leaves(random, large = false) {
  return painted(512, (c) => {
    function branch(x, y, l, angle, d) {
      const endX = x + l * Math.cos(angle),
        endY = y + l * Math.sin(angle);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + endX) * 0.5 + l * 0.054, (y + endY) * 0.5 + l * 0.1, endX, endY);
      c.strokeStyle = '#35271e';
      c.lineWidth = large ? d * 1.04 + 0.9 : d * 0.88 + 0.7;
      c.stroke();
      if (d > 0) {
        for (let j = 0; j < 3; j++)
          branch(
            endX,
            endY,
            l * (0.53 + 0.22 * random()),
            angle + (j - 1) * (0.5 + 0.58 * random()),
            d - 1
          );
      } else {
        for (let i = 0; i < (large ? 6 : 18); i++) {
          const dir = random() * 6.28;
          const off = (large ? 23 : 41) * Math.sqrt(random());
          const xx = endX + Math.cos(dir) * off,
            yy = endY + Math.sin(dir) * off;
          const len = (large ? 16 : 5) * (1 + random() * 1.15);
          const power = (1 - yy / 512) * 0.45 + random() * 0.61;
          c.save();
          c.translate(xx, yy);
          c.rotate(dir * 0.75 + 0.04);
          const v = 12 + power * 55;
          c.fillStyle = 'hsl(' + (83 - power * 32) + ', 55%, ' + v + '%)';
          c.beginPath();
          c.moveTo(-len, 0);
          c.bezierCurveTo(-len * 0.33, -len * 0.6, len * 0.4, -len * 0.53, len, 0);
          c.bezierCurveTo(len * 0.28, len * 0.37, 0, len * 0.52, -len, 0);
          c.fill();
          if (large) {
            c.fillStyle = 'rgba(36,23,7,.24)';
            c.beginPath();
            c.moveTo(-len, 0);
            c.lineTo(len, 0);
            c.bezierCurveTo(len * 0.28, len * 0.37, 0, len * 0.52, -len, 0);
            c.fill();
          }
          c.restore();
        }
      }
    }
    for (let i = 0; i < 6; i++) branch(256, 278, 73 + random() * 18, i * 1.047, large ? 2 : 3);
  });
}

export function makeMaterials() {
  const rng = randomSeed(6159),
    stone = surface(rng, false),
    wood = surface(rng, true);
  const store = new Map();
  function get(color, kind = 'stone') {
    const key = kind + color;
    if (store.has(key)) return store.get(key);
    const map = kind === 'wood' ? wood : stone;
    const mat =
      kind === 'lit'
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({
            map,
            color,
            bumpMap: map,
            bumpScale: kind === 'gold' ? 0.015 : 0.055,
            roughness: kind === 'gold' ? 0.38 : 0.88,
            metalness: kind === 'gold' ? 0.53 : 0,
            side: T.DoubleSide,
          });
    store.set(key, mat);
    return mat;
  }
  const clump = leaves(rng),
    leaf = leaves(rng, true);
  const foliage = [clump, leaf].map(
    (map) =>
      new T.MeshBasicMaterial({
        map,
        alphaTest: 0.42,
        side: T.DoubleSide,
        fog: true,
      })
  );
  return { get, foliage, wood, stone };
}

// Static geometry is grouped by shape and finish and uploaded once per batch.
export class Batch {
  constructor(scene, materials) {
    this.scene = scene;
    this.materials = materials;
    this.parts = new Map();
    this.cube = new T.BoxGeometry();
    this.plane = new T.PlaneGeometry();
    this.stone = new T.DodecahedronGeometry(1, 0);
    this.orb = new T.SphereGeometry(1, 14, 9);
    this.tubes = new Map();
    this.base = new T.Matrix4();
    this.temp = new T.Object3D();
  }
  frame(x, y, z, turn, fn) {
    const old = this.base;
    this.base = old.clone().multiply(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    fn();
    this.base = old;
  }
  put(geo, mat, x, y, z, sx, sy, sz, ry = 0, rz = 0, rx = 0, tint = 0xffffff) {
    if (!mat.isMaterial) mat = this.materials.get(mat);
    const k = geo.id + '-' + mat.id;
    if (!this.parts.has(k)) this.parts.set(k, { geo, mat, items: [] });
    const t = this.temp;
    t.position.set(x, y, z);
    t.rotation.set(rx, ry, rz, 'YXZ');
    t.scale.set(sx, sy, sz);
    t.updateMatrix();
    this.parts
      .get(k)
      .items.push([new T.Matrix4().multiplyMatrices(this.base, t.matrix), new T.Color(tint)]);
  }
  box(x, y, z, w, h, d, m, a = 0, b = 0) {
    this.put(this.cube, m, x, y, z, w, h, d, a, b);
  }
  round(x, y, z, r, h, ratio, m, sides = 16, turn = 0) {
    const key = sides + '-' + ratio;
    if (!this.tubes.has(key))
      this.tubes.set(key, new T.CylinderGeometry(Math.max(0.0001, ratio), 1, 1, sides));
    this.put(this.tubes.get(key), m, x, y, z, r, h, r, turn);
  }
  ball(x, y, z, w, h, d, m) {
    this.put(this.orb, m, x, y, z, w, h, d);
  }
  beam(a, b, r, m, ratio = 1) {
    const k = 'bar' + ratio;
    if (!this.tubes.has(k)) this.tubes.set(k, new T.CylinderGeometry(ratio, 1, 1, 7));
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      delta = B.clone().sub(A);
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize()),
      'YXZ'
    );
    this.put(
      this.tubes.get(k),
      m,
      (A.x + B.x) / 2,
      (A.y + B.y) / 2,
      (A.z + B.z) / 2,
      r,
      delta.length(),
      r,
      e.y,
      e.z,
      e.x
    );
  }
  finish(shadows = true) {
    for (const { geo, mat, items } of this.parts.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows && !mat.isMeshBasicMaterial;
      this.scene.add(mesh);
    }
    this.parts.clear();
  }
}
