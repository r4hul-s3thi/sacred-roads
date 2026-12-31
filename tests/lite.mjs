import assert from 'node:assert/strict';
import { journeys } from '../src/trails.js';
import { startRide, steer, advanceLite } from '../src/lite-ride.js';
for (const route of journeys) {
  for (const hz of [30, 60, 120]) {
    const run = startRide(route.length, route.index);
    steer(run, -1); steer(run, -1);
    assert.equal(run.target, -1);
    for (let i = 0; i < 140*hz && !run.done; i++) {
      const item = run.flowers[run.next];
      if (item) steer(run, item.lane - run.target);
      advanceLite(run, 1/hz);
    }
    assert.equal(run.d, route.length);
    assert.equal(run.score, run.flowers.length);
    assert.ok(run.done);
    const score = run.score;
    advanceLite(run, 0.1);
    assert.equal(run.score, score);
  }
  const stay = startRide(route.length, route.index);
  while (!stay.done) advanceLite(stay, .05);
  assert.equal(stay.score, stay.flowers.filter(f=>f.lane === 0).length);
}
console.log('PASS lightweight ride, all six routes, steering bounds, scoring and finish at 30/60/120 Hz');
