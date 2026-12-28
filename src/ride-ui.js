import { photoMode } from './photo.js';
import { timeText, startHour } from './daylight.js';
import { clockText } from './trails.js';
import { drawRiverChart, turnAround } from './river-route.js';

const $ = (id) => document.getElementById(id);
const icons = {
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  film: '<path d="M2 6h13v12H2zM15 10l7-4v12l-7-4z"/>',
  center: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  cruise:
    '<path d="M4 18a10 10 0 1 1 16 0M12 13l5-6M5 10l2 1m9 5 2-1M11 5v2"/><circle cx="12" cy="13" r="1.5"/>',
  bell: '<path d="M4 16h16l-2-4V9a6 6 0 0 0-12 0v3ZM10 19a2 2 0 0 0 4 0M12 2V1"/>',
  left: '<path d="M15 5 8 12l7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  go: '<path d="m5 15 7-8 7 8M5 20l7-8 7 8"/>',
  stop: '<path d="m5 8 7 7 7-7M5 20h14"/>',
  flower:
    Array.from(
      { length: 12 },
      (_, i) =>
        '<ellipse cx="12" cy="6.4" rx="2.95" ry="5.8" transform="rotate(' +
        i * 30 +
        ' 12 12)" fill="#ffae20" stroke="#e26704" stroke-width=".85"/>'
    ).join('') + '<circle cx="12" cy="12" r="4.3" fill="#e76b0b" stroke="#ffcd55"/>',
};
const svg = (k) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + icons[k] + '</svg>';
const btn = (id, icon, name) =>
  '<button class="round" id="' +
  id +
  '" aria-label="' +
  name +
  '" title="' +
  name +
  '">' +
  svg(icon) +
  '</button>';
const places = [
  'Lotus Lake',
  'Temple Reach',
  'Marigold Bend',
  'The Ridge',
  'Sunlit Grove',
  'Banyan Point',
];
const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
const cap = (v, l, h) => Math.max(l, Math.min(v, h));
export function rideUI(route, state, audio, onExit, options, travel) {
  const listeners = new AbortController();
  function listen(target, name, fn, opts = {}) {
    target.addEventListener(name, fn, { ...opts, signal: listeners.signal });
  }
  const first = route.districts?.[0][1],
    last = route.districts?.at(-1)[1];
  const panel = document.createElement('section');
  panel.id = 'ride';
  const here = () =>
    route.open ? route.station(state.d) : places[Math.floor((state.d / route.length) * 6)];
  const title = route.trip?.title || 'Sanctuary Loop';
  panel.classList.toggle('river', !!route.open);
  panel.hidden = true;
  panel.innerHTML = `
   <div id="rideHUD"><div id="raceWatch" hidden></div><span id="trialTag" hidden>Test ride</span>
    <button id="openMap" title="Trail map (Tab)" aria-label="Open trail map"><canvas id="mini" width="248" height="248"></canvas><span><b id="place">Lotus Lake</b><small>${title}</small></span></button>
    ${
      route.open
        ? `<button id="rideGoal" aria-label="Route details">
      ${svg('flower')}<span><b id="goalName">Morning Ride</b><span id="goalText"></span>
      <small id="leftToRide"></small><i><em id="progressRide"></em></i></span></button>
      <button id="rideBack" hidden>Ride back</button>`
        : ''
    }
    <div id="rideTools"><span id="flowerScore">${svg('flower')}<b id="score">0</b></span>${btn('rideCam', 'camera', 'Change camera (C)')}${btn('rideFilm', 'film', 'Cinema ride (V)')}${btn('ridePause', 'pause', 'Pause (Esc)')}</div>
    <button id="cruising" hidden>${svg('cruise')} Cruising</button>
    <div id="speedPanel">
      <svg viewBox="0 0 140 140" aria-hidden="true"><defs><linearGradient id="dialColor"><stop stop-color="#fff0ce"/><stop offset="1" stop-color="#ff993b"/></linearGradient></defs>
       <g fill="none" stroke-linecap="round" stroke-width="5">
       <path d="M21 110A63 63 0 1 1 119 110" stroke="url(#dialColor)" stroke-opacity=".59"/>
       <path d="M21 110A63 63 0 1 1 119 110" stroke="#fff7e4" stroke-width=".8" transform="translate(-3.5,-3.5) scale(1.05)"/>
         <path id="speedArc" d="M21 110A63 63 0 1 1 119 110" stroke="url(#dialColor)" pathLength="100"/>
       </g>
       <g stroke="#ffe3ae" stroke-opacity=".8">${Array.from({ length: 33 }, (_, i) => '<path d="M70 15v' + (i % 4 === 0 ? 6 : 2) + '" transform="rotate(' + (-129 + i * 8.06) + ' 70 70)"/>').join('')}</g>
      </svg>
      <strong id="speed">0</strong><small>KM/H</small><span id="odometer">0.00 km</span>
    </div>
    <div id="rideKeys"><span><kbd>W</kbd> Pedal</span><span><kbd>A</kbd><kbd>D</kbd> Steer</span><span><kbd>S</kbd> Brake</span>
     <button id="cruiseKey"><kbd>Space</kbd> Cruise</button><button id="bellKey"><kbd>B</kbd> Bell</button><button id="returnKey"><kbd>R</kbd> Recenter</button>
    </div>
    <div id="touchRide"><div>${btn('touchLeft', 'left', 'Steer left')}${btn('touchRight', 'right', 'Steer right')}</div><div>${btn('touchBell', 'bell', 'Ring bell')}${btn('touchCruise', 'cruise', 'Cruise')}${btn('touchBrake', 'stop', 'Brake')}${btn('touchGas', 'go', 'Pedal')}</div></div>
   </div>
   <div id="rideNote" role="status"></div>
   <button class="round" id="returnCinema" hidden aria-label="Show ride controls">${svg('film')}</button>
   <dialog id="rest"><h2>Ride paused</h2><p id="pauseProgress"></p>
   <div id="dayRow"><label for="rideHour">Time of day</label><output id="solarTime"></output>
    <input id="rideHour" type="range" min="0" max="1439" step="1">
    <label>Day cycle <input id="sunMove" type="checkbox" role="switch"></label><button id="localLight">Trail light</button>
   </div>
   <button id="resume" class="primary" autofocus>Resume</button><button id="openPhoto">Photo mode</button><button id="rideJournal">Ride journal</button><button id="centerRide">Return to trail</button>
   <button id="travelRide">Trails &amp; fast travel</button><button id="mapRide">Trail map</button><button id="rideSound">Mute ride sounds</button>
   <button id="rideGarage">Garage</button><button id="rideSettings">Settings</button><button id="goHome">Back to title</button>
   <a class="coffee" href="https://ko-fi.com/r4huls3thi" target="_blank" rel="noopener noreferrer">☕ Buy me a coffee</a><p class="shortcutList">P · Photo &nbsp; C · Camera &nbsp; V · Cinema &nbsp; H · Hide controls &nbsp; Tab · Map</p></dialog>
   <dialog id="atlas"><header><h2>${title}</h2><button id="closeMap" class="round" aria-label="Close map">×</button></header>
    <canvas id="bigMap" width="800" height="676"></canvas><p id="legend"></p><button class="primary" id="fly">Trails &amp; fast travel</button></dialog>`;
  document.querySelector('main').append(panel);
  const rest = $('rest'),
    map = $('atlas'),
    canvas = $('scene'),
    s = state;
  const held = new Set(),
    pointers = new Map(),
    look = { yaw: 0, pitch: 0, zoom: 1 };
  let dirty = false,
    fromPause = false;
  const photo = photoMode(panel, s, route, look, () => (dirty = true));
  const dayUI = () => {
    $('rideHour').value = Math.round(s.hour * 60);
    $('solarTime').value = timeText(s.hour);
    $('sunMove').checked = s.cycle;
  };
  $('dayRow').hidden = !route.trip;
  $('rideHour').oninput = (e) => {
    s.hour = e.target.value / 60;
    dayUI();
    dirty = true;
  };
  $('sunMove').onchange = (e) => (s.cycle = e.target.checked);
  $('localLight').onclick = () => {
    s.hour = startHour(route.trip?.index);
    dayUI();
    dirty = true;
  };
  function compose() {
    fromPause = rest.open;
    if (fromPause) rest.close();
    s.timer.pause();
    release();
    s.paused = true;
    audio.stop();
    photo.open(here());
  }
  function closePhoto() {
    if ($('print').open) return;
    photo.close();
    if (s.fromTitle) {
      s.fromTitle = false;
      back();
      return;
    }
    if (fromPause) rest.showModal();
    else resume();
  }
  $('photoExit').onclick = closePhoto;
  let noteTimer,
    active = false,
    prevMap = false,
    hiddenTimer,
    controllerButtons = [];
  const frames = route.open
    ? []
    : Array.from({ length: 240 }, (_, i) => route.at((route.length * i) / 240));
  const cameraNames = ['Chase', 'Side', 'Portrait', 'Overhead'];
  function chart(node, large = false) {
    if (route.open) return drawRiverChart(node, route, s, large);
    const ctx = node.getContext('2d'),
      w = node.width,
      h = node.height,
      unit = w / (large ? 313 : 247);
    const point = (p) => [w * 0.5 + unit * (p.x - 78), h * 0.5 + unit * (p.z + 21)];
    const ground = ctx.createLinearGradient(0, 0, w, h);
    ground.addColorStop(0, '#514629');
    ground.addColorStop(1, '#231811');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const p of frames) ctx.lineTo(...point(p));
    ctx.closePath();
    const lake = ctx.createLinearGradient(0, 0, w * 0.6, h);
    lake.addColorStop(0, '#356467');
    lake.addColorStop(1, '#173438');
    ctx.fillStyle = lake;
    ctx.fill();
    ctx.lineWidth = unit * 10;
    ctx.strokeStyle = '#857049';
    ctx.stroke();
    ctx.lineWidth = unit * 3.8;
    ctx.strokeStyle = '#ffd585';
    ctx.stroke();
    ctx.font = 'italic 28px Georgia';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2d4b3';
    if (large) {
      ctx.fillText('Lotus Lake', w * 0.5, h * 0.56);
      const [tx, ty] = point({ x: 28, z: -75 });
      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = '#ffe6af';
      ctx.beginPath();
      for (const off of [-15, 0, 15]) {
        ctx.moveTo(off - 8, 0);
        ctx.lineTo(off, off === 0 ? -34 : -19);
        ctx.lineTo(off + 8, 0);
      }
      ctx.fill();
      ctx.fillRect(-25, 3, 50, 4);
      ctx.restore();
      ctx.font = 'bold 21px Segoe UI';
      ctx.fillText('N', w - 46, 42);
      ctx.fillStyle = '#ffc574';
      ctx.beginPath();
      ctx.moveTo(w - 46, 52);
      ctx.lineTo(w - 35, 89);
      ctx.lineTo(w - 46, 82);
      ctx.lineTo(w - 57, 89);
      ctx.fill();
    }
    ctx.fillStyle = '#ffb037';
    for (let i = 0; i < 6; i++) {
      const [x, y] = point(frames[i * 40]);
      ctx.beginPath();
      ctx.arc(x, y, unit * 2.85, 0, Math.PI * 2);
      ctx.fill();
      if (large) {
        ctx.font = '600 23px Segoe UI';
        ctx.fillStyle = '#fff1cc';
        const [dx, dy] = [
          [-78, -20],
          [-83, -28],
          [0, -30],
          [89, 7],
          [83, 32],
          [0, 46],
        ][i];
        ctx.strokeStyle = '#281805';
        ctx.lineWidth = 5;
        ctx.strokeText(places[i], x + dx, y + dy);
        ctx.fillText(places[i], x + dx, y + dy);
        ctx.fillStyle = '#ffb037';
      }
    }
    const F = route.frame(s.d);
    ctx.save();
    ctx.translate(...point(F.p));
    ctx.rotate(-F.yaw);
    ctx.scale(large ? 1.4 : 1, large ? 1.4 : 1);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 15);
    ctx.lineTo(0, 9);
    ctx.lineTo(-13, 15);
    ctx.closePath();
    ctx.strokeStyle = '#513415';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffed90';
    ctx.fill();
    ctx.restore();
  }
  function note(text) {
    $('rideNote').textContent = text;
    $('rideNote').classList.add('active');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => $('rideNote').classList.remove('active'), 1750);
  }
  function reset() {
    Object.assign(look, { yaw: 0, pitch: 0, zoom: 1 });
  }
  function focusMode() {
    const hidden = s.cinema || s.hidden;
    $('rideHUD').hidden = hidden;
    panel.classList.toggle('cinema', s.cinema);
    $('returnCinema').hidden = !hidden;
    $('fps').classList.toggle('hideInFilm', hidden);
    if (hidden) {
      showExit();
      $('rideNote').classList.remove('active');
    }
  }
  function showExit() {
    $('returnCinema').classList.remove('faded');
    clearTimeout(hiddenTimer);
    hiddenTimer = setTimeout(() => $('returnCinema').classList.add('faded'), 2400);
  }
  function endCinema() {
    if (s.cinema) {
      s.cinema = false;
      reset();
    }
    s.hidden = false;
    focusMode();
  }
  function recenter() {
    s.offset = 0;
    s.lateral = 0;
    s.axis = 0;
    s.mode = 0;
    reset();
    endCinema();
    note('Back on the trail');
  }
  function returnTrip() {
    if (!s.arrived) return;
    reset();
    release();
    endCinema();
    turnAround(s);
    s.timed = false;
    s.fullLeg = true;
    lastHud = -1;
    note('To ' + (s.dir === 1 ? last : first));
  }
  function cruise() {
    if (s.arrived) return returnTrip();
    if (s.timed) return note('Manual riding only during time trials');
    if (s.cinema) endCinema();
    s.cruise = !s.cruise;
    note(s.cruise ? 'Cruise on' : 'Manual ride');
  }
  function cinema() {
    if (s.arrived) returnTrip();
    if (s.timed) return note('Cinema available on scenic rides');
    if (s.cinema) return endCinema();
    s.cinema = true;
    s.filmTime = 0;
    s.hidden = false;
    s.cruise = true;
    reset();
    focusMode();
  }
  function camera() {
    endCinema();
    s.mode = (s.mode + 1) % 4;
    reset();
    note(cameraNames[s.mode] + ' camera');
  }
  function release() {
    held.clear();
    pointers.clear();
    panel.querySelectorAll('.pressed').forEach((e) => e.classList.remove('pressed'));
  }
  function pause() {
    if (!active || s.paused) return;
    release();
    s.paused = true;
    s.timer.pause();
    audio.stop();
    $('pauseProgress').textContent =
      s.vehicle.name +
      ' · ' +
      here() +
      ' · ' +
      (s.metres / 1000).toFixed(2) +
      ' km' +
      (s.trial ? ' · Test ride' : ' · +' + s.earned + ' coins');
    dayUI();
    soundLabel();
    rest.showModal();
  }
  function soundLabel() {
    $('rideSound').textContent = audio.mix.muted ? 'Enable ride sounds' : 'Mute ride sounds';
  }
  function resume() {
    release();
    rest.close();
    map.close();
    s.paused = false;
    if (s.timed && !s.arrived && s.timer.read() > 0) s.timer.run();
    audio.start(s.vehicle, route.trip?.index);
  }
  function atlas(fromRest = false) {
    prevMap = fromRest;
    audio.stop();
    rest.close();
    s.paused = true;
    s.timer.pause();
    release();
    chart($('bigMap'), true);
    $('legend').textContent =
      ((s.dir === 1 ? s.d : route.length - s.d) / 1000).toFixed(2) +
      ' km along the ' +
      (route.length / 1000).toFixed(2) +
      (route.open ? ' km trail  ·  ' : ' km loop  ·  ') +
      s.flowers +
      (s.flowers === 1 ? ' marigold' : ' marigolds');
    map.showModal();
  }
  function closeMap() {
    map.close();
    if (prevMap) rest.showModal();
    else resume();
  }
  function back(garage = false) {
    audio.stop();
    rest.close();
    map.close();
    active = false;
    s.paused = false;
    release();
    panel.hidden = true;
    document.body.classList.remove('riding');
    $('fps').classList.remove('hideInFilm');
    $('menu').inert = false;
    canvas.ariaLabel = 'Sunrise over the island sanctuary, seen from the lake';
    onExit(garage);
  }
  if (route.open) {
    $('rideGoal').onclick = () => atlas();
    $('rideBack').onclick = returnTrip;
  }
  const actions = {
    openPhoto: compose,
    rideJournal: () => $('openJournal').click(),
    travelRide: travel,
    fly: travel,
    rideCam: camera,
    rideFilm: cinema,
    ridePause: pause,
    cruising: cruise,
    openMap: () => atlas(),
    mapRide: () => atlas(true),
    closeMap,
    resume,
    goHome: back,
    rideGarage: () => back(true),
    centerRide: () => {
      recenter();
      resume();
    },
    rideSettings: () => {
      rest.close();
      options();
    },
    touchCruise: cruise,
    cruiseKey: cruise,
    touchBell: audio.bell,
    bellKey: audio.bell,
    returnKey: recenter,
    returnCinema: endCinema,
    rideSound: () => {
      audio.mute(!audio.mix.muted);
      $('rideSound').textContent = audio.mix.muted ? 'Enable ride sounds' : 'Mute ride sounds';
    },
  };
  for (const [id, fn] of Object.entries(actions))
    $(id).onclick = (e) => {
      fn();
      if (!s.paused) e.currentTarget.blur();
    };
  listen($('settings'), 'close', () => {
    if (active && s.paused) {
      soundLabel();
      rest.showModal();
    }
  });
  for (const [dlg, fn] of [
    [rest, resume],
    [map, closeMap],
  ])
    dlg.oncancel = (e) => {
      e.preventDefault();
      fn();
    };
  function hold(k) {
    audio.enable();
    if (k === 'KeyS' || k === 'ArrowDown' || k === 'KeyW' || k === 'ArrowUp') {
      if (s.cinema) endCinema();
      s.cruise = false;
    }
    held.add(k);
  }
  for (const [id, k] of [
    ['touchLeft', 'KeyA'],
    ['touchRight', 'KeyD'],
    ['touchGas', 'KeyW'],
    ['touchBrake', 'KeyS'],
  ]) {
    const b = $(id);
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('pressed');
      hold(k);
    };
    b.onlostpointercapture = () => {
      held.delete(k);
      b.classList.remove('pressed');
    };
    b.oncontextmenu = (e) => e.preventDefault();
  }
  listen(window, 'keydown', (e) => {
    if (s.photo && active) {
      if (!$('print').open && (e.code === 'KeyP' || e.code === 'Escape')) {
        e.preventDefault();
        if (!e.repeat) closePhoto();
      }
      return;
    }
    if ($('journeys').open || !active || e.ctrlKey || e.metaKey || e.altKey || $('settings').open)
      return;
    if (e.key === 'Tab' && map.open) {
      e.preventDefault();
      if (!e.repeat) closeMap();
      return;
    }
    if (s.paused) return;
    if (keys.includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) hold(e.code);
      return;
    }
    const command = {
      Enter: returnTrip,
      KeyB: audio.bell,
      KeyP: compose,
      Space: cruise,
      KeyC: camera,
      KeyV: cinema,
      KeyR: recenter,
      Escape: pause,
      Tab: () => atlas(),
      KeyH: () => {
        if (s.cinema) endCinema();
        else {
          s.hidden = !s.hidden;
          focusMode();
        }
      },
    }[e.code];
    if (command) {
      e.preventDefault();
      if (!e.repeat) command();
    }
  });
  listen(window, 'keyup', (e) => held.delete(e.code));
  listen(window, 'blur', release);
  listen(document, 'visibilitychange', () => {
    if (document.hidden && active) pause();
  });
  const zoom = (f) => {
    look.zoom = cap(look.zoom * f, 0.73, 1.37);
    if (s.photo) photo.update();
  };
  listen(
    canvas,
    'wheel',
    (e) => {
      if (active && (!s.paused || s.photo)) {
        e.preventDefault();
        zoom(Math.exp(-e.deltaY * 0.00086));
      }
    },
    { passive: false }
  );
  listen(canvas, 'pointerdown', (e) => {
    if (!active || (s.paused && !s.photo)) return;
    if (!s.photo && (s.hidden || s.cinema)) showExit();
    pointers.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas, 'pointermove', (e) => {
    if (!active || (s.paused && !s.photo)) return;
    if (!s.photo && (s.hidden || s.cinema)) showExit();
    const last = pointers.get(e.pointerId);
    if (!last) return;
    if (pointers.size === 1) {
      look.yaw -= ((e.clientX - last.clientX) * 5) / innerWidth;
      look.pitch = cap(look.pitch + ((e.clientY - last.clientY) * 2.6) / innerHeight, -0.47, 1.21);
    } else {
      const b = [...pointers.values()].find((v) => v !== last);
      const dist = (p) => Math.hypot(b.clientX - p.clientX, b.clientY - p.clientY);
      zoom(dist(e) / Math.max(1, dist(last)));
    }
    pointers.set(e.pointerId, e);
    if (s.photo) photo.update();
  });
  listen(canvas, 'lostpointercapture', (e) => pointers.delete(e.pointerId));
  let lastHud = -1;
  function update() {
    if (s.time - lastHud < 0.07 && s.time >= lastHud) return;
    lastHud = s.time;
    $('score').textContent = s.flowers;
    $('speed').textContent = Math.round(s.speed * 3.6);
    $('speedArc').style.strokeDasharray = Math.min(100, (s.speed * 360) / (s.vehicle.top + 5)) + ' 100';
    $('odometer').textContent = (s.metres / 1000).toFixed(2) + ' km';
    $('place').textContent = here();
    if (route.open) {
      const left = s.dir === 1 ? route.length - s.d : s.d;
      const dest = s.dir === 1 ? last : first;
      $('raceWatch').hidden = !s.timed;
      if (s.timed)
        $('raceWatch').innerHTML =
          clockText(s.timer.read()) +
          '<small>' +
          (s.arrived
            ? s.record
              ? 'PERSONAL BEST'
              : 'FINISHED'
            : s.best
              ? 'BEST ' + clockText(s.best)
              : 'TIME TRIAL') +
          '</small>';
      $('goalName').textContent = s.arrived
        ? 'Ride complete'
        : s.dir === 1
          ? timeText(s.hour)
          : 'Return Ride';
      $('goalText').textContent = s.arrived
        ? dest
        : (route.trip?.index ? 'Ride to ' : 'Follow the Ganga to ') + dest;
      $('leftToRide').textContent = s.arrived
        ? (route.length / 1000).toFixed(2) + ' km'
        : left >= 1000
          ? (left / 1000).toFixed(2) + ' km'
          : Math.ceil(left) + ' m';
      $('progressRide').style.width = (1 - left / route.length) * 100 + '%';
      $('rideBack').hidden = !s.arrived;
      $('rideBack').textContent = 'Ride back to ' + (s.dir === 1 ? first : last) + '  ↵';
    }
    $('cruising').hidden = !s.cruise;
    $('touchCruise').classList.toggle('pressed', s.cruise);
    panel.classList.toggle('wind', s.wind > 0);
    chart($('mini'));
  }
  function sample() {
    let axis =
      Number(held.has('KeyD') || held.has('ArrowRight')) -
      Number(held.has('KeyA') || held.has('ArrowLeft'));
    let brake = held.has('KeyS') || held.has('ArrowDown'),
      gas = held.has('KeyW') || held.has('ArrowUp');
    let pad;
    try {
      pad = navigator.getGamepads?.()?.[0];
    } catch {
      /* Gamepad API may be disabled by the host. */
    }
    if (pad?.mapping === 'standard') {
      if (Math.abs(pad.axes[0]) > 0.16) axis = pad.axes[0];
      gas ||= pad.buttons[7].pressed;
      brake ||= pad.buttons[6].pressed;
      if (gas || brake) {
        if (s.cinema) endCinema();
        s.cruise = false;
      }
      for (const [index, action] of [
        [0, cruise],
        [1, audio.bell],
        [2, camera],
        [3, cinema],
        [9, pause],
      ]) {
        const pressed = pad.buttons[index].pressed;
        if (pressed && !controllerButtons[index]) action();
        controllerButtons[index] = pressed;
      }
    }
    return { axis, gas, brake };
  }
  return {
    titlePhoto() {
      s.fromTitle = true;
      compose();
    },
    leave: () => back(false),
    destroy() {
      listeners.abort();
      clearTimeout(noteTimer);
      clearTimeout(hiddenTimer);
      panel.remove();
    },
    look,
    sample,
    update,
    get invalid() {
      return dirty;
    },
    set invalid(v) {
      dirty = v;
    },
    afterFrame: photo.afterFrame,
    arrive() {
      release();
      reset();
      focusMode();
      lastHud = -1;
      note('Arrived at ' + here());
    },
    collected: () => {
      audio.chime();
      if (!s.hidden && !s.cinema) note('Marigold  ·  Tailwind +3.5s');
    },
    resize() {
      this.invalid = true;
    },
    enter() {
      active = true;
      dirty = true;
      panel.classList.toggle('testRide', !!s.trial);
      $('trialTag').hidden = s.timed || !s.trial;
      $('fly').hidden = $('travelRide').hidden = s.trial;
      lastHud = -1;
      const action = s.vehicle.pedal ? 'Pedal' : 'Accelerate',
        signal = s.vehicle.pedal ? 'Bell' : 'Horn';
      $('rideKeys').firstElementChild.innerHTML = '<kbd>W</kbd> ' + action;
      $('bellKey').innerHTML = '<kbd>B</kbd> ' + signal;
      $('touchGas').setAttribute('aria-label', action);
      $('touchBell').setAttribute('aria-label', signal);
      $('rideGarage').textContent = s.trial ? 'End test ride · Garage' : 'Garage';
      $('rideSound').textContent = audio.mix.muted ? 'Enable ride sounds' : 'Mute ride sounds';
      reset();
      release();
      focusMode();
      lastHud = -1;
      audio.enable();
      document.body.classList.add('riding');
      $('menu').inert = true;
      panel.hidden = false;
      canvas.ariaLabel = 'Ride along ' + title + '. W pedals, S brakes, A and D steer. Space cruises.';
      $('rideNote').classList.remove('active');
      update();
    },
  };
}
