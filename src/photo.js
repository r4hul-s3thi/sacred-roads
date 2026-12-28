import { timeText } from './daylight.js';
const $ = (id) => document.getElementById(id);
export function photoMode(panel, s, route, look, invalidate) {
  const area = document.createElement('section');
  area.id = 'studio';
  area.hidden = true;
  area.innerHTML = `<div id="thirds" hidden></div>
 <div id="photoTop"><div><small class="eyebrow">PHOTO MODE</small><b id="photoTitle"></b></div>
 <button id="photoFold" title="Toggle tools" aria-pressed="false">Hide tools</button><button id="photoExit" class="round" aria-label="Back from photo mode" title="Back (P)">←</button></div>
 <div id="photoTools">
 <div class="lens">
 <div><label for="photoLens">Zoom</label><output id="zoomVal"></output><input type="range" min="73" max="137" id="photoLens"></div>
 <div><label for="photoEv">Exposure</label><output id="evVal"></output><input type="range" min="-15" max="15" id="photoEv"></div>
 <div id="photoClock"><label for="photoHour">Light</label><output id="hourVal"></output><input type="range" min="0" max="1439" step="1" id="photoHour"></div>
 </div>
 <div class="photoRow"><button id="photoGrid" aria-pressed="false">Grid</button><button id="photoActor" aria-pressed="true">Rider</button><button id="photoReset">Reset</button>
 <button class="primary" id="shutter">Take photo</button></div><small class="photoHint">Drag to orbit · Scroll or pinch to zoom · P to return</small></div>
 <dialog id="print"><header><h2>Your photograph</h2><button id="printClose" class="round" aria-label="Close photograph">×</button></header><img alt="Photograph of the trail" id="proof"><a id="savePhoto" class="primary">Save PNG</a></dialog>`;
  panel.append(area);
  const print = $('print');
  let saved,
    objectURL,
    taking = false,
    request = false;
  const fold = (v) => {
    $('photoTools').hidden = v;
    $('photoFold').textContent = v ? 'Show tools' : 'Hide tools';
    $('photoFold').setAttribute('aria-pressed', v);
  };
  $('photoFold').onclick = () => fold(!$('photoTools').hidden);
  $('photoClock').hidden = !route.trip;
  function update() {
    $('photoLens').value = look.zoom * 100;
    $('zoomVal').value = look.zoom.toFixed(2) + '×';
    $('evVal').value = (+$('photoEv').value / 10).toFixed(1) + ' EV';
    $('hourVal').value = timeText(s.photo.hour);
    $('photoActor').setAttribute('aria-pressed', !s.photo.hide);
    invalidate();
  }
  function reset() {
    Object.assign(look, saved);
    s.photo = { hour: s.hour, exposure: 1, hide: false };
    $('photoHour').value = Math.round(s.hour * 60);
    $('photoEv').value = 0;
    $('thirds').hidden = true;
    $('photoGrid').setAttribute('aria-pressed', false);
    update();
  }
  $('photoGrid').onclick = () => {
    $('thirds').hidden = !$('thirds').hidden;
    $('photoGrid').setAttribute('aria-pressed', !$('thirds').hidden);
  };
  $('photoActor').onclick = () => {
    s.photo.hide = !s.photo.hide;
    update();
  };
  $('photoReset').onclick = reset;
  $('photoLens').oninput = (e) => {
    look.zoom = e.target.value / 100;
    update();
  };
  $('photoEv').oninput = (e) => {
    s.photo.exposure = 2 ** (e.target.value / 10);
    update();
  };
  $('photoHour').oninput = (e) => {
    s.photo.hour = e.target.value / 60;
    update();
  };
  $('shutter').onclick = () => {
    if (!taking) {
      request = taking = true;
      invalidate();
    }
  };
  $('printClose').onclick = () => print.close();
  function cleanup() {
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
    $('proof').removeAttribute('src');
    $('savePhoto').removeAttribute('href');
  }
  print.onclose = cleanup;
  return {
    update,
    open(place) {
      saved = { ...look };
      fold(false);
      reset();
      document.body.classList.add('composing');
      area.hidden = false;
      $('photoTitle').textContent = place;
      $('photoExit').focus({ preventScroll: true });
    },
    close() {
      Object.assign(look, saved);
      s.photo = null;
      area.hidden = true;
      request = false;
      document.body.classList.remove('composing');
      invalidate();
    },
    afterFrame() {
      if (!request) return;
      request = false;
      // Snapshot synchronously after rendering, before WebGL clears the drawing buffer.
      $('scene').toBlob((blob) => {
        taking = false;
        if (!s.photo || !area.isConnected) return;
        if (!blob) {
          $('photoTitle').textContent = 'Capture failed. Try a lower resolution.';
          return;
        }
        cleanup();
        objectURL = URL.createObjectURL(blob);
        $('proof').src = $('savePhoto').href = objectURL;
        $('savePhoto').download = 'Sacred-Roads-' + (route.trip?.name || 'Lake') + '-' + Date.now() + '.png';
        print.showModal();
      }, 'image/png');
    },
  };
}
