// Travel posters painted locally. The progress readout is driven by the scene builder.
const cards = [
  [
    'Ghats of the Ganga',
    'Morning lamps trace the steps down to the Ganga.',
    '#733451',
    '#ffa553',
    '#442439',
  ],
  [
    'Rath Yatra Coast',
    'In Puri, the chariots of Rath Yatra draw people together.',
    '#713051',
    '#ff9063',
    '#40182f',
  ],
  [
    'Himalayan Temple Trail',
    'A quiet mountain path leads to Kedarnath Temple.',
    '#23457b',
    '#f5c597',
    '#172d46',
  ],
  [
    'Golden Sarovar Trail',
    'The Golden Temple welcomes people of every faith.',
    '#291b57',
    '#df8a81',
    '#271c3f',
  ],
  [
    'Pamban Sea Trail',
    'The Pamban crossing leads across the sea to Rameswaram.',
    '#14507a',
    '#ffe295',
    '#133649',
  ],
  [
    'Seven Hills Trail',
    'The pilgrimage to Tirumala winds through the Seven Hills.',
    '#28464b',
    '#f8c86b',
    '#182f2f',
  ],
];
const tips = [
  'Press Space to cruise and take in the view.',
  'Press C to switch between four cameras.',
  'Pause to change the time of day.',
  'Open Photo Mode to frame a picture without the rider.',
  'Find stamps for the places you visit in your Ride Journal.',
  'Steer through marigolds to collect them.',
];
const $ = (id) => document.getElementById(id);
let sequence = 0;
export function loadingArt(j, v) {
  const sky = $('painting'),
    box = $('loader');
  box.classList.toggle('scenic', !!j);
  $('loadBrand').hidden = sky.hidden = !j;
  $('status').textContent = j?.name || 'Sanctuary Loop';
  if (!j) {
    for (const id of ['trailName', 'dedication', 'itinerary', 'tip']) $(id).textContent = '';
    return;
  }
  const i = j.index,
    card = cards[i];
  $('trailName').textContent = card[0];
  $('dedication').textContent = card[1];
  $('itinerary').textContent =
    v.name +
    '   ·   ' +
    (j.length / 1000).toFixed(2) +
    ' km   ·   ' +
    Math.ceil(j.length / 32) +
    ' marigolds';
  const tip = () => {
    $('tip').textContent = tips[(sequence++ + i) % tips.length];
  };
  tip();
  paint(sky.querySelector('canvas'), i, card);
  $('flight').innerHTML = Array.from(
    { length: 39 },
    (_, k) =>
      '<i style="left:' +
      ((k * 53) % 97) +
      '%;top:' +
      (k % 3 ? 39 : 32 + ((k * 17) % 16)) +
      '%;animation-delay:-' +
      k * 0.87 +
      's">' +
      (k % 3 ? '❧' : '') +
      '</i>'
  ).join('');
  const timer = setInterval(tip, 4800);
  return () => {
    clearInterval(timer);
    setTimeout(() => {
      if (!document.body.classList.contains('loading')) {
        $('flight').replaceChildren();
        sky.hidden = true;
      }
    }, 800);
  };
}
function paint(canvas, i, [, , high, low, ink]) {
  const c = canvas.getContext('2d');
  let state = i + 99;
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(x, y, r, color, ry = r) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  function polygon(points, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.closePath();
    c.fill();
  }
  const grad = c.createLinearGradient(0, 0, 0, 900);
  grad.addColorStop(0, high);
  grad.addColorStop(0.59, low);
  grad.addColorStop(1, ink);
  rect(0, 0, 1600, 900, grad);
  const gold = '#ffcb69',
    light = '#ffecbe',
    sun = [1040, 555, 1060, 489, 969, 605][i];
  const halo = c.createRadialGradient(sun, 430, 40, sun, 430, 396);
  halo.addColorStop(0, light);
  halo.addColorStop(1, '#ffbf6800');
  rect(0, 0, 1600, 820, halo);
  dot(sun, 430, 72, '#fff7d9');
  for (let n = 0; n < 210; n++) {
    let x = rnd() * 1600,
      y = rnd() * 465;
    dot(x, y, rnd() * 136, '#ffdbb515', rnd() * 4);
    dot(x, y, rnd() * 1.6, '#fff4cc90');
  }
  const hill = i === 2 || i === 5;
  for (let k = 0; k < 4; k++) {
    let pts = [[0, 640]],
      y = 0;
    for (let x = -10; x < 1640; x += 7) {
      let wave =
        Math.sin(x * 0.009 + k * 2) * 0.5 +
        Math.sin(x * 0.023 + k * 4) * 0.24 +
        Math.sin(x * 0.057) * 0.08;
      let prev = y;
      y = hill
        ? 354 + k * 69 + wave * (i === 2 ? 162 : 85) + rnd() * 13
        : 492 + k * 24 + wave * 38 + rnd() * 8;
      pts.push([x, y]);
      if (i === 2 && y < 420 && x > 0)
        polygon(
          [
            [x - 7, prev],
            [x, y],
            [x - 15, 446 + rnd() * 42],
          ],
          prev > y ? '#fff6e5cc' : '#adc8d0'
        );
    }
    c.globalAlpha = 0.15 + k * 0.14;
    polygon([...pts, [1620, 640]], ink);
    c.globalAlpha = 1;
  }
  function flag(x, y, h) {
    rect(x - 1, y, 2, h, ink);
    polygon(
      [
        [x, y],
        [x - 27, y + 9],
        [x - 46, y + 5],
        [x - 28, y + 18],
        [x, y + 15],
      ],
      '#d84c1c'
    );
  }
  function temple(x, y, s, type, bright = false) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const shade = bright ? '#ad5823' : ink;
    for (let k = 0; k < 5; k++) rect(-89 + k * 6, -9 * k, 178 - k * 12, 8, shade);
    rect(-63, -135, 126, 100, shade);
    for (let a = -48; a <= 48; a += 24) {
      rect(a - 8, -102, 16, 62, bright ? '#582e2a' : low);
      dot(a, -102, 8, gold, 13);
      rect(a - 12, -130, 2, 96, '#ffce7775');
      rect(a - 7, -100, 13, 59, ink);
    }
    for (let k = 0; k < 3; k++) rect(-76 + k * 3, -141 + k * 9, 152 - k * 6, 5, bright ? light : gold);
    let h = 0;
    if (type === 3) {
      dot(0, -187, 57, gold, 48);
      polygon(
        [
          [-54, -204],
          [0, -257],
          [54, -204],
        ],
        gold
      );
      for (let a = -4; a <= 4; a++) dot(a * 10, -187, 4, light, 32 - Math.abs(a) * 4);
      h = 254;
    } else if (type === 2) {
      polygon(
        [
          [-60, -136],
          [-41, -258],
          [41, -258],
          [60, -136],
        ],
        ink
      );
      polygon(
        [
          [-61, -136],
          [-42, -258],
          [-15, -258],
          [-21, -136],
        ],
        '#f0ac5977'
      );
      polygon(
        [
          [-65, -255],
          [0, -285],
          [65, -255],
        ],
        ink
      );
      h = 284;
    } else {
      const south = type >= 4;
      for (let n = 0; n < 17; n++) {
        let w = south ? 72 - n * 2.9 : 58 * Math.sqrt(1 - (n / 17) ** (type === 1 ? 3 : 1.25));
        let top = -148 - 8 * n;
        rect(-w, top, 2 * w, 10, shade);
        rect(-w - 2, top, 2 * w + 4, 1.8, '#ffcd8880');
        for (let a = -4; a <= 4; a++) {
          dot((a * w) / 5, top, 2.4, a < 0 ? '#fff2b279' : gold, 4);
        }
      }
      h = 286;
      if (south) for (let a = -3; a <= 3; a++) dot(a * 9, -289, 3, gold, 7);
      else dot(0, -284, 27, light, 10);
    }
    dot(0, -h - 8, 7, gold, 11);
    if (type !== 3) flag(0, -h - 43, 43);
    c.restore();
  }
  function palm(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    polygon(
      [
        [-9, 4],
        [12, 4],
        [24, -177],
        [16, -269],
        [6, -269],
        [8, -159],
      ],
      ink
    );
    for (let a = -6; a <= 6; a++) {
      c.save();
      c.translate(10, -257);
      c.rotate(a * 0.4);
      let length = 105 + rnd() * 76;
      for (let t = 0; t < length; t += 3) {
        const z = t / length,
          w = Math.sin(z * 3.14) * 24 + 3;
        polygon(
          [
            [-t * 0.41, -t],
            [-t * 0.41 + 2, -t - 7],
            [-t * 0.41 + w, -t + 14],
          ],
          ink
        );
        polygon(
          [
            [-t * 0.41, -t],
            [-t * 0.41 + 2, -t - 7],
            [-t * 0.41 - w, -t + 19],
          ],
          ink
        );
      }
      c.restore();
    }
    c.restore();
  }
  for (let n = 0; n < 100; n++) {
    const x = rnd() * 1600,
      y = 540 - rnd() * 47;
    if (hill) {
      polygon(
        [
          [x - 20, 596],
          [x, y - 54],
          [x + 20, 596],
        ],
        ink
      );
      continue;
    }
    rect(x, y, 65, 590 - y, ink);
    for (let j = 0; j < 4; j++) rect(x + j * 12 + 6, y + 10, 4, 7, gold);
  }
  if (!i) {
    for (const [x, s] of [
      [166, 1.5],
      [348, 1.2],
      [526, 0.8],
      [685, 1],
      [805, 0.77],
      [1190, 0.54],
    ])
      temple(x, 565, s, 0);
    for (let n = 0; n < 11; n++) rect(0, 554 + n * 6, 836 + n * 29, 5, ink);
  } else if (i === 1) {
    temple(913, 545, 0.98, 1);
    temple(1038, 552, 0.63, 1);
    for (const [x, s] of [
      [695, 0.68],
      [806, 0.88],
      [567, 0.55],
    ]) {
      rect(x - 72 * s, 525, 144 * s, 34, ink);
      for (let k = -4; k < 4; k++)
        polygon(
          [
            [x, 556 - 240 * s],
            [x + 18 * s * k, 531],
            [x + 18 * s * (k + 1), 531],
          ],
          k % 2 ? '#ad2d18' : gold
        );
      flag(x, 516 - 240 * s, 46);
      for (let a of [-43, 43]) {
        dot(x + a * s, 562, 22 * s, ink);
        dot(x + a * s, 562, 10 * s, gold);
      }
    }
    palm(306, 596, 1.22);
    palm(1290, 591, 1.45);
  } else if (i === 2) {
    temple(754, 562, 0.95, 2);
    rect(743, 455, 178, 102, ink);
    polygon(
      [
        [723, 456],
        [832, 377],
        [946, 456],
      ],
      ink
    );
    polygon(
      [
        [745, 450],
        [832, 390],
        [920, 450],
      ],
      '#a47757'
    );
    rect(810, 482, 44, 74, gold);
    dot(832, 480, 22, gold);
    rect(816, 485, 32, 72, ink);
    for (let j = 0; j < 72; j++) {
      const x = j * 23,
        y = 260 + 177 * Math.sin(x / 532);
      polygon(
        [
          [x, y],
          [x + 18, y + 1],
          [x + 5, y + 27],
        ],
        ['#ad3724', '#236180', gold, light, '#4b8178'][j % 5]
      );
    }
  } else if (i === 3) {
    for (let a = -1; a <= 1; a++) temple(800 + a * 108, 562, a ? 0.57 : 0.93, 3, true);
    for (let a of [-1, 1]) temple(800 + a * 324, 546, 0.49, 3, true);
  } else if (i === 4) {
    temple(710, 548, 0.94, 4);
    temple(871, 548, 0.53, 4);
    palm(596, 562, 0.8);
    rect(0, 554, 1600, 11, ink);
    for (let x = 0; x < 1600; x += 90) {
      rect(x, 560, 14, 43, ink);
      polygon(
        [
          [x, 554],
          [x + 45, 515],
          [x + 90, 554],
          [x + 80, 554],
          [x + 45, 522],
          [x + 10, 554],
        ],
        ink
      );
    }
  } else {
    temple(805, 553, 0.99, 5);
    temple(964, 553, 0.55, 5);
    palm(481, 568, 1.24);
    palm(1209, 570, 1.13);
  }
  for (let n = 0; n < 450; n++) dot(rnd() * 1600, 560 + rnd() * 18, rnd() * 2, light);
  const line = hill ? 568 : 592;
  if (hill) {
    rect(0, line, 1600, 904 - line, ink);
    for (let j = 0; j < 41; j++) {
      let w = 76 + j * j * 0.38;
      rect(801 - w, line + j * 8, w * 2, 2, '#ffbd6477');
      for (const s of [-1, 1]) dot(801 + w * s, line + j * 8, 3, gold, 6);
    }
  } else {
    for (let y = line; y < 900; y += 2) {
      let shift = rnd() * 18 * Math.sin(y * 3);
      c.drawImage(canvas, 0, line - (y - line) - 3, 1600, 2, shift, y, 1600, 2);
    }
    rect(0, line, 1600, 320, high + '77');
    for (let n = 0; n < 1550; n++) {
      let x = rnd() * 1600,
        y = line + rnd() * 300;
      rect(x, y, rnd() * 42, 1 + rnd() * 2, Math.abs(x - sun) < rnd() * 142 ? '#ffdd87bb' : '#ffdd8744');
    }
    if (i !== 3)
      for (let x of [402, 1096, 1389])
        polygon(
          [
            [x - 81, 615],
            [x, 626],
            [x + 79, 617],
            [x + 54, 641],
            [x - 60, 641],
          ],
          ink
        );
  }
  for (let n = 0; n < 44000; n++)
    rect(rnd() * 1600, rnd() * 900, 1, 1, n % 2 ? '#fff6da36' : '#130f2438');
}
