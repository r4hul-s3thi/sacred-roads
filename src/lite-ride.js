// The lightweight ride has its own high scores. It never writes 3D journey data.
export function startRide(length, index = 0) {
  const flowers = [];
  // Identical route and flower positions on each replay.
  for (let d = 65, i = 0; d < length - 15; d += 52, i++) {
    const lane = Math.round(Math.sin(i * 1.21 + index));
    flowers.push({ d, lane, picked: false });
  }
  return { d: 0, length, flowers, target: 0, lane: 0, speed: 0, next: 0, score: 0, done: false };
}
export function steer(ride, dir) {
  if (!ride.done) ride.target = Math.max(-1, Math.min(1, ride.target + Math.sign(dir)));
}
export function advanceLite(ride, dt) {
  if (ride.done || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(0.1, dt);
  ride.speed = Math.min(30, ride.speed + 9 * dt);
  ride.d = Math.min(ride.length, ride.d + ride.speed * dt);
  ride.lane += (ride.target - ride.lane) * (1 - Math.exp(-9 * dt));
  const item = ride.flowers[ride.next];
  if (item && item.d <= ride.d) {
    item.picked = Math.abs(item.lane - ride.lane) < 0.43;
    if (item.picked) ride.score++;
    ride.next++;
  }
  ride.done = ride.d >= ride.length;
}
