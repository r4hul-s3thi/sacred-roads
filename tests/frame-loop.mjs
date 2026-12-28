import assert from 'node:assert/strict';
import { frameLoop } from '../src/frame-loop.js';

// A deterministic browser clock with independently paced timers and frames.
let now = 0,
  id = 0,
  delay = 16,
  focused = true,
  moving = true;
const jobs = new Map(),
  ticks = [];
const schedule = (callback, ms) => {
  const n = ++id;
  jobs.set(n, { at: now + ms, callback });
  return n;
};
const run = (ms) => {
  const end = now + ms;
  while (jobs.size) {
    const [key, job] = [...jobs].sort((a, b) => a[1].at - b[1].at)[0];
    if (job.at > end) break;
    jobs.delete(key);
    now = job.at;
    job.callback();
  }
  now = end;
};
const host = {
  performance: { now: () => now },
  requestAnimationFrame: (fn) => schedule(fn, delay),
  cancelAnimationFrame: (key) => jobs.delete(key),
  setTimeout: schedule,
  clearTimeout: (key) => jobs.delete(key),
};
const page = { hidden: false, hasFocus: () => focused };
const loop = frameLoop(
  (t, timed) => ticks.push({ t, timed }),
  () => moving,
  host,
  page
);
loop.start();
run(500);
assert.equal(ticks.length, 31);
assert.ok(ticks.every((v) => !v.timed));
delay = 1000;
run(2000);
assert.ok(ticks.filter((v) => v.timed).length > 95);
assert.ok(ticks.every((v, i) => i === 0 || v.t - ticks[i - 1].t >= 15));
focused = false;
let marker = ticks.length;
run(1500);
assert.ok(ticks.length <= marker + 2 && ticks.slice(marker).every((v) => !v.timed));
focused = true;
moving = false;
marker = ticks.length;
run(1600);
assert.ok(ticks.slice(marker).every((v) => !v.timed));
moving = true;
delay = 16;
run(1700);
assert.ok(ticks.slice(-30).every((v) => !v.timed));
page.hidden = true;
marker = ticks.length;
loop.stop();
loop.start();
run(2000);
assert.equal(ticks.length, marker);
assert.equal(jobs.size, 0);
page.hidden = false;
loop.start();
run(150);
loop.stop();
assert.equal(jobs.size, 0);
console.log(
  'PASS: display clock, foreground stalls, recovery, blur, pause, visibility changes and cancellation.'
);
