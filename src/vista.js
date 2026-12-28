import * as T from '../vendor/three.module.min.js';
import { Batch, randomSeed } from './materials.js';
import { garden } from './garden.js';

const tau = 2 * Math.PI;
export function glowMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [u, a] of [
    [0, 1],
    [0.06, 0.96],
    [0.16, 0.63],
    [0.34, 0.23],
    [0.63, 0.062],
    [1, 0],
  ])
    g.addColorStop(u, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function haloes(parent, lights, map) {
  const mat = new T.MeshBasicMaterial({
    color: 0xff9d32,
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), mat, lights.length);
  lights.forEach(([x, y, z, r], i) =>
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(r * 1.6, r * 1.6, 1).setPosition(x, y, z + 0.02))
  );
  parent.add(mesh);
  return mesh;
}
export function flags(parent, masts, unlimited = false) {
  const cloth = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
    uniform float time;
    varying float shade;
    varying vec2 coords;
    void main() {
      coords=uv;
      float s=uv.x, phase=6.*s-time*3.6+modelMatrix[3].x;
      vec3 p=vec3(s,s*(-.16+.16*sin(phase)+.04*cos(phase*2.3))-.38*(1.-uv.y)*(1.-s),s*.22*cos(phase));
      shade=.65+.26*sin(phase)+.12*cos(phase*2.3+uv.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying float shade;
    varying vec2 coords;
    void main(){
      float edge=step(.93,abs(coords.y*2.-1.));
      gl_FragColor=vec4(mix(vec3(1.45,.147,.005),vec3(3.1,.85,.11),edge)*shade,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const sheet = new T.PlaneGeometry(1, 1, 27, 4);
  for (const { p, h } of masts) {
    if (!unlimited && p.z < -110) continue;
    const f = new T.Mesh(sheet, cloth);
    f.position.copy(p);
    f.scale.setScalar(h * 1.27);
    f.frustumCulled = false;
    parent.add(f);
  }
  return (t) => (cloth.uniforms.time.value = t);
}
function birds(scene, rand) {
  // The silhouette narrows from the shoulder out to a swept primary feather.
  const geo = new T.BufferGeometry();
  const outline = [
    [0, 0],
    [0.19, 0.38],
    [0.51, 0.58],
    [0.72, 0.53],
    [1, 0.26],
    [0.67, 0.37],
    [0.39, 0.33],
    [0.17, 0.1],
    [0, -0.045],
  ];
  const pts = [];
  for (const sign of [-1, 1]) {
    const idx = T.ShapeUtils.triangulateShape(
      outline.map((p) => new T.Vector2(...p)),
      []
    );
    for (const face of idx)
      for (const i of face) {
        const [x, y] = outline[i];
        pts.push(sign * x, y, 0);
      }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
    uniform float time;
    void main(){
      vec3 p=position;
      float phase=instanceMatrix[3].z*20.;
      float flap=sin(time*5.+phase)*smoothstep(.25,.88,sin(phase+time*.92));
      p.y+=abs(p.x)*flap*.68;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.059,.026,.018,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  });
  const data = Array.from({ length: 13 }, (_, i) => ({
    x: rand() * 0.257 - 0.036,
    y: 0.197 + rand() * 0.105 + 0.023 * Math.sin(i),
    s: 0.003 + rand() ** 3 * 0.018,
    k: rand() * 6.28,
  }));
  const flock = new T.InstancedMesh(geo, mat, data.length);
  const tmp = new T.Object3D();
  flock.frustumCulled = false;
  scene.add(flock);
  return (t) => {
    mat.uniforms.time.value = t;
    data.forEach(({ x, y, s, k }, i) => {
      const d = 30 + k;
      tmp.position.set(
        (x + 0.184 * Math.sin(0.095 * t + k * 0.17) - 0.092) * d,
        (y + Math.sin(t * 0.5 + k) * 0.015) * d + 3.55,
        -d
      );
      tmp.rotation.z = 0.36 * Math.sin(k + t * 0.8);
      tmp.scale.setScalar(s * d);
      tmp.updateMatrix();
      flock.setMatrixAt(i, tmp.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}
export function buildBoat(materials, map) {
  const hull = new T.Group(),
    b = new Batch(hull, materials);
  const finish = (c) => materials.get(c, 'wood');
  const red = finish(0xa4341c),
    teal = finish(0x13616a),
    oak = finish(0xb36b39),
    dark = finish(0x48241e),
    blue = finish(0x17454b);
  const brass = materials.get(0xf0a443, 'gold'),
    light = materials.get(new T.Color(15, 5, 0.6), 'lit');
  const rand = randomSeed(4839);
  function point(k, h, side, offset = 0) {
    const bend = Math.abs(k);
    return [
      k * (2.53 + 0.47 * h),
      -0.066 + 0.554 * h + (0.065 + 0.44 * h) * bend ** 3,
      side * ((0.54 + 0.235 * h) * (1 - bend ** 2.33) + offset),
    ];
  }
  function strake(v0, v1, side, mat, off = 0) {
    const geo = new T.BufferGeometry(),
      p = [],
      uv = [],
      faces = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 20 - 1;
      p.push(...point(k, v0, side, off), ...point(k, v1, side, off));
      uv.push(i / 13, 0, i / 13, 0.38);
      const j = i * 2;
      if (i > 0) faces.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    hull.add(new T.Mesh(geo, mat));
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      strake(i / 5, (i + 1) / 5, side, [dark, blue, teal, teal, red][i]);
      strake(i / 5, i / 5 + 0.016, side, dark, 0.005);
    }
    strake(0.754, 0.793, side, brass, 0.009);
    for (let j = 0; j < 40; j++) {
      b.beam(point(j / 20 - 1, 1, side), point((j + 1) / 20 - 1, 1, side), 0.044, oak);
      if (j % 2 === 0) {
        const k = j / 20 - 1;
        b.beam(point(k, 0.12, side, -0.04), point(k, 1, side, -0.045), 0.034, dark);
        b.ball(...point(k, 0.888, side, 0.009), 0.021, 0.023, 0.013, brass);
      }
    }
  }
  for (let j = -18; j <= 18; j++) {
    const k = j / 20;
    b.box(k * 2.6, 0.033 + 0.08 * k ** 4, 0, 0.126, 0.056, 1.13 * (1 - k * k), oak);
  }
  for (const k of [-0.77, -0.37, 0.05, 0.47, 0.79]) {
    b.box(k * 2.78, 0.381 + 0.35 * k ** 4, 0, 0.34, 0.066, 1.395 * (1 - Math.abs(k) ** 2.33), oak);
  }
  const oar = new T.Group();
  const o = new Batch(oar, materials);
  o.beam([-1.7, 0, 0], [1.55, 0, 0], 0.031, oak);
  o.ball(-1.54, 0, 0, 0.43, 0.037, 0.108, teal);
  o.beam([1.18, 0, 0], [1.58, 0, 0], 0.043, dark);
  o.finish(false);
  oar.position.set(-0.66, 0.518, 0.36);
  oar.rotation.set(0, 0.59, 0.227);
  hull.add(oar);

  // Garland threaded along the gunwale.
  for (let j = 0; j < 60; j++) {
    const k = 0.2 + (0.72 * j) / 60;
    const [x, y, z] = point(k, 1, 1, 0.074);
    const bend = 0.31 * Math.abs(Math.sin((k - 0.2) * 8.72));
    b.put(
      b.stone,
      j % 12 < 3 ? 0xe74313 : 0xff9e00,
      x,
      y - bend,
      z,
      0.064 + rand() * 0.018,
      0.073,
      0.072,
      rand() * tau
    );
  }
  const x = 2.27;
  b.round(x, 1.02, 0, 0.028, 1.4, 1, dark);
  b.beam([x - 0.41, 1.71, 0], [x + 0.08, 1.71, 0], 0.021, brass);
  b.beam([x - 0.318, 1.71, 0], [x - 0.318, 1.52, 0], 0.009, dark);
  b.frame(x - 0.318, 1.358, 0, 0, () => {
    b.round(0, 0, 0, 0.108, 0.262, 0.88, light, 8);
    b.round(0, 0.166, 0, 0.163, 0.09, 0.36, brass, 8);
    b.round(0, -0.146, 0, 0.118, 0.055, 1, brass);
    for (let i = 0; i < 6; i++)
      b.round(
        0.11 * Math.sin((i * tau) / 6),
        0,
        0.11 * Math.cos((i * tau) / 6),
        0.006,
        0.275,
        1,
        dark,
        6
      );
  });
  b.finish(false);
  haloes(hull, [[x - 0.318, 1.35, 0.135, 0.82]], map);
  return hull;
}
function floatingLamps(parent, materials, map, rand) {
  const group = new T.Group(),
    b = new Batch(group, materials);
  const lights = [],
    flame = materials.get(new T.Color(16, 5, 0.5), 'lit');
  for (let j = 0; j < 19; j++) {
    const d = 10 + rand() ** 1.5 * 34;
    const x = (j % 3 === 0 ? -0.09 + rand() * 0.213 : rand() * 0.97 - 0.38) * d;
    if ((d < 21 && x / d > 0.12 && x / d < 0.56) || Math.abs(x / d - 0.055) < 0.03) continue;
    const r = 0.097 + rand() * 0.069;
    b.round(x, 0.033, -d, r * 0.63, 0.082, 1.59, 0xbd5420, 12);
    b.round(x, 0.079, -d, r, 0.018, 0.93, 0xffbe38);
    b.ball(x, 0.14, -d, r * 0.191, 0.086, r * 0.191, flame);
    lights.push([x, 0.127, -d, r * 4.3]);
  }
  b.finish(false);
  const glows = haloes(group, lights, map);
  const reflection = haloes(group, lights, map);
  const contact = new T.MeshBasicMaterial({
    color: 0x230e06,
    transparent: true,
    map,
    opacity: 0.74,
    depthWrite: false,
  });
  const smudge = new T.InstancedMesh(new T.PlaneGeometry(), contact, lights.length);
  group.add(smudge);
  lights.forEach(([x, y, z, r], i) => {
    reflection.setMatrixAt(i, new T.Matrix4().makeScale(r * 0.49, r * 0.76, 1).setPosition(x, -0.131, z));
    smudge.setMatrixAt(i, new T.Matrix4().makeScale(r * 1.72, r * 0.31, 1).setPosition(x, 0.01, z));
  });
  reflection.material.opacity = 0.68;
  parent.add(group);
  return (t) => {
    group.position.y = 0.014 * Math.sin(t * 2.1);
    group.position.x = 0.061 * Math.sin(t * 0.48);
    glows.material.opacity = 0.91 + 0.09 * Math.sin(7 * t);
  };
}
export function addLife(scene, materials, features, reflectedBoat) {
  const rand = randomSeed(834),
    map = glowMap();
  const waves = flags(scene, features.flags);
  const glow = haloes(scene, features.lights, map);
  const fly = birds(scene, rand);
  const lights = floatingLamps(scene, materials, map, rand);
  const boat = buildBoat(materials, map);
  scene.add(boat);
  const trees = garden(scene, materials, map);
  const hemi = new T.HemisphereLight(0xfff1de, 0xc67a5d, 1.67);
  const sun = new T.DirectionalLight(0xffce89, 6);
  sun.position.set(-6, 4, -8);
  const fill = new T.DirectionalLight(0xffc385, 2.3);
  fill.position.set(-9, 3, 4);
  scene.add(hemi, sun, fill);
  reflectedBoat.add(hemi.clone(), sun.clone(), fill.clone());
  const copy = boat.clone();
  reflectedBoat.add(copy);
  return (t, cam, preset) => {
    boat.position.set(4.41 + 0.08 * Math.sin(t * 0.34), 0.008 + 0.028 * Math.sin(t * 1.36), -15.4);
    boat.rotation.set(
      0.012 * Math.sin(t * 1.14),
      0.405 + 0.015 * Math.sin(t * 0.41),
      0.011 * Math.sin(t * 1.96)
    );
    copy.position.copy(boat.position);
    copy.rotation.copy(boat.rotation);
    glow.material.opacity = 0.85 + 0.12 * Math.sin(t * 3.2);
    waves(t);
    fly(t);
    lights(t);
    trees(t, cam, preset);
  };
}
