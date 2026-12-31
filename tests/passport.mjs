import assert from 'node:assert/strict';
import { journeys, journeyLog } from '../src/trails.js';
import { garageSave, fleet } from '../src/fleet.js';
import { capture, parseSave, restore } from '../src/passport.js';
function memory(){
  const m = new Map();
  return {getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k)};
}
const one=memory(), two=memory(), log=journeyLog(one), wallet=garageSave(one);
const trip=journeys[1];
log.enter(trip); log.discover(trip,3); log.discover(trip,1); log.finish(trip, fleet[0], 314.45);
wallet.reward(217.5,4,true);
const data=capture(log,wallet);
restore(two,parseSave(JSON.stringify(data)));
assert.deepEqual(capture(journeyLog(two), garageSave(two)),data);
const old=two.getItem('yatra.fleet.v1');
for (const bad of ['', '{}', 'x'.repeat(131073)]) assert.throws(()=>parseSave(bad));
const invalid=structuredClone(data);
invalid.trails.stops.push('bogus/33');
assert.throws(()=>restore(two,invalid));
assert.equal(two.getItem('yatra.fleet.v1'),old);
two.setItem('yatra.fleet.v1','old');
assert.throws(()=>restore({...two, setItem(k,v){ if(k.includes('trails')) throw Error('full'); two.setItem(k,v); }},data));
assert.equal(two.getItem('yatra.fleet.v1'),'old');
console.log('PASS save round trip, discovery order, records, invalid file and write rollback');
