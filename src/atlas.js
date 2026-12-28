import { journeys, clockText } from './trails.js';
import { randomSeed } from './materials.js';
// Draw a miniature travel poster per trail. The game itself renders full geometry.
export function poster(canvas, j) {
  const c = canvas.getContext('2d'),
    r = randomSeed(889 + j.index);
  canvas.width = 640;
  canvas.height = 320;
  const { sky, mid, dark, index: i } = j;
  const paint = (color, pts) => {
    c.fillStyle = color;
    c.beginPath();
    for (const p of pts) c.lineTo(...p);
    c.closePath();
    c.fill();
  };
  const box = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const disk = (x, y, s, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, s, 0, Math.PI * 2);
    c.fill();
  };
  const gr = c.createLinearGradient(0, 0, 0, 290);
  gr.addColorStop(0, i === 3 ? '#202448' : i === 2 ? '#629ac5' : mid);
  gr.addColorStop(0.61, sky);
  gr.addColorStop(1, dark);
  box(0, 0, 640, 320, gr);
  const sun = i === 1 ? 177 : 416;
  for (let s = 158; s > 47; s -= 7) disk(sun, 103, s, '#fff7bb0a');
  disk(sun, 103, 45, '#fff3b8');
  for (let k = 0; k < 46; k++) box(640 * r(), 136 * r(), r() * 104, 1 + 3 * r(), '#ffefd32a');
  for (let l = 0; l < 3; l++) {
    const mountain = i === 2 || i === 5;
    const points = [[0, 240]];
    for (let x = 0; x < 680; x += 9) {
      const y =
        181 +
        l * 20 -
        (mountain ? 85 : 11) *
          (1 + 0.49 * Math.cos(x * 0.023 + l * 2) + 0.34 * Math.sin(x * 0.038 + l)) *
          (1 - l * 0.23) -
        r() * 10;
      points.push([x, y]);
    }
    paint([mid + '94', mid, dark][l], [...points, [660, 248]]);
    if (i === 2 && l === 0)
      paint('#f5fbff', [
        ...points.slice(1),
        ...points
          .slice(1)
          .reverse()
          .map(([x, y]) => [x, y + 8 + 25 * r()]),
      ]);
  }
  if (i !== 2 && i !== 5) {
    box(0, 195, 640, 128, i === 4 ? '#307983' : mid);
    for (let t = 0; t < 400; t++) box(640 * r(), 195 + 120 * r(), 40 * r(), r() * 3, '#ffefd638');
    for (let t = 0; t < 77; t++)
      box(sun - 11 + r() * 44 - r() * 44, 196 + 100 * r(), 32 * r(), r() * 3, '#ffdfa387');
  }
  function spire(x, y, h, style, col) {
    c.save();
    c.translate(x, y);
    c.scale(h / 100, h / 100);
    box(-26, -35, 52, 35, col);
    if (style === 3) {
      disk(0, -48, 26, col);
      box(-30, -38, 60, 5, col);
    } else if (style === 2) {
      paint(col, [
        [-22, -30],
        [-14, -79],
        [14, -79],
        [22, -30],
      ]);
      paint(col, [
        [-27, -75],
        [0, -91],
        [27, -75],
      ]);
      box(-32, -77, 64, 4, col);
    } else
      for (let a = 0; a < 11; a++) {
        const w = 26 - (style === 5 ? 1.37 : 1.98) * a;
        box(-w, -35 - a * 5, w * 2, 6, col);
        box(-w - 2, -36 - a * 5, w * 2 + 4, 1.3, '#ffc474');
      }
    for (let a = -2; a <= 2; a++) {
      box(a * 10 - 2, -26, 4, 18, '#ffd480');
      disk(a * 10, -26, 2, '#ffe599');
    }
    box(-1, -100, 2, 42, col);
    paint('#ff721d', [
      [0, -100],
      [21, -93],
      [0, -88],
    ]);
    c.restore();
  }
  if (i === 4) {
    for (let n = 0; n < 11; n++) {
      box(42 * n, 173, 14, 70, dark);
      box(42 * n, 166, 47, 14, dark);
      box(42 * n, 154, 47, 3, dark);
    }
    for (let n = 0; n < 6; n++)
      box(484 + n * 2, 201 - n * 23, 46 - n * 4, 23, n % 2 ? '#ecd5ba' : '#ae4330');
    box(489, 51, 37, 16, dark);
    disk(507, 43, 8, '#fff49b');
    box(488, 30, 39, 5, dark);
  } else if (i === 3) {
    box(87, 126, 273, 74, dark);
    box(74, 124, 301, 12, '#ea9b39');
    for (let n = 0; n < 12; n++) {
      box(94 + n * 22, 140, 12, 51, '#edac50');
      box(95 + n * 22, 209, 10, 48 * r(), '#eda14c99');
    }
    for (const x of [112, 332]) spire(x, 139, 66, 3, '#8d4827');
    spire(222, 146, 133, 3, '#b96526');
  } else {
    if (i < 2) for (let n = 0; n < 10; n++) spire(n * 42, 202, 44 + 76 * r(), i, dark);
    spire(i === 5 ? 307 : 267, 211, i === 2 ? 132 : 185, i, dark);
  }
  for (const x of [22, 94, 593, 636]) {
    if (i === 1 || i === 4) {
      const y = 31 + r() * 57;
      paint(dark, [
        [x, y],
        [x + 6, y],
        [x - 16, 280],
        [x - 33, 280],
      ]);
      for (let n = 0; n < 9; n++) {
        const dx = 115 * Math.sin(n * 2.43),
          dy = Math.cos(n * 2.43) * 65;
        c.fillStyle = dark;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + dx * 0.6, y + dy - 60, x + dx, y + dy + 11);
        c.quadraticCurveTo(x + dx * 0.48, y + dy - 19, x, y);
        c.fill();
      }
    } else if (i === 2 || i === 5) {
      for (let n = 0; n < 11; n++)
        paint(dark, [
          [x, 37 + n * 16],
          [x - 17 - 5 * n, 101 + n * 16],
          [x + 17 + 5 * n, 101 + n * 16],
        ]);
    }
  }
  if (i === 2) {
    for (let n = 0; n < 24; n++) {
      const y = 13 + Math.sin((n / 24) * Math.PI) * 48;
      box(n * 28, y, 28, 2, dark);
      box(n * 28, y, 19, 21, ['#eac241', '#f7ebda', '#b74624', '#236c60', '#467acc'][n % 5]);
    }
  }
  for (let a = 0; a < 11000; a++) box(r() * 640, r() * 320, 1.5, 1.5, a % 2 ? '#f6daac27' : '#220b131c');
}
export function atlas(log) {
  const dialog = document.createElement('dialog');
  dialog.id = 'journeys';
  dialog.setAttribute('aria-labelledby', 'pickHeading');
  dialog.innerHTML = `<header><div><small>SACRED ROADS &nbsp; / &nbsp; INDIA</small><h2 id="pickHeading">Choose your trail</h2></div><button class="round" aria-label="Back to title">←</button></header>
 <div id="posters"></div>
 <div id="tripConfig"><label>Starting point<select id="landing"></select></label><div><label>Ride mode</label><div id="modes"><button>Scenic</button><button>Time trial</button></div></div>
 <button class="primary" id="depart">Ride</button></div>
 <p id="travelInfo" role="status"></p>`;
  document.querySelector('main').append(dialog);
  const $ = (id) => dialog.querySelector('#' + id);
  let selected, timed, vehicle, go, fromRide;
  const cards = journeys.map((j, i) => {
    const b = document.createElement('button');
    b.innerHTML =
      '<canvas></canvas><small></small><span><b>' +
      j.name +
      '</b><em>' +
      j.sub +
      '</em></span><strong>' +
      (j.length / 1000).toFixed(2) +
      ' km</strong>';
    b.setAttribute('aria-label', j.name + ' · ' + j.sub);
    poster(b.firstChild, j);
    $('posters').append(b);
    b.onclick = () => pick(j);
    return b;
  });
  const modes = Array.from($('modes').children);
  function info() {
    const best = log.best(selected, vehicle);
    modes.forEach((b, i) => b.setAttribute('aria-pressed', Number(timed) === i));
    $('landing').disabled = timed;
    if (timed) $('landing').selectedIndex = 0;
    $('depart').textContent = timed
      ? 'Start trial'
      : fromRide || +$('landing').value
        ? 'Fast travel'
        : 'Start ride';
    $('travelInfo').textContent =
      vehicle.name +
      '  ·  ' +
      (timed
        ? (best ? 'Best ' + clockText(best) + '  ·  ' : '') + 'Manual ride · Accelerate to start timer'
        : selected.light + '  ·  ' + selected.stations.at(-1)[1]) +
      (fromRide ? '  ·  Starts a new trip.' : '');
  }
  function pick(j) {
    selected = j;
    $('landing').replaceChildren(
      ...j.stations.map(([d, n]) => new Option(n + ' · ' + (d / 1000).toFixed(2) + ' km', d))
    );
    cards.forEach((b, i) => {
      b.setAttribute('aria-pressed', j.index === i);
      b.querySelector('small').textContent = log.completed.has(journeys[i].id)
        ? '✓ RIDDEN'
        : journeys[i].light;
    });
    info();
  }
  modes.forEach(
    (b, i) =>
      (b.onclick = () => {
        timed = !!i;
        info();
      })
  );
  $('landing').onchange = info;
  $('depart').onclick = () => {
    dialog.close();
    go(selected, Number($('landing').value), timed);
  };
  dialog.querySelector('.round').onclick = () => dialog.close();
  return (trip, v, callback, travel = false) => {
    vehicle = v;
    go = callback;
    fromRide = travel;
    timed = false;
    pick(trip || journeys[0]);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
