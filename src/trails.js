import { districts, riverPath } from './river-route.js';
import { MathUtils } from '../vendor/three.module.min.js';

// Scenic distances and stations, deliberately independent of real navigation data.
export const journeys = [
  [
    'varanasi',
    'Varanasi',
    'Ghats Trail',
    'First light',
    'Ganga',
    2560,
    districts.map((d) => d[1]),
    '#f4b170',
    '#913c24',
    '#442324',
  ],
  [
    'puri',
    'Puri',
    'Rath Yatra Coast',
    'Golden hour',
    'Bay of Bengal',
    2880,
    [
      'Golden Beach',
      'Swargadwar',
      'Fishermen’s Cove',
      'Chakra Square',
      'Gundicha Gate',
      'Grand Road',
      'Jagannath Temple',
    ],
    '#ffc36a',
    '#d36028',
    '#562036',
  ],
  [
    'kedarnath',
    'Kedarnath',
    'Himalayan Trail',
    'Alpine morning',
    'Mandakini',
    3200,
    [
      'Gaurikund',
      'Pine Bend',
      'Rambara Falls',
      'Stone Arch',
      'High Meadow',
      'Garur Chatti',
      'Kedarnath Temple',
    ],
    '#bbdbef',
    '#5c8299',
    '#162f3e',
  ],
  [
    'amritsar',
    'Amritsar',
    'Golden Sarovar',
    'Blue hour',
    'Sarovar',
    2240,
    [
      'Heritage Walk',
      'Clock Tower',
      'Marble Arcade',
      'Dukh Bhanjani Beri',
      'Lamp Terrace',
      'Darshani Deori',
      'Harmandir Sahib',
    ],
    '#ffaf68',
    '#6d4d80',
    '#181930',
  ],
  [
    'rameswaram',
    'Rameswaram',
    'Pamban Trail',
    'Coral sunset',
    'Palk Strait',
    3520,
    [
      'Mandapam',
      'Fishing Harbour',
      'Pamban Bridge',
      'Navigation Channel',
      'Pamban Island',
      'Lighthouse Point',
      'Rameswaram',
    ],
    '#fc9677',
    '#237d89',
    '#10344c',
  ],
  [
    'tirupati',
    'Tirupati',
    'Seven Hills',
    'Cloud sunrise',
    'Seshachalam',
    3360,
    [
      'Alipiri',
      'Deer Forest',
      'Garuda View',
      'Kapila Falls',
      'Cloud Pass',
      'Tirumala Ridge',
      'Temple Outlook',
    ],
    '#ffcb77',
    '#779662',
    '#193931',
  ],
].map(([id, name, sub, light, water, length, stops, sky, mid, dark], index) => ({
  id,
  name,
  sub,
  light,
  water,
  length,
  sky,
  mid,
  dark,
  index,
  title: index ? name + ' · ' + sub : 'Varanasi Ghats',
  stations: index
    ? stops.map((n, i) => [
        i === stops.length - 1 ? length - 80 : Math.round((length * i) / (stops.length - 1) / 40) * 40,
        n,
      ])
    : districts,
}));
export const findTrip = (id) => journeys.find((j) => j.id === id);
const { sin, cos } = Math;
export function pathFor(trip) {
  if (!trip.index) return Object.assign(riverPath(), { trip });
  const { index: i, length, stations } = trip;
  const hill = i === 2 || i === 5;
  const sector = (d) =>
    Math.max(
      0,
      stations.findLastIndex((s) => s[0] <= d)
    );
  const bend = (d) => {
    const a = i === 4 ? 0.12 : i === 3 ? 0.068 : hill ? 0.47 : 0.23;
    const normal = a * (0.72 * sin(d * 0.024) + 0.37 * sin(d * 0.052 + i) + 0.18 * cos(d * 0.084));
    const intro = [0, -0.337, 0.06, -0.135, 0.029, 0.155][i] * MathUtils.smoothstep(d, 6, 44);
    return MathUtils.lerp(intro, normal, MathUtils.smoothstep(d, 61, 116));
  };
  function height(d) {
    if (hill) return 5 + d * (i === 5 ? 0.034 : 0.038) + 1.11 * sin(d * 0.029) + 0.31 * sin(d * 0.062);
    if (i === 4) return 4.6 + 2.75 * sin(d * 0.006) ** 2 + 0.44 * sin(d * 0.024);
    if (i === 3) return 0.96 + 0.09 * sin(d * 0.032);
    return 1.84 + 0.36 * sin(d * 0.021) + 0.19 * sin(d * 0.044);
  }
  const p = riverPath({ length, bend, height });
  return Object.assign(p, {
    trip,
    sector,
    districts: stations,
    station: (d) => stations[sector(d)][1],
    lowCeiling: () => (hill || i === 1 || i === 4 ? 1 : 0),
  });
}
// Stamps retain discovery order independently of the direction of travel.
export function resumePoint(log, trip = log.selected) {
  let index = 0;
  for (const key of log.stops) {
    if (!key.startsWith(trip.id + '/')) continue;
    const n = Number(key.slice(trip.id.length + 1));
    if (Number.isInteger(n) && trip.stations[n]) index = n;
  }
  const [distance, name] = trip.stations[index];
  return { distance, name, index };
}

export function journeyLog(storage) {
  let raw = {};
  try {
    raw = JSON.parse(storage.getItem('yatra.trails.v1')) || {};
  } catch {}
  let selected = findTrip(raw.selected) || journeys[0];
  const stops = new Set(),
    records = {},
    visited = new Set(),
    completed = new Set();
  const validStops = new Set();
  for (const j of journeys) {
    j.stations.forEach((_, i) => validStops.add(j.id + '/' + i));
    if (Array.isArray(raw.visited) && raw.visited.includes(j.id)) visited.add(j.id);
    if (Array.isArray(raw.completed) && raw.completed.includes(j.id)) completed.add(j.id);
  }
  // Continue relies on Set insertion order. Validate in discovery order,
  // not route order, especially when a player explores a trail in reverse.
  if (Array.isArray(raw.stops)) {
    for (const key of raw.stops) if (validStops.has(key)) stops.add(key);
  }
  for (const [key, v] of Object.entries(raw.records || {}))
    if (Number.isFinite(v) && v > 0) records[key] = v;
  function save() {
    try {
      storage.setItem(
        'yatra.trails.v1',
        JSON.stringify({
          selected: selected.id,
          records,
          stops: [...stops],
          visited: [...visited],
          completed: [...completed],
        })
      );
    } catch {}
  }
  return {
    get selected() {
      return selected;
    },
    visited,
    stops,
    discover(j, i) {
      if (!Number.isInteger(i) || !j.stations[i]) return;
      const k = j.id + '/' + i;
      if (!stops.has(k)) {
        stops.add(k);
        save();
      }
    },
    completed,
    enter(j) {
      selected = j;
      visited.add(j.id);
      save();
    },
    best: (j, v) => records[j.id + '/' + v.id] || 0,
    finish(j, v, time) {
      completed.add(j.id);
      const k = j.id + '/' + v.id;
      const record = time > 0 && (!records[k] || records[k] > time);
      if (record) records[k] = time;
      save();
      return record;
    },
  };
}
export function clockText(seconds) {
  const n = Math.max(0, Math.floor(seconds * 100));
  return (
    String(Math.floor(n / 6000)).padStart(2, '0') +
    ':' +
    String(Math.floor(n / 100) % 60).padStart(2, '0') +
    '.' +
    String(n % 100).padStart(2, '0')
  );
}
// Timed legs use elapsed foreground time, independent of the physics catch-up cap.
export function stopwatch() {
  let running = false,
    base = 0,
    start = 0;
  return {
    get running() {
      return running;
    },
    read(now = performance.now()) {
      return base + (running ? (now - start) / 1000 : 0);
    },
    run(now = performance.now()) {
      if (!running) {
        running = true;
        start = now;
      }
    },
    pause(now = performance.now()) {
      base = this.read(now);
      running = false;
      return base;
    },
  };
}
