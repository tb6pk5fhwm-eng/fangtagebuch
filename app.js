'use strict';
/* Fangtagebuch – Web-App (PWA) fürs iPhone.
   Alle Daten bleiben lokal im Browser (IndexedDB). Wetter: Open-Meteo. */

const VERSION = '1.0.0';

const FISCHARTEN = ['Hecht', 'Zander', 'Barsch', 'Karpfen', 'Schleie', 'Brasse', 'Rotauge',
  'Aal', 'Wels', 'Forelle', 'Bachforelle', 'Regenbogenforelle', 'Äsche', 'Döbel', 'Rapfen',
  'Dorsch', 'Meerforelle', 'Hornhecht'];
const METHODEN = ['Spinnfischen', 'Grundangeln', 'Posenangeln', 'Feedern', 'Fliegenfischen',
  'Schleppen', 'Vertikalangeln', 'Andere'];

/* ---------- Datenbank (IndexedDB) ---------- */
const DB = {
  db: null,
  oeffnen() {
    return new Promise((ok, fehler) => {
      const anfrage = indexedDB.open('fangtagebuch', 1);
      anfrage.onupgradeneeded = () => {
        const db = anfrage.result;
        db.createObjectStore('faenge', { keyPath: 'id' });
        db.createObjectStore('fotos', { keyPath: 'id' });
      };
      anfrage.onsuccess = () => { this.db = anfrage.result; ok(); };
      anfrage.onerror = () => fehler(anfrage.error);
    });
  },
  aktion(speicher, modus, fn) {
    return new Promise((ok, fehler) => {
      const tx = this.db.transaction(speicher, modus);
      const ergebnis = fn(tx.objectStore(speicher));
      tx.oncomplete = () => ok(ergebnis && 'result' in ergebnis ? ergebnis.result : undefined);
      tx.onerror = () => fehler(tx.error);
    });
  },
  alle(speicher) { return this.aktion(speicher, 'readonly', s => s.getAll()); },
  hole(speicher, id) { return this.aktion(speicher, 'readonly', s => s.get(id)); },
  speichere(speicher, wert) { return this.aktion(speicher, 'readwrite', s => s.put(wert)); },
  loesche(speicher, id) { return this.aktion(speicher, 'readwrite', s => s.delete(id)); },
};

/* ---------- Hilfen ---------- */
const $ = sel => document.querySelector(sel);
const neueId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());
const esc = s => String(s ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const zahl = (v, stellen = 0) => v == null || isNaN(v) ? null : Number(v).toLocaleString('de-DE', { maximumFractionDigits: stellen, minimumFractionDigits: stellen });
const lokalZeit = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const datumText = iso => new Date(iso).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

function meldung(text, ms = 2500) {
  const el = $('#meldung');
  el.textContent = text; el.hidden = false;
  clearTimeout(meldung.t); meldung.t = setTimeout(() => { el.hidden = true; }, ms);
}

/* Bild verkleinern und als JPEG neu speichern: entfernt alle Metadaten (auch GPS). */
function bildVerkleinern(datei, maxKante = 1600) {
  return new Promise((ok, fehler) => {
    const url = URL.createObjectURL(datei);
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, maxKante / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? ok(b) : fehler(new Error('Bild konnte nicht verarbeitet werden')), 'image/jpeg', 0.8);
    };
    img.onerror = () => { URL.revokeObjectURL(url); fehler(new Error('Bild konnte nicht geladen werden')); };
    img.src = url;
  });
}

/* ---------- Standort ---------- */
function standortHolen() {
  return new Promise(ok => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      p => ok({ lat: p.coords.latitude, lon: p.coords.longitude, genauigkeit: p.coords.accuracy }),
      () => ok(null),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  });
}

/* ---------- Wetter (Open-Meteo) ---------- */
const Wetter = {
  async laden(lat, lon, zeitpunkt) {
    const zeit = new Date(zeitpunkt);
    const tage = (Date.now() - zeit.getTime()) / 86400000;
    const basis = tage > 60 ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
    const tag = d => d.toISOString().slice(0, 10); // UTC-Datum
    const p = new URLSearchParams({
      latitude: lat.toFixed(4), longitude: lon.toFixed(4),
      hourly: 'temperature_2m,surface_pressure,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation',
      start_date: tag(new Date(zeit.getTime() - 86400000)), end_date: tag(zeit),
      timezone: 'GMT', timeformat: 'unixtime', wind_speed_unit: 'kmh',
    });
    const antwort = await fetch(`${basis}?${p}`);
    if (!antwort.ok) throw new Error('Wetter nicht verfügbar');
    const h = (await antwort.json()).hourly;
    if (!h || !h.time || !h.time.length) throw new Error('Keine Wetterdaten');
    const ziel = zeit.getTime() / 1000;
    let i = 0;
    h.time.forEach((t, j) => { if (Math.abs(t - ziel) < Math.abs(h.time[i] - ziel)) i = j; });
    const druck = h.surface_pressure;
    return {
      temperaturC: h.temperature_2m[i],
      windKmh: h.wind_speed_10m[i],
      boeenKmh: h.wind_gusts_10m[i],
      windrichtungGrad: h.wind_direction_10m[i],
      luftdruckHpa: druck[i],
      luftdruckTrendHpa: i >= 3 && druck[i] != null && druck[i - 3] != null ? druck[i] - druck[i - 3] : null,
      bewoelkungProzent: h.cloud_cover[i],
      niederschlagMm: h.precipitation[i],
    };
  },
  richtung(grad) {
    if (grad == null) return '–';
    return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.floor(((grad % 360) + 22.5) / 45) % 8];
  },
  beaufort(kmh) {
    if (kmh == null) return null;
    const g = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
    const i = g.findIndex(x => kmh < x);
    return i === -1 ? 12 : i;
  },
  trend(hpa) {
    if (hpa == null) return '–';
    const p = hpa > 0.5 ? '↑ steigend' : hpa < -0.5 ? '↓ fallend' : '→ stabil';
    return `${p} (${hpa > 0 ? '+' : ''}${zahl(hpa, 1)} hPa/3 h)`;
  },
};

async function fehlendesWetterNachladen() {
  if (!navigator.onLine) return;
  const faenge = await DB.alle('faenge');
  let geladen = 0;
  for (const f of faenge) {
    if (f.wetter || f.lat == null) continue;
    try {
      f.wetter = await Wetter.laden(f.lat, f.lon, f.datum);
      await DB.speichere('faenge', f);
      geladen++;
    } catch (e) { /* später erneut versuchen */ }
  }
  if (geladen) { meldung(`Wetter für ${geladen} Fang/Fänge nachgeladen`); zeigeListe(); }
}

/* ---------- Navigation ---------- */
let aktuelleAnsicht = 'liste';
let karte = null;

function zeige(name, titel) {
  document.querySelectorAll('.ansicht').forEach(a => { a.hidden = a.id !== 'ansicht-' + name; });
  $('#titel').textContent = titel;
  $('#zurueck').hidden = !(name === 'erfassen' || name === 'detail');
  $('#neu').hidden = name !== 'liste';
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('aktiv', b.dataset.tab === name));
  aktuelleAnsicht = name;
  $('main').scrollTop = 0;
}

document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.tab === 'liste') zeigeListe();
  if (b.dataset.tab === 'karte') zeigeKarte();
  if (b.dataset.tab === 'mehr') zeigeMehr();
}));
$('#zurueck').addEventListener('click', () => zeigeListe());
$('#neu').addEventListener('click', () => zeigeErfassen());

/* ---------- Liste ---------- */
const objektUrls = [];
function fotoUrl(blob) { const u = URL.createObjectURL(blob); objektUrls.push(u); return u; }
function urlsFreigeben() { while (objektUrls.length) URL.revokeObjectURL(objektUrls.pop()); }

function masseText(f) {
  return [f.laengeCm != null && `${zahl(f.laengeCm, 0)} cm`, f.gewichtGramm != null && `${zahl(f.gewichtGramm, 0)} g`, f.koeder]
    .filter(Boolean).join(' · ');
}

async function zeigeListe() {
  zeige('liste', 'Fangtagebuch');
  urlsFreigeben();
  const faenge = (await DB.alle('faenge')).sort((a, b) => b.datum.localeCompare(a.datum));
  $('#leer').hidden = faenge.length > 0;
  const ul = $('#fangliste');
  ul.innerHTML = '';
  for (const f of faenge) {
    const li = document.createElement('li');
    let bild = '<div class="platzhalter">🐟</div>';
    if (f.fotoIds && f.fotoIds.length) {
      const foto = await DB.hole('fotos', f.fotoIds[0]);
      if (foto) bild = `<img src="${fotoUrl(foto.blob)}" alt="">`;
    }
    const w = f.wetter
      ? `${zahl(f.wetter.temperaturC, 0)} °C · ${zahl(f.wetter.luftdruckHpa, 0)} hPa · Wind ${Wetter.richtung(f.wetter.windrichtungGrad)} ${Wetter.beaufort(f.wetter.windKmh)} Bft`
      : (f.lat != null ? 'Wetter wird nachgeladen' : '');
    li.innerHTML = `${bild}<div>
      <div class="art">${esc(f.fischart || 'Unbekannt')}${f.zurueckgesetzt ? ' ↩︎' : ''}</div>
      <div class="masse">${esc(masseText(f))}</div>
      <div class="zeit">${esc(datumText(f.datum))}${f.gewaesser ? ' · ' + esc(f.gewaesser) : ''}</div>
      <div class="wetterchip">${esc(w)}</div></div>`;
    li.addEventListener('click', () => zeigeDetail(f.id));
    ul.appendChild(li);
  }
}

/* ---------- Erfassen ---------- */
let neueFotos = [];   // Blobs
let neuerStandort = null;

async function vorschlaegeFuellen() {
  const faenge = await DB.alle('faenge');
  const fuellen = (id, werte) => {
    $(id).innerHTML = [...new Set(werte.filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('');
  };
  fuellen('#fischarten', [...FISCHARTEN, ...faenge.map(f => f.fischart)]);
  fuellen('#koederliste', faenge.map(f => f.koeder));
  fuellen('#gewaesserliste', faenge.map(f => f.gewaesser));
}

function fotovorschau() {
  const reihe = $('#fotovorschau');
  reihe.innerHTML = '';
  neueFotos.forEach((blob, i) => {
    const d = document.createElement('div');
    d.className = 'foto';
    d.innerHTML = `<img src="${fotoUrl(blob)}" alt=""><button type="button" aria-label="Foto entfernen">×</button>`;
    d.querySelector('button').addEventListener('click', () => { neueFotos.splice(i, 1); fotovorschau(); });
    reihe.appendChild(d);
  });
}

async function standortBestimmen() {
  $('#standorttext').textContent = 'Suche GPS …';
  neuerStandort = await standortHolen();
  $('#standorttext').textContent = neuerStandort
    ? `${neuerStandort.lat.toFixed(5)}, ${neuerStandort.lon.toFixed(5)} (± ${Math.round(neuerStandort.genauigkeit)} m)`
    : 'Kein Standort. Erlaube den Standortzugriff in den iPhone-Einstellungen unter Datenschutz → Ortungsdienste → Safari-Websites.';
}

async function zeigeErfassen() {
  zeige('erfassen', 'Neuer Fang');
  urlsFreigeben();
  const form = $('#fangformular');
  form.reset();
  const letzte = (await DB.alle('faenge')).sort((a, b) => b.datum.localeCompare(a.datum))[0];
  form.methode.innerHTML = METHODEN.map(m => `<option>${m}</option>`).join('');
  if (letzte) { form.methode.value = letzte.methode; form.gewaesser.value = letzte.gewaesser || ''; form.koeder.value = letzte.koeder || ''; }
  form.datum.value = lokalZeit(new Date());
  neueFotos = [];
  fotovorschau();
  vorschlaegeFuellen();
  standortBestimmen();
}

$('#standortneu').addEventListener('click', standortBestimmen);

$('#fotoeingabe').addEventListener('change', async e => {
  for (const datei of e.target.files) {
    try { neueFotos.push(await bildVerkleinern(datei)); } catch (err) { meldung(err.message); }
  }
  e.target.value = '';
  fotovorschau();
});

$('#fangformular').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const num = v => v === '' ? null : Number(String(v).replace(',', '.'));
  const fang = {
    id: neueId(),
    datum: new Date(form.datum.value).toISOString(),
    fischart: form.fischart.value.trim(),
    laengeCm: num(form.laengeCm.value),
    gewichtGramm: num(form.gewichtGramm.value),
    koeder: form.koeder.value.trim(),
    methode: form.methode.value,
    gewaesser: form.gewaesser.value.trim(),
    notiz: form.notiz.value.trim(),
    zurueckgesetzt: form.zurueckgesetzt.checked,
    lat: neuerStandort ? neuerStandort.lat : null,
    lon: neuerStandort ? neuerStandort.lon : null,
    fotoIds: [],
    wetter: null,
  };
  for (const blob of neueFotos) {
    const id = neueId();
    await DB.speichere('fotos', { id, fangId: fang.id, blob });
    fang.fotoIds.push(id);
  }
  await DB.speichere('faenge', fang);
  meldung('Fang gespeichert 🎣');
  zeigeListe();
  if (fang.lat != null) {
    try {
      fang.wetter = await Wetter.laden(fang.lat, fang.lon, fang.datum);
      await DB.speichere('faenge', fang);
      if (aktuelleAnsicht === 'liste') zeigeListe();
    } catch (err) { meldung('Kein Netz: Wetter wird später nachgeladen'); }
  }
});

/* ---------- Detail ---------- */
function zeile(titel, wert) {
  return `<div class="zeile"><span>${esc(titel)}</span><span>${esc(wert == null || wert === '' ? '–' : wert)}</span></div>`;
}

async function zeigeDetail(id) {
  const f = await DB.hole('faenge', id);
  if (!f) return zeigeListe();
  zeige('detail', f.fischart || 'Fang');
  urlsFreigeben();
  const fotos = [];
  for (const fid of f.fotoIds || []) { const ft = await DB.hole('fotos', fid); if (ft) fotos.push(fotoUrl(ft.blob)); }
  const w = f.wetter;
  const bft = w ? Wetter.beaufort(w.windKmh) : null;
  const html = `
    ${fotos.length ? `<div class="galerie">${fotos.map(u => `<img src="${u}" alt="">`).join('')}</div>` : ''}
    <div class="karte-box"><h2>Fang</h2>
      ${zeile('Fischart', f.fischart)}
      ${zeile('Länge', f.laengeCm != null ? zahl(f.laengeCm, 1) + ' cm' : null)}
      ${zeile('Gewicht', f.gewichtGramm != null ? zahl(f.gewichtGramm, 0) + ' g' : null)}
      ${zeile('Köder', f.koeder)}
      ${zeile('Methode', f.methode)}
      ${zeile('Gewässer', f.gewaesser)}
      ${zeile('Zeitpunkt', datumText(f.datum))}
      ${zeile('Zurückgesetzt', f.zurueckgesetzt ? 'Ja' : 'Nein')}
      ${f.notiz ? `<p>${esc(f.notiz)}</p>` : ''}
    </div>
    <div class="karte-box"><h2>Wetter</h2>
      ${w ? `
        ${zeile('Temperatur', zahl(w.temperaturC, 1) + ' °C')}
        ${zeile('Wind', `${zahl(w.windKmh, 0)} km/h (Bft ${bft}) aus ${Wetter.richtung(w.windrichtungGrad)}`)}
        ${zeile('Böen', w.boeenKmh != null ? zahl(w.boeenKmh, 0) + ' km/h' : null)}
        ${zeile('Luftdruck', w.luftdruckHpa != null ? zahl(w.luftdruckHpa, 0) + ' hPa' : null)}
        ${zeile('Luftdruck-Trend', Wetter.trend(w.luftdruckTrendHpa))}
        ${zeile('Bewölkung', w.bewoelkungProzent != null ? zahl(w.bewoelkungProzent, 0) + ' %' : null)}
        ${zeile('Niederschlag', w.niederschlagMm != null ? zahl(w.niederschlagMm, 1) + ' mm' : null)}
        <p class="hinweis">Wetterdaten: Open-Meteo.com</p>`
      : f.lat == null ? '<p class="hinweis">Ohne Standort kann kein Wetter geladen werden.</p>'
      : '<button id="wetterladen" class="knopf zweit">Wetter jetzt laden</button>'}
    </div>
    ${f.lat != null ? `<div class="karte-box"><h2>Standort</h2><div id="minikarte" class="minikarte"></div></div>` : ''}
    <button id="loeschen" class="knopf gefahr">Fang löschen</button>`;
  const el = $('#ansicht-detail');
  el.innerHTML = html;

  if (f.lat != null && window.L) {
    const m = L.map('minikarte', { zoomControl: false, attributionControl: true }).setView([f.lat, f.lon], 14);
    kartenKacheln().addTo(m);
    L.marker([f.lat, f.lon]).addTo(m);
  }
  const wl = $('#wetterladen');
  if (wl) wl.addEventListener('click', async () => {
    wl.textContent = 'Lade …'; wl.disabled = true;
    try { f.wetter = await Wetter.laden(f.lat, f.lon, f.datum); await DB.speichere('faenge', f); zeigeDetail(f.id); }
    catch (e) { wl.textContent = 'Hat nicht geklappt. Bist du online?'; wl.disabled = false; }
  });
  $('#loeschen').addEventListener('click', async () => {
    if (!confirm('Diesen Fang wirklich löschen?')) return;
    for (const fid of f.fotoIds || []) await DB.loesche('fotos', fid);
    await DB.loesche('faenge', f.id);
    meldung('Fang gelöscht');
    zeigeListe();
  });
}

/* ---------- Karte ---------- */
function kartenKacheln() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© OpenStreetMap',
  });
}

async function zeigeKarte() {
  zeige('karte', 'Karte');
  if (!window.L) { $('#karte').innerHTML = '<p class="hinweis" style="padding:12px">Karte braucht beim ersten Öffnen Internet.</p>'; return; }
  if (!karte) { karte = L.map('karte'); kartenKacheln().addTo(karte); }
  karte.eachLayer(l => { if (l instanceof L.Marker) karte.removeLayer(l); });
  const faenge = (await DB.alle('faenge')).filter(f => f.lat != null);
  const punkte = [];
  for (const f of faenge) {
    punkte.push([f.lat, f.lon]);
    L.marker([f.lat, f.lon]).addTo(karte)
      .bindPopup(`<strong>${esc(f.fischart)}</strong><br>${esc(masseText(f))}<br>${esc(datumText(f.datum))}<br><a href="#" data-id="${f.id}">Details</a>`);
  }
  karte.off('popupopen').on('popupopen', e => {
    const a = e.popup.getElement().querySelector('a[data-id]');
    if (a) a.addEventListener('click', ev => { ev.preventDefault(); zeigeDetail(a.dataset.id); });
  });
  setTimeout(() => {
    karte.invalidateSize();
    if (punkte.length) karte.fitBounds(punkte, { padding: [40, 40], maxZoom: 14 });
    else karte.setView([51.2, 10.4], 6); // Deutschland
  }, 50);
}

/* ---------- Mehr: Statistik + Sicherung ---------- */
async function zeigeMehr() {
  zeige('mehr', 'Mehr');
  $('#version').textContent = 'Version ' + VERSION;
  const faenge = await DB.alle('faenge');
  if (!faenge.length) { $('#statistik').innerHTML = '<p class="hinweis">Noch keine Fänge.</p>'; return; }
  const zaehle = feld => {
    const z = {};
    faenge.forEach(f => { const k = f[feld] || '–'; z[k] = (z[k] || 0) + 1; });
    return Object.entries(z).sort((a, b) => b[1] - a[1]);
  };
  const rekorde = {};
  faenge.forEach(f => {
    if (f.laengeCm != null && (!rekorde[f.fischart] || f.laengeCm > rekorde[f.fischart].laengeCm)) rekorde[f.fischart] = f;
  });
  $('#statistik').innerHTML = `
    ${zeile('Fänge gesamt', faenge.length)}
    ${zeile('Zurückgesetzt', faenge.filter(f => f.zurueckgesetzt).length)}
    <p class="hinweis">Häufigste Fischarten</p>${zaehle('fischart').slice(0, 5).map(([k, v]) => zeile(k, v)).join('')}
    <p class="hinweis">Erfolgreichste Köder</p>${zaehle('koeder').slice(0, 5).map(([k, v]) => zeile(k, v)).join('')}
    <p class="hinweis">Rekorde (Länge)</p>${Object.values(rekorde).map(f => zeile(f.fischart, zahl(f.laengeCm, 1) + ' cm')).join('')}`;
}

function blobZuDataUrl(blob) {
  return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
}

$('#export').addEventListener('click', async () => {
  meldung('Sicherung wird erstellt …');
  const faenge = await DB.alle('faenge');
  const fotos = await DB.alle('fotos');
  const daten = {
    app: 'fangtagebuch', version: 1, erstellt: new Date().toISOString(), faenge,
    fotos: await Promise.all(fotos.map(async f => ({ id: f.id, fangId: f.fangId, daten: await blobZuDataUrl(f.blob) }))),
  };
  const datei = new File([JSON.stringify(daten)], `fangtagebuch-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [datei] })) {
    try { await navigator.share({ files: [datei], title: 'Fangtagebuch-Sicherung' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei); a.download = datei.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

$('#import').addEventListener('change', async e => {
  const datei = e.target.files[0];
  e.target.value = '';
  if (!datei) return;
  try {
    const daten = JSON.parse(await datei.text());
    if (daten.app !== 'fangtagebuch') throw new Error('Keine Fangtagebuch-Sicherung');
    for (const f of daten.fotos || []) {
      const blob = await (await fetch(f.daten)).blob();
      await DB.speichere('fotos', { id: f.id, fangId: f.fangId, blob });
    }
    for (const f of daten.faenge || []) await DB.speichere('faenge', f);
    meldung(`${(daten.faenge || []).length} Fänge importiert`);
    zeigeMehr();
  } catch (err) { meldung('Import fehlgeschlagen: ' + err.message, 4000); }
});

/* ---------- Start ---------- */
(async function start() {
  await DB.oeffnen();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  await zeigeListe();
  fehlendesWetterNachladen();
  window.addEventListener('online', fehlendesWetterNachladen);
})();
