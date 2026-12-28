import { Color, MathUtils, Vector3, PointLight, SpotLight } from '../vendor/three.module.min.js';

export const startHour = (region = 0) => [6.41, 17.66, 8.25, 18.47, 17.91, 6.68][region];
export function timeText(h) {
  const m = Math.round(h * 60) % 1440;
  return (
    (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (m >= 720 ? ' PM' : ' AM')
  );
}
export function skyState(hour) {
  const sun = Math.cos(((hour - 12) * Math.PI) / 12);
  const night = 1 - MathUtils.smoothstep(sun, -0.41, 0.006);
  const day = MathUtils.smoothstep(sun, 0.07, 0.72);
  return { day, night, sun };
}
export function daylight(scene, sun, hemi, fill, light, kit, region) {
  const base = light.clone(),
    sky = scene.userData.skyCycle,
    noon = new Color(0xfff4df),
    moon = new Color(0x8bafff);
  const ambient = new Color(0xb1d8ff),
    shadow = new Color(0x5470ac);
  const land = new Color(0xd9c6a8),
    darkLand = new Color(0x785272);
  const mist = new Color(0xb3cee2),
    dusk = new Color(0x23335a);
  const colors = [sun.color, hemi.color, hemi.groundColor, fill.color, scene.fog.color];
  const dawn = colors.map((c) => c.clone()),
    day = [noon, ambient, land, noon, mist],
    night = [moon, shadow, darkLand, moon, dusk];
  const lamps = [sun, hemi, fill],
    initial = lamps.map((l) => l.intensity);
  const high = [3.65, 1.55, 0.76],
    low = [0.84, 0.92, 0.56],
    dir = new Vector3();
  const start = startHour(region),
    angle = Math.cos(((start - 12) * Math.PI) / 12);
  const lampsAt = [-3.1, 3.65, 2.6, -3.58, 2.95, 3.12];
  const torches = [0, 1].map(() => new PointLight(0xff9e45, 0, 11.7, 1.67));
  const head = new SpotLight(0xffdf9b, 0, 12, 0.51, 0.8, 1.6);
  scene.add(...torches, head, head.target);
  return (hour, route, d, dirSign, offset, hidden) => {
    const { day: a, night: b, sun: elevation } = skyState(hour);
    const delta = hour - start;
    const dist = Math.abs(Math.sin((delta * Math.PI) / 24));
    const change = MathUtils.smoothstep(dist, 0, 0.28),
      cool = a * change,
      blue = b * (0.67 + 0.33 * change);
    colors.forEach((c, i) => c.copy(dawn[i]).lerp(day[i], cool).lerp(night[i], blue));
    lamps.forEach(
      (l, i) => (l.intensity = MathUtils.lerp(MathUtils.lerp(initial[i], high[i], cool), low[i], blue))
    );
    // Keep the baked ridgeline stationary and move the light source independently.
    const dx = 0.51 * (Math.sin(((hour - 12) * Math.PI) / 12) - Math.sin(((start - 12) * Math.PI) / 12));
    const height = base.y + (elevation - angle) * 0.94;
    light.set(base.x + dx, height, -Math.abs(base.z)).normalize();
    dir.set(base.x + dx, Math.max(0.22, height + 0.24), -0.83).normalize();
    sun.position.copy(sun.target.position).addScaledVector(dir, 21);
    sky.value.set(cool, blue, change);
    // Keep two real pools of light on the closest lamps without a scene-wide light per post.
    // Omit the entire local-light shader path in daylight. Shades appear at twilight.
    const duskMix = MathUtils.smoothstep(b, 0, 0.55);
    head.visible = torches[0].visible = torches[1].visible = duskMix > 0;
    for (let i = 0; i < 2; i++) {
      const stop = Math.floor((d + 10 - i * 10) / 20) * 20 + i * 10;
      torches[i].position.copy(
        route.frame(stop).offset(lampsAt[region], region === 2 || region === 5 ? 1.51 : 3.26)
      );
      torches[i].intensity =
        (region === 2 || region === 5 ? 8 : 39) *
        duskMix *
        (1 - MathUtils.smoothstep(Math.abs(d - stop), 5, 10));
    }
    const rider = route.frame(d, dirSign);
    head.position.copy(rider.offset(offset, 1.06)).addScaledVector(rider.f, 0.91);
    head.target.position.copy(route.frame(d + dirSign * 5.6, dirSign).offset(offset, 0));
    head.intensity = hidden ? 0 : 37 * b;
    for (const mat of [kit.flowers, kit.greenery, kit.crown, kit.fir, kit.fall, kit.mist])
      if (mat) mat.color.setRGB(1 - 0.858 * b, 1 - 0.837 * b, 1 - 0.713 * b);
    kit.halo.opacity = 0.91 - 0.69 * cool + 0.08 * blue;
    kit.halo.color.setRGB(1 + 0.94 * blue, 0.246 + 0.14 * blue, 0.044);
  };
}
