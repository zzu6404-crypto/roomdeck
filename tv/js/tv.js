/* RoomDeck TV 2.0.0 – Glass start screen for Samsung TVs (Tizen).
 * Plain ES5 on purpose: old Tizen WebKit (2016+) lacks optional chaining, fetch and friends.
 * - shows a free clock (position, size, 24h/12h, seconds, colour) and free date (position, size, off/short/long/num)
 * - background presets or own photo with dimming, tiles in three sizes, centred or left, optional hidden TV code
 * - launches Tizen apps (tizen.application.launch) and HDMI inputs (tizen.tvwindow)
 * - receives designs and commands from RoomDeck Studio over ntfy + the phone's WLAN server
 */
(function () {
  'use strict';

  var NTY = 'https://ntfy.sh/';
  var PRESETS = ['aurora', 'midnight', 'sunset', 'ocean', 'forest', 'ember', 'blossom', 'frost'];
  var INKS = ['white', 'warm', 'ice', 'mint', 'rose', 'gold'];
  var ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
  var COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#10b981', '#06b6d4', '#eab308', '#ef4444'];
  var KNOWN_ICONS = {
    '111299001912': 'youtube',
    '3201907018807': 'netflix', '11101200001': 'netflix',
    '3201910019365': 'prime', '3201512006785': 'prime',
    '3201901017640': 'disney',
    '3201807016597': 'appletv',
    'org.tizen.browser': 'browser'
  };
  var DEFAULT_DESIGN = {
    v: 1, bg: 'preset:aurora', dim: 'off',
    clock: 'on', clockX: 96, clockY: 62, clockScale: 1,
    time: '24', seconds: 'off', ink: 'white',
    date: 'short', dateX: 96, dateY: 240, dateScale: 1,
    tileSize: 'm', tileAlign: 'left', hideCode: false,
    tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' }
    ]
  };
  var IMG_RE = /^img\/[a-z0-9][a-z0-9-]{1,60}\.(jpg|jpeg|png)$/i;
  var APP_RE = /^[A-Za-z0-9_.]{3,100}$/;

  var state = {
    code: '', since: 'all', design: null, images: {}, paired: false,
    focused: 0, welcome: false, hdmiOn: false, applying: false,
    pollTimer: 0, polling: false, toastTimer: 0
  };

  function $(id) { return document.getElementById(id); }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var LS = {
    get: function (k, d) {
      try { var v = window.localStorage.getItem('rdtv.' + k); return v == null ? d : v; } catch (e) { return d; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem('rdtv.' + k, v); return true; } catch (e) { return false; }
    }
  };

  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }

  // ------------------------------------------------------------------ stage scaling
  function fit() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1080;
    var s = Math.min(w / 1920, h / 1080);
    if (!(s > 0)) s = 1;
    var stage = $('stage');
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = Math.round((w - 1920 * s) / 2) + 'px';
    stage.style.top = Math.round((h - 1080 * s) / 2) + 'px';
  }

  // ------------------------------------------------------------------ helpers
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function clampNum(v, lo, hi, dflt) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    if (isNaN(n) || !isFinite(n)) return dflt;
    if (n < lo) n = lo;
    if (n > hi) n = hi;
    return n;
  }

  function updateClock() {
    var d = state.design || DEFAULT_DESIGN;
    var now = new Date();
    var days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    var daysShort = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
    var months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    var monthsShort = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
    var h = now.getHours();
    var ampm = '';
    var timeText;
    if (d.time === '12') {
      ampm = h < 12 ? 'AM' : 'PM';
      h = h % 12;
      if (h === 0) h = 12;
      timeText = h + ':' + pad2(now.getMinutes());
    } else {
      timeText = pad2(h) + ':' + pad2(now.getMinutes());
    }
    if (d.seconds === 'on') timeText += ':' + pad2(now.getSeconds());
    $('timeText').textContent = timeText;
    $('ampm').textContent = ampm;
    $('ampm').style.display = ampm ? 'inline-block' : 'none';
    var dateText = '';
    if (d.date === 'long') dateText = days[now.getDay()] + ', ' + now.getDate() + '. ' + months[now.getMonth()];
    else if (d.date === 'short') dateText = daysShort[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'num') dateText = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear();
    $('date').textContent = dateText;
  }

  function showToast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast on';
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.className = 'toast'; }, ms || 3200);
  }
  function hideToast() {
    clearTimeout(state.toastTimer);
    $('toast').className = 'toast';
  }

  function errText(err) {
    if (!err) return 'unbekannter Fehler';
    return String(err.message || err.name || err);
  }

  function genCode() {
    var out = '', i;
    try {
      var buf = new Uint8Array(6);
      (window.crypto || window.msCrypto).getRandomValues(buf);
      for (i = 0; i < 6; i++) out += ALPHABET.charAt(buf[i] % ALPHABET.length);
    } catch (e) {
      out = '';
      for (i = 0; i < 6; i++) out += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
    }
    return out;
  }

  // ------------------------------------------------------------------ design model
  function normalizeDesign(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!raw.tiles || typeof raw.tiles.length !== 'number') return null;
    var d = {
      v: 1, bg: 'preset:aurora', dim: 'off',
      clock: 'on', clockX: 96, clockY: 62, clockScale: 1,
      time: '24', seconds: 'off', ink: 'white',
      date: 'short', dateX: 96, dateY: 240, dateScale: 1,
      tileSize: 'm', tileAlign: 'left', hideCode: false,
      tiles: []
    };
    var bg = String(raw.bg || '');
    if (/^preset:(aurora|midnight|sunset|ocean|forest|ember|blossom|frost)$/.test(bg) || IMG_RE.test(bg)) d.bg = bg;
    if (raw.dim === 'soft' || raw.dim === 'strong') d.dim = raw.dim;
    if (raw.clock === 'off') {
      d.clock = 'off';
      d.clockScale = Math.round(clampNum(raw.clockScale, 0.35, 3, 1) * 100) / 100;
    } else {
      d.clock = 'on';
      d.clockScale = Math.round(clampNum(raw.clockScale, 0.35, 3, raw.clock === 'small' ? 0.44 : 1) * 100) / 100;
    }
    d.clockX = Math.round(clampNum(raw.clockX, -300, 2200, 96));
    d.clockY = Math.round(clampNum(raw.clockY, -200, 1300, 62));
    if (raw.time === '12') d.time = '12';
    if (raw.seconds === 'on') d.seconds = 'on';
    if (INKS.indexOf(String(raw.ink || '')) >= 0) d.ink = String(raw.ink);
    if (raw.date === 'off' || raw.date === 'long' || raw.date === 'num') d.date = raw.date;
    d.dateX = Math.round(clampNum(raw.dateX, -300, 2200, d.clockX));
    d.dateY = Math.round(clampNum(raw.dateY, -200, 1300, d.clockY + Math.round(178 * d.clockScale)));
    d.dateScale = Math.round(clampNum(raw.dateScale, 0.4, 2.5, 1) * 100) / 100;
    if (raw.tileSize === 's' || raw.tileSize === 'l') d.tileSize = raw.tileSize;
    if (raw.tileAlign === 'center') d.tileAlign = 'center';
    if (raw.hideCode === true || raw.hideCode === 'on' || raw.hideCode === 1) d.hideCode = true;
    var tiles = raw.tiles;
    for (var i = 0; i < tiles.length && d.tiles.length < 9; i++) {
      var t = tiles[i] || {};
      var label = trim(String(t.label || '').replace(/[\u0000-\u001f]/g, ' ')).slice(0, 26) || 'App';
      var kind = t.kind === 'hdmi' ? 'hdmi' : 'app';
      var icon = String(t.icon || '');
      if (!(/^preset:[a-z0-9]{1,20}$/.test(icon) || IMG_RE.test(icon))) icon = '';
      var tile = { id: String(t.id || ('t' + i)).slice(0, 40), label: label, kind: kind, icon: icon };
      if (kind === 'hdmi') {
        var p = parseInt(t.hdmi, 10);
        tile.hdmi = (p >= 1 && p <= 4) ? p : 1;
      } else {
        var app = trim(String(t.app || ''));
        if (!APP_RE.test(app)) continue;
        tile.app = app;
      }
      d.tiles.push(tile);
    }
    if (!d.tiles.length) return null;
    return d;
  }

  // ------------------------------------------------------------------ icon markup
  function presetIcon(name, label) {
    var txt = trim(label) || '?';
    var letter = txt.charAt(0).toUpperCase();
    switch (name) {
      case 'youtube':
        return '<span class="ic ic-youtube"><svg width="124" height="124" viewBox="0 0 48 48" aria-hidden="true">'
          + '<rect x="4" y="9" width="40" height="30" rx="8" fill="#ffffff" fill-opacity="0"/>'
          + '<path fill="#ffffff" d="M18.5 13.2c0-1.7 1.8-2.7 3.2-1.9l17.6 11c1.4.9 1.4 2.7 0 3.6l-17.6 11c-1.4.9-3.2-.1-3.2-1.9V13.2z"/></svg></span>';
      case 'netflix':
        return '<span class="ic ic-netflix"><span class="t" style="font-size:86px;color:#e50914;font-weight:900">N</span></span>';
      case 'prime':
        return '<span class="ic ic-prime"><span class="t" style="font-size:36px;letter-spacing:-1.5px;font-weight:800">prime</span></span>';
      case 'disney':
        return '<span class="ic ic-disney"><span class="t" style="font-size:28px;font-weight:800">Disney+</span></span>';
      case 'appletv':
        return '<span class="ic ic-appletv"><span class="t" style="font-size:42px;font-weight:800">tv+</span></span>';
      case 'browser':
        return '<span class="ic ic-browser"><svg width="124" height="124" viewBox="0 0 48 48" aria-hidden="true">'
          + '<circle cx="24" cy="24" r="16" fill="none" stroke="#ffffff" stroke-width="3"/>'
          + '<ellipse cx="24" cy="24" rx="7.5" ry="16" fill="none" stroke="#ffffff" stroke-width="3"/>'
          + '<path d="M8 24h32M10.5 15.5h27M10.5 32.5h27" fill="none" stroke="#ffffff" stroke-width="3"/></svg></span>';
      case 'ps5':
        return '<span class="ic ic-ps5"><span class="t" style="font-size:46px;font-weight:800;letter-spacing:1px">PS5</span></span>';
      case 'roomdeck':
        return '<span class="ic ic-roomdeck"><span class="t" style="font-size:42px;font-weight:800;letter-spacing:2px">RD</span></span>';
      default: {
        var h = 0;
        for (var i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) % 9973;
        var c1 = COLORS[h % COLORS.length], c2 = COLORS[(h + 3) % COLORS.length];
        return '<span class="ic ic-letter" style="background:linear-gradient(150deg,' + c1 + ',' + c2 + ')">'
          + '<span class="t" style="font-size:64px">' + escHtml(letter) + '</span></span>';
      }
    }
  }

  function iconHtml(t) {
    var icon = String(t.icon || '');
    var m = /^preset:([a-z0-9]+)$/.exec(icon);
    if (m) return presetIcon(m[1], t.label);
    if (icon.indexOf('img/') === 0) {
      var data = state.images[icon];
      if (data) return '<span class="ic ic-img"><img src="' + data + '" alt=""></span>';
      return presetIcon('letter', t.label);
    }
    if (t.kind === 'hdmi') return presetIcon('ps5', t.label);
    var k = KNOWN_ICONS[String(t.app || '')];
    return presetIcon(k || 'letter', t.label);
  }

  // ------------------------------------------------------------------ render
  function render() {
    var d = state.design || DEFAULT_DESIGN;
    var bg = $('bg');
    bg.className = 'bg';
    bg.style.backgroundImage = '';
    var b = String(d.bg || '');
    if (b.indexOf('img/') === 0 && state.images[b]) {
      bg.style.backgroundImage = 'url("' + state.images[b] + '")';
    } else {
      var pm = /^preset:([a-z]+)$/.exec(b);
      var pn = (pm && PRESETS.indexOf(pm[1]) >= 0) ? pm[1] : 'aurora';
      bg.className = 'bg preset-' + pn;
    }

    $('dim').className = 'bg-dim' + (d.dim === 'soft' ? ' soft' : (d.dim === 'strong' ? ' strong' : ''));

    var cw = $('clock');
    cw.className = 'w-clock ink-' + d.ink + (d.clock === 'off' ? ' off' : '');
    cw.style.left = d.clockX + 'px';
    cw.style.top = d.clockY + 'px';
    cw.style.webkitTransform = 'scale(' + d.clockScale + ')';
    cw.style.transform = 'scale(' + d.clockScale + ')';
    var dw = $('date');
    dw.className = 'w-date ink-' + d.ink + (d.date === 'off' ? ' off' : '');
    dw.style.left = d.dateX + 'px';
    dw.style.top = d.dateY + 'px';
    dw.style.webkitTransform = 'scale(' + d.dateScale + ')';
    dw.style.transform = 'scale(' + d.dateScale + ')';
    $('brandMini').className = 'brand-mini' + (d.clock === 'off' ? ' on' : '');
    $('pairChip').className = 'pair-chip' + (d.hideCode ? ' off' : '');
    $('tiles').className = 'tiles ts-' + d.tileSize + ' align-' + d.tileAlign;

    var tiles = d.tiles || [];
    var html = '';
    for (var i = 0; i < tiles.length; i++) {
      html += '<div class="tile' + (i === state.focused ? ' focused' : '') + '" data-i="' + i + '" role="button">'
        + iconHtml(tiles[i]) + '<div class="label">' + escHtml(tiles[i].label) + '</div></div>';
    }
    $('tiles').innerHTML = html;

    var up = state.code.toUpperCase();
    $('codeChip').textContent = up;
    $('bigCode').textContent = up;
    $('welcome').className = 'overlay' + (state.welcome ? ' on' : '');
    $('hint').textContent = tiles.length
      ? 'OK = Öffnen  ·  ◀ ▶ = Kachel wählen  ·  Zurück = Beenden'
      : 'Keine Kacheln – sende ein Design aus RoomDeck Studio.';
    updateClock();
  }

  function setFocus(i, fromPointer) {
    var tiles = (state.design || DEFAULT_DESIGN).tiles || [];
    if (!tiles.length) return;
    i = ((i % tiles.length) + tiles.length) % tiles.length;
    if (i === state.focused && fromPointer) return;
    state.focused = i;
    var nodes = $('tiles').childNodes;
    for (var n = 0; n < nodes.length; n++) {
      if (nodes[n].nodeType !== 1) continue;
      var on = String(nodes[n].getAttribute('data-i')) === String(i);
      nodes[n].className = 'tile' + (on ? ' focused' : '');
    }
  }

  function moveVert(dir) {
    var tiles = (state.design || DEFAULT_DESIGN).tiles || [];
    var cols = Math.min(tiles.length, 4);
    var t = state.focused + dir * cols;
    if (t >= 0 && t < tiles.length) setFocus(t);
  }

  // ------------------------------------------------------------------ actions
  function closeWelcome() {
    state.welcome = false;
    render();
  }

  function exitApp() {
    try {
      if (window.tizen && tizen.application && tizen.application.getCurrentApplication) {
        tizen.application.getCurrentApplication().exit();
      }
    } catch (e) { /* not on a TV */ }
  }

  function activate() {
    var d = state.design || DEFAULT_DESIGN;
    var t = (d.tiles || [])[state.focused];
    if (!t) return;
    if (t.kind === 'hdmi') openHdmi(t.hdmi, t.label);
    else launchApp(t);
  }

  function launchApp(t) {
    var id = String(t.app || '');
    var name = t.label || 'App';
    if (!APP_RE.test(id)) { showToast('Für „' + name + '“ fehlt die App-ID'); return; }
    if (!window.tizen || !tizen.application || !tizen.application.launch) {
      showToast('Demo: ' + name + ' (' + id + ') würde jetzt starten');
      return;
    }
    showToast(name + ' wird geöffnet …', 2000);
    try {
      tizen.application.launch(id, function () { hideToast(); }, function (err) {
        showToast(name + ' konnte nicht geöffnet werden: ' + errText(err), 4000);
      });
    } catch (e) {
      showToast(name + ' konnte nicht geöffnet werden: ' + errText(e), 4000);
    }
  }

  function openHdmi(port, name) {
    port = parseInt(port, 10);
    if (!(port >= 1 && port <= 4)) port = 1;
    name = name || ('HDMI ' + port);
    if (!window.tizen || !tizen.tvwindow || !tizen.systeminfo) {
      showToast('Demo: ' + name + ' (HDMI ' + port + ') würde jetzt Vollbild öffnen');
      return;
    }
    showToast(name + ' wird geöffnet …', 2200);
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (info) {
        var list = (info && info.connected) || [], src = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].type === 'HDMI' && Number(list[i].number) === port) src = list[i];
        }
        if (!src) { showToast(name + ' ist nicht angeschlossen (HDMI ' + port + ' hat kein Signal)', 4000); return; }
        try {
          tizen.tvwindow.setSource(src, function () {
            try {
              tizen.tvwindow.show(function () { state.hdmiOn = true; hideToast(); },
                function (err) { showToast(name + ' konnte nicht geöffnet werden: ' + errText(err), 4000); },
                ['0', '0', '100%', '100%'], 'MAIN', 'FRONT');
            } catch (e) { showToast(name + ' konnte nicht geöffnet werden: ' + errText(e), 4000); }
          }, function (err) { showToast(name + ': Quelle nicht verfügbar (' + errText(err) + ')', 4000); });
        } catch (e) { showToast(name + ' konnte nicht geöffnet werden: ' + errText(e), 4000); }
      }, function (err) {
        showToast('HDMI-Quellen konnten nicht gelesen werden: ' + errText(err), 4000);
      });
    } catch (e) {
      showToast('HDMI-Fehler: ' + errText(e), 4000);
    }
  }

  function closeHdmi() {
    state.hdmiOn = false;
    try {
      tizen.tvwindow.hide(function () { }, function (err) { showToast('HDMI schließen: ' + errText(err), 2500); });
    } catch (e) { /* already closed */ }
  }

  // ------------------------------------------------------------------ keys
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (state.hdmiOn) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (k === 10009) closeHdmi();
      return;
    }
    if (state.welcome) {
      if (k === 13 || k === 10009 || k === 415) { e.preventDefault(); closeWelcome(); }
      return;
    }
    var n = ((state.design || DEFAULT_DESIGN).tiles || []).length;
    if (!n) {
      if (k === 10009) { e.preventDefault(); exitApp(); }
      return;
    }
    if (k === 37) { e.preventDefault(); setFocus(state.focused - 1); }
    else if (k === 39) { e.preventDefault(); setFocus(state.focused + 1); }
    else if (k === 38) { e.preventDefault(); moveVert(-1); }
    else if (k === 40) { e.preventDefault(); moveVert(1); }
    else if (k === 13) { e.preventDefault(); activate(); }
    else if (k === 10009) { e.preventDefault(); exitApp(); }
  }, true);

  function tileIndexFrom(target) {
    var el = target;
    while (el && el !== this && el.nodeType === 1) {
      if (el.getAttribute && el.getAttribute('data-i') != null) return parseInt(el.getAttribute('data-i'), 10);
      el = el.parentNode;
    }
    return -1;
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('tiles').addEventListener('click', function (e) {
      var i = tileIndexFrom.call(this, e.target);
      if (i < 0) return;
      setFocus(i, true);
      activate();
    });
    $('tiles').addEventListener('mouseover', function (e) {
      var i = tileIndexFrom.call(this, e.target);
      if (i >= 0) setFocus(i, true);
    });
    $('welcome').addEventListener('click', function () { closeWelcome(); });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (state.hdmiOn) closeHdmi();
    } else {
      updateClock();
      schedulePoll(200);
    }
  });

  // ------------------------------------------------------------------ ntfy + design sync
  function schedulePoll(delay) {
    clearTimeout(state.pollTimer);
    state.pollTimer = setTimeout(poll, delay);
  }

  function poll() {
    if (document.hidden || state.polling) return;
    state.polling = true;
    var x = new XMLHttpRequest();
    x.open('GET', NTY + 'rdtv-' + state.code + '/json?poll=1&since=' + encodeURIComponent(state.since || 'all') + '&_=' + (new Date().getTime()), true);
    x.timeout = 12000;
    x.onload = function () {
      state.polling = false;
      if (x.status === 200) {
        try { handleLines(x.responseText); } catch (e) { /* ignore one bad batch */ }
        schedulePoll(2000);
      } else {
        schedulePoll(5000);
      }
    };
    x.onerror = x.ontimeout = function () { state.polling = false; schedulePoll(5000); };
    try { x.send(); } catch (e) { state.polling = false; schedulePoll(5000); }
  }

  function handleLines(body) {
    var lines = String(body || '').split('\n');
    var latest = '', designUrl = '', cmd = '';
    var now = Math.floor(new Date().getTime() / 1000);
    for (var i = 0; i < lines.length; i++) {
      var line = trim(lines[i]);
      if (!line || line.charAt(0) !== '{') continue;
      var m;
      try { m = JSON.parse(line); } catch (e) { continue; }
      if (m.id) latest = m.id;
      if (m.event !== 'message') continue;
      var msg = String(m.message || '');
      if (msg.indexOf('RDESIGN ') === 0) {
        designUrl = trim(msg.substring(8));
      } else if (msg.indexOf('RDCMD ') === 0) {
        if (!m.time || now - m.time <= 120) cmd = trim(msg.substring(6));
      }
    }
    if (latest && latest !== state.since) { state.since = latest; LS.set('since', latest); }
    if (designUrl) applyDesign(designUrl);
    if (cmd) handleCmd(cmd);
  }

  function handleCmd(text) {
    var m = /^hdmi\s+([1-4])$/i.exec(text);
    if (!m) return;
    if (state.welcome) closeWelcome();
    openHdmi(parseInt(m[1], 10), 'HDMI ' + m[1]);
  }

  function fetchImage(base, ref, cb) {
    if (state.images[ref]) { cb(state.images[ref]); return; }
    var x = new XMLHttpRequest();
    x.open('GET', base + '/' + ref, true);
    x.responseType = 'blob';
    x.timeout = 12000;
    x.onload = function () {
      if (x.status !== 200 || !x.response) { cb(''); return; }
      try {
        var fr = new FileReader();
        fr.onload = function () { cb(typeof fr.result === 'string' ? fr.result : ''); };
        fr.onerror = function () { cb(''); };
        fr.readAsDataURL(x.response);
      } catch (e) { cb(''); }
    };
    x.onerror = x.ontimeout = function () { cb(''); };
    try { x.send(); } catch (e) { cb(''); }
  }

  function applyDesign(url) {
    if (state.applying) return;
    if (!/^https?:\/\/[^\s]+$/.test(url)) return;
    state.applying = true;
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.timeout = 10000;
    x.onload = function () {
      if (x.status !== 200) { state.applying = false; showToast('Design konnte nicht geladen werden (Handy-Akku? Gleiches WLAN?)', 4000); return; }
      var d = null;
      try { d = normalizeDesign(JSON.parse(x.responseText)); } catch (e) { d = null; }
      if (!d) { state.applying = false; showToast('Design war unvollständig und wurde nicht übernommen', 4000); return; }
      var base = url.replace(/\/design(\?.*)?$/, '');
      var refs = [];
      if (d.bg.indexOf('img/') === 0) refs.push(d.bg);
      for (var i = 0; i < d.tiles.length; i++) {
        var ic = d.tiles[i].icon;
        if (ic.indexOf('img/') === 0 && refs.indexOf(ic) < 0) refs.push(ic);
      }
      var images = {};
      var left = refs.length;
      var finished = false;
      function done() {
        left--;
        if (left > 0 || finished) return;
        finished = true;
        state.applying = false;
        state.design = d; state.images = images; state.paired = true;
        state.focused = 0; state.welcome = false;
        LS.set('design', JSON.stringify(d));
        LS.set('paired', '1');
        if (!LS.set('images', JSON.stringify(images))) {
          // Storage full: keep working in memory; next design will try again.
          showToast('Design aktualisiert (Bilder nur bis zum Neustart gespeichert)', 3500);
        } else {
          showToast('Design aktualisiert');
        }
        render();
      }
      if (!refs.length) { done(); return; }
      for (var j = 0; j < refs.length; j++) {
        fetchImage(base, refs[j], function (ref, dataUrl) {
          if (dataUrl) images[ref] = dataUrl;
          done();
        }.bind(null, refs[j]));
      }
    };
    x.onerror = x.ontimeout = function () {
      state.applying = false;
      showToast('Handy nicht erreichbar – RoomDeck Studio muss offen sein und im gleichen WLAN', 4000);
    };
    try { x.send(); } catch (e) { state.applying = false; }
  }

  // ------------------------------------------------------------------ start
  function init() {
    state.code = LS.get('code', '');
    if (!/^[a-z0-9]{6}$/.test(state.code)) { state.code = genCode(); LS.set('code', state.code); }
    var saved = null;
    try { saved = JSON.parse(LS.get('design', '')); } catch (e) { saved = null; }
    state.design = normalizeDesign(saved) || DEFAULT_DESIGN;
    try {
      var imgs = JSON.parse(LS.get('images', '{}'));
      state.images = (imgs && typeof imgs === 'object') ? imgs : {};
    } catch (e) { state.images = {}; }
    state.paired = LS.get('paired', '0') === '1';
    state.since = LS.get('since', '') || 'all';
    state.welcome = !state.paired;

    fit();
    render();
    updateClock();
    setInterval(updateClock, 1000);
    window.addEventListener('resize', fit);
    schedulePoll(500);
  }

  init();
})();
