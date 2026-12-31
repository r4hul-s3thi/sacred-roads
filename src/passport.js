import { journeys, findTrip } from './trails.js';
import { fleet, paints } from './fleet.js';

const garageKey = 'yatra.fleet.v1';
const trailsKey = 'yatra.trails.v1';
const stops = new Set(journeys.flatMap(j => j.stations.map((_, i) => j.id + '/' + i)));
const ids = new Set(fleet.map(v => v.id));
const records = new Set(journeys.flatMap(j => fleet.map(v => j.id + '/' + v.id)));

export function capture(log, wallet) {
  const best = {};
  for (const j of journeys) for (const v of fleet) {
    const time = log.best(j, v);
    if (time > 0) best[j.id + '/' + v.id] = time;
  }
  return {
    format: 'sacred-roads/1',
    trails: {selected: log.selected.id, visited: [...log.visited], completed: [...log.completed],
      stops: [...log.stops], records: best},
    garage: {...wallet.data, colors: {...wallet.data.colors}, owned: [...wallet.owned]},
  };
}

function validate(ok) {
  if (!ok) throw new Error('Choose a valid Sacred Roads backup.');
}

export function parseSave(text) {
  validate(typeof text === 'string' && text.length < 131072);
  const raw = JSON.parse(text);
  validate(raw?.format === 'sacred-roads/1' && raw.trails && raw.garage);
  const {trails:t, garage:g} = raw;
  const list = (values, known) => {
    validate(Array.isArray(values) && values.every(x => typeof x === 'string' && known(x)));
    return [...new Set(values)];
  };
  validate(findTrip(t.selected) && t.records && typeof t.records === 'object' && !Array.isArray(t.records));
  const trails = {selected:t.selected, visited:list(t.visited,findTrip), completed:list(t.completed,findTrip),
    stops:list(t.stops, k => stops.has(k)), records:{}};
  for (const [key, time] of Object.entries(t.records)) {
    validate(records.has(key) && Number.isFinite(time) && time > 0 && time < 1e9);
    trails.records[key] = time;
  }
  const owned = list(g.owned, id => ids.has(id));
  validate(owned.includes('road') && owned.includes(g.selected) && g.colors);
  const garage = {owned, selected:g.selected, colors:{}};
  for (const k of ['distance','coins','flowers','legs']) {
    validate(Number.isFinite(g[k]) && g[k] >= 0 && g[k] < 1e13 && (k === 'distance' || Number.isInteger(g[k])));
    garage[k] = g[k];
  }
  for (const v of fleet) {
    const color = g.colors[v.id] ?? v.paint;
    validate(Number.isInteger(color) && color >= 0 && color < Object.keys(paints).length);
    garage.colors[v.id] = color;
  }
  return {format:raw.format, trails, garage};
}

// If the second write fails (for example, storage is full), restore the earlier garage.
export function restore(storage, save) {
  const data = parseSave(JSON.stringify(save));
  const previous = storage.getItem(garageKey);
  storage.setItem(garageKey, JSON.stringify(data.garage));
  try { storage.setItem(trailsKey, JSON.stringify(data.trails)); }
  catch (e) {
    if (previous === null) storage.removeItem(garageKey);
    else storage.setItem(garageKey, previous);
    throw e;
  }
}

export function bindPassport(log, wallet) {
  const $ = id => document.getElementById(id);
  const say = message => { $('backupNote').textContent = message; };
  $('saveRide').onclick = () => {
    const data = capture(log, wallet);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)], {type:'application/json'}));
    link.download = 'Sacred-Roads-' + new Date().toISOString().slice(0,10) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    say('Keep the JSON file to restore this journey on another device.');
  };
  const input = $('rideFile');
  $('openRideFile').onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      validate(file.size < 131072);
      const parsed = parseSave(await file.text());
      const summary = findTrip(parsed.trails.selected).name + ' · ' + parsed.trails.stops.length +
        ' stops · ' + parsed.garage.owned.length + ' vehicles';
      if (!confirm(summary + '\nReplace this browser’s journey and garage? Export the current journey first to keep a copy.')) {
        say('Import cancelled. Your progress is unchanged.');
        return;
      }
      restore(localStorage, parsed);
      window.removeEventListener('pagehide', wallet.save);
      location.reload();
    } catch { say('Could not import. Check your file and browser storage.'); }
  };
}
