import * as T from '../vendor/three.module.min.js';
import { V, tau, group } from './model.js';
import { randomSeed } from './materials.js';
import { lake, wrap } from './trail.js';
import { flags } from './vista.js';
import { cityKit, CityBatch } from './ghat-materials.js';
import { skyline, street } from './ghat-architecture.js';
import { promenade, paving } from './ghat-city.js';
import { landscapes, climate } from './landscapes.js';
import { daylight } from './daylight.js';
import { life } from './ghat-life.js';

// Keep scenery in short riverfront sections. The large landforms and walls
// last longer than the street furniture. Shared materials stay resident.
function riverside(scene, kit, route) {
  const sections = new Map();
  function release(g) {
    g.removeFromParent();
    const owned = new Set();
    g.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      else if (o.isMesh) {
        owned.add(o.geometry);
        if (o.material !== kit.road) owned.add(o.material);
      }
    });
    for (const item of owned) item.dispose();
  }
  return (d, t, level) => {
    const center = Math.floor(d / 40),
      range = [106, 126, 170, 184][level];
    const detail = [45, 56, 80, 93][level];
    for (const [k, section] of sections) {
      const dist = Math.abs(k * 40 + 20 - d);
      if (dist > range + 38) {
        release(section.root);
        sections.delete(k);
      } else if (section.close && dist > detail + 40) {
        release(section.close);
        section.close = null;
      }
    }
    for (let k = center - 6; k <= center + 6; k++) {
      const dist = Math.abs(k * 40 + 20 - d);
      if (dist > range + 15) continue;
      let section = sections.get(k);
      if (!section) {
        const root = group(scene),
          b = new CityBatch(root, kit),
          masts = [];
        skyline(b, route, k, masts);
        b.finish(false, true);
        paving(root, route, kit, k);
        const tick = flags(root, masts, true);
        // Reuse world transforms and avoid a bounding-sphere rebuild on first draw.
        root.updateMatrixWorld(true);
        root.traverse((o) => {
          o.matrixAutoUpdate = false;
          if (o.isInstancedMesh) o.computeBoundingSphere();
        });
        section = { root, tick, close: null };
        sections.set(k, section);
      }
      if (!section.close && dist < detail + 12) {
        const close = group(section.root);
        const b = new CityBatch(close, kit);
        promenade(b, route, k);
        street(b, route, k);
        b.finish(true);
        section.cast = close.children.filter((o) => o.castShadow);
        close.updateMatrixWorld(true);
        close.traverse((o) => {
          o.matrixAutoUpdate = false;
          if (o.isInstancedMesh) o.computeBoundingSphere();
        });
        section.close = close;
      }
    }
    for (const [k, section] of sections) {
      const dist = Math.abs(k * 40 + 20 - d);
      section.root.visible = dist <= range;
      if (section.close) {
        section.close.visible = dist <= detail;
        for (const o of section.cast) o.castShadow = dist < 36;
      }
      if (section.root.visible) section.tick(t);
    }
  };
}
function air(scene, kit, r) {
  const pivot = new T.Object3D(),
    count = 111,
    coords = [];
  const petals = new T.InstancedMesh(kit.stone, new T.MeshBasicMaterial(), count);
  petals.frustumCulled = false;
  scene.add(petals);
  for (let i = 0; i < count; i++) {
    coords.push([r() * 24, r() * 7, r() * 26, tau * r()]);
    petals.setColorAt(i, new T.Color(i % 4 === 0 ? 0xff9a23 : 0xffedb2));
  }
  const rays = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;
   void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      uniforms: { phase: scene.userData.skyCycle },
      fragmentShader: `uniform vec3 phase;varying vec2 v;
   void main(){float edge=1.-smoothstep(.0,.5,abs(v.x-.5));float glow=sin(v.y*3.1416);
   gl_FragColor=vec4(1.,.675,.308,edge*glow*glow*.055*(1.-smoothstep(.03,.42,phase.y)));}`,
    }),
    24
  );
  rays.frustumCulled = false;
  scene.add(rays);
  return (route, d, t) => {
    rays.visible = scene.userData.skyCycle.value.y < 0.42;
    const p = route.at(d);
    coords.forEach(([x, y, z, a], i) => {
      pivot.position.set(
        p.x + wrap(x - p.x - 0.55 * t, 24) - 12,
        p.y + wrap(y - 0.31 * t, 7),
        p.z + wrap(z - p.z + Math.sin(t + a), 26) - 13
      );
      pivot.rotation.set(a + t * 2, t + a, t * 1.7);
      pivot.scale.set(0.016, 0.005, 0.03).multiplyScalar(i % 4 ? 0.279 : 1);
      pivot.updateMatrix();
      petals.setMatrixAt(i, pivot.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
    let index = 0;
    for (let i = Math.floor(d / 20) - 1; i <= Math.floor(d / 20) + 2; i++) {
      const f = route.frame(i * 20 + 1);
      for (let j = 0; j < 6; j++) {
        pivot.position.copy(f.offset(-3.1 + 0.213 * j + Math.sin(j * 6 + i) * 1.06, 3.84));
        pivot.rotation.set(-0.32, 0, -0.68);
        pivot.scale.set(j % 2 ? 0.27 : 1.38, 10, 1);
        pivot.updateMatrix();
        rays.setMatrixAt(index++, pivot.matrix);
      }
    }
    rays.instanceMatrix.needsUpdate = true;
  };
}
export function createGhats(renderer, route, m) {
  const scene = new T.Scene(),
    kit = cityKit(),
    r = randomSeed(33182);
  scene.fog = new T.FogExp2(0xefaf82, 0.0106);
  const hemi = new T.HemisphereLight(0xffeade, 0xe59774, 1.036);
  const fill = new T.DirectionalLight(0xffecdb, 0.69);
  fill.position.set(-3, 4, 3);
  fill.layers.enable(1);
  hemi.layers.enable(1);
  const sun = new T.DirectionalLight(0xffcf94, 3.86);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -8.2, right: 8.2, top: 8.2, bottom: -8.2, near: 1, far: 52 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00023;
  sun.shadow.normalBias = 0.012;
  scene.add(hemi, fill, sun, sun.target);
  const region = route.trip?.index || 0;
  const light = region ? climate(region, scene, sun, hemi, fill) : V(0.265, 0.065, -1).normalize();
  const water = lake(renderer, scene, r, light, true, region);
  const cycle = daylight(scene, sun, hemi, fill, light, kit, region);
  const city = region ? landscapes(scene, kit, route) : riverside(scene, kit, route),
    people = life(scene, kit, route),
    weather = air(scene, kit, r);
  const collecting = [];
  const flowerMat = new T.SpriteMaterial({
    map: kit.bloom[0],
    depthWrite: false,
    color: new T.Color(2, 1.51, 0.67),
  });
  const shine = new T.SpriteMaterial({
    map: kit.glow,
    depthWrite: false,
    color: 0xffa313,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const rim = new T.TorusGeometry(0.201, 0.006, 6, 36);
  for (let i = 0; i < route.length / 32; i++) {
    const d = 18 + i * 32,
      x = [0, -1.23, 0, 1.26, 0, 1.3, -1.11, 0][i % 8];
    const p = route.frame(d).offset(x, 0.84),
      g = group(scene, p.x, p.y, p.z);
    const flower = new T.Sprite(flowerMat),
      halo = new T.Sprite(shine);
    flower.scale.setScalar(0.32);
    halo.scale.setScalar(0.93);
    g.add(flower, halo, new T.Mesh(rim, m.brass));
    collecting.push({ d, x, g, used: false });
  }
  let previous = -1,
    lastShadow = -1;
  function render(view, d, t, level, dt, rideTime, dir, hour, offset, photo) {
    const F = route.frame(d, dir);
    if (previous !== level) {
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.mapSize.setScalar([640, 896, 1280, 1536][level]);
      previous = level;
      lastShadow = -1;
    }
    sun.target.position.copy(F.p).addScaledVector(F.f, 1.86);
    cycle(hour, route, d, dir, offset, photo?.hide);
    kit.wind.value = t;
    city(d, t, level);
    people(d, t, level);
    weather(route, d, t);
    for (const { d: spot, g, used } of collecting) {
      g.visible =
        !photo && !used && Math.abs(spot - d) < 54 && g.position.distanceToSquared(view.position) > 1.44;
      if (g.visible) {
        g.position.y = route.at(spot).y + 0.86 + 0.104 * Math.sin(t * 2.8 + spot);
        g.quaternion.copy(view.quaternion);
      }
    }
    flowerMat.rotation = t * 0.394;
    water(view, t, level, dt === 0, rideTime);
    // On Low and Medium reuse one shadow pass between adjacent frames. Always refresh
    // for stills, camera cuts and clock resets. Contact shadows update every frame.
    if (
      level >= 2 ||
      dt === 0 ||
      rideTime < lastShadow ||
      rideTime - lastShadow >= (level === 1 ? 0.031 : 0.046)
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = rideTime;
    }
    renderer.render(scene, view);
  }
  return { scene, collecting, render };
}
