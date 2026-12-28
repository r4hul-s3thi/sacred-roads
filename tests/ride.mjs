import { lakePath, wrap } from '../src/trail.js';
import { advance, initialRide } from '../src/ride.js';
import { pedalPoint } from '../src/vehicles.js';
import assert from 'node:assert/strict';
const route = lakePath(),
  L = route.length;
const run = (state, time, input = {}, hz = 60) => {
  const cmd = { axis: 0, gas: false, brake: false, ...input };
  const sub = Math.ceil(1 / hz / 0.0167);
  for (let i = 0; i < time * hz * sub; i++) {
    advance(state, route, cmd, 1 / (hz * sub));
    assert.ok(Math.abs(state.offset) <= 1.83);
    assert.ok(Math.abs(state.lean) <= 0.336);
    assert.ok(state.speed >= 0 && state.speed <= 10.1);
    assert.ok(Math.abs(state.d - wrap(state.metres, L)) < 1e-6);
  }
  return state;
};
let curvature = 0,
  grade = 0;
for (let i = 0; i < L; i += 0.25) {
  const a = route.frame(i),
    b = route.frame(i + 0.25);
  assert.ok(Math.abs(a.f.dot(a.right)) < 1e-6);
  curvature = Math.max(curvature, a.f.angleTo(b.f) / 0.25);
  grade = Math.max(grade, Math.abs(a.slope));
  assert.ok(a.p.distanceTo(b.p) < 0.253);
}
assert.ok(route.at(0).distanceTo(route.at(L)) < 1e-9);
console.log({ L, curvature, grade });
for (let i = 0; i <= 120; i++) {
  const a = pedalPoint(1, i * 0.1),
    b = pedalPoint(-1, i * 0.1);
  assert.ok(Math.abs(a.y + b.y - 0.632) < 1e-9);
  assert.ok(Math.abs(a.z + b.z - 0.062) < 1e-9);
}
const cases = [30, 60, 120].map((hz) => {
  const p = initialRide();
  run(p, 4, {}, hz);
  assert.equal(p.speed, 0);
  run(p, 5, { gas: true }, hz);
  assert.ok(p.speed > 6 && p.rest < 0.01);
  const boosted = run({ ...p, wind: 3.5 }, 2, { gas: true }, hz);
  const manual = run({ ...p }, 2, { gas: true }, hz);
  assert.ok(boosted.speed > manual.speed);
  run(p, 2, { gas: true, axis: 1 }, hz);
  assert.equal(p.offset, 1.83);
  run(p, 2, { gas: true, axis: -1 }, hz);
  assert.ok(p.offset < -0.5);
  p.cruise = true;
  run(p, 5, {}, hz);
  assert.ok(Math.abs(p.offset) < 0.001);
  p.cruise = false;
  run(p, 4, { brake: true }, hz);
  assert.equal(p.speed, 0);
  assert.ok(p.rest > 0.99);
  const s = run({ ...initialRide(), cruise: true }, 128, {}, hz);
  assert.ok(s.metres > L);
  assert.ok(Math.abs(s.speed - 5.45) < 0.2);
  console.log(
    hz + ' Hz',
    s.metres.toFixed(2) + ' m',
    'cruise',
    (s.speed * 3.6).toFixed(1) + ' km/h',
    'wind gain',
    ((boosted.speed - manual.speed) * 3.6).toFixed(1) + ' km/h'
  );
  return s.metres;
});
assert.ok(Math.max(...cases) - Math.min(...cases) < 2);
const film = run({ ...initialRide(), cinema: true }, 14);
assert.ok(film.filmTime > 13.99 && film.metres > 60);
console.log(
  'PASS: idle, acceleration, tailwind, pedal symmetry, steering, recovery, braking, camera time, grade, cruise, loop seam and frame rates.'
);
