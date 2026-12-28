import assert from 'node:assert/strict';
import { skyState, timeText, startHour } from '../src/daylight.js';
import { journeys, journeyLog } from '../src/trails.js';
assert.equal(timeText(0), '12:00 AM');
assert.equal(timeText(24), '12:00 AM');
assert.equal(timeText(12.5), '12:30 PM');
assert.equal(timeText(17.25), '5:15 PM');
assert.equal(skyState(12).day, 1);
assert.equal(skyState(0).night, 1);
for (let i = 0; i < 1440; i++) {
  const { day, night } = skyState(i / 60);
  assert(day >= 0 && night >= 0 && day + night <= 1);
}
let store = JSON.stringify({
  selected: 'puri',
  completed: ['puri'],
  visited: ['puri'],
  records: { 'puri/road': 402.5 },
});
const storage = { getItem: () => store, setItem: (_, v) => (store = v) };
const log = journeyLog(storage);
assert.equal(log.stops.size, 0);
for (const j of journeys) {
  assert(startHour(j.index) >= 0 && startHour(j.index) < 24);
  j.stations.forEach((_, i) => {
    log.discover(j, i);
    log.discover(j, i);
  });
  log.discover(j, 100);
}
const restored = journeyLog(storage);
assert.equal(restored.stops.size, 45);
assert.equal(restored.best(journeys[1], { id: 'road' }), 402.5);
assert.equal(restored.completed.size, 1);
assert.equal(restored.selected.id, 'puri');
console.log('PASS clock boundaries, 1440 daylight samples, legacy saves and 45 unique journal stamps');
