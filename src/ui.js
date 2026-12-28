import { audioDefaults } from './audio.js';
import { presets } from './world.js';
const $ = (id) => document.getElementById(id);
const key = 'yatra.settings.v1';
const defaults = {
  quality: -1,
  brightness: 100,
  motion: !matchMedia('(prefers-reduced-motion:reduce)').matches,
  counter: false,
};
export function loadSettings() {
  const s = { ...defaults };
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v) {
      if (Number.isInteger(v.quality) && v.quality >= -1 && v.quality <= 3) s.quality = v.quality;
      if (Number.isFinite(v.brightness)) s.brightness = Math.max(65, Math.min(140, v.brightness));
      for (const k of ['motion', 'counter']) if (typeof v[k] === 'boolean') s[k] = v[k];
    }
  } catch {
    /* In private sessions preferences last until navigation. */
  }
  return s;
}
export function setupUI(settings, auto, apply, audio) {
  const panel = $('settings'),
    canvas = $('scene'),
    menu = $('menu'),
    view = $('panorama');
  let pending, mix;
  const fields = {
    master: 'Master volume',
    music: 'Music',
    ambience: 'World ambience',
    effects: 'Vehicle & effects',
  };
  const tab = (sound) => {
    $('visualPanel').hidden = sound;
    $('soundPanel').hidden = !sound;
    $('visualTab').setAttribute('aria-pressed', !sound);
    $('audioTab').setAttribute('aria-pressed', sound);
  };
  $('visualTab').onclick = () => tab(false);
  $('audioTab').onclick = () => tab(true);
  for (const [k, name] of Object.entries(fields)) {
    $('soundPanel').insertAdjacentHTML(
      'beforeend',
      '<div class="row"><label for="vol-' +
        k +
        '">' +
        name +
        '</label><output id="read-' +
        k +
        '"></output></div><input type="range" min="0" max="100" id="vol-' +
        k +
        '">'
    );
    $('vol-' + k).oninput = (e) => {
      mix[k] = +e.target.value;
      $('read-' + k).value = mix[k] + '%';
      audio.levels(mix);
    };
    $('vol-' + k).onchange = () => audio.click();
  }
  $('muted').oninput = (e) => {
    mix.muted = e.target.checked;
    audio.levels(mix);
  };
  function fillAudio(value) {
    mix = { ...value };
    $('muted').checked = mix.muted;
    for (const k in fields) {
      $('vol-' + k).value = mix[k];
      $('read-' + k).value = mix[k] + '%';
    }
    audio.levels(mix);
  }
  panel.addEventListener('close', () => audio.levels());
  function fill(s) {
    pending = { ...s };
    const buttons = $('levels').children;
    for (let i = 0; i < buttons.length; i++)
      buttons[i].setAttribute('aria-pressed', i - 1 === pending.quality);
    $('detected').textContent = 'Auto selects ' + presets[auto()].label + ' and adapts to frame rate.';
    $('exposure').value = pending.brightness + '%';
    for (const k of ['motion', 'counter']) $(k).checked = pending[k];
    $('brightness').value = pending.brightness;
  }
  ['Auto', ...presets.map((p) => p.label)].forEach((text, i) => {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.onclick = () => fill({ ...pending, quality: i - 1 });
    $('levels').append(btn);
  });
  $('options').onclick = () => {
    tab(false);
    fillAudio(audio.mix);
    fill(settings);
    panel.showModal();
  };
  $('closeSettings').onclick = () => panel.close();
  $('reset').onclick = () => {
    fill(defaults);
    fillAudio(audioDefaults);
  };
  $('brightness').oninput = (e) => {
    pending.brightness = +e.target.value;
    $('exposure').value = pending.brightness + '%';
  };
  for (const k of ['motion', 'counter']) $(k).oninput = (e) => (pending[k] = e.target.checked);
  $('save').onclick = () => {
    audio.apply(mix);
    Object.assign(settings, pending);
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {}
    panel.close();
    apply();
  };
  const pointer = new Map();
  const look = { x: 0, y: 0, zoom: 1 };
  function reset() {
    Object.assign(look, { x: 0, y: 0, zoom: 1 });
  }
  function toggle(enabled) {
    if (enabled)
      $('hint').innerHTML = matchMedia('(pointer:coarse)').matches
        ? 'Drag to look around <i></i> Pinch to zoom'
        : 'Drag to look around <i></i> Scroll to zoom';
    document.body.classList.toggle('viewing', enabled);
    view.hidden = !enabled;
    menu.inert = enabled;
    pointer.clear();
    reset();
    if (!enabled) $('begin').focus({ preventScroll: true });
  }
  $('panoramaLink').onclick = () => toggle(true);
  $('backMenu').onclick = () => toggle(false);
  $('center').onclick = reset;
  const full = $('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      full.hidden = true;
    }
  };
  document.addEventListener('fullscreenchange', () => {
    full.title = full.ariaLabel = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    full.querySelector('use').setAttribute('href', document.fullscreenElement ? '#shrink' : '#expand');
  });
  window.addEventListener('keydown', (e) => {
    if (
      document.querySelector('dialog[open]') ||
      $('journal').open ||
      document.getElementById('journeys')?.open ||
      document.body.classList.contains('loading') ||
      e.repeat ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.code === 'KeyF' && !full.hidden) full.click();
    if (document.body.matches('.riding,.showroom')) return;
    if (view.hidden && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const rows = [
        ['speaker', 'fullscreen'],
        ['begin'],
        ['continueRide', 'openGarage'],
        ['maps', 'how'],
        ['options', 'titlePhoto'],
        ['openJournal', 'panoramaLink', 'creditsBtn'],
        ['support'],
      ].map((row) =>
        row
          .map((id) => (id === 'support' ? $('support').firstElementChild : $(id)))
          .filter((b) => !b.hidden)
      );
      const focus = document.activeElement;
      let r = rows.findIndex((row) => row.includes(focus)),
        i = rows[r]?.indexOf(focus) ?? 0;
      if (r < 0) r = 1;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        r = (r + rows.length + (e.key === 'ArrowUp' ? -1 : 1)) % rows.length;
      else i = (i + rows[r].length + (e.key === 'ArrowRight' ? 1 : -1)) % rows[r].length;
      rows[r][Math.min(i, rows[r].length - 1)].focus();
    }
    if (e.code === 'KeyG' && view.hidden) $('openGarage').click();
    if (e.key === 'Escape' && !view.hidden) {
      e.preventDefault();
      toggle(false);
    }
    if (e.code === 'KeyR') reset();
    if (e.key === 'Enter' && document.activeElement === document.body && view.hidden) $('begin').click();
    if (!view.hidden && e.key.startsWith('Arrow')) {
      e.preventDefault();
      look.x = bound(look.x + ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')) * 0.15);
      look.y = bound(look.y + ((e.key === 'ArrowUp') - (e.key === 'ArrowDown')) * 0.15);
    }
  });
  const bound = (x) => Math.min(1, Math.max(-1, x));
  const zoom = (v) => (look.zoom = Math.min(1.85, Math.max(1, v)));
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!view.hidden) {
        e.preventDefault();
        zoom(look.zoom * Math.exp(-e.deltaY * 0.001));
      }
    },
    { passive: false }
  );
  canvas.onpointerdown = (e) => {
    if (view.hidden) return;
    pointer.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    const last = pointer.get(e.pointerId);
    if (!last) return;
    if (pointer.size === 1) {
      look.x = bound(look.x - ((e.clientX - last.clientX) * 3.8) / innerWidth);
      look.y = bound(look.y + ((e.clientY - last.clientY) * 3.8) / innerHeight);
    } else {
      const other = [...pointer.values()].find((o) => o !== last);
      const distance = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      zoom((look.zoom * distance(e)) / Math.max(1, distance(last)));
    }
    pointer.set(e.pointerId, e);
  };
  canvas.onlostpointercapture = (e) => pointer.delete(e.pointerId);
  return {
    look,
    frameRate: (fps, limited = false) => {
      $('fps').hidden = !settings.counter;
      $('frameSample').textContent = fps === null ? 'Still' : fps + (limited ? ' updates/s' : ' FPS');
      $('fps').value = fps === null ? 'Still' : fps + (limited ? ' updates/s' : ' FPS');
    },
  };
}
