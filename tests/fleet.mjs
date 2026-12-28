import assert from 'node:assert/strict';
import { garageSave, fleet, paints, colorFor } from '../src/fleet.js';
import { advance, initialRide } from '../src/ride.js';
import { riverPath, turnAround } from '../src/river-route.js';
let record;
const store = {
  getItem: () => record,
  setItem: (k, value) => {
    assert.equal(k, 'yatra.fleet.v1');
    record = value;
  },
};
const garage = garageSave(store);
assert.equal(garage.owned.size, 1);
assert.equal(garage.data.coins, 350);
assert.equal(garage.buy('sport'), false);
assert.equal(garage.buy('mtb'), true);
assert.equal(garage.buy('mtb'), false);
assert.equal(garage.buy('missing'), false);
assert.equal(garage.data.coins, 190);
garage.data.selected = 'mtb';
garage.data.colors.mtb = 3;
assert.equal(garage.reward(9.5, 0, false), 0);
assert.equal(garage.reward(0.5, 1, false), 6);
assert.equal(garage.reward(0, 0, true), 200);
const loaded = garageSave(store);
assert.deepEqual(loaded.data, garage.data);
assert.equal(loaded.owned.has('mtb'), true);
assert.equal(loaded.data.coins, 396);
assert.equal(garageSave().save(), false);
record = '{';
assert.equal(garageSave(store).data.selected, 'road');
record = JSON.stringify({
  owned: ['nonexistent'],
  coins: -1,
  selected: 'sport',
  colors: { sport: 'length' },
});
const bad = garageSave(store);
assert.equal(bad.owned.size, 1);
assert.equal(bad.data.coins, 0);
assert.equal(bad.data.selected, 'road');
assert.equal(bad.data.colors.sport, 0);
assert.equal(fleet.length, 12);
assert.equal(new Set(fleet.map((v) => v.id)).size, 12);
const route = riverPath();
loaded.reward(100000, 0, false);
const speeds = new Set();
for (const v of fleet) {
  if (!loaded.owned.has(v.id)) assert.ok(loaded.buy(v.id));
  assert.ok(Object.values(paints).includes(colorFor(v)));
  const s = { ...initialRide(), vehicle: v },
    gas = { gas: true, axis: 1, brake: false };
  for (let i = 0; i < 180; i++) advance(s, route, gas, 1 / 60);
  speeds.add(s.speed.toFixed(3));
  assert.ok(s.speed > 1 && s.speed <= v.top / 3.6 + 0.2);
  assert.ok(s.offset > 1 && s.offset <= (v.three ? 1.46 : 1.83));
  for (let i = 0; i < 300; i++) advance(s, route, { gas: false, axis: 0, brake: true }, 1 / 60);
  assert.equal(s.speed, 0);
  for (const dir of [1, -1]) {
    assert.equal(s.dir, dir);
    s.cruise = true;
    for (let i = 0; i < 25000 && !s.arrived; i++)
      advance(s, route, { gas: false, axis: 0, brake: false }, 1 / 30);
    assert.ok(s.arrived && Number.isFinite(s.phase) && Number.isFinite(s.lean), v.id);
    assert.equal(s.speed, 0);
    assert.equal(s.d, dir === 1 ? route.length : 0);
    if (dir === 1) turnAround(s);
  }
}
assert.equal(speeds.size, 12);
assert.equal(garageSave(store).owned.size, 12);
console.log(
  '12 distinct drives, braking, 24 directed trail legs, rewards, purchase and storage checks passed.'
);
