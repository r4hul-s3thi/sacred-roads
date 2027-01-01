import assert from 'node:assert/strict';
import { journeyLog, journeys } from '../src/trails.js';

// Continue uses the last discovered stop on the selected trail, even on a return leg.
const [first, second] = journeys;
let saved;
const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
const original = journeyLog(storage);
original.enter(first);
original.discover(first, 4);
original.enter(second);
original.discover(second, 3);
original.enter(first);
original.discover(first, 1);
original.discover(first, 4); // Revisiting a known stop is not a new discovery.
const before = [...original.stops];
const edited = JSON.parse(saved);
edited.stops.push('obsolete/99', null, first.id + '/-1', before[0]);
saved = JSON.stringify(edited);
const restored = journeyLog(storage);
assert.deepEqual([...restored.stops], before);
assert.equal(restored.selected.id, first.id);
assert.equal([...restored.stops].reverse().find(k => k.startsWith(first.id + '/')), first.id + '/1');
assert.equal(journeyLog({getItem: () => '{"stops":true}'}).stops.size, 0);
console.log('PASS Continue restores discovery order and filters invalid stops');

import { resumePoint } from '../src/trails.js';
assert.equal(resumePoint(restored).index, 1);
assert.equal(resumePoint(restored,second).index,3);
assert.equal(resumePoint(restored,journeys[2]).distance,0);
for (const j of journeys) {
  const tracker=journeyLog({getItem:()=>null,setItem(){}});
  tracker.enter(j);
  tracker.discover(j, j.stations.length-1);
  tracker.discover(j, 2);
  tracker.discover(j, j.stations.length-1);
  const [distance,name]=j.stations[2];
  assert.deepEqual(resumePoint(tracker,j),{distance,name,index:2});
}
console.log('PASS per-trail journal resume points across all six trails');
