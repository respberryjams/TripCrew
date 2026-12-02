(function () {
  'use strict';

  /* ---------- Konfigurasi & Penyimpanan ---------- */
  var FB_URL = 'https://konvoi-ride-default-rtdb.asia-southeast1.firebasedatabase.app';

  var memStore = {};
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = String(v); } }
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, ''), out = {};
    h.split('&').forEach(function (p) {
      var kv = p.split('=');
      if (kv[0]) out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return out;
  }

  var initialHash = parseHash();
  var roomId = initialHash.room || store.get('konvoi.room') || 'penang2026';
  store.set('konvoi.room', roomId);

  function ensureRoomInUrl(r) {
    var h = '#room=' + encodeURIComponent(r) + (S && S.tab ? '&tab=' + encodeURIComponent(S.tab) : '');
    if (location.hash !== h) history.replaceState(null, '', h);
  }

  /* ---------- Data Trip Lalai (Penang Convoy) ---------- */
  function ensureIds(d) {
    d = d || {};
    d.name = d.name || 'Konvoi Baru';
    d.days = Array.isArray(d.days) ? d.days : [];
    d.members = Array.isArray(d.members) ? d.members : [];
    d.pack = Array.isArray(d.pack) ? d.pack : [];
    d.notes = Array.isArray(d.notes) ? d.notes : [];
    d.packNotes = Array.isArray(d.packNotes) ? d.packNotes : [];
    d.expenses = Array.isArray(d.expenses) ? d.expenses : [];
    d.payments = Array.isArray(d.payments) ? d.payments : [];
    d.fund = +d.fund || 0;
    d.days.forEach(function (dy, i) {
      dy.id = dy.id || ('d' + (i + 1));
      dy.rows = Array.isArray(dy.rows) ? dy.rows : [];
      dy.rows.forEach(function (r, j) { if (!r.uid) r.uid = j + 1; });
    });
    d.members.forEach(function (m, i) { if (!m.uid) m.uid = i + 1; });
    d.pack.forEach(function (p, i) { if (!p.uid) p.uid = i + 1; });
    return d;
  }

  var DEFAULT_TRIP = ensureIds({
    name: 'Konvoi Pulau Pinang 2026',
    fund: 500,
    days: [
      {
        id: 'd1', name: 'Day 1', label: 'Day 1', sub: 'Sab', date: '2026-12-26',
        title: 'Day 1 · Hulu Langat → Pulau Pinang',
        stay: 'Batu Ferringhi Homestay, Penang',
        gmap: 'https://maps.google.com/?q=Batu+Ferringhi+Penang',
        waze: 'https://waze.com/ul?q=Batu+Ferringhi+Penang',
        wloc: 'George Town',
        rows: [
          { uid: 1, t: '07:00', act: 'RV Petronas Nanding, Hulu Langat', alt: '', note: 'Taklimat & bacaan doa' },
          { uid: 2, t: '08:15', act: 'RV R&R Jejantas Sungai Buloh', alt: '', note: '~45 km · Gabung rider utara' },
          { uid: 3, t: '10:30', act: 'Refuel & Rehat R&R Tapah', alt: '', note: '~145 km · Wajib isi penuh' },
          { uid: 4, t: '13:00', act: 'Makan Tengahari Nasi Kandar Ipoh & Refuel', alt: '', note: '~65 km' },
          { uid: 5, t: '16:30', act: 'Masuk Jambatan Pulau Pinang & Check-in', alt: '', note: '~155 km' }
        ]
      },
      {
        id: 'd2', name: 'Day 2', label: 'Day 2', sub: 'Aha', date: '2026-12-27',
        title: 'Day 2 · Pusing Pulau & Makan-Makan',
        stay: 'Batu Ferringhi Homestay, Penang',
        wloc: 'George Town',
        rows: [
          { uid: 1, t: '08:30', act: 'Sarapan Roti Canai Transfer Road', alt: '', note: '~15 km' },
          { uid: 2, t: '11:00', act: 'Ride Balik Pulau & Durian', alt: '', note: '~35 km · Laluan berselekoh' },
          { uid: 3, t: '17:00', act: 'Santai Padang Kota & Pasembur', alt: '', note: '~25 km' }
        ]
      },
      {
        id: 'd3', name: 'Day 3', label: 'Day 3', sub: 'Isn', date: '2026-12-28',
        title: 'Day 3 · Pulau Pinang → Hulu Langat',
        stay: '',
        wloc: 'Kuala Lumpur',
        rows: [
          { uid: 1, t: '09:00', act: 'Checkout & Refuel Seberang Jaya', alt: '', note: '~25 km' },
          { uid: 2, t: '12:30', act: 'Makan Tengahari & Refuel R&R Sungai Perak', alt: '', note: '~130 km' },
          { uid: 3, t: '16:30', act: 'Tiba Selamat di Hulu Langat', alt: '', note: '~240 km' }
        ]
      }
    ],
    members: [
      { uid: 1, name: 'Saiful', role: 'Road Captain', bike: 'Honda ADV160', pillion: '', range: 240, tank: 8.1, fuel: 'Full tank ~240km' },
      { uid: 2, name: 'Kamal', role: 'Navigator', bike: 'Yamaha NVX 155', pillion: '', range: 180, tank: 5.5, fuel: 'Tangki kecil ~180km' },
      { uid: 3, name: 'Erol', role: 'Sweeper', bike: 'Yamaha XMAX 250', pillion: '', range: 320, tank: 13.0, fuel: 'Full tank ~320km' },
      { uid: 4, name: 'Nua', role: '', bike: 'Honda Vario 160', pillion: '', range: 175, tank: 5.5, fuel: 'Tangki 5.5L' }
    ],
    pack: [
      { uid: 1, item: 'Baju Hujan (2-piece)', who: 'Everyone', note: 'must' },
      { uid: 2, item: 'Powerbank & Kabel Caj', who: 'Everyone', note: 'must' },
      { uid: 3, item: 'Kit Tampal Tayar Tubeless & Pam Mini', who: 'Saiful, Erol', note: 'must' },
      { uid: 4, item: 'First Aid Kit & Ubat Asas', who: 'Kamal', note: '' }
    ]
  });

  var FM_BUILTIN = [
    { net: 'RTM', n: 'Nasional FM', u: 'https://playerservices.streamtheworld.com/api/livestream-redirect/NASIONAL_FMAAC.aac' },
    { net: 'RTM', n: 'Klasik FM', u: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_KLASIKAAC.aac' },
    { net: 'Astro', n: 'ERA FM', u: 'https://stream.rcs.revma.com/crec9v50938uv' },
    { net: 'Astro', n: 'Sinar FM', u: 'https://stream.rcs.revma.com/az827140938uv' },
    { net: 'Media Prima', n: 'Hot FM', u: 'https://stream.rcs.revma.com/68560566038uv' }
  ];

  function loadSavedTrips() {
    try { return JSON.parse(store.get('konvoi.trips') || '[]') || []; } catch (e) { return []; }
  }

  var TABS = [
    ['summary', '📊 Ringkasan'],
    ['schedule', '🗓️ Jadual'],
    ['chat', '💬 Chat'],
    ['members', '🏍️ Ahli'],
    ['packing', '🎒 Barang'],
    ['ride', '📍 Live & FM'],
    ['finance', '💰 Kewangan']
  ];

  var S = {
    tripId: store.get('konvoi.trip') || 'dec2026',
    tab: initialHash.tab || store.get('konvoi.tab') || 'summary',
    day: null, filter: 'all', edit: false, editKeys: {},
    who: store.get('konvoi.who') || '',
    imported: loadSavedTrips(), state: {},
    online: navigator.onLine, es: null,
    watchId: null, lastLocSend: 0, liveTrack: false,
    openCarrierMenu: null,
    chatSel: '', chatReply: '', chatEdit: '', notifTs: null,
    radioOpen: false, pttDown: false,
    fmUrl: '', fmName: '', fmPlaying: false, fmVol: 100, fmSearch: '',
    pendingRender: false, lastTab: '', lastTrip: ''
  };

  var R = { trips: {}, state: {}, chat: {}, loc: {}, typing: {}, presence: {}, pin: null };

  function trips() {
    var map = { dec2026: { id: 'dec2026', name: DEFAULT_TRIP.name, data: DEFAULT_TRIP } };
    S.imported.forEach(function (t) { map[t.id] = t; });
    if (R.trips && typeof R.trips === 'object') {
      Object.keys(R.trips).forEach(function (id) {
        var rt = R.trips[id];
        if (rt && typeof rt === 'object') {
          var merged = ensureIds(JSON.parse(JSON.stringify(rt)));
          map[id] = { id: id, name: merged.name || id, data: merged };
        }
      });
    }
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function trip() {
    var list = trips();
    var found = list.filter(function (x) { return x.id === S.tripId; })[0];
    if (!found && list.length) { found = list[0]; S.tripId = found.id; }
    return found || null;
  }

  function saveTrips() { store.set('konvoi.trips', JSON.stringify(S.imported)); }
  function key() { return [S.tripId].concat(Array.prototype.slice.call(arguments)).join(':'); }
  function fbKey(s) { return String(s || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'anon'; }

  function setState(k, v) {
    if (v == null || v === false) delete S.state[k]; else S.state[k] = v;
    queueWrite('state/' + encodeURIComponent(k).replace(/\./g, '%2E'), v == null || v === false ? null : v);
  }

  /* ---------- Firebase Sync ---------- */
  var writeQueue = {}, writeTimer = null;
  function queueWrite(path, val) {
    writeQueue[path] = val;
    clearTimeout(writeTimer);
    writeTimer = setTimeout(flush, 180);
  }
  function flush() {
    var batch = writeQueue; writeQueue = {};
    if (!Object.keys(batch).length) return;
    fetch(FB_URL + '/rooms/' + encodeURIComponent(roomId) + '.json', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batch)
    }).then(function () { S.online = true; renderHeader(); })
      .catch(function () { S.online = false; renderHeader(); });
  }

  function mutate(fn, redraw, toastMsg) {
    var cur = trip(); if (!cur) return;
    fn(cur.data);
    cur.name = cur.data.name;
    if (cur.id !== 'dec2026') {
      var idx = S.imported.findIndex(function (x) { return x.id === cur.id; });
      if (idx >= 0) S.imported[idx] = cur; else S.imported.push(cur);
      saveTrips();
    }
    queueWrite('trips/' + cur.id, cur.data);
    if (redraw) render();
    if (toastMsg) toast(toastMsg);
  }

  function connectLiveSync() {
    if (S.es) { try { S.es.close(); } catch (e) {} S.es = null; }
    var url = FB_URL + '/rooms/' + encodeURIComponent(roomId) + '.json';
    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      if (data && typeof data === 'object') {
        R.trips = data.trips || {}; R.state = data.state || {}; R.chat = data.chat || {};
        R.loc = data.loc || {}; R.presence = data.presence || {}; R.pin = data.pin || null;
        Object.keys(R.state).forEach(function (k) { S.state[decodeURIComponent(k)] = R.state[k]; });
      }
      S.online = true; rerenderSoft();
    }).catch(function () { S.online = false; renderHeader(); });

    if (window.EventSource) {
      try {
        var es = new EventSource(url);
        S.es = es;
        var applyPatch = function (ev) {
          try {
            var msg = JSON.parse(ev.data);
            if (!msg || msg.path == null) return;
            if (msg.path === '/') {
              var d = msg.data || {};
              R.trips = d.trips || {}; R.state = d.state || {}; R.chat = d.chat || {};
              R.loc = d.loc || {}; R.presence = d.presence || {}; R.pin = d.pin || null;
              S.state = {};
              Object.keys(R.state).forEach(function (k) { S.state[decodeURIComponent(k)] = R.state[k]; });
            } else {
              var segs = msg.path.replace(/^\//, '').split('/'), top = segs[0];
              if (top === 'state' && segs[1]) {
                var sk = decodeURIComponent(segs[1]);
                if (msg.data == null) delete S.state[sk]; else S.state[sk] = msg.data;
              } else if (R.hasOwnProperty(top)) {
                if (segs.length === 1) R[top] = msg.data || (top === 'pin' ? null : {});
                else {
                  var cur = R[top];
                  for (var i = 1; i < segs.length - 1; i++) {
                    if (!cur[segs[i]] || typeof cur[segs[i]] !== 'object') cur[segs[i]] = {};
                    cur = cur[segs[i]];
                  }
                  var last = segs[segs.length - 1];
                  if (msg.data == null) delete cur[last]; else cur[last] = msg.data;
                }
              }
            }
            S.online = true; chatWatch(); rerenderSoft();
          } catch (e) {}
        };
        es.addEventListener('put', applyPatch);
        es.addEventListener('patch', applyPatch);
        es.onerror = function () { S.online = false; renderHeader(); };
      } catch (e) {}
    }
  }

  function forceSyncNow() { flush(); connectLiveSync(); toast('Menyegerakkan data...'); }

  /* ---------- Utiliti ---------- */
  function byUid(arr, uid) { return (arr || []).filter(function (x) { return String(x.uid) === String(uid); })[0]; }
  function nextUid(arr) { return (arr || []).reduce(function (m, x) { return Math.max(m, +x.uid || 0); }, 0) + 1; }
  function findDay(d, id) { return (d.days || []).filter(function (x) { return x.id === id; })[0]; }
  function isoToday() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dayDiff(iso) {
    if (!iso) return 0;
    return Math.round((new Date(iso + 'T00:00:00') - new Date(isoToday() + 'T00:00:00')) / 86400000);
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var p = iso.split('-'), m = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
    return p.length === 3 ? (+p[2]) + ' ' + (m[+p[1] - 1] || p[1]) : iso;
  }
  function fmtClock(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function mins(rows) {
    return (rows || []).map(function (r) {
      var m = /^(\d{1,2}):(\d{2})/.exec(String(r.t || ''));
      return m ? (+m[1]) * 60 + (+m[2]) : null;
    });
  }
  function sortDayRows(dy) { dy.rows.sort(function (a, b) { return String(a.t || '99:99').localeCompare(String(b.t || '99:99')); }); }
  function shortAct(a) { return String(a || '').split(/[,(]/)[0].trim(); }
  function isFuelStop(r) { return /refuel|isi minyak|petronas|shell|caltex|petron|bhp/i.test((r.act || '') + ' ' + (r.note || '')); }
  function isMust(s) { return /must|wajib/i.test(String(s || '')); }
  function avColor(name) {
    var cols = ['#ea580c', '#2563eb', '#16a34a', '#9333ea', '#db2777', '#0891b2', '#ca8a04'];
    var h = 0, s = String(name || '');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return cols[Math.abs(h) % cols.length];
  }
  function memberNames(t) { return (t.members || []).map(function (m) { return String(m.name || '').trim(); }).filter(Boolean); }
  function getLimiter(t) {
    var ranged = (t.members || []).filter(function (m) { return m.range > 0; });
    if (!ranged.length) return null;
    var customUid = S.state[key('lim', 'uid')] != null ? S.state[key('lim', 'uid')] : t.limiterUid;
    if (customUid != null && customUid !== '') {
      var found = ranged.filter(function (m) { return String(m.uid) === String(customUid); })[0];
      if (found) return found;
    }
    return ranged.slice().sort(function (a, b) { return a.range - b.range; })[0];
  }
  function analyze(d, limitKm) {
    var cum = 0;
    return (d.rows || []).map(function (r) {
      var m = String(r.note || '').match(/(\d+(?:[.,]\d+)?)\s*km/i);
      var km = m ? parseFloat(m[1].replace(',', '.')) : 0;
      if (isFuelStop(r)) cum = km; else cum += km;
      return { km: km, cum: cum, over: limitKm > 0 && cum > limitKm };
    });
  }
  function getActiveMember(t) {
    if (!S.who) return '';
    var hit = memberNames(t).filter(function (n) { return n.toLowerCase() === S.who.toLowerCase(); })[0];
    return hit || S.who;
  }
  function packMemberKey(puid, member) { return key('pm', puid, fbKey(member)); }
  function isPackChecked(puid, member) { return !!S.state[packMemberKey(puid, member)]; }
  function checkedByMembers(t, puid) { return memberNames(t).filter(function (nm) { return isPackChecked(puid, nm); }); }
  function packStats(t) {
    var total = (t.pack || []).length, names = memberNames(t), active = getActiveMember(t);
    if (!total) return { done: 0, total: 0, noMe: false, label: 'Tiada barang disenaraikan' };
    if (names.length && !active) return { done: 0, total: total, noMe: true, label: 'Pilih nama anda untuk mula tanda' };
    var done = t.pack.filter(function (p) { return names.length ? isPackChecked(p.uid, active) : !!S.state[key('p', p.uid)]; }).length;
    return { done: done, total: total, noMe: false, label: done + ' daripada ' + total + ' siap' };
  }
  function linkify(s) { return esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:#60a5fa">$1</a>'); }
  function fld(label, ctrl) { return '<label class="field"><span>' + esc(label) + '</span>' + ctrl + '</label>'; }
  function inp(kind, id, f, val, ph, extra) {
    return '<input type="text" class="ed" data-ed="' + kind + '" data-id="' + id + '"' + (extra || '') + ' data-f="' + f + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '">';
  }
  function rowLocFields(r, did) {
    return fld('Google Maps link', inp('row', r.uid, 'gmap', r.gmap, 'https://maps...', did)) +
           fld('Waze link', inp('row', r.uid, 'waze', r.waze, 'https://waze...', did));
  }
  function locBtns(loc, act, gmap, waze) {
    if (!gmap && !waze) return '';
    return '<div class="links" style="margin-top:6px">' +
      (gmap ? '<a class="btn sm" href="' + esc(gmap) + '" target="_blank" rel="noopener">Google Maps</a>' : '') +
      (waze ? '<a class="btn sm" href="' + esc(waze) + '" target="_blank" rel="noopener">Waze</a>' : '') + '</div>';
  }
  function touchPresence() { if (S.who) queueWrite('presence/' + fbKey(S.who), { n: S.who, ts: Date.now() }); }
  function timeAgo(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    return m < 1 ? 'baru sahaja' : m < 60 ? m + ' min lalu' : Math.floor(m / 60) + ' jam lalu';
  }
  function lastSeenText(name) {
    var k = fbKey(name), o = (R.loc && R.loc[k]) || (R.presence && R.presence[k]);
    return (o && o.ts) ? 'Aktif ' + timeAgo(o.ts) : '';
  }

  /* ---------- Weather ---------- */
  var WX = {};
  function dayPlace(t, d) { return d.wloc || d.stay || shortAct(d.title) || ''; }
  function WX_ICON(c) {
    if (c == null) return '⛅';
    if (c <= 1) return '☀️';
    if (c <= 3) return '⛅';
    if (c <= 48) return '🌫️';
    if (c <= 67 || (c >= 80 && c <= 82)) return '🌧️';
    if (c >= 95) return '⛈️';
    return '🌦️';
  }
  function wxLoad(place) {
    if (!place || WX[place]) return;
    WX[place] = { st: 'loading' };
    var q = place.split(',')[0].trim();
    fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=1&language=en&format=json')
      .then(function (r) { return r.json(); })
      .then(function (g) {
        var hit = g && g.results && g.results[0];
        if (!hit) { WX[place] = { st: 'err' }; return; }
        return fetch('https://api.open-meteo.com/v1/forecast?latitude=' + hit.latitude + '&longitude=' + hit.longitude + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=16')
          .then(function (r) { return r.json(); })
          .then(function (w) { WX[place] = { st: 'ok', daily: w && w.daily }; rerenderSoft(); });
      }).catch(function () { WX[place] = { st: 'err' }; });
  }
  function wxDay(place, iso) {
    var w = WX[place];
    if (!w || w.st !== 'ok' || !w.daily || !iso) return null;
    var idx = (w.daily.time || []).indexOf(iso);
    if (idx < 0) return null;
    return {
      code: w.daily.weather_code[idx], hi: Math.round(w.daily.temperature_2m_max[idx]),
      lo: Math.round(w.daily.temperature_2m_min[idx]), pop: w.daily.precipitation_probability_max[idx] || 0,
      mm: Math.round((w.daily.precipitation_sum[idx] || 0) * 10) / 10, wind: Math.round(w.daily.wind_speed_10m_max[idx] || 0)
    };
  }
  function wxAlerts(t) {
    var list = [], rain = false;
    (t.days || []).forEach(function (d) {
      var w = wxDay(dayPlace(t, d), d.date);
      if (w && (w.pop >= 50 || w.mm >= 4 || w.code >= 61)) {
        rain = true;
        list.push('🌧️ ' + d.label + ' (' + fmtDate(d.date) + '): Kebarangkalian hujan ' + w.pop + '% (' + w.mm + ' mm). Sediakan baju hujan!');
      }
    });
    return { list: list, rain: rain };
  }
  function wxLinks(pl) { return '<a class="small muted" href="https://www.google.com/search?q=weather+' + encodeURIComponent(pl) + '" target="_blank" rel="noopener">Ramalan penuh ↗</a>'; }

  /* ---------- Header, Export & Excel ---------- */
  function renderHeader() {
    var sel = $('tripSel'), list = trips(), cur = trip();
    if (sel) sel.innerHTML = list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (cur && cur.id === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
    var dot = $('syncDot');
    if (dot) dot.className = 'syncdot' + (S.online ? '' : ' off');
    var nav = $('navTabs');
    if (nav) nav.innerHTML = TABS.map(function (tb) { return '<button type="button" data-tab="' + tb[0] + '" aria-selected="' + (S.tab === tb[0]) + '">' + tb[1] + '</button>'; }).join('');
  }
  function copyShareLink() {
    ensureRoomInUrl(roomId);
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { toast('Link bilik disalin!'); });
    else prompt('Salin link bilik ini:', location.href);
  }
  function exportExcel(t) {
    if (!window.XLSX) { toast('Modul Excel belum dimuatkan.'); return; }
    var wb = XLSX.utils.book_new();
    var sched = [['Day', 'Date', 'Time', 'Activity', 'Backup', 'Notes']];
    t.days.forEach(function (d) { d.rows.forEach(function (r) { sched.push([d.label, d.date, r.t, r.act, r.alt, r.note]); }); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sched), 'Schedule');
    var mems = [['Name', 'Role', 'Bike', 'Pillion', 'Range (km)', 'Tank (L)', 'Fuel Note']];
    t.members.forEach(function (m) { mems.push([m.name, m.role, m.bike, m.pillion, m.range, m.tank, m.fuel]); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(mems), 'Members');
    var packs = [['Item', 'Who', 'Note']];
    t.pack.forEach(function (p) { packs.push([p.item, p.who, p.note]); });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(packs), 'Packing');
    XLSX.writeFile(wb, (t.name || 'konvoi').replace(/[^a-zA-Z0-9_-]/g, '_') + '.xlsx');
  }
  function parseTrip(sheets, filename) {
    var d = ensureIds({ name: filename.replace(/\.xlsx?$/i, ''), days: [], members: [], pack: [] });
    var firstSheet = sheets[Object.keys(sheets)[0]] || [], dayMap = {};
    firstSheet.slice(1).forEach(function (row, idx) {
      if (!row || !row.length) return;
      var dLbl = String(row[0] || 'Day 1').trim();
      if (!dayMap[dLbl]) {
        dayMap[dLbl] = { id: 'd' + (Object.keys(dayMap).length + 1), name: dLbl, label: dLbl, sub: '', date: String(row[1] || ''), title: dLbl, stay: '', gmap: '', waze: '', rows: [] };
        d.days.push(dayMap[dLbl]);
      }
      dayMap[dLbl].rows.push({ uid: idx + 1, t: String(row[2] || ''), act: String(row[3] || ''), alt: String(row[4] || ''), note: String(row[5] || '') });
    });
    if (sheets.Members) sheets.Members.slice(1).forEach(function (row, idx) {
      if (row[0]) d.members.push({ uid: idx + 1, name: String(row[0]), role: String(row[1] || ''), bike: String(row[2] || ''), pillion: String(row[3] || ''), range: +row[4] || 0, tank: +row[5] || 0, fuel: String(row[6] || '') });
    });
    if (sheets.Packing) sheets.Packing.slice(1).forEach(function (row, idx) {
      if (row[0]) d.pack.push({ uid: idx + 1, item: String(row[0]), who: String(row[1] || ''), note: String(row[2] || '') });
    });
    return d;
  }

  /* ---------- Chat & Walkie-Talkie ---------- */
  var AUD_RE = /^data:audio\//;
  function seenKey() { return 'konvoi.seen.' + roomId; }
  function markChatSeen() { var l = chatList(); if (l.length) store.set(seenKey(), String(l[l.length - 1].ts)); }
  function chatList() {
    if (!R.chat || typeof R.chat !== 'object') return [];
    return Object.keys(R.chat).map(function (id) {
      var m = R.chat[id];
      if (!m || typeof m !== 'object') return null;
      m.id = id; m.x = m.x || {}; return m;
    }).filter(Boolean).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }
  function previewOf(m) {
    if (m.aud) return '🎙️ Klip suara';
    if (m.img) return '📷 Gambar' + (m.t ? ': ' + m.t : '');
    return String(m.t || '').slice(0, 60);
  }
  function sendChat(txt, extra) {
    if (!S.who) { toast('Pilih nama anda dahulu.'); return; }
    touchPresence();
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var payload = Object.assign({ n: S.who, t: String(txt || '').slice(0, 1000), ts: Date.now() }, extra || {});
    if (S.chatReply) {
      var rep = chatList().filter(function (x) { return x.id === S.chatReply; })[0];
      if (rep) payload.r = { n: rep.n, t: previewOf(rep) };
      S.chatReply = '';
    }
    queueWrite('chat/' + id, payload);
    markChatSeen(); updateChat(true);
  }
  function sendSys(txt) {
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    queueWrite('chat/' + id, { n: 'System', t: txt, ts: Date.now(), s: 1 });
  }
  function sendLocMsg() {
    if (!navigator.geolocation) { toast('GPS tidak disokong.'); return; }
    navigator.geolocation.getCurrentPosition(function (p) {
      sendChat('📍 Lokasi semasa: https://www.google.com/maps?q=' + p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5));
    }, function () { toast('Gagal dapatkan lokasi.'); });
  }
  function cancelEdit() { S.chatEdit = ''; updateBars(); }
  function compressImg(file, cb) {
    var rd = new FileReader();
    rd.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var max = 720, w = img.width, h = img.height;
        if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = function () { cb(null); };
      img.src = e.target.result;
    };
    rd.readAsDataURL(file);
  }
  function updateBars() {
    var rb = $('replyBar'); if (!rb) return;
    if (S.chatEdit) { rb.hidden = false; rb.innerHTML = '<span>✎ Mengedit mesej</span><button class="linkbtn" type="button" data-editcancel="1">✕</button>'; }
    else if (S.chatReply) {
      var rep = chatList().filter(function (x) { return x.id === S.chatReply; })[0];
      rb.hidden = false; rb.innerHTML = '<span>↩️ Balas <b>' + esc(rep ? rep.n : '') + '</b></span><button class="linkbtn" type="button" data-replycancel="1">✕</button>';
    } else rb.hidden = true;
  }
  function fitChat() {
    var w = $('chatWrap'); if (!w) return;
    var fb = $('fmbar'), bot = fb && !fb.hidden ? fb.offsetHeight : 0;
    w.style.height = Math.max(260, window.innerHeight - w.getBoundingClientRect().top - bot - 12) + 'px';
  }
  function renderChatLogHtml() {
    var list = chatList(), me = String(S.who || '').toLowerCase();
    if (!list.length) return '<p class="empty">Belum ada mesej. Mulakan perbualan konvoi!</p>';
    return list.map(function (m) {
      if (m.s) return '<div class="msg sys">' + esc(m.t) + '</div>';
      var isMe = me && m.n.toLowerCase() === me, sel = S.chatSel === m.id;
      var acts = sel ? '<div class="msg-act">' +
        '<button class="btn sm" type="button" data-replymsg="' + m.id + '">↩️ Balas</button>' +
        '<button class="btn sm" type="button" data-pin="' + m.id + '">📌 Pin</button>' +
        (isMe && !m.aud && !m.img ? '<button class="btn sm" type="button" data-editmsg="' + m.id + '">✎ Edit</button>' : '') +
        (isMe ? '<button class="btn sm danger" type="button" data-delmsg="' + m.id + '">🗑️</button>' : '') + '</div>' : '';
      return '<div class="msg' + (isMe ? ' me' : '') + '" data-msg="' + m.id + '">' +
        (!isMe ? '<div class="msg-who" style="color:' + avColor(m.n) + '">' + esc(m.n) + '</div>' : '') +
        (m.r ? '<div class="small muted" style="border-left:2px solid var(--accent);padding-left:6px;margin-bottom:4px"><b>' + esc(m.r.n) + ':</b> ' + esc(m.r.t) + '</div>' : '') +
        (m.img ? '<img class="msg-img" src="' + m.img + '" data-zoom="1" alt="Gambar">' : '') +
        (m.aud && AUD_RE.test(m.aud) ? '<audio controls preload="none" src="' + m.aud + '" style="max-width:220px;height:34px"></audio>' : '') +
        (m.t ? '<div class="msg-txt">' + linkify(m.t) + '</div>' : '') +
        '<div class="msg-meta">' + esc(fmtClock(m.ts)) + (m.e ? ' · diedit' : '') + '</div>' + acts + '</div>';
    }).join('');
  }
  function updateChat(scrollDown) {
    var log = $('chatLog'); if (!log) return;
    var atBot = scrollDown || (log.scrollHeight - log.scrollTop - log.clientHeight < 60);
    log.innerHTML = renderChatLogHtml();
    var pinEl = $('chatPin');
    if (pinEl) {
      if (R.pin && R.pin.t) { pinEl.hidden = false; pinEl.innerHTML = '<span>📌 <b>' + esc(R.pin.n) + ':</b> ' + esc(R.pin.t) + '</span><button class="linkbtn" type="button" data-unpin="1">✕</button>'; }
      else pinEl.hidden = true;
    }
    updateBars();
    if (atBot) log.scrollTop = log.scrollHeight;
    markChatSeen();
  }
  function viewChat(t) {
    var names = memberNames(t);
    if (!S.who) {
      return '<section class="panel"><h2>💬 Chat Konvoi</h2><p class="muted small">Pilih nama anda untuk menyertai perbualan:</p>' +
        '<div class="links" style="margin-bottom:12px">' + names.map(function (n) { return '<button class="chip" type="button" data-iam="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
        '<div class="chat-name"><input class="ed" id="chatName" type="text" maxlength="24" placeholder="Atau taip nama anda..."><button class="btn sign" type="button" data-chatname="1">Masuk</button></div></section>';
    }
    var muted = store.get('konvoi.notif') !== '1';
    return '<section class="panel chat-wrap" id="chatWrap">' +
      '<div class="chat-head"><div><b>💬 Chat Konvoi</b> <span class="muted small">(' + esc(S.who) + ')</span></div>' +
      '<div class="links"><button class="btn sm" type="button" data-radio="1">🎙️ Walkie</button><button class="btn sm" type="button" data-chatbell="1">' + (muted ? '🔕' : '🔔') + '</button><button class="btn sm danger" type="button" data-clearchat="1">Clear</button></div></div>' +
      '<div class="chat-pin" id="chatPin" hidden></div>' +
      '<div class="chat-log" id="chatLog">' + renderChatLogHtml() + '</div>' +
      '<div class="chat-pin" id="replyBar" hidden></div>' +
      '<form class="chat-form" id="chatForm"><button class="btn sm" type="button" data-chatimg="1">📷</button><button class="btn sm" type="button" data-chatloc="1">📍</button><textarea class="ed" id="chatIn" rows="1" placeholder="Tulis mesej..."></textarea><button class="btn sign" type="submit">Hantar</button></form>' +
      '<input type="file" id="chatImgIn" accept="image/*" hidden></section>';
  }
  function afterChatRender() { fitChat(); updateChat(true); }

  /* ---------- Push-to-Talk & Internet Radio ---------- */
  var rec = null, recTimer = null, recChunks = [];
  function beepTone(f, ms) {
    try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = f; g.gain.value = 0.07; o.start(); o.stop(c.currentTime + ms / 1000); setTimeout(function () { c.close(); }, ms + 200); } catch (e) {}
  }
  function radioStatus(t) { var el = $('radioSt'); if (el) el.textContent = t; }
  function paintRadioList() {
    var l = $('radioList'); if (!l) return;
    var clips = chatList().filter(function (m) { return m.aud && AUD_RE.test(m.aud); }).slice(-6).reverse();
    l.innerHTML = clips.length ? clips.map(function (m) {
      return '<div class="rclip"><span class="grow"><b style="color:' + avColor(m.n) + '">' + esc(m.n) + '</b> <span class="muted small">' + esc(fmtClock(m.ts)) + '</span></span><audio controls preload="none" src="' + m.aud + '"></audio></div>';
    }).join('') : '<p class="empty">Belum ada klip suara.</p>';
  }
  function openRadio() {
    if (!S.who) { toast('Pilih nama anda dahulu.'); return; }
    S.radioOpen = true; var o = $('radio'); o.hidden = false;
    o.innerHTML = '<div class="rcard"><div class="rhead"><b>🎙️ Convoy Walkie</b><button class="linkbtn" type="button" data-radioclose="1">✕</button></div>' +
      '<p class="muted small" style="margin:4px 0 0">Tekan dan tahan untuk bercakap (maks 15s).</p>' +
      '<div class="rstage"><button type="button" class="ptt" id="pttBtn" data-ptt="1">🎙<span>Tahan untuk cakap</span></button></div>' +
      '<div class="rstat" id="radioSt">Sedia</div>' +
      '<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-radioauto="1"' + (store.get('konvoi.radioauto') !== '0' ? ' checked' : '') + '> Main automatik bila klip masuk</label>' +
      '<div class="small muted" style="margin:10px 0 4px">Klip terkini</div><div id="radioList"></div></div>';
    paintRadioList();
  }
  function pttStart() {
    if (!S.who || rec || S.pttDown || !navigator.mediaDevices || !window.MediaRecorder) return;
    S.pttDown = true; radioStatus('Menunggu mikrofon…');
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (!S.pttDown) { stream.getTracks().forEach(function (t) { t.stop(); }); radioStatus('Sedia'); return; }
      rec = new MediaRecorder(stream, { audioBitsPerSecond: 16000 }); recChunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        var blob = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' }); rec = null; clearTimeout(recTimer);
        if (blob.size < 2000) { radioStatus('Terlalu pendek.'); return; }
        var fr = new FileReader();
        fr.onload = function () { if (fr.result.length <= 220000) { sendChat('', { aud: fr.result }); radioStatus('Dihantar ✓'); } };
        fr.readAsDataURL(blob);
      };
      rec.start(); beepTone(1500, 60); $('pttBtn').classList.add('rec'); radioStatus('● Merakam…');
      recTimer = setTimeout(pttStop, 15000);
    }).catch(function () { S.pttDown = false; radioStatus('Mikrofon disekat'); });
  }
  function pttStop() {
    S.pttDown = false; if ($('pttBtn')) $('pttBtn').classList.remove('rec');
    if (rec && rec.state !== 'inactive') { beepTone(700, 60); rec.stop(); }
  }
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('[data-ptt]')) { e.preventDefault(); pttStart(); } });
  document.addEventListener('pointerup', function () { if (S.pttDown) pttStop(); });
  document.addEventListener('pointercancel', function () { if (S.pttDown) pttStop(); });

  function chatWatch() {
    if (!S.who || store.get(seenKey()) == null) return;
    var l = chatList(), last = l.length ? l[l.length - 1].ts : 0;
    if (S.notifTs == null) S.notifTs = Math.max(+store.get(seenKey()) || 0, 0);
    var me = String(S.who).toLowerCase();
    var fresh = l.filter(function (m) { return m.ts > S.notifTs && !m.s && m.n.toLowerCase() !== me; });
    S.notifTs = Math.max(S.notifTs, last);
    if (!fresh.length) return;
    var va = fresh.filter(function (m) { return m.aud && AUD_RE.test(m.aud); });
    if (va.length) {
      if (store.get('konvoi.radioauto') !== '0') { try { new Audio(va[va.length - 1].aud).play().catch(function () {}); } catch (e) {} }
      if (S.radioOpen) paintRadioList();
    }
    if (S.tab === 'chat' && !document.hidden) return;
    var m = fresh[fresh.length - 1];
    toast('💬 ' + m.n + ': ' + previewOf(m));
    beepTone(880, 110);
  }

  /* ---------- FM Radio ---------- */
  function fmCustomList() { try { return JSON.parse(store.get('konvoi.fmlist') || '[]') || []; } catch (e) { return []; } }
  function fmAllStations() { return FM_BUILTIN.concat(fmCustomList()); }
  function fmStationRow(s, i, isCustom) {
    var playing = S.fmUrl === s.u && S.fmPlaying;
    return '<div class="fmrow"><span class="fmbarart" style="background:' + avColor(s.n) + '">' + (playing ? '🎶' : '📻') + '</span>' +
      '<div class="grow"><b class="small">' + esc(s.n) + '</b></div>' +
      '<button type="button" class="fmplaybtn' + (playing ? ' act' : '') + '" data-fmplay="' + esc(s.u) + '" data-fmname="' + esc(s.n) + '">' + (playing ? '⏸' : '▶') + '</button>' +
      (isCustom ? '<button type="button" class="linkbtn" data-fmdel="' + i + '">✕</button>' : '') + '</div>';
  }
  function fmGroupsHtml() {
    var q = (S.fmSearch || '').trim().toLowerCase();
    if (q) {
      var hits = fmAllStations().filter(function (s) { return s.n.toLowerCase().indexOf(q) >= 0; });
      return hits.length ? '<div class="fmgrid">' + hits.map(function (s) { return fmStationRow(s, 0, false); }).join('') + '</div>' : '<p class="empty">Tiada stesen ditemui.</p>';
    }
    var nets = [], seen = {};
    FM_BUILTIN.forEach(function (s) { if (!seen[s.net]) { seen[s.net] = 1; nets.push(s.net); } });
    var groups = nets.map(function (net) {
      return '<div class="fmgrouplabel">' + esc(net) + '</div><div class="fmgrid">' +
        FM_BUILTIN.filter(function (s) { return s.net === net; }).map(function (s) { return fmStationRow(s, 0, false); }).join('') + '</div>';
    }).join('');
    var custom = fmCustomList();
    return groups + (custom.length ? '<div class="fmgrouplabel">Stesen Sendiri</div><div class="fmgrid">' + custom.map(function (s, i) { return fmStationRow(s, i, true); }).join('') + '</div>' : '');
  }
  function updateFmGroups() { var g = $('fmGroups'); if (g) g.innerHTML = fmGroupsHtml(); }
  function fmPlayerHtml() {
    var has = !!S.fmUrl, vol = S.fmVol == null ? 100 : S.fmVol;
    return '<section class="panel"><h2>📻 Internet Radio</h2>' +
      '<div class="fmnowcard"><div class="fmnow2"><span class="fmbarart" style="background:' + (has ? avColor(S.fmName) : '') + '">' + (has && S.fmPlaying ? '🎶' : '📻') + '</span>' +
      '<div class="grow"><b>' + (has ? esc(S.fmName) : 'Tiada stesen') + '</b><br><span class="small muted">' + (has ? (S.fmPlaying ? '🔴 Sedang main' : 'Dijeda') : 'Pilih stesen di bawah') + '</span></div>' +
      (has ? '<button class="fmplaybtn act" type="button" data-fmbartoggle="1">' + (S.fmPlaying ? '⏸' : '▶') + '</button>' : '') + '</div>' +
      '<div class="fmvolrow"><button type="button" class="btn sm" data-fmstop="1" ' + (has ? '' : 'disabled') + '>⏹ Stop</button><span>🔊</span><input type="range" id="fmVolIn" min="0" max="100" value="' + vol + '" ' + (has ? '' : 'disabled') + '></div></div>' +
      '<input class="ed" id="fmSearchIn" type="text" placeholder="🔍 Cari stesen…" value="' + esc(S.fmSearch || '') + '" style="margin-bottom:8px">' +
      '<div id="fmGroups">' + fmGroupsHtml() + '</div>' +
      '<div style="margin-top:12px"><div class="fmgrouplabel">Tambah Stesen</div><div class="chat-name"><input class="ed" id="fmNameIn" placeholder="Nama"><input class="ed" id="fmUrlIn" placeholder="https://..."><button class="btn sm sign" type="button" data-fmadd="1">+ Add</button></div></div></section>';
  }
  function renderFmBar() {
    var b = $('fmbar'); if (!b) return;
    if (!S.fmUrl) { b.hidden = true; b.innerHTML = ''; }
    else {
      b.hidden = false;
      b.innerHTML = '<div class="fmbarin"><span class="fmbarart" style="background:' + avColor(S.fmName) + '">' + (S.fmPlaying ? '🎶' : '📻') + '</span>' +
        '<span class="grow"><b>' + esc(S.fmName) + '</b><br><span class="muted small">' + (S.fmPlaying ? 'Sedang main' : 'Dijeda') + '</span></span>' +
        '<button class="fmplaybtn act" type="button" data-fmbartoggle="1">' + (S.fmPlaying ? '⏸' : '▶') + '</button>' +
        '<button class="linkbtn" type="button" data-fmstop="1">✕</button></div>';
    }
  }
  var fmHls = null;
  function fmPlay(url, name) {
    var a = $('fmAudio') || (function () { var el = document.createElement('audio'); el.id = 'fmAudio'; document.body.appendChild(el); return el; })();
    a.volume = (S.fmVol == null ? 100 : S.fmVol) / 100;
    if (S.fmUrl === url && S.fmPlaying) { a.pause(); S.fmPlaying = false; render(); return; }
    if (fmHls) { try { fmHls.destroy(); } catch (e) {} fmHls = null; }
    var onOk = function () { S.fmUrl = url; S.fmName = name; S.fmPlaying = true; render(); };
    var onErr = function () { toast('Gagal memainkan siaran ini.'); S.fmPlaying = false; render(); };
    if (/\.m3u8(\?|$)/i.test(url) && !a.canPlayType('application/vnd.apple.mpegurl') && window.Hls && window.Hls.isSupported()) {
      fmHls = new window.Hls(); fmHls.loadSource(url); fmHls.attachMedia(a); a.play().then(onOk).catch(onErr);
    } else { a.src = url; a.play().then(onOk).catch(onErr); }
  }
  function fmStop() {
    var a = $('fmAudio'); if (fmHls) { try { fmHls.destroy(); } catch (e) {} fmHls = null; }
    if (a) { a.pause(); a.removeAttribute('src'); }
    S.fmPlaying = false; S.fmUrl = ''; render();
  }
  function fmAdd(name, url) {
    if (!/^https:\/\//.test(url)) { toast('URL mesti bermula dengan https://'); return; }
    var l = fmCustomList(); l.push({ n: name || 'Radio', u: url });
    store.set('konvoi.fmlist', JSON.stringify(l)); render();
  }
  function fmRemove(i) { var l = fmCustomList(); l.splice(i, 1); store.set('konvoi.fmlist', JSON.stringify(l)); render(); }

  /* ---------- Live GPS Map ---------- */
  var bbMap = null, bbMarkers = {}, bbFitDone = false;
  function bbCurrentLocs() {
    return (R.loc && typeof R.loc === 'object') ? Object.keys(R.loc).map(function (k) { return R.loc[k]; }).filter(function (o) { return o && o.lat != null; }) : [];
  }
  function bbFitNow() {
    if (!bbMap) return;
    var pts = bbCurrentLocs().map(function (o) { return [o.lat, o.lng]; });
    if (!pts.length) return;
    bbFitDone = true;
    if (pts.length === 1) bbMap.setView(pts[0], 14); else bbMap.fitBounds(pts, { padding: [30, 30] });
  }
  function refreshBbMarkers() {
    if (!bbMap || !window.L) return;
    var locs = bbCurrentLocs(), seen = {}, pts = [];
    locs.forEach(function (o) {
      var fresh = Date.now() - (o.ts || 0) < 5 * 60000;
      seen[o.n] = 1; var ll = [o.lat, o.lng]; pts.push(ll);
      var icon = window.L.divIcon({ className: '', html: '<div class="bbpin' + (fresh ? '' : ' stale') + '" style="background:' + avColor(o.n) + '">🏍️</div>', iconSize: [30, 30], iconAnchor: [15, 15] });
      if (bbMarkers[o.n]) bbMarkers[o.n].setLatLng(ll).setIcon(icon);
      else bbMarkers[o.n] = window.L.marker(ll, { icon: icon }).addTo(bbMap);
      bbMarkers[o.n].setPopupContent('<b>' + esc(o.n) + '</b><br>' + esc(timeAgo(o.ts || 0)));
    });
    Object.keys(bbMarkers).forEach(function (n) { if (!seen[n]) { bbMap.removeLayer(bbMarkers[n]); delete bbMarkers[n]; } });
    var st = $('rideMapStatus'); if (st) st.textContent = pts.length ? '' : 'Belum ada pin lokasi rider. Tekan "Kongsi lokasi saya" untuk muncul di peta.';
    var ltb = $('liveTrackBtn'); if (ltb) { ltb.textContent = '📡 Live Track: ' + (S.liveTrack ? 'ON' : 'OFF'); ltb.className = 'btn sm' + (S.liveTrack ? ' on' : ''); }
    if ((S.liveTrack || !bbFitDone) && pts.length) bbFitNow();
  }
  function mountRideMap() {
    var host = $('rideMapHost'), slot = $('rideMapSlot');
    if (!host || !slot) return;
    if (host.parentNode !== slot) slot.appendChild(host);
    host.hidden = false;
    if (!window.L) return;
    if (!bbMap) {
      bbMap = window.L.map('rideCanvas').setView([3.139, 101.6869], 10);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(bbMap);
    }
    refreshBbMarkers();
    setTimeout(function () { if (bbMap) bbMap.invalidateSize(); }, 80);
  }
  function parkRideMap() {
    var host = $('rideMapHost');
    if (host && host.parentNode && host.parentNode !== document.body) { document.body.appendChild(host); host.hidden = true; }
  }

  /* ---------- Views ---------- */
  function tripKm(t) {
    var sum = 0;
    t.days.forEach(function (d) { d.rows.forEach(function (r) { var m = String(r.note || '').match(/(\d+(?:[.,]\d+)?)\s*km/i); if (m) sum += parseFloat(m[1].replace(',', '.')); }); });
    return sum;
  }
  function fuelLine(t, d) {
    var lim = getLimiter(t), a = analyze(d, lim ? lim.range : 0), km = 0, stops = 0, worst = 0;
    d.rows.forEach(function (r) { if (isFuelStop(r)) stops++; });
    a.forEach(function (x) { km += x.km; if (x.cum > worst) worst = x.cum; });
    if (!km && !stops) return '';
    var warn = lim && lim.range && worst / lim.range >= .75 ? ' · <span class="pill ' + (worst >= lim.range ? 'red' : 'amber') + '">Segmen terpanjang ' + Math.round(worst) + ' km (' + esc(lim.name) + ' ' + lim.range + ' km)</span>' : '';
    return '<div class="small muted" style="margin-top:4px">⛽ ~' + Math.round(km) + ' km · ' + stops + ' hentian minyak' + warn + '</div>';
  }
  function startShare() {
    if (!S.who) { toast('Pilih nama anda dahulu.'); return; }
    touchPresence();
    if (!navigator.geolocation) { toast('GPS tidak disokong.'); return; }
    S.lastLocSend = 0; sendSys('📍 ' + S.who + ' mula berkongsi lokasi');
    S.watchId = navigator.geolocation.watchPosition(function (p) {
      var now = Date.now(); if (now - S.lastLocSend < 15000) return; S.lastLocSend = now;
      queueWrite('loc/' + fbKey(S.who), { n: S.who, lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), ts: now });
      if (S.tab === 'ride') rerenderSoft();
    }, function () { stopShare(true); render(); toast('Gagal dapatkan GPS.'); }, { enableHighAccuracy: true });
    render();
  }
  function stopShare(silent) {
    if (S.watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(S.watchId);
    S.watchId = null; if (S.who) queueWrite('loc/' + fbKey(S.who), null);
    if (!silent) render();
  }
  function sendSOS() {
    if (!S.who) { toast('Pilih nama anda dahulu.'); return; }
    if (!confirm('Hantar amaran SOS dengan lokasi anda ke chat?')) return;
    var go = function (link) { sendChat('🆘 SOS daripada ' + S.who + ' — perlukan bantuan!' + (link ? ' ' + link : '')); toast('SOS dihantar!'); };
    if (!navigator.geolocation) { go(''); return; }
    navigator.geolocation.getCurrentPosition(function (p) { go('https://www.google.com/maps?q=' + p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5)); }, function () { go(''); });
  }

  function viewRide(t) {
    var names = memberNames(t), me = S.who, sharing = S.watchId != null;
    var picker = names.length ? '<div class="who-bar"><span><b>Siapa anda?</b></span><div class="links">' + names.map(function (nm) { return '<button class="chip" type="button" data-iam="' + esc(nm) + '">' + esc(nm) + '</button>'; }).join('') + '</div></div>' : '';
    return '<section class="panel"><h2>📍 Lokasi Langsung Konvoi</h2>' +
      (me ? '<div class="links"><button class="btn sign" type="button" ' + (sharing ? 'data-locstop="1">Henti kongsi lokasi' : 'data-locstart="1">Kongsi lokasi saya') + '</button><span class="muted small">sebagai <b>' + esc(me) + '</b></span></div>' : picker) +
      '<div id="rideMapSlot"></div><p class="muted small" style="margin:8px 0 0">Dikemas kini setiap 15 saat semasa halaman dibuka.</p></section>' +
      '<section class="panel"><button class="btn sosbtn" type="button" data-sos="1">🆘 Hantar Amaran Kecemasan (SOS)</button>' +
      '<div class="links" style="margin-top:10px"><a class="btn sm" href="tel:999">Panggil 999</a><a class="btn sm" href="tel:112">Panggil 112</a></div></section>' + fmPlayerHtml();
  }

  function heroAct(a) {
    a = String(a || ''); var i = a.search(/[(,]/);
    return i < 0 ? { main: a.trim(), sub: '' } : { main: a.slice(0, i).trim(), sub: a.slice(i).replace(/^[,\s(]+|\)\s*$/g, '').trim() };
  }
  function nextBlock(label, t, act, nx) {
    var h = heroAct(act);
    return '<div class="next"><span class="hk">' + esc(label) + '</span><div class="ht num">' + esc(t || '—') + '</div><div class="hm">' + esc(h.main) + '</div>' +
      (h.sub ? '<div class="hs">📍 ' + esc(h.sub) + '</div>' : '') +
      (nx ? '<div class="hthen"><span class="hpill num">' + esc(nx.t || '—') + '</span><span><small class="muted">Seterusnya:</small> ' + esc(heroAct(nx.act).main) + '</span></div>' : '') + '</div>';
  }
  function liveInfo(t) {
    var days = t.days; if (!days.length) return { mode: 'none' };
    var today = isoToday(), dated = days.filter(function (d) { return d.date; });
    if (!dated.length) return { mode: 'nodate' };
    if (today < dated[0].date) return { mode: 'before', n: dayDiff(dated[0].date), day: dated[0] };
    if (today > dated[dated.length - 1].date) return { mode: 'after' };
    var d = days.filter(function (x) { return x.date === today; })[0];
    if (!d) return { mode: 'nodate' };
    var n = new Date(), nowM = n.getHours() * 60 + n.getMinutes(), cur = 0;
    mins(d.rows).forEach(function (m, i) { if (m != null && m <= nowM) cur = i; });
    return { mode: 'live', day: d, cur: cur };
  }
  function nextPending(t) {
    var first = null, next = null;
    for (var i = 0; i < t.days.length; i++) {
      var d = t.days[i];
      for (var j = 0; j < d.rows.length; j++) {
        var r = d.rows[j];
        if (!S.state[key('d', d.id, r.uid)]) {
          if (!first) first = { day: d, row: r, first: i === 0 && j === 0 };
          else if (!next) { next = { r: r }; break; }
        }
      }
      if (next) break;
    }
    if (first) first.next = next;
    return first;
  }

  function viewRingkasan(t) {
    var days = t.days, nowInfo = liveInfo(t), ps = packStats(t), lim = getLimiter(t), hero;
    if (!days.length) hero = '<div><div class="count">0</div><div class="count-label">hari</div></div><div class="next"><div class="hm">' + esc(t.name) + '</div></div>';
    else if (nowInfo.mode === 'before') {
      var pend = nextPending(t), cnt = '<div><div class="count">' + nowInfo.n + '</div><div class="count-label">hari lagi</div></div>';
      hero = !pend ? cnt + '<div class="next"><div class="hm">Semua aktiviti selesai</div></div>' : cnt + nextBlock((pend.first ? 'Bertolak ' : 'Seterusnya · ') + fmtDate(pend.day.date), pend.row.t, pend.row.act, pend.next && pend.next.r);
    } else if (nowInfo.mode === 'live') {
      var cur = nowInfo.day.rows[nowInfo.cur], nxt = nowInfo.day.rows[nowInfo.cur + 1];
      hero = '<div><div class="count">' + esc(nowInfo.day.label.replace('Day ', '')) + '</div><div class="count-label">hari ini</div></div>' + nextBlock('Semasa', cur ? cur.t : '', cur ? cur.act : '', nxt);
    } else if (nowInfo.mode === 'after') hero = '<div><div class="count">✓</div><div class="count-label">tamat</div></div><div class="next"><div class="hm">Konvoi selesai</div></div>';
    else hero = '<div><div class="count">' + days.length + '</div><div class="count-label">hari</div></div><div class="next"><div class="hm">' + esc(t.name) + '</div></div>';

    var doneActs = 0, totalActs = 0;
    days.forEach(function (d) { d.rows.forEach(function (r) { totalActs++; if (S.state[key('d', d.id, r.uid)]) doneActs++; }); });
    var kmSum = Math.round(tripKm(t)), fuelCount = 0;
    days.forEach(function (d) { d.rows.forEach(function (r) { if (isFuelStop(r)) fuelCount++; }); });
    var bal = (t.fund || 0) - (t.expenses || []).reduce(function (s, x) { return s + x.amount; }, 0);
    var stays = days.filter(function (d) { return d.stay; }), nextStay = stays[0];
    var pct = ps.total ? Math.round(ps.done / ps.total * 100) : 0;
    var limNote = lim ? 'Tangki terkecil: <b>' + esc(lim.name) + '</b> (' + esc(lim.bike || '-') + ', ~' + lim.range + ' km).' : 'Tiada data jarak tangki.';

    var wxSeen = {};
    var wxCards = days.map(function (d) {
      var pl = dayPlace(t, d); if (pl && !wxSeen[pl]) { wxSeen[pl] = 1; wxLoad(pl); }
      var w = wxDay(pl, d.date);
      var body = w ? '<div class="wx-main"><span class="wx-ic">' + WX_ICON(w.code) + '</span><div class="wx-t"><b>' + w.hi + '°</b><small>min ' + w.lo + '°C</small></div></div><div class="small muted">💧 ' + w.pop + '% · 💨 ' + w.wind + ' km/h</div>'
        : '<div class="small muted">Ramalan 16 hari ke hadapan</div>';
      return '<article class="wxc"><div class="wx-h"><b>' + esc(d.label) + '</b><span>' + esc(fmtDate(d.date)) + '</span></div><div class="wx-pl">' + esc(pl.split(',')[0]) + '</div>' + body + '</article>';
    }).join('');
    var wxWa = wxAlerts(t);
    var alertBox = wxWa.list.length ? '<div class="wx-alert">' + wxWa.list.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') +
      (wxWa.rain && !t.pack.some(function (p) { return /rain|baju hujan/i.test(p.item); }) ? '<button type="button" class="btn sm sign" data-addrain="1">+ Tambah Baju Hujan</button>' : '') + '</div>' : '';

    var names = memberNames(t), locs = (R.loc && typeof R.loc === 'object') ? R.loc : {};
    var recent = chatList().filter(function (m) { return !m.s; }).slice(-1)[0];

    return '<section class="hero">' + hero + '</section>' +
      (S.edit ? '<section class="panel"><div class="fgrid">' + fld('Nama Trip', inp('trip', '', 'name', t.name, 'Nama trip')) + '</div></section>' : '') +
      '<section class="stats"><div class="stat"><b>' + t.members.length + '</b><span>Rider</span></div><div class="stat"><b>' + days.length + '</b><span>Hari</span></div><div class="stat"><b>' + doneActs + '/' + totalActs + '</b><span>Checkpoints</span></div><div class="stat"><b>' + ps.done + '/' + ps.total + '</b><span>Barang</span></div></section>' +
      '<div class="grid2"><section class="panel"><h2>⛽ Laluan &amp; Minyak</h2><div class="rd-grid"><div><b>' + (kmSum || '—') + '</b><span>km anggaran</span></div><div><b>' + fuelCount + '</b><span>hentian</span></div><div><b>' + (lim ? lim.range : '—') + '</b><span>min tangki</span></div></div><p class="small muted" style="margin:10px 0">' + limNote + '</p><div class="links"><button class="btn sm sign" type="button" data-tab="schedule">Jadual</button><button class="btn sm" type="button" data-tab="ride">Peta Live</button></div></section>' +
      '<section class="panel"><h2>🏍️ Kumpulan Rider</h2><div class="crew">' + names.map(function (n) {
        var o = locs[fbKey(n)], live = o && Date.now() - (o.ts || 0) < 5 * 60000;
        return '<div class="cm" data-tab="members"><span class="mav" style="background:' + avColor(n) + '">' + esc(n.charAt(0).toUpperCase()) + (live ? '<i class="ldot"></i>' : '') + '</span><span>' + esc(n.split(' ')[0]) + '</span></div>';
      }).join('') + '</div>' + (recent ? '<div class="chat-peek" data-tab="chat"><span>💬 <b>' + esc(recent.n) + ':</b> ' + esc(previewOf(recent)) + '</span><span class="pill">Buka</span></div>' : '') + '</section></div>' +
      '<div class="grid2"><section class="panel"><h2>🎒 Persiapan Barang</h2><div class="meter"><i style="width:' + pct + '%"></i></div><p class="small muted" style="margin:8px 0">' + esc(ps.label) + '</p><button class="btn sm sign" type="button" data-tab="packing">Senarai Barang</button></section>' +
      '<section class="panel"><h2>🏠 Penginapan &amp; Tabung</h2>' + (nextStay ? '<p style="margin:0 0 6px"><b>' + esc(nextStay.stay) + '</b></p>' : '') +
      '<p class="small" style="margin:8px 0">Baki tabung: <b style="color:' + (bal < 0 ? 'var(--red)' : 'var(--ok)') + '">RM ' + bal.toFixed(2) + '</b></p><button class="btn sm" type="button" data-tab="finance">Buka Kewangan</button></section></div>' +
      '<section class="panel"><h2>🌦️ Ramalan Cuaca</h2>' + alertBox + '<div class="wxrow">' + wxCards + '</div></section>' +
      '<section class="panel"><h2>⚡ Tindakan Pantas</h2><div class="links"><button class="btn sm" type="button" data-recap="1">📸 Trip Recap</button><button class="btn sm" type="button" data-export="1">Export .xlsx</button><button class="btn sm" type="button" data-share="1">Salin Link</button><button class="btn sm" type="button" data-new="1">+ Trip Baru</button></div></section>';
  }

  function rowEditModalHtml(r, d) {
    var did = ' data-did="' + d.id + '"';
    return '<div class="radio"><div class="rcard"><div class="rhead"><b>✎ Edit Checkpoint</b><button class="linkbtn" type="button" data-edclose="row:' + r.uid + '">✕</button></div>' +
      '<div class="fgrid" style="margin-top:12px">' + fld('Masa', '<input type="time" class="ed" data-ed="row" data-id="' + r.uid + '"' + did + ' data-f="t" value="' + esc(r.t) + '">') +
      '<div class="full">' + fld('Aktiviti', inp('row', r.uid, 'act', r.act, 'Aktiviti', did)) + '</div>' + rowLocFields(r, did) +
      '<div class="full">' + fld('Catatan / Jarak (cth: ~50 km)', '<textarea class="ed" data-ed="row" data-id="' + r.uid + '"' + did + ' data-f="note">' + esc(r.note) + '</textarea>') + '</div></div>' +
      '<div class="rowact"><button class="btn sm danger" type="button" data-rm="row" data-id="' + r.uid + '"' + did + '>Padam</button><button class="btn sign" type="button" data-edclose="row:' + r.uid + '" style="flex:1">Simpan</button></div></div></div>';
  }
  function dayHeadEditor(t, d) {
    return '<div style="background:#0b0d12;padding:10px;border-radius:10px;margin:10px 0"><div class="fgrid">' +
      fld('Label', inp('day', d.id, 'label', d.label, 'Label')) + fld('Tarikh', '<input type="date" class="ed" data-ed="day" data-id="' + d.id + '" data-f="date" value="' + esc(d.date) + '">') +
      fld('Tajuk', inp('day', d.id, 'title', d.title, 'Tajuk')) + fld('Penginapan', inp('day', d.id, 'stay', d.stay, 'Penginapan')) +
      fld('Google Maps', inp('day', d.id, 'gmap', d.gmap, 'https://')) + fld('Waze', inp('day', d.id, 'waze', d.waze, 'https://')) +
      '</div><div class="rowact"><button class="btn sm danger" type="button" data-rm="day" data-id="' + d.id + '">Padam Hari</button><button class="btn sm sign" type="button" data-edclose="day:' + d.id + '">Selesai</button></div></div>';
  }
  function viewJadual(t) {
    if (!t.days.length) return '<section class="panel"><p class="empty">Tiada jadual.</p><button class="btn sign" type="button" data-add="day">+ Tambah Hari 1</button></section>';
    var info = liveInfo(t);
    if (!S.day || !t.days.some(function (d) { return d.id === S.day; })) S.day = info.day ? info.day.id : t.days[0].id;
    var d = t.days.filter(function (x) { return x.id === S.day; })[0] || t.days[0];
    var done = d.rows.filter(function (r) { return S.state[key('d', d.id, r.uid)]; }).length;
    var isLive = info.mode === 'live' && info.day.id === d.id, activeModal = '';

    var tabs = '<div class="daytabs">' + t.days.map(function (x) {
      var c = x.rows.filter(function (r) { return S.state[key('d', x.id, r.uid)]; }).length;
      return '<button class="chip" data-day="' + x.id + '" aria-pressed="' + (x.id === d.id) + '">' + esc(x.label) + ' (' + c + '/' + x.rows.length + ')</button>';
    }).join('') + (S.edit ? '<button class="chip" type="button" data-add="day">+ Hari</button>' : '') + '</div>';

    var rows = d.rows.map(function (r, i) {
      var rk = key('d', d.id, r.uid), ck = !!S.state[rk];
      if (S.editKeys['row:' + r.uid]) activeModal = rowEditModalHtml(r, d);
      var cls = [ck ? 'done' : '', isLive && info.cur === i ? 'now' : '', isFuelStop(r) ? 'fuel' : ''].filter(Boolean).join(' ');
      return '<li class="' + cls + '"><div class="time">' + esc(r.t || '—') + '</div><input class="tick" type="checkbox" data-state="' + esc(rk) + '"' + (ck ? ' checked' : '') + '>' +
        '<div><div class="act">' + esc(r.act) + ' <button class="pen" type="button" data-edopen="row:' + r.uid + '">✎</button></div>' +
        (r.note ? '<div class="note">' + linkify(r.note) + '</div>' : '') + locBtns(r.loc, r.act, r.gmap, r.waze) + '</div></li>';
    }).join('');

    return tabs + '<section class="panel"><div class="dayhead"><div><h2>' + esc(d.title || d.name) + ' <button class="pen" type="button" data-edopen="day:' + d.id + '">✎</button></h2>' +
      (d.stay ? '<div class="muted small">Penginapan: ' + esc(d.stay) + '</div>' : '') + fuelLine(t, d) + '</div>' +
      '<div class="links">' + (d.gmap ? '<a class="btn sm" href="' + esc(d.gmap) + '" target="_blank">Google Maps</a>' : '') + (d.waze ? '<a class="btn sm" href="' + esc(d.waze) + '" target="_blank">Waze</a>' : '') +
      '<button class="btn sm" data-resetday="' + d.id + '">Reset</button></div></div>' +
      (S.edit || S.editKeys['day:' + d.id] ? dayHeadEditor(t, d) : '') +
      '<div class="small muted">' + done + '/' + d.rows.length + ' selesai</div><ul class="tl">' + rows + '</ul>' +
      '<div class="addbar"><button class="btn sign" type="button" data-add="row">+ Tambah checkpoint</button></div></section>' + activeModal;
  }

  function memEditor(m, inline) {
    return '<article class="member">' + fld('Nama', inp('mem', m.uid, 'name', m.name, 'Nama')) +
      fld('Peranan', '<select class="ed" data-ed="mem" data-id="' + m.uid + '" data-f="role">' + ['', 'Road Captain', 'Sweeper', 'Navigator', 'Medic'].map(function (r) { return '<option value="' + r + '"' + (m.role === r ? ' selected' : '') + '>' + (r || 'Rider') + '</option>'; }).join('') + '</select>') +
      fld('Motosikal', inp('mem', m.uid, 'bike', m.bike, 'Motosikal')) + fld('Jarak tangki penuh (km)', '<input type="number" class="ed" data-ed="mem" data-id="' + m.uid + '" data-f="range" value="' + (m.range || '') + '">') +
      '<div class="rowact"><button class="btn sm danger" type="button" data-rm="mem" data-id="' + m.uid + '">Padam</button>' + (inline ? '<button class="btn sm sign" type="button" data-edclose="mem:' + m.uid + '">Selesai</button>' : '') + '</div></article>';
  }
  function viewAhli(t) {
    var lim = getLimiter(t), minRange = lim ? lim.range : 0, ranged = t.members.filter(function (m) { return m.range > 0; });
    var customUid = S.state[key('lim', 'uid')] != null ? S.state[key('lim', 'uid')] : t.limiterUid;
    var limBar = ranged.length ? '<div class="lim-bar"><label for="limSel"><b>Rujukan tangki:</b></label><select id="limSel"><option value="">Auto (Terpendek)</option>' +
      ranged.map(function (m) { return '<option value="' + m.uid + '"' + (String(customUid) === String(m.uid) ? ' selected' : '') + '>' + esc(m.name) + ' (~' + m.range + ' km)</option>'; }).join('') + '</select></div>' : '';

    var cards = t.members.map(function (m) {
      if (S.edit || S.editKeys['mem:' + m.uid]) return memEditor(m, !S.edit);
      var pct = m.range && minRange ? Math.min(100, Math.round(minRange / m.range * 100)) : 0;
      return '<article class="idcard"><button class="pen idpen" type="button" data-edopen="mem:' + m.uid + '">✎</button>' +
        '<div class="idtop"><i class="av" style="background:' + avColor(m.name) + '">' + esc((m.name || '?').charAt(0).toUpperCase()) + '</i>' +
        '<div class="idwho"><b>' + esc(m.name) + '</b><span class="idbike">' + esc(m.bike || '-') + '</span></div>' + (m.range ? '<span class="idplate">' + m.range + ' KM</span>' : '') + '</div>' +
        '<div class="idmid">' + (m.role ? '<span class="idrole">' + esc(m.role) + '</span>' : '') + (lim && m.uid === lim.uid ? '<span class="pill amber">Penanda aras</span>' : '') + '</div>' +
        (lastSeenText(m.name) ? '<div class="idseen">' + esc(lastSeenText(m.name)) + '</div>' : '') +
        (m.range ? '<div class="meter"><i style="width:' + pct + '%"></i></div>' : '') + '</article>';
    }).join('');
    return '<section class="panel"><h2>🏍️ Ahli Konvoi (' + t.members.length + ')</h2>' + (S.edit ? '' : limBar) + '<div class="members">' + cards + '</div><div class="addbar"><button class="btn sign" type="button" data-add="mem">+ Tambah rider</button></div></section>';
  }

  function carrierDropdownHtml(t, p, whoVal) {
    var names = memberNames(t), parts = String(whoVal || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var isAll = parts.some(function (x) { return /^(everyone|semua)$/i.test(x); });
    var label = isAll ? 'Semua' : (parts.length ? parts.join(', ') : 'Pilih...');
    var opts = '<label class="c-opt"><input type="checkbox" data-ctoggle="' + p.uid + '" value="Everyone"' + (isAll ? ' checked' : '') + '> Semua</label>' +
      names.map(function (nm) { return '<label class="c-opt"><input type="checkbox" data-ctoggle="' + p.uid + '" value="' + esc(nm) + '"' + (isAll || parts.indexOf(nm) >= 0 ? ' checked' : '') + '> ' + esc(nm) + '</label>'; }).join('');
    return '<div class="c-drop"><button type="button" class="c-btn" data-cdrop="' + p.uid + '"><span>' + esc(label) + '</span><span>▾</span></button><div class="c-menu' + (S.openCarrierMenu === String(p.uid) ? ' open' : '') + '">' + opts + '</div></div>';
  }
  function viewKelengkapan(t) {
    var ps = packStats(t), names = memberNames(t), active = getActiveMember(t);
    var whoBar = names.length ? '<div class="who-bar"><label for="whoSel"><b>Siapa anda?</b></label><select id="whoSel"><option value="">-- Pilih nama --</option>' +
      names.map(function (nm) { return '<option value="' + esc(nm) + '"' + (active === nm ? ' selected' : '') + '>' + esc(nm) + '</option>'; }).join('') + '</select></div>' : '';
    var items = t.pack.map(function (p) {
      var who = S.state[key('w', p.uid)] != null ? S.state[key('w', p.uid)] : p.who;
      var checkedMembers = checkedByMembers(t, p.uid), ck = active ? isPackChecked(p.uid, active) : false;
      if (S.edit) return '<li><input class="tick" type="checkbox" disabled><div class="it">' + inp('pack', p.uid, 'item', p.item, 'Barang') + '</div>' + carrierDropdownHtml(t, p, who) + '<button class="btn sm danger" type="button" data-rm="pack" data-id="' + p.uid + '">✕</button></li>';
      if ((S.filter === 'open' && ck) || (S.filter === 'must' && !isMust(p.note))) return '';
      var tags = checkedMembers.length ? '<div class="who-tags">' + checkedMembers.map(function (nm) { return '<span class="pill ok">✓ ' + esc(nm) + '</span>'; }).join('') + '</div>' : '';
      return '<li class="' + (ck ? 'done' : '') + '"><input class="tick" type="checkbox" ' + (active ? 'data-packmember="' + p.uid + '"' : 'disabled') + (ck ? ' checked' : '') + '><div class="it"><span>' + esc(p.item) + '</span>' + (isMust(p.note) ? ' <span class="pill amber">Wajib</span>' : '') + tags + '</div>' + carrierDropdownHtml(t, p, who) + '</li>';
    }).join('');
    return '<section class="panel"><div class="dayhead"><h2>🎒 Senarai Barang</h2><div class="links"><span class="muted small">' + esc(ps.label) + '</span>' + (active ? '<button class="btn sm" data-resetpack="1">Reset</button>' : '') + '</div></div>' +
      (S.edit ? '' : whoBar) + '<div class="filters">' + [['all', 'Semua'], ['open', 'Belum siap'], ['must', 'Wajib']].map(function (f) { return '<button class="chip" data-filter="' + f[0] + '" aria-pressed="' + (S.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<ul class="pack">' + items + '</ul><div class="addbar"><button class="btn sign" type="button" data-add="pack">+ Tambah barang</button></div></section>';
  }

  var RM = function (n) { return 'RM ' + (Number(n) || 0).toFixed(2); };
  function viewKewangan(t) {
    var pool = +t.fund || 0, ex = t.expenses || [], pay = t.payments || [], mems = t.members || [];
    var spent = ex.reduce(function (s, x) { return s + (+x.amount || 0); }, 0), bal = pool - spent;
    var share = {}, paid = {}, mname = {};
    mems.forEach(function (m) { share[m.uid] = 0; paid[m.uid] = 0; mname[m.uid] = m.name; });
    ex.forEach(function (x) { var w = (x.who || []).filter(function (id) { return share[id] != null; }); if (w.length) w.forEach(function (id) { share[id] += (+x.amount || 0) / w.length; }); });
    pay.forEach(function (p) { if (paid[p.uid] != null) paid[p.uid] += +p.amount || 0; });

    var cards = mems.map(function (m) {
      var net = paid[m.uid] - share[m.uid];
      return '<div class="fin-block"><div class="fin-head"><b>' + esc(m.name) + '</b><span class="pill ' + (net < -0.01 ? 'red' : net > 0.01 ? 'ok' : '') + '">' + (net < -0.01 ? 'Kurang ' + RM(-net) : net > 0.01 ? 'Lebih ' + RM(net) : 'Selesai') + '</span></div>' +
        '<div class="small muted">Bahagian: <b>' + RM(share[m.uid]) + '</b> · Bayar: <b>' + RM(paid[m.uid]) + '</b></div>' +
        '<div class="fin-quick">' + [10, 20, 50].map(function (v) { return '<button type="button" class="btn sm" data-pay="' + m.uid + '" data-amt="' + v + '">+RM ' + v + '</button>'; }).join('') +
        '<span class="fin-custom"><input type="number" step="0.01" placeholder="RM"><button type="button" class="btn sm" data-payin="' + m.uid + '">+</button></span></div></div>';
    }).join('');

    var exList = ex.map(function (x) {
      var chips = '<div class="fin-chips">' + mems.map(function (m) {
        var on = (x.who || []).indexOf(m.uid) >= 0;
        return '<label class="chip' + (on ? ' on' : '') + '"><input type="checkbox" data-exwho="' + x.uid + '" data-uid="' + m.uid + '"' + (on ? ' checked' : '') + '>' + esc(m.name) + '</label>';
      }).join('') + '</div>';
      return '<div class="fin-row"><div class="grow"><b>' + esc(x.title) + '</b></div><b>' + RM(x.amount) + '</b>' + (S.edit ? '<button class="btn sm danger" data-rm="exp" data-id="' + x.uid + '">✕</button>' : '') + chips + '</div>';
    }).join('');

    return '<section class="panel"><div class="fin-total"><div><span class="small muted">Baki tabung</span><b class="num ' + (bal < 0 ? 'red' : 'ok') + '">' + RM(bal) + '</b></div>' +
      '<label class="fin-pp"><span class="small muted">Pool (RM)</span><input type="number" class="ed" id="fundIn" value="' + pool + '"></label></div></section>' +
      '<section class="panel"><h2>💳 Baki Rider</h2><div class="fin-stack">' + cards + '</div></section>' +
      '<section class="panel"><h2>🧾 Perbelanjaan</h2><form class="fin-form" id="expForm"><input id="expTitle" placeholder="Perkara" required><input id="expAmt" type="number" step="0.01" placeholder="RM" required>' +
      '<select id="expSplit"><option value="all">Semua</option>' + mems.map(function (m) { return '<option value="' + m.uid + '">' + esc(m.name) + '</option>'; }).join('') + '</select><button type="submit" class="btn sign">+ Tambah</button></form>' + exList + '</section>';
  }

  /* ---------- Modals & Core Render ---------- */
  function openRecap() {
    var t = trip().data, o = $('recap'); o.hidden = false;
    o.innerHTML = '<div class="rcard"><div class="rhead"><b>📸 Ringkasan Konvoi</b><button class="linkbtn" data-recapclose="1">✕</button></div>' +
      '<div style="text-align:center;padding:16px 0"><h3>' + esc(t.name) + '</h3><p class="muted">' + t.members.length + ' Rider · ' + t.days.length + ' Hari · ~' + Math.round(tripKm(t)) + ' km</p></div>' +
      '<button class="btn sign" style="width:100%" data-recapshare="1">Salin Teks Recap</button></div>';
  }
  function openNewTripModal() {
    var o = $('recap'); o.hidden = false;
    o.innerHTML = '<div class="rcard"><div class="rhead"><b>🏍️ Trip Baru</b><button class="linkbtn" data-recapclose="1">✕</button></div>' +
      '<div class="fgrid" style="margin-top:12px"><div class="full">' + fld('Nama Trip', '<input class="ed" id="newTripNameIn" placeholder="Konvoi Baru">') + '</div>' +
      fld('Bilangan Hari', '<input type="number" class="ed" id="newTripDaysIn" value="2" min="1" max="14">') +
      fld('Tarikh Mula', '<input type="date" class="ed" id="newTripDateIn">') + '</div>' +
      '<div class="rowact"><button class="btn sign" id="btnCreateNewTripSubmit" style="flex:1">Cipta</button></div></div>';
  }

  function render() {
    var cur = trip(); if (!cur) return;
    renderHeader();
    var eb = $('btnEdit'), ebt = $('btnEditTxt');
    if (eb) { eb.setAttribute('aria-pressed', String(S.edit)); ebt.textContent = S.edit ? 'Selesai' : 'Edit all'; }
    var map = { summary: viewRingkasan, schedule: viewJadual, chat: viewChat, members: viewAhli, packing: viewKelengkapan, ride: viewRide, finance: viewKewangan };
    document.body.classList.toggle('chat-mode', S.tab === 'chat');
    if (S.tab !== 'ride') parkRideMap();
    $('main').innerHTML = (map[S.tab] || viewRingkasan)(cur.data);
    renderFmBar();
    if (S.tab === 'ride') mountRideMap();
    if (S.tab === 'chat') afterChatRender();
    var wm = $('whoModal'), wc = $('whoCard');
    if (wm && wc) {
      if (S.who) wm.hidden = true;
      else {
        wm.hidden = false;
        wc.innerHTML = '<h2>Siapa anda?</h2><div class="links" style="margin:10px 0">' + memberNames(cur.data).map(function (n) { return '<button class="chip" data-iam="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
          '<div class="chat-name"><input class="ed" id="whoModalIn" placeholder="Atau taip nama"><button class="btn sign" data-whomodal="1">Masuk</button></div>';
      }
    }
  }

  function rerenderSoft() {
    var ae = document.activeElement;
    if (ae && $('main').contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { renderHeader(); return; }
    if (S.tab === 'chat') { updateChat(false); return; }
    if (S.tab === 'ride' && bbMap) { refreshBbMarkers(); renderHeader(); return; }
    var y = window.scrollY; render(); window.scrollTo(0, y);
  }

  var toastTimer;
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  /* ---------- Event Listeners ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest('.c-drop') && S.openCarrierMenu !== null) { S.openCarrierMenu = null; render(); }
    var cdrop = t.closest('[data-cdrop]'); if (cdrop) { S.openCarrierMenu = S.openCarrierMenu === cdrop.dataset.cdrop ? null : cdrop.dataset.cdrop; render(); return; }
    var tab = t.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; store.set('konvoi.tab', S.tab); ensureRoomInUrl(roomId); render(); return; }
    var day = t.closest('[data-day]'); if (day) { S.day = day.dataset.day; render(); return; }
    var flt = t.closest('[data-filter]'); if (flt) { S.filter = flt.dataset.filter; render(); return; }
    var edo = t.closest('[data-edopen]'); if (edo) { S.editKeys[edo.dataset.edopen] = true; render(); return; }
    var edc = t.closest('[data-edclose]'); if (edc) { delete S.editKeys[edc.dataset.edclose]; render(); return; }
    var iam = t.closest('[data-iam]'); if (iam) { S.who = iam.dataset.iam; store.set('konvoi.who', S.who); render(); return; }
    var cn = t.closest('[data-chatname]'); if (cn) { var v = $('chatName').value.trim(); if (v) { S.who = v; store.set('konvoi.who', v); render(); } return; }
    var wm = t.closest('[data-whomodal]'); if (wm) { var v2 = $('whoModalIn').value.trim(); if (v2) { S.who = v2; store.set('konvoi.who', v2); render(); } return; }
    var sw = t.closest('[data-switchme]'); if (sw) { S.who = ''; store.set('konvoi.who', ''); render(); return; }
    var clr = t.closest('[data-clearchat]'); if (clr) { if (confirm('Padam semua chat?')) queueWrite('chat', null); return; }
    var bel = t.closest('[data-chatbell]'); if (bel) { var on = store.get('konvoi.notif') === '1'; store.set('konvoi.notif', on ? '0' : '1'); updateChat(false); return; }
    var cimg = t.closest('[data-chatimg]'); if (cimg) { $('chatImgIn').click(); return; }
    var cloc = t.closest('[data-chatloc]'); if (cloc) { sendLocMsg(); return; }
    var rpl = t.closest('[data-replymsg]'); if (rpl) { S.chatReply = rpl.dataset.replymsg; S.chatSel = ''; updateBars(); return; }
    var rpc = t.closest('[data-replycancel]'); if (rpc) { S.chatReply = ''; updateBars(); return; }
    var pin = t.closest('[data-pin]'); if (pin) { var m = chatList().filter(function (x) { return x.id === pin.dataset.pin; })[0]; if (m) queueWrite('pin', { n: m.n, t: previewOf(m) }); S.chatSel = ''; return; }
    var unp = t.closest('[data-unpin]'); if (unp) { queueWrite('pin', null); return; }
    var zm = t.closest('[data-zoom]'); if (zm) { $('lbImg').src = zm.src; $('lightbox').hidden = false; return; }
    var cz = t.closest('[data-closezoom]'); if (cz) { $('lightbox').hidden = true; return; }
    var rdo = t.closest('[data-radio]'); if (rdo) { openRadio(); return; }
    var rdc = t.closest('[data-radioclose]'); if (rdc) { pttStop(); S.radioOpen = false; $('radio').hidden = true; return; }
    var rco = t.closest('[data-recap]'); if (rco) { openRecap(); return; }
    var rcc = t.closest('[data-recapclose]'); if (rcc) { $('recap').hidden = true; return; }
    var rcs = t.closest('[data-recapshare]'); if (rcs) { navigator.clipboard.writeText(trip().data.name + ' - ' + location.href); toast('Disalin!'); return; }
    var nw = t.closest('[data-new]'); if (nw) { openNewTripModal(); return; }
    if (t.id === 'btnCreateNewTripSubmit') {
      var nm = $('newTripNameIn').value.trim() || 'Trip Baru', cnt = +$('newTripDaysIn').value || 2, days = [];
      for (var i = 0; i < cnt; i++) days.push({ id: 'd' + (i + 1), name: 'Day ' + (i + 1), label: 'Day ' + (i + 1), date: '', title: 'Day ' + (i + 1), rows: [] });
      var id = 't' + Date.now().toString(36), rec = { id: id, name: nm, data: ensureIds({ name: nm, days: days }) };
      S.imported.push(rec); saveTrips(); queueWrite('trips/' + id, rec.data); S.tripId = id; $('recap').hidden = true; render(); return;
    }
    var fmp = t.closest('[data-fmplay]'); if (fmp) { fmPlay(fmp.dataset.fmplay, fmp.dataset.fmname); return; }
    var fmt = t.closest('[data-fmbartoggle]'); if (fmt) { if (S.fmUrl) fmPlay(S.fmUrl, S.fmName); return; }
    var fms = t.closest('[data-fmstop]'); if (fms) { fmStop(); return; }
    var fma = t.closest('[data-fmadd]'); if (fma) { fmAdd($('fmNameIn').value.trim(), $('fmUrlIn').value.trim()); return; }
    var fmd = t.closest('[data-fmdel]'); if (fmd) { fmRemove(+fmd.dataset.fmdel); return; }
    var bbf = t.closest('[data-fitall]'); if (bbf) { bbFitNow(); return; }
    var ltb = t.closest('[data-livetrack]'); if (ltb) { S.liveTrack = !S.liveTrack; refreshBbMarkers(); return; }
    var edm = t.closest('[data-editmsg]'); if (edm) { var m2 = chatList().filter(function (x) { return x.id === edm.dataset.editmsg; })[0]; if (m2) { S.chatEdit = m2.id; S.chatSel = ''; updateBars(); $('chatIn').value = m2.t; } return; }
    var edc2 = t.closest('[data-editcancel]'); if (edc2) { cancelEdit(); return; }
    var delm = t.closest('[data-delmsg]'); if (delm) { queueWrite('chat/' + delm.dataset.delmsg, null); S.chatSel = ''; return; }
    var msgb = t.closest('[data-msg]'); if (msgb && !t.closest('a')) { S.chatSel = S.chatSel === msgb.dataset.msg ? '' : msgb.dataset.msg; updateChat(false); return; }
    var ls = t.closest('[data-locstart]'); if (ls) { startShare(); return; }
    var lx = t.closest('[data-locstop]'); if (lx) { stopShare(); return; }
    var sos = t.closest('[data-sos]'); if (sos) { sendSOS(); return; }
    var adr = t.closest('[data-addrain]'); if (adr) { mutate(function (d) { d.pack.push({ uid: nextUid(d.pack), item: 'Baju Hujan', who: 'Everyone', note: 'must' }); }, true, 'Ditambah!'); return; }
    var exp = t.closest('[data-export]'); if (exp) { exportExcel(trip().data); return; }
    var sh = t.closest('[data-share]'); if (sh) { copyShareLink(); return; }
    var pay = t.closest('[data-pay]'); if (pay) { mutate(function (d) { d.payments.push({ uid: +pay.dataset.pay, amount: +pay.dataset.amt }); }, true, 'Direkod!'); return; }
    var pin2 = t.closest('[data-payin]'); if (pin2) { var a2 = +pin2.parentElement.querySelector('input').value; if (a2 > 0) mutate(function (d) { d.payments.push({ uid: +pin2.dataset.payin, amount: a2 }); }, true, 'Direkod!'); return; }
    var add = t.closest('[data-add]');
    if (add) {
      var k = add.dataset.add, dayId = S.day;
      mutate(function (d) {
        if (k === 'day') { var id = 'd' + Date.now().toString(36); d.days.push({ id: id, name: 'Day ' + (d.days.length + 1), label: 'Day ' + (d.days.length + 1), rows: [] }); S.day = id; }
        else if (k === 'row') { var dy = findDay(d, dayId); if (dy) { var nu = nextUid(dy.rows); dy.rows.push({ uid: nu, t: '', act: '', note: '' }); S.editKeys['row:' + nu] = true; } }
        else if (k === 'mem') { var mu = nextUid(d.members); d.members.push({ uid: mu, name: 'Rider Baru', bike: '', range: 0 }); S.editKeys['mem:' + mu] = true; }
        else if (k === 'pack') d.pack.push({ uid: nextUid(d.pack), item: 'Barang Baru', who: '', note: '' });
      }, true);
      return;
    }
    var rm = t.closest('[data-rm]');
    if (rm) {
      var rk = rm.dataset.rm, rid = rm.dataset.id, did = rm.dataset.did;
      mutate(function (d) {
        if (rk === 'day') d.days = d.days.filter(function (x) { return x.id !== rid; });
        else if (rk === 'row') { var dy = findDay(d, did); if (dy) dy.rows = dy.rows.filter(function (x) { return String(x.uid) !== rid; }); delete S.editKeys['row:' + rid]; }
        else if (rk === 'mem') { d.members = d.members.filter(function (x) { return String(x.uid) !== rid; }); delete S.editKeys['mem:' + rid]; }
        else if (rk === 'pack') d.pack = d.pack.filter(function (x) { return String(x.uid) !== rid; });
        else if (rk === 'exp') d.expenses = d.expenses.filter(function (x) { return String(x.uid) !== rid; });
      }, true);
      return;
    }
    var rd = t.closest('[data-resetday]'); if (rd) { trip().data.days.filter(function (x) { return x.id === rd.dataset.resetday; })[0].rows.forEach(function (r) { setState(key('d', rd.dataset.resetday, r.uid), false); }); render(); return; }
    var rp = t.closest('[data-resetpack]'); if (rp) { var act = getActiveMember(trip().data); if (act) trip().data.pack.forEach(function (p) { setState(packMemberKey(p.uid, act), false); }); render(); return; }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-radioauto]')) { store.set('konvoi.radioauto', t.checked ? '1' : '0'); return; }
    if (t.id === 'chatImgIn' && t.files[0]) { compressImg(t.files[0], function (u) { if (u) sendChat($('chatIn').value.trim(), { img: u }); $('chatIn').value = ''; }); return; }
    if (t.matches('[data-ctoggle]')) {
      var uid = t.dataset.ctoggle, val = t.value, item = byUid(trip().data.pack, uid);
      var cur = S.state[key('w', uid)] != null ? S.state[key('w', uid)] : (item ? item.who : '');
      var parts = String(cur || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^(everyone|semua)$/i.test(x); });
      var next = val === 'Everyone' ? (t.checked ? 'Everyone' : '') : (t.checked ? parts.concat(val).join(', ') : parts.filter(function (x) { return x !== val; }).join(', '));
      setState(key('w', uid), next); render(); return;
    }
    if (t.id === 'whoSel') { S.who = t.value; store.set('konvoi.who', S.who); render(); return; }
    if (t.id === 'limSel') { setState(key('lim', 'uid'), t.value === '' ? null : +t.value); render(); return; }
    if (t.matches('[data-packmember]')) { var act = getActiveMember(trip().data); if (act) setState(packMemberKey(t.dataset.packmember, act), t.checked); render(); return; }
    if (t.matches('[data-state]')) { setState(t.dataset.state, t.checked); render(); return; }
    if (t.id === 'fundIn') { mutate(function (d) { d.fund = Math.max(0, +t.value || 0); }, true); return; }
    if (t.matches('[data-exwho]')) {
      mutate(function (d) {
        var x = byUid(d.expenses, t.dataset.exwho), u = +t.dataset.uid;
        if (x) x.who = t.checked ? (x.who || []).concat(u) : (x.who || []).filter(function (i) { return i !== u; });
      }, true);
      return;
    }
    var ed = t.closest('[data-ed]');
    if (ed) {
      var k = ed.dataset.ed, id = ed.dataset.id, f = ed.dataset.f, did = ed.dataset.did, val = ed.value;
      mutate(function (d) {
        if (k === 'trip') d[f] = val.trim() || d[f];
        else if (k === 'day') { var dy = findDay(d, id); if (dy) dy[f] = val; }
        else if (k === 'row') { var dy = findDay(d, did), r = dy && byUid(dy.rows, id); if (r) { r[f] = val; if (f === 't') sortDayRows(dy); } }
        else if (k === 'mem') { var m = byUid(d.members, id); if (m) m[f] = f === 'range' ? (+val || 0) : val; }
        else if (k === 'pack') { var p = byUid(d.pack, id); if (p) p[f] = val; }
      }, k === 'row' && f === 't');
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'chatForm') {
      e.preventDefault();
      var v = $('chatIn').value.trim(); if (!v || !S.who) return;
      if (S.chatEdit) { queueWrite('chat/' + S.chatEdit + '/t', v); queueWrite('chat/' + S.chatEdit + '/e', 1); cancelEdit(); }
      else sendChat(v);
      $('chatIn').value = '';
    } else if (e.target.id === 'expForm') {
      e.preventDefault();
      var title = $('expTitle').value.trim(), amt = +$('expAmt').value, sp = $('expSplit').value;
      if (title && amt > 0) mutate(function (d) { d.expenses.push({ uid: nextUid(d.expenses), title: title, amount: amt, who: sp === 'all' ? d.members.map(function (m) { return m.uid; }) : [+sp] }); }, true);
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'fmSearchIn') { S.fmSearch = e.target.value; updateFmGroups(); }
    if (e.target.id === 'fmVolIn') { S.fmVol = +e.target.value; if ($('fmAudio')) $('fmAudio').volume = S.fmVol / 100; }
  });

  $('tripSel').addEventListener('change', function (e) { S.tripId = e.target.value; S.day = null; store.set('konvoi.trip', S.tripId); render(); });
  $('btnEdit').addEventListener('click', function () { S.edit = !S.edit; S.editKeys = {}; render(); });
  $('btnShareLink').addEventListener('click', copyShareLink);
  $('btnSyncNow').addEventListener('click', forceSyncNow);
  $('btnImport').addEventListener('click', function () { $('fileIn').click(); });
  $('fileIn').addEventListener('change', function (e) {
    if (!e.target.files[0] || !window.XLSX) return;
    var rd = new FileReader();
    rd.onload = function (ev) {
      var wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' }), sheets = {};
      wb.SheetNames.forEach(function (n) { sheets[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' }); });
      var data = parseTrip(sheets, e.target.files[0].name), id = 't' + Date.now().toString(36);
      S.imported.push({ id: id, name: data.name, data: data }); saveTrips(); queueWrite('trips/' + id, data); S.tripId = id; render();
    };
    rd.readAsArrayBuffer(e.target.files[0]);
  });

  var menu = $('menu'), menuBtn = $('btnMenu');
  menuBtn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; });
  document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.menu-wrap')) menu.hidden = true; });
  window.addEventListener('resize', function () { if (S.tab === 'chat') fitChat(); });

  render();
  connectLiveSync();
})();
