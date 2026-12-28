import * as T from '../vendor/three.module.min.js';
import { group, V, finishes } from './model.js';
import { presets } from './world.js';
import { createTrail, lakePath, wrap } from './trail.js';
import { glowMap } from './vista.js';
import { makeRider } from './rider.js';
import { startHour } from './daylight.js';
import { pathFor, stopwatch } from './trails.js';
import { createGhats } from './ghats.js';
import { rideUI } from './ride-ui.js';

const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp;

const UP = V(0, 1, 0);
export function initialRide() {
  return {
    d: 0,
    dir: 1,
    arrived: false,
    metres: 0,
    speed: 0,
    phase: 0.64,
    lean: 0,
    steer: 0,
    lateral: 0,
    effort: 0,
    throttle: 0,
    offset: 0,
    wind: 0,
    flowers: 0,
    cruise: false,
    cinema: false,
    paused: false,
    mode: 0,
    time: 0,
    filmTime: 0,
    rest: 1,
    hidden: false,
    brake: false,
    axis: 0,
  };
}
export function advance(s, route, input, dt) {
  const f = route.frame(s.d, s.dir);
  const drive = !s.arrived && (input.gas || s.cruise || s.cinema);
  const spec = s.vehicle,
    alt = spec && spec.id !== 'road';
  const vmax = alt ? spec.top / 3.6 : 8.4;
  const desired = alt
    ? (s.cruise || s.cinema ? Math.min(10, vmax * 0.68) : vmax) + (s.wind > 0 ? 1.38 : 0)
    : (s.cruise || s.cinema ? 5.45 : 8.4) + (s.wind > 0 ? 1.38 : 0);
  s.throttle = damp(s.throttle, drive && !input.brake ? 1 : 0, 6, dt);
  const drag = alt ? 0.19 + 0.86 * (s.speed / vmax) ** 2 : 0.17 + 0.029 * s.speed * s.speed;
  const push =
    s.throttle *
      (alt ? (0.58 + spec.accel * 0.056) * (1 - (0.22 * s.speed) / vmax) : 2.58 - 0.061 * s.speed) +
    (s.wind > 0 && !input.brake ? 0.83 : 0);
  const rolling =
    s.speed > 0.12 || drive
      ? -f.f.y * (alt ? (spec.pedal ? 7.9 : 3.1) * (1.22 - spec.comfort * 0.004) : 7.4)
      : 0;
  const limit = (s.cruise || s.cinema) && s.speed > desired ? (s.speed - desired) * 1.85 : 0;
  s.brake = input.brake;
  const acc =
    (s.speed < desired ? push : 0) -
    drag +
    rolling -
    (input.brake ? (alt ? 2 + spec.brakes * 0.064 : 5.27) : limit);
  s.speed = clamp(s.speed + acc * dt, 0, alt ? vmax + (s.wind > 0 ? 1.45 : 0.05) : 10.1);
  if (!drive && s.speed < 0.13) s.speed = 0;
  s.effort = damp(s.effort, drive ? Math.min(1, s.speed * 0.6) : 0, 8, dt);
  const remaining = s.dir === 1 ? route.length - s.d : s.d;
  if (route.open)
    s.speed = s.arrived ? 0 : Math.min(s.speed, Math.sqrt(Math.max(0, remaining) * 4.2) + 0.22);
  const ds = route.open ? Math.min(remaining, s.speed * dt) : s.speed * dt;
  s.phase += (ds / (alt ? vmax * 0.106 : 0.353 * 2.37)) * s.effort;
  s.metres += ds;
  s.d = route.open ? clamp(s.d + s.dir * ds, 0, route.length) : wrap(s.d + ds, route.length);
  if (route.open && remaining <= ds && !s.arrived) {
    Object.assign(s, {
      speed: 0,
      cruise: false,
      cinema: false,
      wind: 0,
      arrived: true,
      lateral: 0,
      mode: 0,
      hidden: false,
    });
  }
  s.time += dt;
  s.wind = Math.max(0, s.wind - dt);
  if (s.cinema) s.filmTime += dt;
  const auto = s.cruise || s.cinema;
  s.axis = damp(s.axis, input.axis, 8, dt);
  const steerRate = Math.min(alt ? 0.81 + spec.handling * 0.022 : 2.33, s.speed * 0.53);
  const dest =
    Math.abs(input.axis) > 0.01
      ? s.axis * steerRate
      : auto
        ? -clamp(s.offset * 1.62, -steerRate, steerRate)
        : 0;
  const old = s.lateral;
  s.lateral = damp(s.lateral, dest, 5.7, dt);
  const x = s.offset + s.lateral * dt;
  s.offset = clamp(x, spec?.three ? -1.46 : -1.83, spec?.three ? 1.46 : 1.83);
  if (x !== s.offset) s.lateral *= Math.exp(-13 * dt);
  const curve = route.frame(s.d + s.dir, s.dir).f.dot(f.right);
  const tilt = clamp(
    -(s.speed * s.speed * curve + (0.62 * (s.lateral - old)) / dt) * 0.093,
    -0.335,
    0.335
  );
  s.rest = damp(s.rest, drive ? 0 : 1 - T.MathUtils.smoothstep(s.speed, 0.15, 1.1), drive ? 9 : 6, dt);
  s.lean = damp(s.lean, tilt, 6, dt);
  s.steer = damp(s.steer, clamp(0.85 * curve + input.axis * 0.195, -0.32, 0.32), 8, dt);
}

function contactShadow(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(64, 128);
  const blur = (y, w, h, strength, x = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(18,9,4,' + strength + ')');
    g.addColorStop(0.48, 'rgba(32,16,8,' + strength * 0.46 + ')');
    g.addColorStop(1, 'rgba(51,26,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  const draw = (v) => {
    ctx.clearRect(0, 0, 2, 2);
    const axle = v.id === 'road' ? 0.564 : v.axle;
    const wheels = [
      [0, -axle],
      ...(v.three
        ? [
            [-0.544, 0.872],
            [0.544, 0.872],
          ]
        : [[0, axle]]),
    ];
    blur(1, v.three ? 1 : 0.71, 1, 0.42);
    for (const [x, z] of wheels) {
      blur(1 + z / 1.38, 0.24, 0.24, 0.46, 1 + x / 0.88);
      blur(1 + z / 1.38, 0.092, 0.103, 0.93, 1 + x / 0.88);
    }
  };
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.76, 2.76).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(canvas),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  scene.add(shadow);
  shadow.fit = (v) => {
    draw(v);
    shadow.material.map.needsUpdate = true;
  };
  return shadow;
}

function exhaust(scene, dirt = false) {
  const tex = glowMap(),
    smoke = Array.from({ length: 10 }, () => {
      const puff = new T.Sprite(
        new T.SpriteMaterial({ map: tex, color: 0xcebea7, transparent: true, depthWrite: false })
      );
      puff.visible = false;
      scene.add(puff);
      return puff;
    });
  let next = 0,
    index = 0;
  return (s, rig, reset = false) => {
    if (reset || s.photo?.hide) {
      next = 0;
      for (const p of smoke) p.visible = false;
      return;
    }
    if (!dirt && !s.vehicle.hz) return;
    if (s.time > next && (!dirt || s.speed > 1.2)) {
      const p = smoke[index++ % smoke.length],
        v = s.vehicle;
      p.position.set(
        v.three ? 0.34 : 0.218,
        v.scooter || v.three ? 0.234 : 0.35,
        v.three ? 1.32 : v.id === 'sport' ? 0.771 : v.axle + 0.18
      );
      if (dirt)
        p.position.set(v.three ? (index % 2 ? 0.544 : -0.544) : 0, 0.044, v.three ? 0.872 : v.axle);
      p.position.applyQuaternion(rig.quaternion).add(rig.position);
      p.userData.born = s.time;
      p.userData.origin = p.position.clone();
      p.visible = true;
      next = s.time + 0.102;
    }
    for (const p of smoke)
      if (p.visible) {
        const t = s.time - p.userData.born;
        p.visible = t < 0.89;
        p.position
          .copy(p.userData.origin)
          .add(V(-0.076 * t, 0.23 * t, 0.317 * t).applyQuaternion(rig.quaternion));
        p.material.opacity = (dirt ? 0.35 : 0.236) * Math.max(0, 1 - t / 0.89);
        p.scale.setScalar(0.143 + 0.472 * t);
      }
  };
}
export function createRide(
  renderer,
  settings,
  exit,
  showSettings,
  models,
  wallet,
  trip,
  log,
  travelMenu,
  audio
) {
  const lake = !trip;
  const route = lake ? lakePath() : pathFor(trip),
    m = finishes(),
    stage = (lake ? createTrail : createGhats)(renderer, route, m);
  const rig = group(stage.scene),
    smoke = exhaust(stage.scene),
    dust = [2, 5].includes(trip?.index) ? exhaust(stage.scene, true) : null,
    rider = makeRider(rig, m);
  const contact = contactShadow(stage.scene);
  const camera = new T.PerspectiveCamera(47, 1, 0.063, 430);

  let bike;
  const state = initialRide();
  const controls = rideUI(route, state, audio, exit, showSettings, travelMenu);
  let level = 1,
    started = false,
    lastLook = 0,
    viewYaw = 0;
  const localEye = V(),
    localAim = V(),
    target = V(),
    dest = V();
  function resize(l, scale) {
    level = l;
    const preset = presets[l];
    // Preserve full resolution on small screens. Keep the overlay at native DPI.
    const budget = trip && l < 2 ? [432000, 623700][l] : preset.pixels;
    renderer.setPixelRatio(
      Math.min(preset.dpr, devicePixelRatio, Math.sqrt(budget / (innerWidth * innerHeight))) * scale
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    controls.resize();
  }
  function enter(vehicle, trial = false, startAt = 0, timed = false) {
    Object.assign(state, initialRide(), {
      vehicle,
      trial,
      d: startAt,
      fullLeg: startAt === 0,
      timed,
      timer: stopwatch(),
      best: trip ? log.best(trip, vehicle) : 0,
      record: false,
      hour: startHour(trip?.index),
      cycle: settings.motion,
      photo: null,
      earned: 0,
      coins: wallet.data.coins,
    });
    if (bike) bike.root.removeFromParent();
    bike = models(vehicle, wallet.data.colors[vehicle.id]);
    rig.add(bike.root);
    contact.fit(vehicle);
    smoke(state, rig, true);
    dust?.(state, rig, true);
    audio.start(vehicle, trip?.index);
    for (const item of stage.collecting) item.used = false;
    started = false;
    controls.enter();
  }
  function follow(F, dt) {
    const s = state,
      look = controls.look;
    const slim = camera.aspect < 1,
      ratio = slim ? 1.19 : 1;
    let fov = slim ? 56 : 47;
    const zoom = look.zoom;
    if (s.cinema) {
      const t = s.filmTime,
        a = 0.62 + 1.75 * Math.sin(0.156 * t - 0.45);
      const r = 4.04 + 0.66 * Math.sin(t * 0.36);
      dest.set(Math.sin(a) * r, 1.52 + 1.16 * (1 + Math.sin(0.246 * t - 1.45)), Math.cos(a) * r);
      target.set(0.04, 0.94, -0.88 - 0.57 * Math.cos(a));
      fov = slim ? 54 : 40;
    } else if (s.mode === 0) {
      if (route.open) {
        // Ease toward a wider lens in split windows without an aspect-ratio jump.
        const wide = T.MathUtils.smoothstep(camera.aspect, 0.79, 1.7);
        const split = Math.sin(wide * Math.PI);
        dest.set(0.44 + 0.75 * wide, 1.635, 3.97 - 0.51 * wide - 0.22 * split + 0.027 * s.speed);
        target.set(0.053 - 0.08 * wide + 0.096 * split, 1.047, -1.51);
        fov = 55 - 10 * wide + 0.345 * s.speed;
        if (route.trip?.index) {
          const i = route.trip.index;
          dest.x = slim ? 0.46 : i === 3 ? 0.31 : 0.86;
          dest.z += i === 3 || i === 4 ? 1.04 : i === 1 ? 0.69 : 0.32;
          dest.y += i === 3 || i === 4 ? 0.51 : 0.13;
          target.x = slim ? 0.092 : i === 3 ? 0.42 : 0.18;
          target.y += i === 3 || i === 4 ? 0.31 : 0.15;
          fov += i === 2 || i === 5 ? 6 : 3;
          if ((i === 1 || i === 2) && !s.vehicle.three) {
            dest.x += (i === 2 ? 0.19 : 0.49) * wide;
            dest.z -= 0.25 * wide;
            target.x -= (i === 2 ? 0.035 : 0.117) * wide;
            target.y -= 0.061 * wide;
          }
        }
      } else {
        dest.set(slim ? 0.33 : 0.71, 1.57, 4.08 + 0.037 * s.speed);
        target.set(slim ? 0.1 : 0.315, 0.92, -2.67);
        fov += 0.39 * s.speed;
      }
    } else if (s.mode === 1) {
      dest.set(-3.44 * ratio - Math.min(0, s.offset), 1.27, 1.05);
      target.set(0, 0.97, -0.13);
      fov = slim ? 69 : 42;
    } else if (s.mode === 2) {
      dest.set(1.17, 1.49, -2.75);
      target.set(-0.14 * s.rest, 1.17, -0.03);
      fov = slim ? 51 : 37;
    } else {
      dest.set(0.02, 7.8, 2.19);
      target.set(0, 0.1, -1.07);
      fov = slim ? 60 : 50;
    }
    if (s.vehicle.three && s.mode !== 3) {
      dest.multiplyScalar(s.cinema ? 1.21 : 1.35);
      if (!s.cinema && s.mode === 0) {
        dest.x += slim ? 0.17 : 0.46;
        dest.y += 0.218;
        target.y += 0.085;
      }
      fov += 5;
    }
    const rate = started ? 1 - Math.exp(-5.7 * dt) : 1;
    if (!started) viewYaw = F.yaw;
    viewYaw +=
      Math.atan2(Math.sin(F.yaw - viewYaw), Math.cos(F.yaw - viewYaw)) * (1 - Math.exp(-6.5 * dt));
    // Interpolate the azimuth along the shortest arc to avoid crossing through the rider.
    const a = Math.atan2(localEye.x, localEye.z),
      b = Math.atan2(dest.x, dest.z);
    const alpha = a + rate * Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const r = T.MathUtils.lerp(Math.hypot(localEye.x, localEye.z), Math.hypot(dest.x, dest.z), rate);
    localEye.set(Math.sin(alpha) * r, T.MathUtils.lerp(localEye.y, dest.y, rate), Math.cos(alpha) * r);
    localAim.lerp(target, rate);
    // Orbit the cyclist and rotate the framing lead with the camera.
    const pivot = V(0, 0.99, 0);
    const line = localEye.clone().sub(pivot);
    const v = new T.Spherical().setFromVector3(line);
    v.theta += look.yaw;
    v.phi = clamp(v.phi - look.pitch, 0.086, 1.7);
    v.radius /= zoom;
    const eye = V().setFromSpherical(v).add(pivot);
    const aim = localAim.clone().applyAxisAngle(UP, look.yaw);
    if (s.mode === 1 && !s.cinema && Math.abs(look.yaw) < 0.01 && s.offset < -0.2) {
      // A tighter field on the outside verge needs a wider lens.
      fov += Math.min(25, -s.offset * 14);
    }
    eye.y = Math.max(0.53, eye.y);
    // Keep orbital cameras above the verge and clear of the wheels.
    const gap = Math.hypot(eye.x, eye.z);
    if (gap < 1.73 && eye.y < 2.54) {
      eye.y += Math.min(1, (1.73 - gap) * 2.6) * (2.54 - eye.y);
    }
    // Clear the verge even when steering to the very edge of the trail.
    if (route.open) {
      // Keep side and cinema views inside the line of trees and lamp posts.
      const ceiling = 8.05 - 3.68 * route.lowCeiling(s.d);
      if (eye.y > ceiling) {
        fov += Math.min(38, (eye.y - ceiling) * 7.5);
        eye.y = ceiling;
      }
      const cap = 2.67 - s.offset * s.dir;
      const wanted = eye.x * s.dir;
      if (wanted < -2.68 - s.offset * s.dir && eye.y < 4.55) {
        const dist = eye.length();
        eye.x = (-2.68 - s.offset * s.dir) * s.dir;
        fov += Math.min(18, Math.max(0, dist - eye.length()) * 10);
      } else if (wanted > cap && eye.y < 2.51) {
        const distance = eye.length();
        eye.x = cap * s.dir;
        fov += Math.min(16, (distance - eye.length()) * 10);
      }
      // On the outer edge, look down over the shoulder instead of pushing through it.
      if (Math.hypot(eye.x, eye.z) < 1.83)
        eye.y = Math.max(eye.y, 1.59 + 1.42 * (1.83 - Math.hypot(eye.x, eye.z)));
    } else if (eye.y < 3.4) eye.x = clamp(eye.x, -3.75 - s.offset, 4.85 - s.offset);
    const base = rig.position;
    const rot = (v) =>
      v
        .applyAxisAngle(V(1, 0, 0), F.slope)
        .applyAxisAngle(UP, viewYaw)
        .add(base);
    camera.position.copy(rot(eye));
    camera.lookAt(rot(aim));
    camera.rotateZ(s.lean * 0.12);
    camera.fov += (fov - camera.fov) * rate;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    started = true;
  }
  function draw(dt, ambient) {
    const s = state;
    if (s.paused && !controls.invalid) return;
    controls.invalid = false;
    const input = s.paused ? {} : controls.sample();
    const wasThere = s.arrived,
      oldFlowers = s.flowers;
    if (!s.paused) {
      const n = Math.max(1, Math.ceil(dt / 0.0167));
      const oldD = s.d,
        oldX = s.offset;
      if (s.timed && !s.arrived && input.gas && !s.timer.running) s.timer.run();
      if (dt) for (let i = 0; i < n; i++) advance(s, route, input, dt / n);
      if (!wasThere && s.arrived) {
        const time = s.timer.pause();
        if (!s.trial && trip && s.fullLeg) {
          s.record = log.finish(trip, s.vehicle, s.timed ? time : 0);
          s.best = log.best(trip, s.vehicle);
        }
        controls.arrive();
      }
      const travel = route.open ? Math.abs(s.d - oldD) : wrap(s.d - oldD, route.length);
      for (const item of stage.collecting) {
        const gap = route.open
          ? (item.d - oldD) * s.dir
          : wrap(item.d - oldD + route.length * 0.5, route.length) - route.length * 0.5;
        if (item.used && !route.open && Math.abs(gap) > 45) item.used = false;
        // Check the swept path so a frame hitch cannot skip a flower.
        const crossingX = T.MathUtils.lerp(oldX, s.offset, clamp(gap / Math.max(0.001, travel), 0, 1));
        if (
          !s.arrived &&
          !item.used &&
          gap > -0.86 &&
          gap < travel + 0.86 &&
          Math.abs(item.x * s.dir - crossingX) < 0.86
        ) {
          item.used = true;
          s.wind = 3.5;
          s.flowers++;
          controls.collected();
        }
      }
      if (!s.trial) {
        s.earned += wallet.reward(travel, s.flowers - oldFlowers, s.fullLeg && !wasThere && s.arrived);
        s.coins = wallet.data.coins;
      }
      if (s.vehicle.pedal) audio.pedal(s.speed, s.effort > 0.3);
      audio.motor(s.speed, s.throttle > 0.55);
      if (s.cycle && trip) s.hour = (s.hour + dt / 90) % 24;
      audio.update(s.speed, s.d, s.hour);
      if (!s.trial && trip) log.discover(trip, route.sector(s.d));
    }
    const F = route.frame(s.d, s.dir);
    rig.position.copy(F.offset(s.offset, 0.035 - 0.005 * s.offset * s.offset));
    const slip = Math.atan2(s.lateral, Math.max(s.speed, 1.6));
    rig.rotation.set(
      F.slope,
      F.yaw - slip,
      s.vehicle.three ? 0 : s.lean + (s.vehicle.pedal ? 0.134 : 0.078) * s.rest,
      'YXZ'
    );
    smoke(s, rig);
    dust?.(s, rig);
    contact.position.copy(rig.position);
    contact.position.y += 0.014;
    contact.rotation.set(F.slope, F.yaw - slip, 0, 'YXZ');
    const compression =
      (s.vehicle.pedal ? 0.005 : 0.018) *
      Math.min(1, s.speed / 3) *
      (0.5 + 0.32 * Math.sin(s.metres * 2.07) + 0.18 * Math.cos(s.metres * 4.37));
    rig.position.y -= compression;
    bike.animate(s.metres, s.phase, s.steer, s.brake, compression);
    const gaze = s.cinema ? -0.92 * Math.sin(s.filmTime * 0.5 + 0.64) : -0.27 * s.axis - 0.22 * s.rest;
    rider({ ...s, gaze, time: settings.motion ? s.time : s.metres * 0.18 });
    follow(F, s.paused ? 0 : dt);
    rig.visible = contact.visible = !s.photo?.hide;
    renderer.toneMappingExposure = (settings.brightness / 100) * (s.photo?.exposure ?? 1);
    const lookChange = Math.abs(lastLook - controls.look.yaw) > 0.03;
    lastLook = controls.look.yaw;
    stage.render(
      camera,
      s.d,
      ambient,
      level,
      lookChange || s.paused ? 0 : dt,
      s.time,
      s.dir,
      s.photo?.hour ?? s.hour,
      s.offset,
      s.photo
    );
    controls.afterFrame();
    controls.update();
  }
  function dispose() {
    controls.destroy();
    audio.stop();
    bike?.root.removeFromParent();
    const resources = new Set();
    stage.scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (o.shadow) resources.add(o.shadow);
      for (const mat of [o.material].flat())
        if (mat) {
          resources.add(mat);
          for (const v of Object.values(mat)) if (v?.isTexture && v !== mat.envMap) resources.add(v);
        }
    });
    for (const object of resources) object.dispose();
    stage.scene.userData.cleanWater?.();
    renderer.renderLists.dispose();
  }
  return { enter, draw, resize, state, controls, dispose };
}
