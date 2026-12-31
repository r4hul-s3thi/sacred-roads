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
