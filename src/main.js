import { loadingArt } from './loading.js';
import { cycleSounds } from './audio.js';
import { journal } from './journal.js';
import { atlas } from './atlas.js';
import { journeyLog, findTrip, resumePoint } from './trails.js';
import { garageSave, lookup } from './fleet.js';
import { machines } from './machines.js';
import { garage } from './garage.js';
import { frameLoop } from './frame-loop.js';
import { createRide } from './ride.js';
import * as T from '../vendor/three.module.min.js';
import { buildWorld, detectQuality } from './world.js';
import { setupUI, loadSettings } from './ui.js';

const $ = (id) => document.getElementById(id);
const progress = document.querySelector('progress');
function stage(value, message) {
  progress.value = value;
  $('percent').textContent = value + '%';
  $('step').textContent = message;
  return new Promise((done) => {
    // Keep the loading screen moving in an occluded embedded preview.
    const timer = setTimeout(done, 180);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        clearTimeout(timer);
        done();
      })
    );
  });
}
function failure(error) {
  console.error(error);
  document.body.classList.add('loading');
  document.querySelector('main').inert = true;
  $('status').textContent = 'Choose a ride';
  $('step').textContent = /WebGL|Graphics context/i.test(error?.message)
    ? 'The 3D edition needs WebGL 2. Try Light ride in this browser or enable graphics acceleration for 3D.'
    : 'The scene could not load. Please try again.';
  progress.hidden = true;
  $('percent').hidden = true;
  $('lightRide').hidden = false;
  $('lightRide').href = './lite.html' + location.search;
  $('reload').hidden = false;
}
async function start() {
  document.querySelector('main').inert = true;
  await stage(12, 'Opening the lake');
  const canvas = $('scene');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const settings = loadSettings(),
    audio = cycleSounds();
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('button,a.coffee')) audio.click();
    },
    true
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat) audio.enable();
    },
    { capture: true }
  );
  document.addEventListener('visibilitychange', audio.visibility);
  let auto = detectQuality(renderer),
    level,
    ui;
  let frames = 0,
    measured = 0,
    slow = 0,
    grace = 2,
    scale = 1;
  let last = performance.now(),
    clock = 0,
    stillKey = '';
  await stage(33, 'Carving the sanctuary');
  const world = buildWorld(renderer);
  let ride = null,
    riding = false,
    busy = false;
  let storage;
  try {
    storage = window.localStorage;
  } catch {}
  const wallet = garageSave(storage),
    models = machines();
  const log = journeyLog(storage),
    selectTrail = atlas(log);
  journal(log, wallet, (trip, at) => launch(lookup(wallet.data.selected), false, trip, at));
  const requested = new URLSearchParams(location.search).get('trail');
  let current = requested === 'lake' ? null : findTrip(requested) || log.selected;
  let room,
    shopping = false;
  window.addEventListener('pagehide', wallet.save);
  function showroom(id) {
    if (riding || busy || shopping) return;
    if (!room)
      room = garage(renderer, settings, models, wallet, launch, () => {
        shopping = false;
        configure();
        $('openGarage').focus();
      });
    shopping = true;
    room.open(id);
    configure();
    room.draw(0);
  }
  $('openGarage').onclick = () =>
    showroom(wallet.data.selected === 'road' ? 'sport' : wallet.data.selected);
  function leave(toRoom) {
    menuState();
    wallet.save();
    shopping = false;
    riding = false;
    if (toRoom) {
      showroom(ride.state.vehicle.id);
      return;
    }
    configure();
    $('begin').focus({ preventScroll: true });
  }
  function configure() {
    level = settings.quality === -1 ? auto : settings.quality;
    (shopping ? room : riding ? ride : world).resize(level, settings.quality === -1 ? scale : 1);
    stillKey = '';
    frames = 0;
    measured = 0;
    grace = 1.8;
    slow = 0;
    last = performance.now();
  }
  ui = setupUI(settings, () => auto, configure, audio);
  await stage(68, 'Lighting the morning sky');
  configure();
  world.draw(0, settings, ui.look, 1);
  await stage(100, 'First light');
  $('begin').onclick = () => {
    if (shopping || busy || riding) return;
    const v = lookup(wallet.data.selected);
    if (!current) launch(v, false);
    else selectTrail(current, v, (trip, d, timed) => launch(v, false, trip, d, timed));
  };
  function menuState() {
    const have = log.visited.size > 0;
    $('continueRide').lastElementChild.textContent = have ? 'Continue' : 'New Journey';
    $('continueRide').title = have ? 'Resume ' + log.selected.name + ' at ' + resumePoint(log).name : 'Choose a trail';
    const muted = audio.mix.muted;
    $('speaker').ariaLabel = $('speaker').title = muted ? 'Turn sound on' : 'Mute sound';
    $('speaker').classList.toggle('off', muted);
  }
  menuState();
  $('speaker').onclick = () => {
    audio.mute(!audio.mix.muted);
    menuState();
  };
  $('settings').addEventListener('close', menuState);
  for (const [id, panel] of [
    ['how', 'guide'],
    ['creditsBtn', 'credits'],
  ]) {
    $(id).onclick = () => $(panel).showModal();
    $(panel).querySelector('button').onclick = () => $(panel).close();
  }
  $('maps').onclick = () =>
    selectTrail(current || log.selected, lookup(wallet.data.selected), (trip, d, timed) =>
      launch(lookup(wallet.data.selected), false, trip, d, timed)
    );
  $('continueRide').onclick = () => {
    if (!log.visited.size) return $('maps').click();
    launch(lookup(wallet.data.selected), false, log.selected, resumePoint(log).distance);
  };
  $('titlePhoto').onclick = () => launch(lookup(wallet.data.selected), true, current, 0, false, true);
  function travel() {
    const v = ride.state.vehicle;
    selectTrail(
      current,
      v,
      (trip, d, timed) => {
        ride.controls.leave();
        launch(v, false, trip, d, timed);
      },
      true
    );
  }
  async function launch(vehicle, trial, trip = current, startAt = 0, timed = false, photo = false) {
    shopping = false;
    if (busy || riding) return;
    busy = true;
    document.querySelector('main').inert = true;
    let clearArt;
    try {
      clearArt = loadingArt(trip, vehicle);
      $('loader').removeAttribute('aria-hidden');
      document.body.classList.add('loading');
      await stage(10, 'Opening ' + (trip?.name || 'the lake'));
      if (ride && trip !== current) {
        ride.dispose();
        ride = null;
      }
      current = trip;
      if (!trial && trip) {
        log.enter(trip);
        try {
          const url = new URL(location.href);
          url.searchParams.set('trail', trip.id);
          history.replaceState(null, '', url);
        } catch {}
      }
      await stage(24, ride ? 'Restoring the trail' : 'Building the landscape');
      if (!ride) {
        ride = createRide(
          renderer,
          settings,
          leave,
          () => $('options').click(),
          models,
          wallet,
          trip,
          log,
          travel,
          audio
        );
      }
      await stage(68, 'Preparing ' + vehicle.name);
      riding = true;
      ride.enter(vehicle, trial, startAt, timed);
      configure();
      if (photo) ride.controls.titlePhoto();
      await stage(86, 'Setting the light and camera');
      ride.draw(0, clock);
      if (document.body.classList.contains('loading')) {
        await stage(100, 'Ready');
        document.body.classList.remove('loading');
        $('loader').setAttribute('aria-hidden', 'true');
      }
      last = performance.now();
    } catch (e) {
      failure(e);
      $('loader').removeAttribute('aria-hidden');
    } finally {
      clearArt?.();
      document.querySelector('main').inert = !$('reload').hidden;
      if (photo && $('photoExit')) $('photoExit').focus({ preventScroll: true });
      busy = false;
    }
  }
  const animation = frameLoop(tick, () => !busy && (riding ? !ride.state.paused : settings.motion));
  function tick(now, limited) {
    if (busy) return;
    const elapsed = Math.max(0, (now - last) * 0.001);
    last = now;
    // The ride integrates long frames in short steps. Cap catch-up after a stall.
    const dt = Math.min(riding ? 0.25 : 0.065, elapsed);
    if (settings.motion && !(riding && ride.state.paused)) clock += dt;
    const key = settings.motion ? '' : JSON.stringify(ui.look);
    if (shopping) {
      room.draw(dt);
      frames++;
    } else if (riding) {
      ride.draw(dt, clock);
      if (!ride.state.paused) frames++;
    } else if (settings.motion || stillKey !== key) {
      world.draw(clock, settings, ui.look, dt);
      stillKey = key;
      frames++;
    }
    // Browser background throttling and tab switches are not GPU benchmarks.
    if (elapsed > 0.45 || document.hidden) {
      measured = frames = slow = 0;
      ui.frameRate(riding && ride.state.paused ? null : Math.round(1 / elapsed));
      grace = 1.5;
    } else measured += elapsed;
    grace -= dt;
    if (measured > 1) {
      const fps = Math.round(frames / measured);

      const live = shopping || (riding ? !ride.state.paused : settings.motion);
      ui.frameRate(live ? fps : null, limited);
      if (live && settings.quality === -1 && grace < 0) {
        slow = fps < (riding ? 54 : 48) ? slow + 1 : 0;
        if (slow >= (riding ? 2 : 3) && (auto > 0 || scale > 0.76)) {
          if (auto > 0) auto--;
          else scale = 0.75;
          configure();
        }
      }
      frames = 0;
      measured = 0;
    }
  }
  document.body.classList.remove('loading');
  document.querySelector('main').inert = false;
  $('loader').setAttribute('aria-hidden', 'true');
  animation.start();
  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(configure, 125);
  });
  document.addEventListener('visibilitychange', () => {
    animation.stop();
    if (!document.hidden) {
      stillKey = '';
      last = performance.now();
      measured = frames = slow = 0;
      grace = 1.5;
      animation.start();
    }
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    animation.stop();
    failure(new Error('Graphics context lost'));
    $('loader').removeAttribute('aria-hidden');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
}
start().catch(failure);
