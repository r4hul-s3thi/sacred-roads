import assert from 'node:assert/strict';
import { journeys, journeyLog, findTrip, pathFor, stopwatch, clockText } from '../src/trails.js';
import { initialRide, advance } from '../src/ride.js';
import { fleet } from '../src/fleet.js';
import { turnAround } from '../src/river-route.js';
const input = { axis: 0, brake: false, gas: false };
let data;
const store = {
  getItem: () => data,
  setItem: (key, v) => {
    data = v;
  },
};
const log = journeyLog(store);
assert.equal(journeys.length, 6);
let total = 0;
for (const j of journeys) {
  const p = pathFor(j);
  assert.equal(findTrip(j.id), j);
  assert.equal(p.length, j.length);
  assert.ok(p.open);
  for (const [d, n] of p.districts) {
    assert.equal(p.station(d), n);
    assert.ok(d < p.length);
    total++;
  }
  let grade = 0;
  for (let d = 0; d < p.length; d += 1) {
    const f = p.frame(d);
    grade = Math.max(grade, Math.abs(f.slope));
    assert.ok(Math.abs(f.f.dot(f.right)) < 1e-8);
    assert.ok(Math.abs(p.at(d + 1).distanceTo(f.p) - 1) < 1e-6);
    assert.ok(f.offset(2).distanceTo(p.frame(d, -1).offset(-2)) < 1e-7);
  }
  assert.ok(grade < 0.13);
  log.enter(j);
  for (const v of fleet) {
    const s = { ...initialRide(), vehicle: v, cruise: true };
    for (let sign of [1, -1]) {
      assert.equal(s.dir, sign);
      for (let t = 0; t < 36000 && !s.arrived; t++) advance(s, p, input, 1 / 30);
      assert.ok(s.arrived && s.speed === 0 && Number.isFinite(s.lean), v.id + ' ' + j.name);
      assert.equal(s.d, sign === 1 ? p.length : 0);
      if (sign === 1) turnAround(s);
    }
    assert.ok(Math.abs(s.metres - 2 * p.length) < 0.000001);
    const timer = stopwatch();
    timer.run(200);
    timer.run(300);
    timer.pause(1100);
    assert.equal(timer.read(10000), 0.9);
    timer.run(12000);
    const time = timer.pause(13100);
    assert.equal(time, 2);
    assert.equal(log.finish(j, v, 0), false);
    assert.equal(log.finish(j, v, 55.1), true);
    assert.equal(log.finish(j, v, 77), false);
    assert.equal(log.finish(j, v, time), true);
    assert.equal(journeyLog(store).best(j, v), time);
  }
  console.log(j.name, p.length, 'm • 12 vehicles round trip • peak slope', grade.toFixed(3));
}
assert.equal(clockText(124.375), '02:04.37');
assert.equal(total, 45);
assert.equal(journeyLog(store).selected.id, 'tirupati');
assert.equal(journeyLog(store).completed.size, 6);
assert.equal(journeyLog().selected.id, 'varanasi');
console.log('PASS 45 stops, 144 route legs, pause, timing and separate record persistence');
