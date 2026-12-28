import { V } from './model.js';
import { MathUtils } from '../vendor/three.module.min.js';

// A scenic interpretation in metres. The station numbers are distances along
// the ride, not survey coordinates or directions for real-world travel.
export const districts = [
  [0, 'Assi Ghat', 'Flower market', 0xb86b40, 0xf7c190, 0x577c72],
  [240, 'Tulsi Ghat', 'Banyan walk', 0xd08f54, 0xe5a862, 0x8c4036],
  [520, 'Shivala Ghat', 'Painted lanes', 0x588888, 0xefd39e, 0xc06539],
  [800, 'Chet Singh Ghat', 'Fort terraces', 0x9f5738, 0xd18c60, 0xf6c78f],
  [1160, 'Kedar Ghat', 'Temple steps', 0xa53624, 0xf6e3bf, 0xbe7248],
  [1480, 'Chauki Ghat', 'Tea lanes', 0xc1a076, 0x81a3a5, 0xa04537],
  [1760, 'Pandey Ghat', 'Riverside courtyards', 0xe0ac69, 0xd36a45, 0xe7c79a],
  [2000, 'Darbhanga Ghat', 'Palace balconies', 0xab6b47, 0xe0a670, 0xd9b68b],
  [2280, 'Munshi Ghat', 'Boat landing', 0xbe784a, 0xe4cd9c, 0x7a604e],
  [2480, 'Dashashwamedh Ghat', 'Lamp terraces', 0xc5532a, 0xe9b058, 0xdcc69d],
];
const { clamp, smoothstep } = MathUtils;
export const sector = (d) =>
  Math.max(
    0,
    districts.findLastIndex(([start]) => start <= d)
  );
export const lane = (d) =>
  [
    [490, 642],
    [1050, 1110],
    [1450, 1620],
    [2080, 2145],
  ].reduce((v, [a, b]) => v + smoothstep(d, a - 32, a) * (1 - smoothstep(d, b, b + 32)), 0);
export const gateways = [13, 20, 27, 37, 50, 53, 62];
function lowCeiling(d) {
  // Ease down before passing under a gate or a row of hanging textiles.
  let amount = lane(d);
  for (const k of gateways) amount = Math.max(amount, 1 - smoothstep(Math.abs(d - k * 40 - 12), 9, 31));
  return amount;
}
export function riverPath(custom) {
  const length = custom?.length || 2560,
    margin = 360,
    up = V(0, 1, 0),
    points = [];
  function direction(d) {
    if (custom) return custom.bend(d);
    // The first bend opens across the water toward the temple skyline.
    const start =
      -0.149 * smoothstep(d, 0, 11) + 0.429 * smoothstep(d, 18, 64) - 0.19 * smoothstep(d, 100, 166);
    const town =
      0.23 * Math.sin(0.0181 * d + 0.71) +
      0.18 * Math.sin(0.047 * d) +
      0.096 * Math.sin(0.088 * d - 0.5) +
      0.093;
    return MathUtils.lerp(start, town, smoothstep(d, 128, 198));
  }
  const height =
    custom?.height ||
    ((d) =>
      2.04 +
      0.39 * Math.sin(0.019 * d) +
      0.21 * Math.sin(0.062 * d) +
      1.86 * lane(d) +
      1.24 * smoothstep(d, 710, 829) * (1 - smoothstep(d, 970, 1080)));
  let x = 0,
    z = 0;
  for (let i = -margin; i <= length + margin; i++) {
    points.push(V(x, height(i), z));
    const a = direction(i + 0.5),
      l = Math.sqrt(1 - (height(i + 1) - height(i)) ** 2);
    x += Math.sin(a) * l;
    z -= Math.cos(a) * l;
  }
  const off = V(points[margin].x, 0, points[margin].z);
  for (const p of points) p.sub(off);
  function at(d) {
    const u = clamp(d + margin, 0, points.length - 1.0001),
      i = Math.floor(u);
    return points[i].clone().lerp(points[i + 1], u - i);
  }
  function frame(d, dir = 1) {
    const p = at(d),
      f = at(d + 0.8)
        .sub(at(d - 0.8))
        .normalize()
        .multiplyScalar(dir);
    const right = f.clone().cross(up).normalize();
    return {
      p,
      f,
      right,
      yaw: Math.atan2(-f.x, -f.z),
      slope: Math.asin(f.y),
      offset: (x, y = 0) => p.clone().addScaledVector(right, x).addScaledVector(up, y),
    };
  }
  return {
    at,
    frame,
    length,
    open: true,
    lowCeiling,
    districts,
    sector,
    station: (d) => districts[sector(d)][1],
  };
}
export function turnAround(s) {
  if (!s.arrived) return;
  Object.assign(s, {
    dir: -s.dir,
    arrived: false,
    cruise: true,
    mode: 0,
    axis: 0,
    offset: 0,
    lateral: 0,
    wind: 0,
  });
}
export function drawRiverChart(node, route, s, large) {
  const c = node.getContext('2d'),
    w = node.width,
    h = node.height;
  c.textAlign = 'left';
  const along = (d) =>
    large ? h - 48 - ((h - 96) * d) / route.length : h * 0.52 - (d - s.d) * s.dir * 1.86;
  const p = route.at(s.d),
    side = (d) =>
      large
        ? (route.trip?.index ? 372 : 286) + route.at(d).x * 0.83
        : 124 + (route.at(d).x - p.x) * s.dir * 1.86;
  const stone = c.createLinearGradient(0, 0, w, h);
  stone.addColorStop(0, '#554436');
  stone.addColorStop(1, '#251e1a');
  c.fillStyle = stone;
  c.fillRect(0, 0, w, h);
  const lo = large ? -280 : s.d - 138,
    hi = large ? route.length + 280 : s.d + 138;
  const line = (pad = 0, begin = lo, end = hi) => {
    c.beginPath();
    for (let d = begin; d < end; d += 4) c.lineTo(side(d) + pad, along(d));
    c.lineTo(side(end) + pad, along(end));
  };
  const sign = (large ? 1 : s.dir) * ([1, 2].includes(route.trip?.index) ? -1 : 1);
  const sea = c.createLinearGradient(0, h, w, 0);
  sea.addColorStop(0, route.trip?.index === 5 ? '#173829' : '#12333e');
  sea.addColorStop(1, route.trip?.index === 5 ? '#556936' : '#54736f');
  const edge = sign === 1 ? w : 0;
  line(19 * sign);
  c.lineTo(edge, along(hi));
  c.lineTo(edge, along(lo));
  c.closePath();
  c.fillStyle = sea;
  c.fill();
  c.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    line(sign * (24 + i * 18));
    c.strokeStyle = i === 0 ? '#eac28a66' : '#ffd79519';
    c.lineWidth = i === 0 ? 3 : 1;
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    for (let d = Math.floor(lo / 23) * 23; d < hi; d += 23) {
      const x = side(d) - sign * (24 + i * 34),
        y = along(d);
      c.fillStyle = (Math.floor(d) + i) % 3 === 0 ? '#d3a66c22' : '#ae967023';
      c.fillRect(x, y, -sign * (27 + 4 * Math.sin(d)), (large ? 4 : 34) * -sign);
    }
  }
  if (route.trip?.index === 4) {
    line(-17 * sign);
    c.lineTo(sign === 1 ? 0 : w, along(hi));
    c.lineTo(sign === 1 ? 0 : w, along(lo));
    c.closePath();
    c.fillStyle = sea;
    c.fill();
  }
  const stroke = (color, width, a, b) => {
    line(0, a, b);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  stroke('#21161088', large ? 16 : 21);
  stroke('#f3d19580', large ? 12 : 17);
  stroke('#ffbd45', large ? 5 : 6, Math.max(lo, 0), Math.min(hi, route.length));
  if (large) {
    stroke('#ffefc5', 5, s.dir === 1 ? 0 : s.d, s.dir === 1 ? s.d : route.length);
    c.font = 'italic 40px Georgia';
    c.fillStyle = '#f7edd2';
    c.fillText(route.trip?.water || 'Ganga', 510, 372, 250);
    c.font = '600 20px Segoe UI';
    c.fillText('N', 730, 65);
    c.beginPath();
    c.moveTo(737, 79);
    c.lineTo(727, 109);
    c.lineTo(747, 109);
    c.fill();
    for (let i = 0; i < route.districts.length; i++) {
      const [d, name] = route.districts[i],
        x = side(d),
        y = along(d);
      c.strokeStyle = '#ffdb9a7a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(245, y);
      c.lineTo(x, y);
      c.stroke();
      c.fillStyle = i === route.sector(s.d) ? '#ffc258' : '#fff4df';
      c.font = '600 22px Segoe UI';
      c.textAlign = 'right';
      c.fillText(name, 235, y + 7, 218);
      c.beginPath();
      c.arc(x, y, 7, 0, 6.29);
      c.fill();
    }
  } else {
    c.fillStyle = '#fff1cb';
    c.font = 'bold 19px Segoe UI';
    c.fillText(s.dir === 1 ? 'N' : 'S', 117, 25);
    c.beginPath();
    c.arc(side(s.d), along(s.d), 28, 0, 6.29);
    c.fillStyle = '#ffb32533';
    c.fill();
  }
  const F = route.frame(s.d);
  c.save();
  c.translate(side(s.d), along(s.d));
  c.rotate(-F.yaw + (large && s.dir < 0 ? Math.PI : 0));
  c.fillStyle = '#ffc137';
  c.lineWidth = 2.5;
  c.strokeStyle = '#603816';
  c.beginPath();
  c.moveTo(0, -23);
  c.lineTo(14, 14);
  c.lineTo(0, 8);
  c.lineTo(-14, 14);
  c.closePath();
  c.stroke();
  c.fill();
  c.restore();
}
