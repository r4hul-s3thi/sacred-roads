// Speeds are tuned for the shared scenic trail. Prices use in-game coins.
export const paints = {
  'Racing red': '#cb1426',
  'Malabar teal': '#087565',
  'Pearl ivory': '#ffe7be',
  Indigo: '#1956bd',
  Graphite: '#303138',
  Saffron: '#f28a0d',
  Forest: '#639038',
  Sky: '#2ca4d8',
};
// key, display name, model, class, price, km/h, acceleration, handling, brakes,
// comfort, weight, engine base frequency, seat offset, pitch, wheelbase half, paint
export const fleet = [
  ['road', 'Classic Roadster', 'Savera 28', 'Bicycle', 0, 30, 39, 68, 54, 72, 18, 0, 0, 0, 0.564, 1],
  [
    'mtb',
    'Mountain Cycle',
    'Shikhar 29',
    'Bicycle',
    160,
    34,
    52,
    87,
    81,
    83,
    14,
    0,
    -0.024,
    -0.16,
    0.585,
    6,
  ],
  ['bmx', 'BMX', 'Gully 20', 'Bicycle', 120, 26, 63, 98, 63, 38, 11, 0, -0.118, -0.21, 0.46, 7],
  [
    'assist',
    'Electric Cycle',
    'Urja E1',
    'E-bike',
    320,
    39,
    66,
    73,
    77,
    79,
    23,
    0,
    -0.042,
    -0.06,
    0.593,
    2,
  ],
  [
    'vintage',
    'Vintage Scooter',
    'Leela 125',
    'Scooter',
    420,
    53,
    53,
    79,
    58,
    81,
    106,
    65,
    -0.127,
    0.08,
    0.621,
    2,
  ],
  [
    'retro',
    'Retro Classic Motorbike',
    'Raahi 350',
    'Motorbike',
    700,
    71,
    68,
    61,
    74,
    86,
    189,
    38,
    -0.102,
    -0.06,
    0.695,
    4,
  ],
  [
    'commuter',
    'Commuter Motorbike',
    'Nagar 150',
    'Motorbike',
    540,
    66,
    71,
    80,
    69,
    75,
    131,
    77,
    -0.089,
    -0.129,
    0.659,
    0,
  ],
  [
    'cruiser',
    'Cruiser Motorbike',
    'Sultan 500',
    'Motorbike',
    880,
    77,
    76,
    51,
    73,
    96,
    219,
    31,
    -0.166,
    0.123,
    0.812,
    1,
  ],
  [
    'sport',
    'Sports Bike',
    'Kavach 400',
    'Supersport',
    1200,
    96,
    98,
    91,
    97,
    53,
    173,
    106,
    -0.093,
    -0.47,
    0.711,
    0,
  ],
  [
    'ev',
    'Electric Scooter',
    'Tara S',
    'Electric',
    500,
    59,
    81,
    85,
    80,
    89,
    95,
    0,
    -0.108,
    0.065,
    0.609,
    3,
  ],
  [
    'auto',
    'Auto Rickshaw',
    'Rang 3W',
    'Three-wheeler',
    950,
    46,
    43,
    45,
    57,
    70,
    353,
    52,
    -0.117,
    0.024,
    0.81,
    1,
  ],
  [
    'cyclecab',
    'Cycle Rickshaw',
    'Mehfil',
    'Pedicab',
    280,
    21,
    27,
    41,
    49,
    64,
    79,
    0,
    -0.027,
    0.018,
    0.69,
    0,
  ],
].map(
  (
    [
      id,
      name,
      model,
      type,
      cost,
      top,
      accel,
      handling,
      brakes,
      comfort,
      kg,
      hz,
      drop,
      pitch,
      axle,
      paint,
    ],
    i
  ) => ({
    id,
    name,
    model,
    type,
    cost,
    top,
    accel,
    handling,
    brakes,
    comfort,
    kg,
    hz,
    drop,
    pitch,
    axle,
    paint,
    pedal: i <= 3 || i === 11,
    three: i >= 10,
    scooter: i === 4 || i === 9,
    electric: i === 3 || i === 9,
    grip: [0.33, 1.13, -0.32],
    foot:
      i === 7
        ? [0.191, 0.227, -0.306]
        : i === 4 || i >= 9
          ? [0.148, 0.207, -0.186]
          : [0.209, 0.309, i === 8 ? 0.194 : 0.045],
  })
);
for (const v of fleet) {
  if (v.pedal) v.grip = [0.285, 1.09 + v.drop + v.pitch * 0.33, -0.344];
  if (v.id === 'sport') v.grip = [0.304, 0.931, -0.402];
  if (v.id === 'cruiser') v.grip = [0.355, 1.13, -0.198];
  if (v.id === 'auto') v.grip = [0.301, 1.048, -0.34];
}
export const lookup = (id) => fleet.find((v) => v.id === id);
export const colorFor = (v, index) => Object.values(paints)[index] || Object.values(paints)[v.paint];
const key = 'yatra.fleet.v1';
export function garageSave(storage) {
  let raw = {};
  try {
    raw = JSON.parse(storage.getItem(key)) || {};
  } catch {}
  const positive = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
  const owned = new Set([
    'road',
    ...fleet.filter((v) => Array.isArray(raw.owned) && raw.owned.includes(v.id)).map((v) => v.id),
  ]);
  const data = {
    coins: raw.coins == null ? 350 : Math.floor(positive(raw.coins)),
    selected: owned.has(raw.selected) ? raw.selected : 'road',
    colors: {},
    distance: positive(raw.distance),
    flowers: positive(raw.flowers),
    legs: positive(raw.legs),
  };
  for (const v of fleet)
    data.colors[v.id] =
      Number.isInteger(raw.colors?.[v.id]) && Object.keys(paints)[raw.colors[v.id]]
        ? Number(raw.colors[v.id])
        : v.paint;
  function save() {
    try {
      storage.setItem(key, JSON.stringify({ ...data, owned: [...owned] }));
      return true;
    } catch {
      return false;
    }
  }
  function buy(id) {
    const v = lookup(id);
    if (!v || owned.has(id) || data.coins < v.cost) return false;
    data.coins -= v.cost;
    owned.add(id);
    save();
    return true;
  }
  function reward(metres, flowers, complete) {
    const old = Math.floor(data.distance / 10);
    data.distance += metres;
    data.flowers += flowers;
    if (complete) data.legs++;
    const earned = Math.floor(data.distance / 10) - old + flowers * 5 + (complete ? 200 : 0);
    data.coins += earned;
    if (earned) save();
    return earned;
  }
  return { data, owned, buy, save, reward };
}
