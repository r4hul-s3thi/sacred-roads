import assert from 'node:assert/strict';
import { riverPath, turnAround, lane } from '../src/river-route.js';
import { advance, initialRide } from '../src/ride.js';

const route = riverPath(),
  L = route.length;
assert.equal(L, 2560);
assert.equal(route.districts.length, 10);
let grade = 0,
  curve = 0;
for (let d = 0; d < L; d += 0.5) {
  const f = route.frame(d),
    reverse = route.frame(d, -1);
  const next = route.frame(d + 0.5);
  assert.ok(Math.abs(f.p.distanceTo(next.p) - 0.5) < 1e-5);
  assert.ok(Math.abs(f.f.dot(f.right)) < 1e-6);
  assert.ok(f.f.clone().add(reverse.f).length() < 1e-6);
  assert.ok(f.offset(1, 0).distanceTo(reverse.offset(-1, 0)) < 1e-6);
  assert.ok(lane(d) >= 0 && lane(d) <= 1 && f.p.y > 1);
  grade = Math.max(grade, Math.abs(f.slope));
  curve = Math.max(curve, 2 * Math.abs(f.yaw - next.yaw));
}
assert.ok(grade < 0.125 && curve < 0.039);
console.log('Peak grade', Math.tan(grade).toFixed(3), 'curvature', curve.toFixed(3));
const input = { axis: 0, brake: false, gas: false };
for (const hz of [30, 60, 120]) {
  const s = initialRide();
  turnAround(s);
  assert.equal(s.dir, 1);
  s.cruise = true;
  const n = Math.ceil(1 / hz / 0.0167);
  let elapsed = 0;
  for (const dir of [1, -1]) {
    const seen = new Set();
    for (let i = 0; i < hz * 600 && !s.arrived; i++) {
      const old = s.d;
      for (let step = 0; step < n; step++) advance(s, route, input, 1 / (hz * n));
      assert.ok(s.d >= 0 && s.d <= L && (s.d - old) * dir >= 0);
      assert.ok(Math.abs(s.offset) < 0.01 && Number.isFinite(s.lean));
      seen.add(route.station(s.d));
      elapsed += 1 / hz;
    }
    assert.ok(s.arrived && !s.cruise && !s.cinema);
    assert.equal(s.speed, 0);
    assert.equal(s.d, dir === 1 ? L : 0);
    assert.deepEqual(
      [...seen],
      route.districts
        .map((d) => d[1])
        .sort(
          (a, b) =>
            dir *
            (route.districts.findIndex((v) => v[1] === a) - route.districts.findIndex((v) => v[1] === b))
        )
    );
    const stop = s.metres;
    for (let i = 0; i < 60; i++) advance(s, route, { ...input, gas: true }, 1 / hz);
    assert.equal(s.metres, stop);
    turnAround(s);
    assert.ok(s.cruise && s.dir === -dir && !s.arrived);
  }
  assert.ok(Math.abs(s.metres - 2 * L) < 1e-5);
  console.log(hz + ' Hz', s.metres.toFixed(2) + ' m', elapsed.toFixed(2) + ' s', 'PASS');
}
