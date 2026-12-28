import * as T from '../vendor/three.module.min.js';
import { randomSeed } from './materials.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const tau = 2 * Math.PI;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function part(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  g.add(m);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const sphere = new T.SphereGeometry(1, 18, 12),
  small = new T.SphereGeometry(1, 9, 6);
const bar = new T.CylinderGeometry(1, 1, 1, 10),
  up = V(0, 1, 0);
export function oval(g, m, x, y, z, w, h, d, low = false) {
  const p = part(g, low ? small : sphere, m, x, y, z);
  p.scale.set(w, h, d);
  return p;
}
export function rod(g, m, a, b, r, r2 = r, n = 10) {
  const start = V(...a),
    end = V(...b),
    diff = end.clone().sub(start);
  const p = part(g, r2 === r && n === 10 ? bar : new T.CylinderGeometry(r2 / r, 1, 1, n), m);
  p.position.lerpVectors(start, end, 0.5);
  p.scale.set(r, diff.length(), r);
  p.quaternion.setFromUnitVectors(up, diff.normalize());
  return p;
}
export function pipe(g, m, points, r, s = 20, n = 8) {
  return part(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), s, r, n, false),
    m
  );
}
export function ring(g, m, x, y, z, rad, tube, n = 48, arc = tau) {
  const p = part(g, new T.TorusGeometry(rad, tube, 8, n, arc), m, x, y, z);
  p.rotation.y = Math.PI / 2;
  return p;
}
// A series of cross sections in local y, each with its own width, depth and centre.
export function loft(g, m, sections, n = 26, shape = null) {
  const pos = [],
    uv = [],
    ix = [];
  for (let i = 0; i < sections.length; i++) {
    const [y, w, d, z = 0, x = 0] = sections[i];
    for (let j = 0; j <= n; j++) {
      const a = (j * tau) / n,
        v = i / (sections.length - 1);
      const p = V(x + w * Math.sin(a), y, z + d * Math.cos(a));
      if (shape) shape(p, a, v, i);
      pos.push(p.x, p.y, p.z);
      uv.push(j / n, v);
      const k = i * (n + 1) + j;
      if (i > 0 && j > 0) ix.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(ix);
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  for (let i = 0; i < sections.length; i++) {
    const k = i * (n + 1),
      v = V()
        .fromBufferAttribute(normal, k)
        .add(V().fromBufferAttribute(normal, k + n))
        .normalize();
    normal.setXYZ(k, v.x, v.y, v.z);
    normal.setXYZ(k + n, v.x, v.y, v.z);
  }
  return part(g, geo, m);
}
// Merge stationary parts within one joint. Shared source geometries remain untouched.
export function weld(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map();
  g.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;
    const m = obj.material;
    if (!sets.has(m)) sets.set(m, []);
    sets.get(m).push(obj);
  });
  for (const [mat, items] of sets) {
    let count = 0,
      ic = 0;
    for (const obj of items) {
      const geo = obj.geometry;
      count += geo.attributes.position.count;
      ic += geo.index?.count ?? geo.attributes.position.count;
    }
    const v = new Float32Array(count * 3),
      norm = new Float32Array(count * 3),
      uv = new Float32Array(count * 2),
      indices = count > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
    let start = 0,
      j = 0;
    for (const obj of items) {
      const geo = obj.geometry
        .clone()
        .applyMatrix4(new T.Matrix4().multiplyMatrices(inv, obj.matrixWorld));
      const a = geo.attributes;
      v.set(a.position.array, start * 3);
      norm.set(a.normal.array, start * 3);
      if (a.uv) uv.set(a.uv.array, start * 2);
      if (geo.index) for (const k of geo.index.array) indices[j++] = start + k;
      else for (let k = 0; k < a.position.count; k++) indices[j++] = start + k;
      start += a.position.count;
      obj.removeFromParent();
      geo.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(v, 3));
    geo.setAttribute('normal', new T.BufferAttribute(norm, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(new T.BufferAttribute(indices, 1));
    part(g, geo, mat);
  }
  return g;
}
export function textile(seed, leather = false) {
  const rand = randomSeed(seed),
    c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d'),
    data = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      let l = leather ? 198 + rand() * 52 : 206 + rand() * 26 + (x % 3 ? 10 : -21) + (y % 4 ? 6 : -11);
      data.data.set([l, l, l, 255], i);
    }
  ctx.putImageData(data, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 4;
  return tex;
}
let environment;
function workshop() {
  if (environment) return environment;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext('2d'),
    sky = c.createLinearGradient(0, 0, 0, 256);
  for (const [h, color] of [
    [0, '#80a4bf'],
    [0.43, '#fff3d8'],
    [0.51, '#282020'],
    [0.57, '#e6aa75'],
    [1, '#48372b'],
  ])
    sky.addColorStop(h, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 17; i++) {
    c.fillStyle = i % 3 ? '#312620' : '#fff9e7';
    c.fillRect(i * 31, 78 + 25 * Math.sin(i * 97), i % 3 ? 22 : 8, 71);
  }
  environment = new T.CanvasTexture(canvas);
  environment.mapping = T.EquirectangularReflectionMapping;
  environment.colorSpace = T.SRGBColorSpace;
  return environment;
}
export function finishes() {
  const fabric = textile(88),
    hide = textile(531, true);
  const paint = (color, roughness = 0.62, metalness = 0, tex = null) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      envMap: metalness > 0.12 ? workshop() : null,
      envMapIntensity: 1.15,
      map: tex,
      bumpMap: tex,
      bumpScale: 0.0015,
    });
  const cloth = (c) => {
    const m = paint(c, 0.93, 0, fabric);
    m.side = T.DoubleSide;
    return m;
  };
  const leather = (c) => paint(c, 0.49, 0.04, hide);
  const enamel = (color) => {
    const dust = textile(652, true),
      c = dust.image.getContext('2d');
    c.strokeStyle = 'rgba(95,86,79,.24)';
    c.lineWidth = 0.75;
    for (let i = 1; i <= 42; i++) {
      let x = (i * 67) % 253,
        y = (i * 47) % 255;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 5 + (i % 19), y + (i % 6));
      c.stroke();
    }
    return new T.MeshPhysicalMaterial({
      color,
      roughness: 0.265,
      metalness: 0.42,
      clearcoat: 0.83,
      clearcoatRoughness: 0.16,
      envMap: workshop(),
      envMapIntensity: 1.4,
      roughnessMap: dust,
      bumpMap: dust,
      bumpScale: 0.00026,
    });
  };
  const frame = enamel(0x096151);
  const steel = paint(0xd5d5cd, 0.17, 0.84),
    brass = paint(0xe7ae51, 0.32, 0.62);
  const dark = paint(0x292221, 0.48, 0.26),
    rubber = paint(0x19191c, 0.84, 0, hide);
  const brown = leather(0x89482a),
    strap = leather(0x572d18);
  const linen = cloth(0xfff1cf),
    trouser = cloth(0xe4d9c2),
    saffron = cloth(0xfa5405);
  const skin = paint(0x995438, 0.69, 0, hide);
  const hair = paint(0x211612, 0.68),
    curl = paint(0x35221b, 0.74);
  // Fine backlighting on woven edges and grazing highlights on curved metal.
  function edge(materials, tint) {
    for (const mat of materials) {
      mat.customProgramCacheKey = () => tint;
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       float rimFall = 1.0 - abs(dot(normalize(vViewPosition),normal));
       float sunSide = clamp(.47 + .48*normal.x + .43*normal.y,0.,1.);
       outgoingLight += vec3(${tint}) * sunSide * rimFall * rimFall;
       #include <opaque_fragment>`
        );
      };
    }
  }
  edge([steel, brass, frame], '.91,.65,.36');
  edge([brown, strap, skin], '.16,.068,.026');
  edge([hair, curl], '.27,.134,.048');
  edge([linen, trouser, saffron], '.43,.23,.085');
  return {
    paint,
    enamel,
    cloth,
    leather,
    frame,
    steel,
    brass,
    dark,
    rubber,
    brown,
    strap,
    linen,
    trouser,
    saffron,
    skin,
    hair,
    curl,
  };
}
