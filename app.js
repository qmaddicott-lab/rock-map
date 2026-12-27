{
const WMS = 'https://map.bgs.ac.uk/arcgis/services/BGS_Detailed_Geology/MapServer/WMSServer';
const OGC = 'https://ogcapi.bgs.ac.uk/v2/collections/published.gb_625k_';
const R625 = 'https://map.bgs.ac.uk/arcgis/rest/services/SDDS/Geology_625k/MapServer/export';
const COL = {bed:'bedrock_wgs84', sup:'superficial_geology_wgs84', dyke:'bedrock_fault_geology_dykes_wgs84', fault:'bedrock_fault_geology_lines_wgs84'};
const MINDAT = 'https://api.mindat.org/v1/localities/';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('rockmap.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rockmap.' + k, JSON.stringify(v)); } catch {} }};
const local = location.protocol === 'file:';
const cfg = Object.assign({base: local ? 'topo' : 'osm', bed:true, sup:false, lin:true, dyke:true, fault:false, loc:true, op:.55, osKey:'', mdKey:'', view:[54.62,-2.15,11]}, store.get('cfg', {}));
const save = () => store.set('cfg', cfg);
let pins = store.get('pins', []), toastT;
const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 5000); };

const map = L.map('map', {zoomControl:false, minZoom:6, maxZoom:18, maxBounds:[[48.5,-9],[61.5,4]], preferCanvas:true}).setView(cfg.view.slice(0, 2), cfg.view[2]);
L.control.scale({position:'bottomright'}).addTo(map);
map.createPane('hill').style.zIndex = 190; map.createPane('geo0').style.zIndex = 245; map.createPane('geo').style.zIndex = 250;
map.attributionControl.addAttribution('Contains British Geological Survey materials © UKRI ' + new Date().getFullYear());

/* Base maps */
const BASES = {
 hills:['Hills and towns (works offline)', '', {}],
 osm:['OpenStreetMap','https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19, crossOrigin:'anonymous', attribution:'© OpenStreetMap contributors'}],
 topo:['Topographic (Esri)','https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19, crossOrigin:'anonymous', attribution:'Esri and data providers'}],
 contour:['Contours (OpenTopoMap)','https://a.tile.opentopomap.org/{z}/{x}/{y}.png',{maxNativeZoom:17, attribution:'© OpenStreetMap contributors, SRTM, OpenTopoMap (CC-BY-SA)'}],
 sat:['Satellite (Esri)','https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19, crossOrigin:'anonymous', attribution:'Esri, Maxar, Earthstar Geographics'}],
 os:['OS Outdoor (needs OS key)','https://api.os.uk/maps/raster/v1/zxy/Outdoor_3857/{z}/{x}/{y}.png?key={key}',{minZoom:7, maxZoom:20, attribution:'Contains OS data © Crown copyright'}]};
let base;
function setBase() {
  if (cfg.base === 'os' && !cfg.osKey) { toast('Add an OS Data Hub key below to use the OS map.'); cfg.base = 'topo'; }
  if (base) map.removeLayer(base);
  const b = BASES[cfg.base] || BASES.topo; let bad = 0, ok = 0;
  if (cfg.base === 'hills') { base = null; return drawOff(); }
  const me = base = L.tileLayer(b[1], {...b[2], key: encodeURIComponent(cfg.osKey), referrerPolicy:'strict-origin-when-cross-origin'});
  me.on('tileload', () => ok++).on('tileerror', () => { if (++bad === 6 && !ok && me === base) probe().then(() => off || toast(`${b[0]} is not loading. Try another base map in Layers.`)); });
  me.addTo(map).bringToBack(); drawOff();
}

/* BGS 1:50,000 picture layers. Layer names are read from the service so a BGS rename does not break them. */
let off = !navigator.onLine, probed = 0;
let wmsNames = {bed:['BGS.50k.Bedrock'], sup:['BGS.50k.Superficial.deposits'], lin:['BGS.50k.Linear.features']}, gfi = 'text/xml';
const wms = {};
const box3857 = (z, x, y) => { const w = 40075016.685578 / 2 ** z, h = 20037508.342789, l = x * w - h, t = h - y * w; return [l, t - w, l + w, t].join(); };
const url625 = (n, z, x, y) => `${R625}?bbox=${box3857(z, x, y)}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&layers=show:${n}&f=image`;
const url50 = (k, z, x, y) => `${WMS}?service=WMS&version=1.3.0&request=GetMap&layers=${wmsNames[k].join()}&styles=&crs=EPSG:3857&bbox=${box3857(z, x, y)}&width=256&height=256&format=image/png&transparent=true`;
const Geo = L.TileLayer.extend({getTileUrl(c) { return this.options.make(this._getZoomForUrl(), c.x, c.y); }});
async function get(url, type = 'json', ms = 25000, opt = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, {...opt, signal:c.signal}); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), {status:r.status}); return await r[type](); }
  finally { clearTimeout(t); }
}
async function readCaps() {
  try {
    const x = new DOMParser().parseFromString(await get(WMS + '?service=WMS&request=GetCapabilities&version=1.3.0', 'text'), 'text/xml');
    const leaf = [...x.getElementsByTagName('Layer')].filter(l => !l.getElementsByTagName('Layer').length).map(l => {
      const c = n => [...l.children].find(e => e.localName === n)?.textContent || ''; return {n:c('Name'), t:c('Name') + ' ' + c('Title')}; }).filter(l => l.n);
    const f = re => leaf.filter(l => re.test(l.t)).map(l => l.n), pick = {bed:f(/bedrock/i), sup:f(/superficial/i), lin:f(/linear/i)};
    for (const k in pick) if (pick[k].length) wmsNames[k] = pick[k];
    const fm = [...(x.getElementsByTagName('GetFeatureInfo')[0]?.getElementsByTagName('Format') || [])].map(e => e.textContent);
    gfi = fm.find(s => /geo\+?json/i.test(s)) || fm.find(s => /xml/i.test(s)) || gfi;
  } catch {}
}
function drawWms() {
  for (const k in wms) { map.removeLayer(wms[k]); delete wms[k]; }
  if (cfg.bed && !off) wms.bed6 = new Geo('', {crossOrigin:'anonymous', make:(z, x, y) => url625(3, z, x, y), pane:'geo', maxZoom:12, opacity:cfg.op}).addTo(map);
  if (cfg.sup && !off) wms.sup6 = new Geo('', {crossOrigin:'anonymous', make:(z, x, y) => url625(2, z, x, y), pane:'geo', maxZoom:12, opacity:cfg.op}).addTo(map);
  for (const k of ['bed','sup','lin']) {
    if (cfg[k]) wms[k] = new Geo('', {crossOrigin:'anonymous', make:(z, x, y) => url50(k, z, x, y), maxNativeZoom:off ? 15 : 18, opacity:k === 'lin' ? 1 : cfg.op, pane:'geo', minZoom:13}).addTo(map);
  }
  hint();
}

/* BGS 1:625,000 vector data */
const prop = (o, ...res) => { for (const re of res) for (const k in o) if (re.test(k) && o[k] != null && String(o[k]).trim()) return String(o[k]).trim(); return ''; };
const nice = s => { s = String(s || ''); return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s; };
const facts = p => ({name:nice(prop(p, /^lex_d$/i, /^fltname_d$/i)).replace(/^Unnamed igneous intrusion, (.)/, (_, c) => 'Igneous intrusion, ' + c.toUpperCase()).replace(/^(Igneous intrusion, .* to )(.)/, (_, a, c) => a + c.toUpperCase()), rock:nice(prop(p, /^rcs_d$/i, /^rock_d$/i)), feat:nice(prop(p, /^feature_d$/i)), grp:[prop(p, /^fm_eq_d$/i), prop(p, /^subgp_eq_d$/i), prop(p, /^gp_eq_d$/i)].join(' '),
  age:([prop(p, /^max_(period|system)$/i), prop(p, /^min_(period|system)$/i)].map(v => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase()).filter((v, i, a) => v && a.indexOf(v) === i).join(' to ')), link:/^https:\/\/[\w.-]*bgs\.ac\.uk\//.test(prop(p, /^lex_web$/i)) ? prop(p, /^lex_web$/i) : ''});
const cache = new Map();
/* England at 1:625,000 is packed in data/ so rock lookups work with no signal */
const packs = {};
function pack(k) {
  return packs[k] ??= get(`data/${k}.json`, 'json', 60000).then(d => d.f.map(([a, line, polys]) => {
    let w = 1e9, s = 1e9, e = -1e9, n = -1e9;
    const c = polys.map(p => p.map(r => { let x = 0, y = 0; const o = []; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; o.push([x / 1e4, y / 1e4]); } return o; }));
    return {type:'Feature', bb:[w / 1e4, s / 1e4, e / 1e4, n / 1e4], properties:Object.fromEntries(d.k.map((q, i) => [q, d.a[a][i]])), geometry:line ? {type:'MultiLineString', coordinates:c.flat()} : {type:'MultiPolygon', coordinates:c}};
  })).catch(e => { delete packs[k]; throw e; });
}
const inBox = (f, b) => f.bb[0] <= b[2] && f.bb[2] >= b[0] && f.bb[1] <= b[3] && f.bb[3] >= b[1];
function ogc(k, b, limit) {
  if (local || b[3] > 55.8 || b[0] < -6.4) return ogcNet(k, b, limit);
  return pack(k).then(fs => fs.filter(f => inBox(f, b)), () => ogcNet(k, b, limit));
}
const at625 = async (k, ll) => (await ogc(k, [ll.lng - 4e-4, ll.lat - 4e-4, ll.lng + 4e-4, ll.lat + 4e-4], 10)).find(f => contains(f.geometry, ll.lng, ll.lat))?.properties;
function ogcNet(k, b, limit = 500) {
  const url = `${OGC}${COL[k]}/items.json?limit=${limit}&precision=5&bbox=${b.map(n => n.toFixed(4)).join()}`;
  if (!cache.has(url)) { if (cache.size > 60) cache.delete(cache.keys().next().value); cache.set(url, get(url).then(j => j.features || []).catch(e => { cache.delete(url); throw e; })); }
  return cache.get(url);
}
const lineLayer = {}, STY = {dyke:{color:'#d4001f', weight:3, fillOpacity:.12}, fault:{color:'#1c1c1c', weight:2, dashArray:'8 5'}};
let lineErr;
async function drawLines() {
  for (const k of ['dyke','fault']) {
    if (!cfg[k] || map.getZoom() < (k === 'dyke' ? 8 : 9)) { lineLayer[k]?.remove(); lineLayer[k] = null; continue; }
    const b = map.getBounds().pad(.15), r = Math.floor, q = 4;
    try {
      const fs = await ogc(k, [r(b.getWest() * q) / q, r(b.getSouth() * q) / q, Math.ceil(b.getEast() * q) / q, Math.ceil(b.getNorth() * q) / q], 1000);
      if (!cfg[k]) continue;
      const nu = L.geoJSON(fs, {style:STY[k], onEachFeature:(f, l) => l.on('click', e => { L.DomEvent.stop(e); if (!secPick(e.latlng)) showLine(k, f, e.latlng); })});
      lineLayer[k]?.remove(); lineLayer[k] = nu.addTo(map); lineErr = 0;
    } catch { if (!lineErr) { lineErr = 1; toast('BGS dyke and fault lines are not loading. They will retry when you move the map.'); } }
  }
}

/* Geometry */
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const contains = (g, x, y) => g && (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).some(p => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h)));
function lineDist(g, ll) { // metres to the nearest point of a line
  const kx = 111320 * Math.cos(ll.lat * Math.PI / 180), ky = 111320; let best = Infinity;
  const parts = !g ? [] : g.type === 'LineString' ? [g.coordinates] : /MultiLine|^Polygon/.test(g.type) ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
  for (const c of parts) for (let i = 1; i < c.length; i++) {
    const ax = (c[i-1][0] - ll.lng) * kx, ay = (c[i-1][1] - ll.lat) * ky, dx = (c[i][0] - ll.lng) * kx - ax, dy = (c[i][1] - ll.lat) * ky - ay, d = dx*dx + dy*dy;
    const t = d ? Math.max(0, Math.min(1, -(ax*dx + ay*dy) / d)) : 0; best = Math.min(best, Math.hypot(ax + t*dx, ay + t*dy)); }
  return best;
}
const dist = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;

/* British National Grid (OSGB36, Helmert shift: accurate to about 5 m) */
const rad = Math.PI / 180, A = 6377563.396, B = 6356256.909, F0 = .9996012717, N0 = -1e5, E0 = 4e5, P0 = 49 * rad, L0 = -2 * rad, E2 = 1 - B*B/(A*A), nn = (A - B) / (A + B);
function shift(lat, lon, inv) {
  const s = inv ? -1 : 1, [a1, b1] = inv ? [A, B] : [6378137, 6356752.3142], [a2, b2] = inv ? [6378137, 6356752.3142] : [A, B];
  const p = lat * rad, l = lon * rad, e = 1 - b1*b1/(a1*a1), v = a1 / Math.sqrt(1 - e * Math.sin(p)**2), x = v * Math.cos(p) * Math.cos(l), y = v * Math.cos(p) * Math.sin(l), z = v * (1 - e) * Math.sin(p);
  const k = 1 + s * 20.4894e-6, r = s * rad / 3600, rx = -.1502 * r, ry = -.247 * r, rz = -.8421 * r;
  const X = -446.448*s + k*x - rz*y + ry*z, Y = 125.157*s + rz*x + k*y - rx*z, Z = -542.06*s - ry*x + rx*y + k*z, e2 = 1 - b2*b2/(a2*a2), q = Math.hypot(X, Y);
  let f = Math.atan2(Z, q * (1 - e2)); for (let i = 0; i < 6; i++) f = Math.atan2(Z + e2 * a2 / Math.sqrt(1 - e2 * Math.sin(f)**2) * Math.sin(f), q);
  return [f / rad, Math.atan2(Y, X) / rad];
}
const arc = p => B * F0 * ((1 + nn + 1.25*nn**2 + 1.25*nn**3) * (p - P0) - (3*nn + 3*nn**2 + 2.625*nn**3) * Math.sin(p - P0) * Math.cos(p + P0) + (1.875*nn**2 + 1.875*nn**3) * Math.sin(2*(p - P0)) * Math.cos(2*(p + P0)) - 35/24*nn**3 * Math.sin(3*(p - P0)) * Math.cos(3*(p + P0)));
function toEN(lat, lon) {
  const [a, b] = shift(lat, lon), p = a * rad, l = b * rad, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), v = A*F0/Math.sqrt(1 - E2*s*s), r = A*F0*(1 - E2)/(1 - E2*s*s)**1.5, h = v/r - 1, d = l - L0;
  return [E0 + v*c*d + v/6*c**3*(v/r - t*t)*d**3 + v/120*c**5*(5 - 18*t*t + t**4 + 14*h - 58*t*t*h)*d**5,
    arc(p) + N0 + v/2*s*c*d*d + v/24*s*c**3*(5 - t*t + 9*h)*d**4 + v/720*s*c**5*(61 - 58*t*t + t**4)*d**6];
}
function toLL(e, n) { // invert by iteration on toEN
  let lat = 49 + (n + 1e5) / 111200, lon = -2 + (e - 4e5) / (111320 * Math.cos((49 + (n + 1e5) / 111200) * rad));
  for (let i = 0; i < 12; i++) { const [x, y] = toEN(lat, lon); lat += (n - y) / 111200; lon += (e - x) / (111320 * Math.cos(lat * rad)); }
  return [lat, lon];
}
const LT = 'ABCDEFGHJKLMNOPQRSTUVWXYZ';
function gridRef(lat, lon) {
  const [e, n] = toEN(lat, lon).map(Math.floor); if (e < 0 || n < 0 || e >= 7e5 || n >= 13e5) return '';
  const a = Math.floor(e / 1e5), b = Math.floor(n / 1e5), i = 19 - b - (19 - b) % 5 + Math.floor((a + 10) / 5), j = (19 - b) * 5 % 25 + a % 5;
  return LT[i] + LT[j] + ' ' + String(Math.floor(e % 1e5 / 10)).padStart(4, 0) + ' ' + String(Math.floor(n % 1e5 / 10)).padStart(4, 0);
}
function fromGrid(s) {
  const m = s.toUpperCase().replace(/\s+/g, '').match(/^([HNST][A-HJ-Z])(\d{2,10})$/); if (!m || m[2].length % 2) return;
  const i = LT.indexOf(m[1][0]), j = LT.indexOf(m[1][1]), k = m[2].length / 2, u = 10 ** (5 - k);
  return toLL((((i - 2) % 5) * 5 + j % 5) * 1e5 + (+m[2].slice(0, k) + .5) * u, (19 - Math.floor(i / 5) * 5 - Math.floor(j / 5)) * 1e5 + (+m[2].slice(k) + .5) * u);
}

/* Mindat localities: UK list fetched once with the user's own key, kept in IndexedDB */
let sites = STARTER.map(s => ({n:s[0], y:s[1], x:s[2], m:s[3]})), mdReady = false, mdBusy = false;
const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('rockmap', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const r = fn(o.result.transaction('kv', mode).objectStore('kv')); r.onsuccess = () => { ok(r.result); o.result.close(); }; r.onerror = () => no(r.error); }; });
const mdHead = () => ({headers:{Authorization:'Token ' + cfg.mdKey}});
async function loadMindat(force) {
  if (mdBusy) return;
  if (!force) { const c = await idb('readonly', s => s.get('uk')).catch(() => 0); if (c?.length) { sites = c; mdReady = true; drawSites(); return; } }
  if (!cfg.mdKey) return;
  mdBusy = true; const out = [], note = t => { if ($('mdState')) $('mdState').textContent = t; };
  try {
    let url = MINDAT + '?country=UK&page_size=1000&fields=id,txt,latitude,longitude,description_short'; const seen = new Set();
    while (url && !seen.has(url)) {
      seen.add(url); note(`Loading Mindat localities: ${out.length} with positions so far.`);
      const j = await get(url, 'json', 90000, mdHead());
      for (const r of j.results || []) if (+r.latitude && +r.longitude) out.push({id:+r.id, n:String(r.txt || ''), y:+r.latitude, x:+r.longitude, m:String(r.description_short || '').replace(/<[^>]*>/g, ' ').slice(0, 300)});
      url = j.next ? j.next.replace(/^http:/, 'https:') : ''; if (url && !url.startsWith(MINDAT)) url = '';
    }
    if (!out.length) throw new Error('empty');
    sites = out; mdReady = true; await idb('readwrite', s => s.put(out, 'uk')).catch(() => {});
    note(`${out.length} Mindat localities saved on this device.`); drawSites();
  } catch (e) {
    note(e.status === 401 || e.status === 403 ? 'Mindat refused this key. Check it on your Mindat account page.' : 'Could not load Mindat localities. Check your connection and key, then try again.');
  } finally { mdBusy = false; }
}
const siteLayer = L.layerGroup().addTo(map), pinLayer = L.layerGroup().addTo(map);
function drawSites() {
  siteLayer.clearLayers(); if (!cfg.loc) return;
  const b = map.getBounds().pad(.1), v = sites.filter(s => b.contains([s.y, s.x])); if (mdReady && map.getZoom() < 10) return;
  for (const s of v.slice(0, 1500)) L.circleMarker([s.y, s.x], {radius:7, color:'#fff', weight:2, fillColor:'#0a6ebd', fillOpacity:1}).bindTooltip(esc(s.n.split(',')[0])).on('click', e => { L.DomEvent.stop(e); if (!secPick(e.latlng)) showSite(s); }).addTo(siteLayer);
}
const mdLink = s => s.id ? `https://www.mindat.org/loc-${s.id}.html` : 'https://www.mindat.org/search.php?search=' + encodeURIComponent(s.n.split(',')[0]);

/* Details panel */
let token = 0; const mark = L.layerGroup().addTo(map);
function panel(h) { $('info').innerHTML = `<button class="x" aria-label="Close details" data-close>×</button>${h}`; $('info').hidden = false; $('info').scrollTop = 0; $('info').classList.remove('wide'); $('foot').hidden = true; showLayers(false); }
const rockBody = r => `<h3>What it looks like</h3><p>${r.looks}</p><h3>Mineralogy</h3>${r.min.map(m => `<div class="min"><i style="background:${m[2]}"></i>${m[0]}<span>${m[1]}</span></div>`).join('')}<h3>Test it in the hand</h3><p>${r.test}</p><h3>Deposits and minerals to look for</h3><p>${r.dep}</p>`;
const swBox = r => r ? `<div class="sw">${swatch(r)}</div>` : '';
const where = ll => `${gridRef(ll.lat, ll.lng) || 'Off the British grid'} · ${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)}`;
const sitesNear = (ll, km = 10, n = 8) => sites.map(s => ({s, d:map.distance(ll, [s.y, s.x])})).filter(o => o.d < km * 1000).sort((a, b) => a.d - b.d).slice(0, n);
let acts = [];
const row = (t, d, sub, fn) => `<button class="near" data-act="${acts.push(fn) - 1}"><b>${esc(t)}</b><span>${d}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
function sitesHtml(ll) {
  const n = sitesNear(ll);
  return `<h3>${mdReady ? 'Mindat localities' : 'Known mineral sites'} within 10 km</h3>${n.map(o => row(o.s.n, dist(o.d), o.s.m, () => showSite(o.s))).join('') || '<p class="mut">None in the loaded list.</p>'}${mdReady ? '<small>Locality data: mindat.org</small>' : '<p class="mut">This is a short built-in list with approximate positions. Add a Mindat key in Layers for the full set.</p>'}`;
}
const safety = '<p class="warn">Mapped rock may lie under soil or drift. Get the landowner\'s permission, do not hammer at protected sites (SSSIs), and stay out of old mine workings.</p>';

async function attrsAt(k, ll) { // 1:50,000 attributes at a point
  if (off) throw new Error('offline');
  const z = Math.max(map.getZoom(), 14), p = map.project(ll, z), a = map.unproject(p.subtract([50, 50]), z), b = map.unproject(p.add([51, 51]), z), c = L.CRS.EPSG3857, s = c.project(a), t = c.project(b);
  const ns = wmsNames[k].join(), txt = await get(`${WMS}?service=WMS&version=1.3.0&request=GetFeatureInfo&layers=${ns}&query_layers=${ns}&styles=&crs=EPSG:3857&bbox=${s.x},${t.y},${t.x},${s.y}&width=101&height=101&i=50&j=50&format=image/png&info_format=${encodeURIComponent(gfi)}&feature_count=5`, 'text', 12000);
  if (/^\s*\{/.test(txt)) return (JSON.parse(txt).features || []).map(f => f.properties);
  const x = new DOMParser().parseFromString(txt, 'text/xml'); return [...x.getElementsByTagName('FIELDS')].map(e => Object.fromEntries([...e.attributes].map(q => [q.name, q.value])));
}
async function pointInfo(ll) {
  const r = await Promise.allSettled(['bed','sup','lin'].map(k => attrsAt(k, ll))); return {bed:r[0].value?.[0], sup:r[1].value?.[0], lin:(r[2].value || []).map(facts).filter(t => t.feat || t.name)};
}
async function inspect(ll) {
  const me = ++token; mark.clearLayers(); L.circleMarker(ll, {radius:9, color:'#fff', weight:3, fillColor:'#4a1d4f', fillOpacity:1}).addTo(mark);
  panel(`<div class="pad"><h2>Reading the map</h2><p class="mut">${where(ll)}</p><p>Asking the British Geological Survey what lies here.</p></div>`);
  if (innerWidth <= 760) { const y = map.latLngToContainerPoint(ll).y; if (y > innerHeight * .4) map.panBy([0, y - innerHeight * .27]); }
  const e = .0004, box = [ll.lng - e, ll.lat - e, ll.lng + e, ll.lat + e], w = .16, n = .09, wide = [ll.lng - w, ll.lat - n, ll.lng + w, ll.lat + n];
  const [d, b, s, dy, fa] = (await Promise.allSettled([pointInfo(ll), ogc('bed', box, 10), ogc('sup', box, 10), ogc('dyke', wide), ogc('fault', wide)])).map(x => x.status === 'fulfilled' ? x.value : null);
  if (me !== token) return;
  const at = fs => fs?.find(f => contains(f.geometry, ll.lng, ll.lat)), bf = at(b), sf = at(s);
  const mk = (det, f) => { const p = det && (facts(det).rock || facts(det).name) ? det : f?.properties; return p && {...facts(p), raw:p, scale:p === det ? '1:50,000' : '1:625,000'}; };
  render(ll, {bed:mk(d?.bed, bf), sup:mk(d?.sup, sf), geom:bf, lines:d?.lin || [], dykes:dy, faults:fa, down:!b && !d?.bed}, 'bed');
}
function render(ll, R, tab) {
  acts = []; const u = R[tab], txt = u ? u.rock + ' ' + u.name : '', rocks = u ? (matchRocks(u.rock, tab === 'sup').length ? matchRocks(u.rock, tab === 'sup') : matchRocks(u.name, tab === 'sup')) : [], r = rocks[0], un = matchUnit(txt) || matchUnit(u?.grp);
  const near = (fs, k, name) => { if (!fs) return `<h3>${name}</h3><p class="mut">Could not be loaded just now.</p>`;
    const seen = {}; fs.map(f => ({f, d:lineDist(f.geometry, ll)})).filter(o => o.d < 1e4).sort((a, b) => a.d - b.d).forEach(o => { const t = facts(o.f.properties), id = t.name + t.rock; (seen[id] ??= {...o, t}); });
    return `<h3>${name}</h3>${Object.values(seen).slice(0, 5).map(o => row(o.t.name || (k === 'dyke' ? 'Dyke' : 'Fault'), dist(o.d), k === 'dyke' ? o.t.rock : '', () => showLine(k, o.f, ll, true))).join('') || '<p class="mut">None mapped within 10 km at 1:625,000 scale. Zoom in to see smaller ones on the detailed map.</p>'}`; };
  panel(`${swBox(r)}<div class="pad"><h2>${esc(u ? (r?.name || u.rock || u.name) : tab === 'sup' ? 'No superficial deposit mapped' : R.down ? 'Could not reach BGS' : 'No bedrock found here')}</h2><p class="mut">${where(ll)}</p>
  <div class="tabs"><button data-act="${acts.push(() => render(ll, R, 'bed')) - 1}" aria-pressed="${tab === 'bed'}">Bedrock</button><button data-act="${acts.push(() => render(ll, R, 'sup')) - 1}" aria-pressed="${tab === 'sup'}">Superficial</button><button data-act="${acts.push(() => pinForm(ll, r?.name || '')) - 1}">Save this spot</button></div>
  ${u ? `<dl><dt>Unit</dt><dd>${esc(u.name || 'Not named')}</dd><dt>Mapped as</dt><dd>${esc(u.rock || 'Not stated')}</dd>${u.age ? `<dt>Age</dt><dd>${esc(u.age)}</dd>` : ''}${r ? `<dt>Type</dt><dd>${r.cls}</dd>` : ''}<dt>Source</dt><dd>BGS Geology ${u.scale}${u.link ? ` · <a target="_blank" rel="noopener" href="${esc(u.link)}">BGS unit entry</a>` : ''}</dd></dl>` : R.down ? '<p>The BGS service did not answer. Check your connection and tap the map again.</p>' : `<p>${tab === 'sup' ? 'Bedrock is probably at or near the surface here.' : 'This may be sea, or outside the mapped area.'}</p>`}
  ${un ? `<h3>${un[1]}</h3><p>${un[2]}</p>` : ''}${r ? rockBody(r) : u ? '<p>No reference notes match this description yet.</p>' : ''}
  ${rocks.length > 1 ? `<h3>Also in this unit</h3><div class="tabs">${rocks.slice(1).map(q => `<button data-act="${acts.push(() => showRock(q, () => render(ll, R, tab))) - 1}">${q.name}</button>`).join('')}</div>` : ''}
  ${R.lines?.length ? `<h3>Mapped line at this point</h3><p>${[...new Set(R.lines.map(t => esc([t.feat, t.name, t.rock].filter(Boolean).join(', '))))].join('<br>')}</p>` : ''}${near(R.dykes, 'dyke', 'Dykes nearby')}${near(R.faults, 'fault', 'Faults nearby')}${sitesHtml(ll)}<h3>Before you go</h3>${safety}${r ? '<small>The swatch is an illustration. Mineral shares are typical for the rock type, not measured here.</small>' : ''}</div>`);
}
function showRock(r, back) { acts = [back]; panel(`${swBox(r)}<div class="pad"><h2>${r.name}</h2><p class="mut">${r.cls}</p><div class="tabs"><button data-act="0">Back to this spot</button></div>${rockBody(r)}</div>`); }
function showLine(k, f, ll, fit) {
  ++token; acts = []; mark.clearLayers(); const g = L.geoJSON(f, {style:{color:'#ffd21f', weight:9, opacity:.85}, interactive:false}).addTo(mark); if (fit) map.fitBounds(g.getBounds().extend(ll), {maxZoom:13, padding:[50, 50]});
  const t = facts(f.properties), dyke = k === 'dyke', sill = dyke && /carboniferous to permian/i.test(t.name) && /tholeiit/i.test(t.rock) && f.geometry && L.geoJSON(f).getBounds().getCenter().lat > 54.2, r = dyke ? matchRocks(t.rock)[0] || matchRocks(t.name)[0] || null : null, mid = g.getBounds().getCenter(), un = dyke && (sill && matchUnit('whin sill') || matchUnit(t.name + ' ' + t.rock) || (/pal(a)?eogene/i.test(t.age) && mid.lat > 54.3 && mid.lat < 54.95 && mid.lng > -3 && mid.lng < -.4 ? [0, 'Probably the Cleveland–Armathwaite Dyke', 'BGS leaves this dyke unnamed at this scale, but its age and position fit. ' + matchUnit('cleveland')[2]] : null));
  panel(`${swBox(r)}<div class="pad"><h2>${esc(t.name || (dyke ? 'Dyke' : 'Fault'))}</h2><p class="mut">${dyke ? sill ? 'Thin sill or dyke' : 'Dyke or thin intrusion' : 'Geological fault'} · ${where(ll)}</p><dl>${t.rock ? `<dt>Mapped as</dt><dd>${esc(t.rock)}</dd>` : ''}${t.age ? `<dt>Age</dt><dd>${esc(t.age)}</dd>` : ''}<dt>Source</dt><dd>BGS Geology 1:625,000</dd></dl>
  <h3>What this feature is</h3><p>${sill ? 'By age, rock and position this belongs with the Whin Sill intrusions. It may be the narrow edge of the sill, which lies between the layers and shows as a dark, columnar crag along a hillside, or a steep dyke linked to it. BGS keeps both in one layer at this scale.' : dyke ? 'A steep sheet of once-molten rock that filled a crack. Look for a narrow wall or trench of darker rock crossing the layers, with finer, chilled edges and baked rock on each side. A few thin intrusions in this BGS layer are not true dykes.' : 'A break along which rock has moved. On the ground, look for a sudden change of rock, a straight valley or line of springs, crushed rock, polished slickensides, or quartz, calcite and baryte veins. Many English metal veins fill faults.'}</p>${dyke ? '<p class="mut">The red strip is drawn much wider than the real rock so that it shows at this scale. Zoom in and use the detailed map for its position.</p>' : ''}
  ${un ? `<h3>${un[1]}</h3><p>${un[2]}</p>` : ''}${r ? rockBody(r) : dyke ? '<p>BGS gives no rock type that these notes cover. Most dykes in northern England are dolerite or basalt; those in Cornwall and Devon include elvan (rhyolite) and lamprophyre.</p>' : ''}${sitesHtml(ll)}<h3>Before you go</h3>${safety}</div>`);
}
async function showSite(s) {
  const me = ++token; acts = []; const ll = L.latLng(s.y, s.x); mark.clearLayers(); L.circleMarker(ll, {radius:13, color:'#ffd21f', weight:5, fill:false}).addTo(mark); if (!map.getBounds().contains(ll)) map.panTo(ll);
  panel(`<div class="pad"><h2>${esc(s.n.split(',')[0])}</h2><p class="mut">${esc(s.n.split(',').slice(1).join(',').trim())}</p><p class="mut">${where(ll)}</p>${s.m ? `<h3>${s.id ? 'Description' : 'Known for'}</h3><p>${esc(s.m)}</p>` : ''}<div id="mins"></div>
  <p><a class="btn go" style="display:inline-block" target="_blank" rel="noopener" href="${mdLink(s)}">${s.id ? 'Open on Mindat' : 'Search Mindat for this site'}</a></p><div class="tabs"><button data-act="${acts.push(() => inspect(ll)) - 1}">Rock type here</button><button data-act="${acts.push(() => pinForm(ll, s.n.split(',')[0])) - 1}">Save this spot</button></div>${s.id ? '' : '<p class="mut">Built-in site with an approximate position. Check Mindat for exact details and access.</p>'}${safety}</div>`);
  if (!s.id || !cfg.mdKey) return;
  $('mins').innerHTML = '<p class="mut">Loading the mineral list.</p>';
  try { const j = await get(`${MINDAT}${s.id}/?expand=geomaterials`, 'json', 30000, mdHead()); if (me !== token) return;
    const g = (j.geomaterials || []).map(m => typeof m === 'object' ? m.name : '').filter(Boolean).sort();
    $('mins').innerHTML = g.length ? `<h3>Recorded minerals (${g.length})</h3><p>${g.map(n => `<a target="_blank" rel="noopener" href="https://www.mindat.org/search.php?search=${encodeURIComponent(n)}">${esc(n)}</a>`).join(', ')}</p><small>Data: mindat.org</small>` : '<p class="mut">The mineral list is on the Mindat page.</p>';
  } catch { if (me === token) $('mins').innerHTML = '<p class="mut">The mineral list could not be loaded. Open the Mindat page instead.</p>'; }
}

/* Saved finds */
function drawPins() { pinLayer.clearLayers(); for (const p of pins) L.circleMarker([p.y, p.x], {radius:8, color:'#fff', weight:2, fillColor:'#e07800', fillOpacity:1}).bindTooltip(esc(p.t)).on('click', e => { L.DomEvent.stop(e); if (!secPick(e.latlng)) pinForm(L.latLng(p.y, p.x), p.t, p); }).addTo(pinLayer); }
function pinForm(ll, t, p) {
  ++token; acts = [() => { const v = {x:ll.lng, y:ll.lat, t:$('pt').value.trim() || 'Saved spot', n:$('pn').value}; if (p) pins[pins.indexOf(p)] = v; else pins.push(v); store.set('pins', pins); drawPins(); listPins(); }, () => { pins = pins.filter(q => q !== p); store.set('pins', pins); drawPins(); listPins(); }, () => inspect(ll)];
  panel(`<div class="pad"><h2>${p ? 'Edit saved spot' : 'Save this spot'}</h2><p class="mut">${where(ll)}</p><label class="f" for="pt">Name</label><input id="pt" value="${esc(t)}"><label class="f" for="pn">Notes</label><textarea id="pn" rows="4" placeholder="What did you find?">${esc(p?.n || '')}</textarea><div class="tabs"><button data-act="0" aria-pressed="true">Save</button>${p ? '<button data-act="1">Delete</button>' : ''}<button data-act="2">Rock type here</button></div></div>`);
}
function listPins() { ++token; acts = []; panel(`<div class="pad"><h2>My saved finds</h2>${pins.map(p => row(p.t, gridRef(p.y, p.x), p.n, () => { const ll = L.latLng(p.y, p.x); map.setView(ll, Math.max(map.getZoom(), 13)); pinForm(ll, p.t, p); })).join('') || '<p>Nothing saved yet. Tap the map, then choose Save this spot.</p>'}<p class="mut" style="margin-top:12px">Saved in this browser only.</p></div>`); }

/* Layers panel */
function showLayers(on) {
  $('layers').hidden = !on; $('bLay').setAttribute('aria-expanded', on); if (!on) return;
  const c = (k, t, key) => `<label class="row"><input type="checkbox" id="l-${k}" data-k="${k}" ${cfg[k] ? 'checked' : ''}>${t}${key || ''}</label>`;
  $('layers').innerHTML = `<button class="x" aria-label="Close layers" data-close>×</button>${appHtml()}<h3>Geology</h3>${c('bed', 'Bedrock')}${c('sup', 'Superficial deposits')}${c('lin', 'Veins and other lines (close zoom)')}${c('dyke', 'Dykes and thin intrusions', '<i class="key" style="color:#d4001f"></i>')}${c('fault', 'Major faults', '<i class="key" style="color:#888;border-top-style:dashed"></i>')}${c('loc', 'Mineral localities', '<i class="dot" style="background:#0a6ebd"></i>')}
  <label class="f" for="l-op">Rock colour strength</label><input type="range" id="l-op" min=".1" max="1" step=".05" value="${cfg.op}">
  <label class="f" for="l-base">Base map</label><select id="l-base">${Object.entries(BASES).map(([k, b]) => `<option value="${k}" ${k === cfg.base ? 'selected' : ''}>${b[0]}</option>`).join('')}</select>
  <h3>Mindat</h3><p id="mdState" class="mut" role="status">${mdReady ? `${sites.length} Mindat localities saved on this device.` : 'Showing the built-in list. Add your own free Mindat API key to load the UK localities.'}</p>
  <label class="f" for="l-md">Mindat API key</label><input id="l-md" type="password" autocomplete="off" value="${esc(cfg.mdKey)}"><p style="margin-top:8px"><button class="btn go" id="mdGo">Load localities</button></p>
  <h3>Ordnance Survey</h3><label class="f" for="l-os">OS Data Hub key (optional)</label><input id="l-os" type="password" autocomplete="off" value="${esc(cfg.osKey)}"><p class="mut" style="margin-top:8px">Keys stay in this browser and are sent only to the service they belong to.</p>`;
  wireApp();
  $('mdGo').onclick = () => { cfg.mdKey = $('l-md').value.trim(); save(); if (cfg.mdKey) loadMindat(true); else $('mdState').textContent = 'Enter a key first.'; };
}
$('layers').addEventListener('input', e => { if (e.target.id === 'l-op') { cfg.op = +e.target.value; for (const k in wms) if (k !== 'lin') wms[k].setOpacity(cfg.op); save(); } });
$('layers').addEventListener('change', e => { const t = e.target;
  if (t.dataset.k) { cfg[t.dataset.k] = t.checked; drawWms(); drawLines(); drawSites(); }
  if (t.id === 'l-base') { cfg.base = t.value; setBase(); t.value = cfg.base; }
  if (t.id === 'l-os') { cfg.osKey = t.value.trim(); if (cfg.osKey) { cfg.base = 'os'; $('l-base').value = 'os'; setBase(); } }
  save(); });

/* Search */
const go = (ll, z = 13) => { $('hits').hidden = true; map.setView(ll, z); inspect(L.latLng(ll)); };
$('search').addEventListener('submit', async e => {
  e.preventDefault(); const s = $('q').value.trim(), H = $('hits'); if (!s) return; $('q').blur();
  const m = s.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/), g = fromGrid(s);
  if (g) return go(g, 14); if (m && +m[1] > 49 && +m[1] < 61) return go([+m[1], +m[2]], 14);
  H.hidden = false; H.innerHTML = '<p>Searching</p>';
  const twn = (await towns().catch(() => [])).filter(t => t[0].toLowerCase().startsWith(s.toLowerCase())).slice(0, 4).map(t => ({t:t[0], ll:[t[1], t[2]]}));
  const loc = sites.filter(x => x.n.toLowerCase().includes(s.toLowerCase())).slice(0, 5).map(x => ({t:x.n, s:x})); let out = [], fail;
  try {
    if (/^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i.test(s)) { const r = (await get('https://api.postcodes.io/postcodes/' + encodeURIComponent(s))).result; out = [{t:`${r.postcode}, ${r.admin_district}`, ll:[r.latitude, r.longitude]}]; }
    else out = (await get('https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=gb&limit=6&q=' + encodeURIComponent(s))).map(r => ({t:r.display_name, ll:[+r.lat, +r.lon]}));
  } catch { fail = true; }
  if (!out.length) out = twn; const all = [...loc, ...out]; H.innerHTML = all.map((r, i) => `<button data-i="${i}">${esc(r.t)}${r.s ? ' <small>mineral site</small>' : ''}</button>`).join('') || `<p>${fail ? off ? 'No signal, and that is not in the saved list of towns. Try a grid reference such as NY 880 283.' : 'Place search is not answering. Try a grid reference such as NY 880 283.' : 'Nothing found. Try a nearby town, a postcode or a grid reference.'}</p>`;
  H.onclick = ev => { const r = all[ev.target.closest('button')?.dataset.i]; if (!r) return; H.hidden = true; if (r.s) { map.setView([r.s.y, r.s.x], 13); showSite(r.s); } else go(r.ll); };
});

/* Controls */
$('info').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (e.target.closest('[data-close]')) { ++token; $('info').hidden = true; mark.clearLayers(); secLayer.clearLayers(); hint(); } else if (a) acts[a.dataset.act]?.(); });
$('layers').addEventListener('click', e => { if (e.target.closest('[data-close]')) showLayers(false); });
$('bLay').onclick = () => { if (innerWidth <= 760) $('info').hidden = true; showLayers($('layers').hidden); };
$('bPins').onclick = listPins; $('bIn').onclick = () => map.zoomIn(); $('bOut').onclick = () => map.zoomOut();

/* Live location: follows you until you drag the map; tap the button again to re-centre, or to stop */
let watch = null, follow = false, hereLL, hereAt, hereTok = -1, hereName = '', hereBusy = 0; const hereLayer = L.layerGroup().addTo(map);
function locUi() { $('bLoc').classList.toggle('on', watch !== null && follow); $('bLoc').classList.toggle('idle', watch !== null && !follow);
  $('bLoc').setAttribute('aria-label', watch === null ? 'Follow my location' : follow ? 'Stop following my location' : 'Centre on my location again'); }
function stopLoc() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; follow = false; hereLL = hereAt = null; hereName = ''; hereLayer.clearLayers(); locUi(); hint(); }
async function onFix(p) {
  if (watch === null) return;
  const ll = L.latLng(p.coords.latitude, p.coords.longitude), first = !hereLL; hereLL = ll; hereLayer.clearLayers();
  L.circle(ll, {radius:p.coords.accuracy, color:'#1d86d8', weight:1, fillOpacity:.12, interactive:false}).addTo(hereLayer);
  L.circleMarker(ll, {radius:8, color:'#fff', weight:3, fillColor:'#1d86d8', fillOpacity:1, interactive:false}).addTo(hereLayer);
  if (first) { $('toast').hidden = true; hereAt = ll; hereBusy = Date.now(); map.setView(ll, Math.max(map.getZoom(), 14), {animate:false}); const w = inspect(ll); hereTok = token; w.then(() => nameHere(ll)); return; }
  if (follow) { const off = innerWidth <= 760 && !$('info').hidden ? innerHeight * .23 : 0; map.panTo(map.unproject(map.project(ll).add([0, off]))); }
  // look the rock up again after about 40 m of movement, at most every 8 seconds
  if (map.distance(ll, hereAt) > 40 && Date.now() - hereBusy > 8000) { hereBusy = Date.now(); hereAt = ll; const old = hereName; await nameHere(ll);
    if (hereName && old && hereName !== old) { if (hereTok === token && !$('info').hidden) { inspect(ll); hereTok = token; } else toast('New rock: ' + hereName); } }
}
async function nameHere(ll) { try { const f = await attrsAt('bed', ll).then(r => r[0], () => at625('bed', ll)); if (watch === null) return; const t = f && facts(f); hereName = t ? `${matchRocks(t.rock)[0]?.name || t.rock} (${t.name})` : ''; hint(); } catch {} }
$('bLoc').onclick = () => {
  if (!navigator.geolocation) return toast('This browser cannot share a location. Search for a postcode instead.');
  if (watch !== null && follow) { stopLoc(); return toast('Stopped following your location.'); }
  follow = true; if (watch !== null) { locUi(); if (hereLL) map.panTo(hereLL); return; }
  toast('Finding you');
  watch = navigator.geolocation.watchPosition(onFix, e => { if (hereLL && e.code !== 1) return; stopLoc(); toast(local ? 'Location is blocked for a page opened as a file in some browsers. Search for your postcode instead.' : 'Location was not available. Allow it in your browser, or search for your postcode.'); }, {enableHighAccuracy:true, timeout:20000, maximumAge:3000});
  locUi();
};
map.on('dragstart', () => { if (watch !== null) { follow = false; locUi(); } });

/* Cross section: ground profile from height tiles, coloured by the bedrock mapped at the surface */
let sec = null; const secLayer = L.layerGroup().addTo(map);
function secStart() {
  if (sec) { sec = null; secLayer.clearLayers(); $('bSec').classList.remove('on'); return hint(); }
  sec = []; ++token; mark.clearLayers(); secLayer.clearLayers(); $('info').hidden = true; showLayers(false); $('bSec').classList.add('on'); hint();
}
function secPick(ll) {
  if (!sec) return false; sec.push(ll); L.circleMarker(ll, {radius:7, color:'#fff', weight:2, fillColor:'#211b2a', fillOpacity:1, interactive:false}).addTo(secLayer);
  if (sec.length === 2) { const [a, b] = sec, d = map.distance(a, b);
    if (d < 200 || d > 6e4) { sec.pop(); secLayer.clearLayers(); L.circleMarker(a, {radius:7, color:'#fff', weight:2, fillColor:'#211b2a', fillOpacity:1, interactive:false}).addTo(secLayer); toast(d < 200 ? 'Pick an end point at least 200 m away.' : 'Pick an end point within 60 km.'); }
    else { sec = null; $('bSec').classList.remove('on'); a.lng <= b.lng ? section(a, b) : section(b, a); } }
  hint(); return true;
}
const tiles = new Map();
function heightTile(z, x, y) {
  if (tiles.size > 150) tiles.delete(tiles.keys().next().value);
  const k = `${z}/${x}/${y}`;
  if (!tiles.has(k)) tiles.set(k, new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onerror = () => { tiles.delete(k); no(new Error('tile')); };
    i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, 256, 256).data); };
    i.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`; }));
  return tiles.get(k);
}
async function height(ll, z) { const p = map.project(ll, z), x = Math.floor(p.x), y = Math.floor(p.y), d = await heightTile(z, x >> 8, y >> 8), i = ((y & 255) * 256 + (x & 255)) * 4; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; }
function crossings(fs, a, b) { // fraction along a-b where each feature is crossed
  const out = [], rx = b.lng - a.lng, ry = b.lat - a.lat;
  for (const f of fs || []) { const g = f.geometry, hit = [], parts = !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.coordinates;
    for (const c of parts) for (let i = 1; i < c.length; i++) { const sx = c[i][0] - c[i-1][0], sy = c[i][1] - c[i-1][1], q = rx * sy - ry * sx; if (!q) continue;
      const ux = c[i-1][0] - a.lng, uy = c[i-1][1] - a.lat, t = (ux * sy - uy * sx) / q, u = (ux * ry - uy * rx) / q; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) hit.push(t); }
    if (hit.length) out.push({f, t:hit.reduce((x, y) => x + y) / hit.length}); }
  return out.sort((x, y) => x.t - y.t);
}
async function section(a, b) {
  const me = ++token, len = map.distance(a, b), n = Math.max(24, Math.min(60, Math.round(len / 120))), at = t => L.latLng(a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t);
  L.polyline([a, b], {color:'#fff', weight:8, interactive:false}).addTo(secLayer); L.polyline([a, b], {color:'#211b2a', weight:4, interactive:false}).addTo(secLayer);
  for (const [p, t] of [[a, 'A'], [b, 'B']]) L.marker(p, {interactive:false, icon:L.divIcon({className:'ab', html:t, iconSize:[26, 26]})}).addTo(secLayer);
  $('toast').hidden = true; panel('<div class="pad"><h2>Cross section</h2><p id="secMsg" role="status">Reading heights and rocks along the line.</p></div>'); $('info').classList.add('wide');
  map.fitBounds(L.latLngBounds(a, b), {paddingTopLeft:[30, 90], paddingBottomRight:[80, innerHeight - $('info').getBoundingClientRect().top + 25], maxZoom:15, animate:false});
  const hz = len < 8000 ? 13 : len < 25000 ? 12 : 11, m = 160, geo = Array(n), box = [Math.min(a.lng, b.lng) - .001, Math.min(a.lat, b.lat) - .001, Math.max(a.lng, b.lng) + .001, Math.max(a.lat, b.lat) + .001];
  let next = 0, done = 0, bad = 0, coarse = 0;
  const work = async () => { while (next < n && me === token) { const i = next++; try { const f = (await attrsAt('bed', at((i + .5) / n)))[0]; geo[i] = f ? facts(f) : 0; } catch { try { const f = await at625('bed', at((i + .5) / n)); geo[i] = f ? facts(f) : 0; coarse++; } catch { geo[i] = null; bad++; } }
    done++; if (me === token && $('secMsg')) $('secMsg').textContent = `Reading heights and rocks along the line: ${Math.round(done / n * 100)}%`; } };
  const [hs, fa, dy] = await Promise.all([Promise.all(Array.from({length:m + 1}, (_, i) => height(at(i / m), hz))).catch(() => null), ogc('fault', box, 1000).catch(() => null), ogc('dyke', box, 1000).catch(() => null), ...Array.from({length:6}, work)]);
  if (me !== token) return;
  const fail = t => { panel(`<div class="pad"><h2>Cross section</h2><p>${t}</p></div>`); };
  if (!hs) return fail('Ground heights could not be loaded. Check your connection and draw the line again.');
  if (bad > n / 2) return fail('The BGS service did not answer for most of the line. Draw it again in a moment.');
  const segs = []; geo.forEach((g, i) => { const k = g ? g.name + '|' + g.rock : g === 0 ? '0' : 'x', l = segs.at(-1); if (l?.k === k) l.e = i + 1; else segs.push({k, g, s:i, e:i + 1}); });
  drawSection({a, b, len, n, m, hs, segs, at, fa:crossings(fa, a, b), dy:crossings(dy, a, b), miss:!fa || !dy, coarse});
}
function drawSection(S) {
  acts = []; const keys = [...new Set(S.segs.map(s => s.k))], used = {}, info = {};
  for (const k of keys) { const s = S.segs.find(q => q.k === k), r = s.g ? matchRocks(s.g.rock)[0] || matchRocks(s.g.name)[0] : null, c = s.g ? r?.bg || '#999999' : '#c9d6df', d = used[c] = (used[c] ?? -1) + 1;
    const f = [1, .8, 1.18, .66, 1.32][d % 5]; info[k] = {r, no:keys.indexOf(k) + 1, col:'#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * f)).toString(16).padStart(2, 0)).join('')}; }
  const lo = Math.min(...S.hs), hi = Math.max(...S.hs), H = 210, T = 26, B = 24, Lm = 46;
  panel(`<div class="pad"><h2>Cross section, ${dist(S.len)}</h2><p class="mut">A ${gridRef(S.a.lat, S.a.lng)} to B ${gridRef(S.b.lat, S.b.lng)}. Highest ${Math.round(hi)} m, lowest ${Math.round(lo)} m.</p><svg id="secSvg" role="img" aria-label="Ground profile from A to B coloured by bedrock"></svg>
  <p class="warn">The top line and the colours at the surface are mapped. Colours fade out below because this data does not show how the layers tilt or how thick they are. Faults and dykes are drawn vertical for the same reason.</p>
  <h3>Rocks along the line, A to B</h3>${S.segs.map(s => { const i = info[s.k]; return `<button class="near" data-act="${acts.push(() => { const p = S.at((s.s + s.e) / 2 / S.n); inspect(p); }) - 1}"><b><i class="no" style="background:${i.col}">${i.no}</i>${esc(s.g ? s.g.name || s.g.rock : s.g === 0 ? 'Sea or not mapped' : 'Could not be read')}</b><span>${dist((s.e - s.s) / S.n * S.len)}</span>${s.g ? `<small>${esc(s.g.rock)}${s.g.age ? ', ' + esc(s.g.age) : ''}</small>` : ''}</button>`; }).join('')}
  <h3>Faults and dykes crossed</h3>${[...S.fa.map(o => ({...o, k:'fault'})), ...S.dy.map(o => ({...o, k:'dyke'}))].sort((x, y) => x.t - y.t).map(o => row(facts(o.f.properties).name || (o.k === 'fault' ? 'Fault' : 'Dyke'), dist(o.t * S.len) + ' from A', facts(o.f.properties).rock, () => showLine(o.k, o.f, S.at(o.t), true))).join('') || `<p class="mut">${S.miss ? 'Could not be loaded just now.' : 'No major ones mapped at 1:625,000 scale.'}</p>`}
  <div class="tabs"><button data-act="${acts.push(() => { sec = null; secStart(); }) - 1}">Draw another</button></div><small>Heights: Terrain Tiles on AWS (Mapzen and its data sources, including Environment Agency lidar). Rocks: BGS Geology ${S.coarse ? S.coarse === S.n ? '1:625,000 (saved on this device)' : '1:50,000 and 1:625,000' : '1:50,000'}, read at ${S.n} points, so thin beds can be missed.</small></div>`);
  $('info').classList.add('wide');
  const svg = $('secSvg'), draw = () => {
    const W = svg.clientWidth; if (!W) return; const pw = W - Lm - 8, span = Math.max(hi - lo, 20), base = lo - span * .7, x = t => Lm + t * pw, y = h => T + (hi - h) / (hi - base) * (H - T - B);
    const hAt = t => { const q = t * S.m, i = Math.min(S.m - 1, Math.floor(q)); return S.hs[i] + (S.hs[i + 1] - S.hs[i]) * (q - i); };
    const top = (p, q) => { const o = [p]; for (let i = Math.ceil(p * S.m); i <= q * S.m; i++) o.push(i / S.m); o.push(q); return o.map(t => `${x(t).toFixed(1)},${y(hAt(t)).toFixed(1)}`).join(' '); };
    const ve = ((H - T - B) / (hi - base)) / (pw / S.len), line = (o, c, d) => `<line x1="${x(o.t)}" x2="${x(o.t)}" y1="${y(hAt(o.t)) - 7}" y2="${H - B}" stroke="${c}" stroke-width="2.5" ${d}/>`;
    const ticks = [lo, (lo + hi) / 2, hi].map(Math.round).filter((v, i, q) => q.indexOf(v) === i && (i === 0 || hi - lo > 15));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="mk"><rect width="${W}" height="${H - B}" fill="url(#fade)"/></mask></defs>
    <g mask="url(#mk)">${S.segs.map(s => { const p = s.s / S.n, q = s.e / S.n; return `<polygon points="${x(p)},${H - B} ${top(p, q)} ${x(q)},${H - B}" fill="${info[s.k].col}"/>`; }).join('')}</g>
    <polyline points="${top(0, 1)}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>${S.fa.map(o => line(o, 'currentColor', 'stroke-dasharray="6 4"')).join('')}${S.dy.map(o => line(o, '#d4001f', '')).join('')}
    ${S.segs.filter(s => (s.e - s.s) / S.n * pw > 20).map(s => { const t = (s.s + s.e) / 2 / S.n, Y = y(hAt(t)) + 20; return `<circle cx="${x(t)}" cy="${Y}" r="10" fill="#fff"/><text x="${x(t)}" y="${Y + 4.5}" text-anchor="middle" style="fill:#211b2a;font-weight:700">${info[s.k].no}</text>`; }).join('')}
    ${ticks.map(v => `<text x="${Lm - 6}" y="${y(v) + 4}" text-anchor="end">${v} m</text>`).join('')}<text x="${Lm}" y="${H - 6}">A</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">B</text><text x="${Lm + pw / 2}" y="${H - 6}" text-anchor="middle">Height stretched ${ve < 10 ? ve.toFixed(1) : Math.round(ve)} times</text>`;
  };
  secRo.disconnect(); secRo.observe(svg); draw(); secDraw = draw;
}
let secDraw = () => {}; const secRo = new ResizeObserver(() => secDraw());
$('bSec').onclick = secStart;
function hint() { $('foot').hidden = !$('info').hidden; $('foot').textContent = (off ? 'Offline. ' : '') + (sec ? (sec.length ? 'Now tap the other end of the line' : 'Tap where the cross section starts') : watch !== null && hereName ? 'You are on: ' + hereName : !off && map.getZoom() < 13 && (cfg.bed || cfg.sup) ? 'Overview map. Zoom in for detail' : 'Tap the map to identify the rock'); }
map.on('click', e => { $('hits').hidden = true; if (!$('layers').hidden && innerWidth <= 760) return showLayers(false); if (!secPick(e.latlng)) inspect(e.latlng); });
let mv; map.on('moveend', () => { const c = map.getCenter(); cfg.view = [c.lat, c.lng, map.getZoom()]; save(); hint(); clearTimeout(mv); mv = setTimeout(() => { drawLines(); drawSites(); drawOff(); if (off && Date.now() - probed > 10000) probe(); }, 250); });

/* Working with no signal */
async function probe() {
  probed = Date.now(); if (local) return; let was = off;
  try { await get('manifest.webmanifest?probe=' + probed, 'text', 5000, {cache:'no-store'}); off = false; } catch { off = true; }
  if (was !== off) { if (!off) await readCaps(); drawWms(); setBase(); drawOff(); hint(); toast(off ? 'No signal. Using the maps saved on this device.' : 'Back online.'); }
}
addEventListener('offline', probe); addEventListener('online', probe);
let townP; const towns = () => townP ??= local ? Promise.resolve([]) : get('data/towns.json').catch(e => { townP = null; throw e; });
const Hills = L.GridLayer.extend({createTile(c, done) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  heightTile(c.z, c.x, c.y).then(d => { const h = (x, y) => { const i = (y * 256 + x) * 4; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; }, g = cv.getContext('2d'), im = g.createImageData(256, 256), k = 2 ** (c.z - 11) * .011;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const e = h(x, y), dx = (h(Math.min(255, x + 1), y) - h(Math.max(0, x - 1), y)) * k, dy = (h(x, Math.min(255, y + 1)) - h(x, Math.max(0, y - 1))) * k;
      const l = (1 + .7 * dx + .7 * dy) / Math.sqrt(1 + dx*dx + dy*dy) * .82, i = (y * 256 + x) * 4, sea = e <= 0, v = Math.max(.35, Math.min(1.06, l + .1)); im.data[i] = (sea ? 190 : 238) * v; im.data[i+1] = (sea ? 212 : 236) * v; im.data[i+2] = (sea ? 226 : 224) * v; im.data[i+3] = 255; }
    g.putImageData(im, 0, 0); done(null, cv); }, e => done(e, cv));
  return cv; }});
let hills, offRock, offRun = 0; const townLayer = L.layerGroup().addTo(map), rockRender = L.canvas({pane:'geo0', padding:.3});
const inArea = c => areas.some(a => c.lat > a.b[1] && c.lat < a.b[3] && c.lng > a.b[0] && c.lng < a.b[2]);
const colours = new Map();
function rockColour(p) { const k = p.lex_d + p.rcs_d + p.rock_d; if (!colours.has(k)) { const t = facts(p), r = matchRocks(t.rock)[0] || matchRocks(t.name)[0]; let h = 7; for (const c of k) h = h * 31 + c.charCodeAt(0) >>> 0;
  colours.set(k, '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, parseInt((r?.bg || '#999999').slice(i, i + 2), 16) + h % 5 * 13 - 26)).toString(16).padStart(2, 0)).join('')); } return colours.get(k); }
async function drawOff() {
  const run = ++offRun, show = off || cfg.base === 'hills', z = map.getZoom(), b = map.getBounds().pad(.25);
  if (show && !hills) hills = new Hills({pane:'hill', maxNativeZoom:13, maxZoom:18, attribution:'Heights: Terrain Tiles on AWS. Towns: GeoNames'}).addTo(map); else if (!show && hills) { hills.remove(); hills = null; }
  townLayer.clearLayers();
  if (show) { const t = await towns().catch(() => []); if (run !== offRun) return; const got = [];
    for (const [n, y, x, pop] of t) { if (got.length > 45) break; if (pop < [0,0,0,0,0,0,4e5,2e5,1e5,4e4,15e3,4e3][z] || !b.contains([y, x])) continue; const p = map.latLngToContainerPoint([y, x]); if (got.some(q => Math.abs(q.x - p.x) < 95 && Math.abs(q.y - p.y) < 26)) continue; got.push(p);
      L.marker([y, x], {interactive:false, icon:L.divIcon({className:'town', html:esc(n), iconSize:[0, 0]})}).addTo(townLayer); } }
  const want = off && (cfg.bed || cfg.sup) && !(z >= 13 && inArea(map.getCenter()));
  if (!want) { offRock?.remove(); offRock = null; return; }
  try { const q = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], fs = [...cfg.bed ? await pack('bed') : [], ...cfg.sup ? await pack('sup') : []].filter(f => inBox(f, q)); if (run !== offRun) return;
    const nu = L.geoJSON(fs, {interactive:false, renderer:rockRender, pane:'geo0', style:f => ({color:'#0006', weight:.6, fillColor:rockColour(f.properties), fillOpacity:cfg.op})}); offRock?.remove(); offRock = nu.addTo(map); } catch {}
}
/* Saved areas: detailed BGS tiles and heights, one cache per area so each can be deleted */
let areas = store.get('areas', []), saving = null, installEvt = null;
const canSave = !local && 'serviceWorker' in navigator && 'caches' in window, app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (canSave) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; }); addEventListener('appinstalled', () => { installEvt = null; toast('Installed. Open Rock map from your home screen.'); });
const mb = n => n < 1e6 ? 'under 1 MB' : (n / 1e6).toFixed(0) + ' MB';
function areaUrls(b) {
  const out = [], add = (z0, z1, f) => { for (let z = z0; z <= z1; z++) { const n = 2 ** z, X = l => Math.floor((l + 180) / 360 * n), Y = l => Math.floor((1 - Math.asinh(Math.tan(l * rad)) / Math.PI) / 2 * n); for (let x = X(b[0]); x <= X(b[2]); x++) for (let y = Y(b[3]); y <= Y(b[1]); y++) out.push(f(z, x, y)); } };
  add(9, 13, (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`); for (const k of ['bed','lin', ...cfg.sup ? ['sup'] : []]) add(13, 15, (z, x, y) => url50(k, z, x, y));
  return out;
}
const viewBox = () => { const b = map.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; };
function appHtml() {
  if (local) return ''; const n = areaUrls(viewBox()).length;
  return `<h3>Use it anywhere</h3>${app ? '' : installEvt ? '<p><button class="btn go" id="inst">Install the app</button></p>' : `<p>${/iPhone|iPad/.test(navigator.userAgent) ? 'To install: open this page in Safari, tap Share, then Add to Home Screen.' : 'To install: open your browser menu and choose Install app or Add to Home screen.'}</p>`}
  <p class="mut">Rock types for all of England work with no signal. Save an area to keep its detailed map and hills too.</p>
  ${!canSave ? '' : saving ? `<p id="svMsg" role="status">Saving</p><button class="btn" id="svStop">Stop saving</button>` : n > 1600 ? '<p class="mut">Zoom in to an area about 15 km across, then come back here to save it.</p>' : off ? '<p class="mut">You need a signal to save an area.</p>' : '<button class="btn go" id="svGo">Save the area on screen</button>'}
  ${areas.map((a, i) => `<div class="area"><button class="near" data-area="${i}"><b>${esc(a.n)}</b><span>${mb(a.s)}</span></button><button class="btn" data-del="${i}" aria-label="Delete saved area ${esc(a.n)}">Delete</button></div>`).join('')}`;
}
function wireApp() {
  if ($('inst')) $('inst').onclick = async () => { await installEvt.prompt(); installEvt = null; showLayers(true); };
  if ($('svGo')) $('svGo').onclick = saveArea; if ($('svStop')) $('svStop').onclick = () => { saving.stop = true; };
  document.querySelectorAll('[data-area]').forEach(e => e.onclick = () => { const b = areas[e.dataset.area].b; showLayers(false); map.fitBounds([[b[1], b[0]], [b[3], b[2]]]); });
  document.querySelectorAll('[data-del]').forEach(e => e.onclick = async () => { const a = areas.splice(e.dataset.del, 1)[0]; store.set('areas', areas); await caches.delete(a.id).catch(() => {}); showLayers(true); drawOff(); });
}
async function saveArea() {
  const b = viewBox(), urls = areaUrls(b), id = 'area-' + Date.now(), job = saving = {stop:false}, mid = map.getCenter(); let i = 0, done = 0, bad = 0, size = 0;
  showLayers(true); navigator.storage?.persist?.().catch(() => {});
  try {
    const c = await caches.open(id), one = async u => { for (let t = 0; t < 2; t++) try { const r = await fetch(u, {cache:'reload'}); if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw 0; const d = await r.blob(); await c.put(u, new Response(d, {headers:{'content-type':d.type, 'access-control-allow-origin':'*'}})); size += d.size; return; } catch (e) { if (e?.name === 'QuotaExceededError') { job.stop = job.full = true; return; } } bad++; };
    await Promise.all(Array.from({length:6}, async () => { while (i < urls.length && !job.stop) { await one(urls[i++]); done++; if ($('svMsg')) $('svMsg').textContent = `Saving: ${Math.round(done / urls.length * 100)}%, ${mb(size)}. Keep the app open.`; if (bad > 30 && bad > done / 3) job.stop = job.lost = true; } }));
    if (job.stop) { await caches.delete(id); toast(job.full ? 'There is not enough space on this device to save that area.' : job.lost ? 'The map services stopped answering, so the area was not saved. Try again later.' : 'Stopped. The area was not saved.'); }
    else { const t = (await towns().catch(() => [])).map(t => [map.distance(mid, [t[1], t[2]]), t[0]]).sort((x, y) => x[0] - y[0])[0]; areas.push({id, n:t ? 'Near ' + t[1] : gridRef(mid.lat, mid.lng), b, s:size}); store.set('areas', areas); toast(bad ? `Area saved, but ${bad} map squares are missing.` : 'Area saved. It will work with no signal.'); }
  } catch { await caches.delete(id).catch(() => {}); toast('The area could not be saved on this device.'); }
  saving = null; if (!$('layers').hidden) showLayers(true);
}
setBase(); drawPins(); drawSites(); drawLines(); hint();
drawWms(); if (!off) readCaps().then(drawWms); else probe(); loadMindat();
window.rockmap = {toEN, toLL, gridRef, fromGrid, lineDist, contains, facts, map, inspect};
}
