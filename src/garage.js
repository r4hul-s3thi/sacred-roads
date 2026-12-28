import { fleet, paints, lookup } from './fleet.js';
import { showroom } from './court.js';
const $ = (id) => document.getElementById(id);
const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  ride: 'M4 14q8-7 16 0M12 11v10M3 12A9 9 0 1 1 21 12A9 9 0 0 1 3 12M12 11a2 2 0 1 1 0 4 2 2 0 1 1 0-4',
  key: 'M14 14a6 6 0 1 0-4-4l-8 8v4h4v-3h3zM16 7h.01',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4',
  tick: 'm4 12 5 5 11-11',
  spin: 'M6 5a9 9 0 1 1-3 7M6 1v5H1',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  coin: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 8l3 4-3 4-3-4z',
  gauge: 'M3 18a10 10 0 1 1 18 0H3zm9-3 5-7',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  comfort: 'M3 10h18l-3 9H6zM8 5h8',
  brake: 'M4 5a11 11 0 0 0 0 14M20 5a11 11 0 0 1 0 14M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
};
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[name] +
  '"/></svg>';
const money = (n) => n.toLocaleString('en-IN');
export function garage(renderer, settings, models, wallet, launch, exit) {
  const { data, owned } = wallet;
  const court = showroom(renderer, models, wallet);
  const ui = document.createElement('section');
  ui.id = 'collection';
  ui.hidden = true;
  ui.setAttribute('aria-label', 'Garage');
  ui.innerHTML = `
 <div class="showHead">
  <button id="garageClose" aria-label="Back to title">${icon('back')}</button>
  <div class="wordmark">SACRED <span>ROADS</span><small>COURTYARD GARAGE</small></div>
  <span id="inventory"></span><div class="wallet">${icon('coin')}<b id="balance"></b></div>
  <button id="garageSettings" aria-label="Garage settings"><svg class="icon"><use href="#gear"/></svg></button>
 </div>
 <div class="spec glass">
 <div class="modelType"></div><h2 id="vehicleTitle"></h2><div id="series"></div>
 <div id="bars"></div><div id="measure"></div>
 <div id="garageActions"><button id="acquire" class="primary"></button><button id="tryIt">${icon('key')} Test ride</button></div>
 <div id="earnInfo"></div></div>
 <div class="finishes glass"><div>PAINT<span id="paintTitle"></span></div><div id="chips"></div>
 <div class="cameraTray">
 <button id="spin" title="Toggle rotation" aria-label="Auto rotate">${icon('spin')}</button>
 <button id="outward" aria-label="Zoom out">${icon('minus')}</button><button id="inward" aria-label="Zoom in">${icon('plus')}</button>
 </div></div>
 <div id="garageNote" role="status"></div>
 <div id="showcaseRow" class="glass"><button id="previous" aria-label="Previous vehicle">${icon('left')}</button><div id="catalog"></div><button id="following" aria-label="Next vehicle">${icon('right')}</button></div>
 <div class="exhibitFoot"><span>← → &nbsp; Select &nbsp; · &nbsp; Drag to rotate &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; T &nbsp; Test ride</span><span id="mileage"></span></div>`;
  document.querySelector('main').append(ui);
  let current,
    active = false,
    auto = settings.motion,
    drag = new Map(),
    notice,
    pending = [];
  function message(t) {
    clearTimeout(notice);
    $('garageNote').textContent = t;
    notice = setTimeout(() => ($('garageNote').textContent = ''), 3000);
  }
  function save() {
    if (!wallet.save()) message('Storage unavailable · Changes last for this session');
  }
  function spin(on) {
    auto = on;
    court.spin(on);
    $('spin').setAttribute('aria-pressed', on);
  }
  function drawInfo() {
    const v = current,
      have = owned.has(v.id);
    $('balance').textContent = money(data.coins);
    $('inventory').textContent = owned.size + ' / 12 owned';
    $('mileage').textContent =
      (data.distance / 1000).toFixed(2) +
      ' km ridden  ·  ' +
      data.flowers +
      (data.flowers === 1 ? ' marigold' : ' marigolds');
    ui.querySelector('.modelType').textContent = v.type;
    $('vehicleTitle').textContent = v.name;
    $('series').textContent = v.model + '  ·  ' + v.kg + ' kg';
    $('bars').innerHTML = [
      ['gauge', 'Speed', Math.round(v.top)],
      ['bolt', 'Acceleration', v.accel],
      ['ride', 'Handling', v.handling],
      ['brake', 'Braking', v.brakes],
      ['comfort', 'Comfort', v.comfort],
    ]
      .map(
        ([i, n, r]) =>
          '<div>' +
          icon(i) +
          '<span>' +
          n +
          '</span><i><em style="width:' +
          r +
          '%"></em></i><b>' +
          r +
          '</b></div>'
      )
      .join('');
    $('measure').innerHTML = '<span>Top speed</span><b>' + v.top + ' km/h</b>';
    $('acquire').innerHTML = have ? icon('ride') + ' Ride' : icon('lock') + ' Unlock · ' + money(v.cost);
    $('acquire').disabled = !have && data.coins < v.cost;
    $('earnInfo').textContent =
      !have && data.coins < v.cost
        ? 'Earn ' + money(v.cost - data.coins) + ' more coins on rides'
        : have
          ? '1 coin / 10 m · 5 per marigold'
          : 'Free test rides · No coins earned';
    $('paintTitle').textContent = Object.keys(paints)[data.colors[v.id]];
    for (const [i, b] of [...$('chips').children].entries())
      b.setAttribute('aria-pressed', i === data.colors[v.id]);
    for (const [i, b] of [...$('catalog').children].entries()) {
      const card = fleet[i],
        unlocked = owned.has(card.id);
      b.setAttribute('aria-pressed', card === v);
      b.lastElementChild.innerHTML = unlocked
        ? icon('tick') + (data.selected === card.id ? 'Equipped' : 'Owned')
        : icon('coin') + money(card.cost) + icon('lock');
      b.classList.toggle('unlocked', unlocked);
    }
  }
  function select(v) {
    current = v;
    court.select(v);
    drawInfo();
    const b = $('catalog').children[fleet.indexOf(v)];
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('garageNote').textContent = '';
  }
  function step(d) {
    select(fleet[(fleet.indexOf(current) + fleet.length + d) % fleet.length]);
  }
  function hide() {
    active = false;
    ui.hidden = true;
    $('menu').inert = false;
    document.body.classList.remove('showroom');
    drag.clear();
    $('scene').ariaLabel = 'Sunrise over the island sanctuary, seen from the lake';
  }
  function go(trial) {
    if (!active || (!trial && !owned.has(current.id))) return;
    if (!trial) {
      data.selected = current.id;
      save();
    }
    hide();
    launch(current, trial);
  }
  for (const v of fleet) {
    const card = document.createElement('button');
    card.setAttribute('aria-label', v.name);
    card.title = v.name;
    card.innerHTML =
      '<canvas></canvas><strong>' +
      v.name.replace(' Motorbike', '').replace('Classic Roadster', 'Roadster') +
      '</strong><small></small>';
    card.onclick = () => select(v);
    $('catalog').append(card);
    pending.push(v);
  }
  for (const [i, [name, c]] of Object.entries(paints).entries()) {
    const chip = document.createElement('button');
    chip.title = name;
    chip.setAttribute('aria-label', name);
    chip.style.setProperty('--paint', c);
    chip.onclick = () => {
      data.colors[current.id] = i;
      save();
      models(current, i);
      drawInfo();
      pending.unshift(current);
    };
    $('chips').append(chip);
  }
  $('acquire').onclick = () => {
    if (owned.has(current.id)) go(false);
    else if (wallet.buy(current.id)) {
      message(current.name + ' unlocked');
      save();
      drawInfo();
    }
  };
  $('tryIt').onclick = () => go(true);
  $('garageClose').onclick = () => {
    hide();
    exit();
  };
  $('garageSettings').onclick = () => $('options').click();
  $('previous').onclick = () => step(-1);
  $('following').onclick = () => step(1);
  $('spin').onclick = () => spin(!auto);
  $('inward').onclick = () => court.zoom(1.12);
  $('outward').onclick = () => court.zoom(0.89286);
  const surface = $('scene');
  surface.addEventListener('pointerdown', (e) => {
    if (!active) return;
    surface.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, [e.clientX, e.clientY]);
    spin(false);
  });
  surface.addEventListener('pointermove', (e) => {
    const p = drag.get(e.pointerId);
    if (!active || !p) return;
    if (drag.size === 1) court.rotate((e.clientX - p[0]) * 0.012);
    else {
      const q = [...drag.values()].find((x) => x !== p),
        dist = (x, y) => Math.hypot(x - q[0], y - q[1]);
      court.zoom(dist(e.clientX, e.clientY) / Math.max(1, dist(...p)));
    }
    drag.set(e.pointerId, [e.clientX, e.clientY]);
  });
  surface.addEventListener('lostpointercapture', (e) => drag.delete(e.pointerId));
  surface.addEventListener(
    'wheel',
    (e) => {
      if (active) {
        e.preventDefault();
        court.zoom(Math.exp(-e.deltaY * 0.001));
      }
    },
    { passive: false }
  );
  window.addEventListener('keydown', (e) => {
    if (!active || $('settings').open || e.altKey || e.metaKey || e.ctrlKey) return;
    const action = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      KeyQ: () => {
        spin(false);
        court.rotate(-0.24);
      },
      KeyE: () => {
        spin(false);
        court.rotate(0.24);
      },
      Escape: () => $('garageClose').click(),
      KeyT: () => go(true),
      Enter: () => go(false),
    }[e.code];
    if (e.code === 'Enter' && e.target.closest('button')) return;
    if (action) {
      e.preventDefault();
      if (!e.repeat || ['KeyQ', 'KeyE'].includes(e.code)) action();
    }
  });
  return {
    resize: court.resize,
    open(id) {
      active = true;
      ui.hidden = false;
      $('menu').inert = true;
      document.body.classList.add('showroom');
      surface.ariaLabel = 'Vehicle turntable. Drag to rotate and scroll to zoom.';
      spin(settings.motion);
      select(lookup(id) || lookup(data.selected));
      $('tryIt').blur();
      if (!wallet.save()) message('Storage unavailable · Session only');
    },
    draw(dt) {
      if (pending.length) {
        const v = pending.shift();
        court.thumbnail(v, $('catalog').children[fleet.indexOf(v)].firstElementChild);
      }
      court.render($('settings').open ? 0 : dt, settings.brightness);
    },
  };
}
