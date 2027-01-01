import { journeys, clockText, resumePoint } from './trails.js';
import { fleet } from './fleet.js';
import { poster } from './atlas.js';

const $ = (id) => document.getElementById(id);
import { bindPassport } from './passport.js';
export function journal(log, wallet, rideFrom) {
  bindPassport(log, wallet);
  const panel = $('journal');
  $('closeJournal').onclick = () => panel.close();
  $('openJournal').onclick = () => {
    const data = wallet.data;
    $('totals').innerHTML = [
      [(data.distance / 1000).toFixed(2) + ' km', 'Distance'],
      [data.flowers, 'Marigolds'],
      [data.coins.toLocaleString(), 'Coins'],
      [wallet.owned.size + '/12', 'Vehicles'],
      [log.completed.size + '/6', 'Trails finished'],
      [log.stops.size + '/45', 'Stops found'],
    ]
      .map(([a, b]) => '<span><b>' + a + '</b>' + b + '</span>')
      .join('');
    const order = [log.selected, ...journeys.filter(j => j !== log.selected)];
    const trail = order.find(j => j.stations.some((_,i) => !log.stops.has(j.id + '/' + i)));
    const goal = $('journeyGoal');
    const next = trail?.stations.find((_,i) => !log.stops.has(trail.id + '/' + i));
    goal.textContent = next ? 'Next stamp · ' + next[1] + ' · ' + trail.name : 'All 45 stamps collected · Try a time trial';
    const progress = document.createElement('progress');
    progress.setAttribute('aria-label', 'Stops collected');
    progress.max = journeys.reduce((n,j)=>n+j.stations.length,0);
    progress.value = log.stops.size;
    goal.append(progress);
    const cards = $('stamps');
    cards.replaceChildren();
    for (const j of journeys) {
      const done = log.completed.has(j.id),
        visited = log.visited.has(j.id);
      const found = j.stations.map((_, i) => log.stops.has(j.id + '/' + i));
      const count = found.filter(Boolean).length;
      const times = fleet
        .map((v) => [v.name, log.best(j, v)])
        .filter(([, time]) => time)
        .sort((a, b) => a[1] - b[1]);
      const card = document.createElement('details');
      card.innerHTML =
        '<summary><canvas></canvas><span><b>' +
        j.name +
        '</b><small>' +
        (done ? '✓ Completed' : visited ? 'Visited' : 'Unexplored') +
        ' · ' +
        count +
        '/' +
        j.stations.length +
        ' stops</small></span></summary><div>' +
        j.stations
          .map(
            ([, place], i) =>
              '<p class="' + (found[i] ? 'found' : '') + '">' + (found[i] ? '✓ ' : '○ ') + place + '</p>'
          )
          .join('') +
        '<h4>Personal bests</h4>' +
        (times.length
          ? times.map(([v, t]) => '<p>' + v + ' · ' + clockText(t) + '</p>').join('')
          : '<p>Finish a time trial to set a record.</p>') +
        '</div>';
      const point = resumePoint(log, j);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'journalRide';
      button.textContent = (visited && count ? 'Resume at ' : 'Start at ') + point.name;
      button.onclick = () => {
        panel.close();
        rideFrom(j, point.distance);
      };
      card.querySelector('div').prepend(button);
      poster(card.querySelector('canvas'), j);
      cards.append(card);
    }
    $('journalNote').textContent =
      data.legs + ' full legs ridden · Open any trail to ride from its last discovery or see your best times.';
    panel.showModal();
    panel.scrollTop = 0;
  };
}
