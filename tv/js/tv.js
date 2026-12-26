/* RoomDeck TV 3.11.0 – Glass start screen for Samsung TVs (Tizen); the Roku TV has its own native channel in roomdeck/roku/.
 * Plain ES5 on purpose: old Tizen WebKit (2016+) lacks optional chaining, fetch and friends.
 * - shows a free clock (position, size, 24h/12h, seconds, colour) and free date (position, size, off/short/long/num)
 * - background presets or own photo with dimming, tiles in three sizes, centred or left, optional hidden TV code
 * - launches Tizen apps (tizen.application.launch) and HDMI inputs (tizen.tvwindow)
 * - receives designs and commands from RoomDeck Studio over ntfy + the phone's WLAN server
 * - 3.0.0: two free music widgets (RoomDeck Music player + time-synced lyrics), rect-based 2D remote focus,
 *   RoomDeck Music pairing over ntfy (RDMUSIC <base> <key>) and LAN polling (/tvnow, /tvnowcmd)
 * - 3.0.1: player widget "main" area (title/controls/progress) + free size; lyrics stay in sync even when the
 *   TV clock is off (extrapolation starts at the local receive time), poll loop self-heals
 * - 3.0.2: clock stretch (scaleX) and joined clock+date block, tile size "xl" (one per screen, slides
 *   with left/right), free tile position (tileX/tileY); fewer privileges, lowercase package id
 * - 3.1.0: music widgets only while RoomDeck Music has a track loaded (playing or paused); position
 *   follows the playback rate; OK on the lyrics widget enlarges it to a glass panel (Back shrinks);
 *   brand-new package id for clean installs on old Tizen 2.4 TVs
 * - 3.1.2: package id shortened to exactly 10 alphanumeric characters (roomdecktv, app id
 *   roomdecktv.home) - Tizen rejects other lengths with install failed[118]
 * - 3.2.1: clock reads tizen.time (the TV's own local time; new Date() can be off or stall after
 *   standby) and ticks from a self-restarting setTimeout chain with kicks on resume/focus/key
 *   and a watchdog; a style is only written when it changes
 * - 3.3.0: ArchiveTune shortcut tile (kind "at"): joins the "Musik zusammen hören" session that the
 *   ArchiveTune app hosts on the phone (WebSocket ws://host:port/together, ArchiveTune's own
 *   protocol) and shows the RoomDeck player + lyrics widgets for what ArchiveTune plays; lyrics
 *   come from LRCLIB. Back closes the ArchiveTune view
 * - 3.4.0: the Roku TV has its own native channel (roomdeck/roku/, BrightScript/SceneGraph) and does
 *   not use this file. Tiles kind "app" may carry an optional "app2" (Android id) and "rid" (Roku
 *   channel id, from the Roku's own installed-app snapshot): "app" = Tizen, "app2" = Android, "rid" =
 *   Roku. Old designs without app2/rid stay valid
 * - 3.7.0: Apple-TV focus zoom (design field tileFocus: "ring" default | "zoom": the focused tile
 *   grows and lifts with a soft shadow, the other tiles step back); saved looks always carry a
 *   signature computed from their normalized design
 * - 3.8.0: ambient screensaver (design fields ambient: "on"|"off" and ambientMin: 1|3|5|10):
 *   after an idle time the UI fades out and a huge clock sits over the slowly drifting background;
 *   any key or mouse movement wakes the normal screen (design field date may also be "weekday")
 * - 3.9.0: the ambient clock follows the clock face and looks (serif/mono/wide, neon glow, outline)
 * - 3.10.0: photo widget (design field photo: 1-8 photos from Studio, cover/contain, frame none/glass/white,
 *   corners, shadow, optional slideshow every 5/15/60 s) and info widget (design field info: TV volume and
 *   mute via tizen.tvaudiocontrol, temperature/weather/humidity/wind from open-meteo for the place chosen
 *   in Studio). Same keys and clamps as RoomDeck Studio 5.9.0
 * - 3.11.0: 20 new settings from Studio 5.10.0 – clock without leading zero (clockPad), stronger clock shadow
 *   (clockShadow "strong"), date "wdshort", background vignette and tone "vivid", tile gap s/m/l, align
 *   "right", tile shadow off, tile labels in capitals, photo frame "black", slideshow 30 s, photo focus
 *   top/bottom, shuffled slideshow, info rows "feels" (apparent temperature) and "time", unit °C/°F,
 *   info symbols off, info text scale 70-130 %, ambient date off, ambient background motion off.
 *   Info widget sizing now uses em units set from JS (no CSS variables) so old Tizen WebKit shows it right
 */
(function () {
  'use strict';

  var NTY = 'https://ntfy.sh/';
  var PRESETS = ['aurora', 'midnight', 'sunset', 'ocean', 'forest', 'ember', 'blossom', 'frost'];
  var INKS = ['white', 'warm', 'ice', 'mint', 'rose', 'gold'];
  var MUSIC_ACCENTS = ['mint', 'blue', 'pink', 'amber', 'violet', 'red', 'cyan', 'lime', 'orange', 'white'];
  // 3.2.0: extra look settings from RoomDeck Studio 5.1 (clock face, tile tint/shape/labels, background blur/tone).
  var CLOCK_FACES = ['sans', 'serif', 'mono', 'light', 'heavy', 'thin', 'black', 'slant', 'wide'];
  // 3.5.0: more clock looks: worn presets (saved looks) and the clock card (glass panel behind time + date)
  // 3.6.0: Apple-TV-inspired looks – tv (dark squircle tile with date), neon (glow), outline (stroke)
  var CLOCK_WEAR = ['none', 'glass', 'pill', 'card', 'tv', 'neon', 'outline'];
  var TILE_TINTS = ['glass', 'dark', 'light', 'accent', 'tv'];
  var TILE_SHAPES = ['soft', 'round', 'sharp'];
  var TILE_ICON_SHAPES = ['soft', 'circle', 'square'];
  var TILE_ICON_SIZES = ['s', 'm', 'l'];
  var TILE_FOCUS = ['ring', 'zoom'];
  var AMBIENT_MIN = [1, 3, 5, 10];
  var BG_TONES = ['normal', 'warm', 'cool', 'vivid', 'bw'];
  var TILE_GAPS = ['s', 'm', 'l'];
  var PHOTO_FITS = ['cover', 'contain'];
  var PHOTO_FRAMES = ['none', 'glass', 'white', 'black'];
  var PHOTO_POS = ['center', 'top', 'bottom'];
  var INFO_ITEMS = ['volume', 'temp', 'feels', 'weather', 'humidity', 'wind', 'time'];
  var INK_HEX = { white: '#ffffff', warm: '#ffe6c7', ice: '#bfe6ff', mint: '#b8ffe0', rose: '#ffc9de', gold: '#ffe39a' };
  var ACCENT = {
    mint: ['#9cffd6', '156,255,214'], blue: ['#8fb8ff', '143,184,255'], pink: ['#ff9ecb', '255,158,203'],
    amber: ['#ffd58a', '255,213,138'], violet: ['#c7adff', '199,173,255'], red: ['#ff9b8f', '255,155,143'],
    cyan: ['#7fe7f5', '127,231,245'], lime: ['#c8f57a', '200,245,122'], orange: ['#ffb37a', '255,179,122'],
    white: ['#ffffff', '255,255,255']
  };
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
  var MUSIC_BASE_RE = /^http:\/\/[0-9A-Za-z.\-]+:\d{2,5}$/;
  var MUSIC_KEY_RE = /^[A-Za-z0-9_\-]{8,80}$/;
  var AT_HOST_RE = /^[A-Za-z0-9.\-]{1,64}$/;
  var AT_SID_RE = /^[A-Za-z0-9_\-]{1,120}$/;
  var AT_KEY_RE = /^[\x21-\x7e]{1,200}$/;

  function defaultMusic() {
    return {
      player: {
        on: false, x: 96, y: 330, w: 680, h: 250,
        style: 'glass', ink: 'white', accent: 'mint', radius: 'soft',
        opacity: 100, cover: 'on', progress: 'on', controls: 'full', align: 'left', main: 'info'
      },
      lyrics: {
        on: false, x: 836, y: 330, w: 760, h: 430,
        style: 'glass', ink: 'white', accent: 'mint', radius: 'soft',
        opacity: 100, size: 44, align: 'left', look: 'soft', title: 'on'
      }
    };
  }

  var DEFAULT_DESIGN = {
    v: 2, bg: 'preset:aurora', dim: 'off',
    clock: 'on', clockX: 96, clockY: 62, clockScale: 1, clockStretch: 1, clockDate: 'separate',
    time: '24', seconds: 'off', ink: 'white', clockPad: 'on',
    date: 'short', dateX: 96, dateY: 240, dateScale: 1,
    tileSize: 'm', tileAlign: 'left', tileX: 0, tileY: 0, hideCode: false,
    clockFace: 'sans', clockShadow: 'on', clockLook: 'none', clockAccent: 'white',
    looks: [], lookActive: -1,
    tileTint: 'glass', tileAccent: 'mint', tileShape: 'soft', tileLabels: 'on', tileIconShape: 'soft', tileIconSize: 'm', tileFocus: 'ring',
    tileGap: 'm', tileShadow: 'on', tileCaps: 'off',
    ambient: 'off', ambientMin: 5, ambDate: 'on', ambMove: 'on',
    bgBlur: 0, bgTone: 'normal', vignette: 'off',
    music: defaultMusic(),
    photo: defaultPhoto(), info: defaultInfo(),
    tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' }
    ]
  };
  var IMG_RE = /^img\/[a-z0-9][a-z0-9-]{1,60}\.(jpg|jpeg|png)$/i;
  var APP_RE = /^[A-Za-z0-9_.]{3,100}$/;

  var state = {
    code: '', since: 'all', design: null, images: {}, paired: false, at: null, looks: [], lookActive: -1, saving: false, looksOn: false,
    focus: 'tile:0', welcome: false, hdmiOn: false, applying: false, ambientOn: false, lastAct: 0,
    mx: null, my: null, pollTimer: 0, polling: false, toastTimer: 0,
    musicBase: '', musicKey: '', music: null, musicFail: 0, musicPolling: false, musicTimer: 0,
    musicRx: 0, musicLastOk: 0, musicSkew: null, musicSkewAt: 0,
    psig: '', lsig: '', pcache: {}, pToggle: null, pIco: 24,
    lpLines: null, lyrIdx: -2, lyrAccentRgb: '156,255,214', lyrExpanded: false, clockAt: 0,
    photoIdx: -1, photoSig: '', infoSig: '', volume: null, weather: null, wKey: '', wAt: 0, wTry: 0, wBusy: false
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

  /* 3.3.0: ArchiveTune "Musik zusammen hören" (Listen Together) join link. ArchiveTune's TogetherLink
     writes archivetune://together?host=..&port=..&sid=..&key=..; ws/wss/http/https URLs and the
     compact form host|port|sid|key are accepted too. Returns null when the link is not usable. */
  function atDecode(s) {
    try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return String(s); }
  }
  function atQuery(q) {
    var out = {}, parts = String(q || '').split('&');
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i].indexOf('=');
      if (k <= 0) continue;
      out[atDecode(parts[i].substring(0, k))] = atDecode(parts[i].substring(k + 1));
    }
    return out;
  }
  function parseAtLink(raw) {
    var s = trim(String(raw == null ? '' : raw));
    if (!s || s.length > 600) return null;
    var host = '', port = 0, sid = '', key = '', scheme = 'ws', m, q, parts, hp, ci;
    m = /^archivetune:\/\/together\?([^#]*)$/i.exec(s);
    if (m) {
      q = atQuery(m[1]);
      host = trim(q.host || ''); port = parseInt(q.port, 10); sid = trim(q.sid || ''); key = trim(q.key || '');
    } else if ((m = /^(wss?|https?):\/\/([^\/\s?#]+)(?:\/[^\s?#]*)?(?:\?([^\s#]*))?/i.exec(s))) {
      scheme = /^(wss|https)$/i.test(m[1]) ? 'wss' : 'ws';
      hp = m[2]; ci = hp.lastIndexOf(':');
      if (ci > 0 && /^\d+$/.test(hp.substring(ci + 1))) { host = hp.substring(0, ci); port = parseInt(hp.substring(ci + 1), 10); }
      else { host = hp; port = scheme === 'wss' ? 443 : 80; }
      q = atQuery(m[3] || '');
      sid = trim(q.sid || ''); key = trim(q.key || '');
    } else {
      parts = s.replace(/\s+/g, '').split('|');
      if (parts.length === 4) { host = parts[0]; port = parseInt(parts[1], 10); sid = parts[2]; key = parts[3]; }
    }
    host = trim(String(host || ''));
    if (!AT_HOST_RE.test(host)) return null;
    if (!(port >= 1 && port <= 65535)) return null;
    if (!AT_SID_RE.test(String(sid || ''))) return null;
    if (!AT_KEY_RE.test(String(key || ''))) return null;
    return { host: host, port: port, sid: sid, key: key, ws: scheme + '://' + host + ':' + port + '/together' };
  }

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

  function fmtTime(sec) {
    sec = Math.floor(sec || 0);
    if (sec < 0) sec = 0;
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(s);
    return m + ':' + pad2(s);
  }

  function iconSvg(name, px) {
    var body = '';
    if (name === 'prev') body = '<path d="M19 5.2v13.6L8.5 12z" fill="currentColor" stroke="none"/><path d="M5.5 5v14"/>';
    else if (name === 'next') body = '<path d="M5 5.2v13.6L15.5 12z" fill="currentColor" stroke="none"/><path d="M18.5 5v14"/>';
    else if (name === 'play') body = '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>';
    else if (name === 'pause') body = '<path d="M8 5v14M16 5v14" stroke-width="3.2"/>';
    else if (name === 'stop') body = '<rect x="7" y="7" width="10" height="10" rx="1.6" fill="currentColor" stroke="none"/>';
    else if (name === 'note') body = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor" stroke="none"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor" stroke="none"/>';
    return '<svg width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
      + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  /* 3.2.1: On Tizen TVs new Date() can show another time than the TV (timezone) and can stall
     after standby/resume, and long-running JS timers can stop when the app was hidden.
     tizen.time is the TV's own local time (Tizen TV Time API, built in, no extra privilege). */
  function nowCal() {
    try {
      if (window.tizen && tizen.time && typeof tizen.time.getCurrentDateTime === 'function') {
        var tz = tizen.time.getCurrentDateTime();
        if (tz && typeof tz.getHours === 'function' && typeof tz.getMinutes === 'function') return tz;
      }
    } catch (e) { /* fall back to Date */ }
    return new Date();
  }

  function updateClock(force) {
    var d = state.design || DEFAULT_DESIGN;
    var now = nowCal();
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
      timeText = (d.clockPad === 'off' ? String(h) : pad2(h)) + ':' + pad2(now.getMinutes());
    }
    if (d.seconds === 'on') timeText += ':' + pad2(now.getSeconds());
    var tt = $('timeText'), at = $('ampm'), dEl = $('date');
    var changed = false;
    if (tt && tt.textContent !== timeText) { tt.textContent = timeText; changed = true; }
    if (at) {
      if (at.textContent !== ampm) at.textContent = ampm;
      var ad = ampm ? 'inline-block' : 'none';
      if (at.style.display !== ad) at.style.display = ad;
    }
    var dateText = '';
    if (d.date === 'long') dateText = days[now.getDay()] + ', ' + now.getDate() + '. ' + months[now.getMonth()];
    else if (d.date === 'short') dateText = daysShort[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'wdshort') dateText = days[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'num') dateText = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear();
    else if (d.date === 'weekday') dateText = days[now.getDay()];
    if (dEl && dEl.textContent !== dateText) { dEl.textContent = dateText; changed = true; }
    var cd = $('clockDate');
    if (cd) {
      var worn = (d.clockLook === 'card' || d.clockLook === 'pill' || d.clockLook === 'glass' || d.clockLook === 'tv');
      var cdt = (worn && d.date !== 'off') ? dateText : '';
      if (cd.textContent !== cdt) cd.textContent = cdt;
    }
    if (changed || force) layoutClockDate();
    if (d.info && d.info.on && d.info.items && d.info.items.time === 'on') {
      try { renderInfo(); } catch (e) { /* info widget has its own tick */ }
    }
    if (state.ambientOn) updateAmbient(false);
  }

  /* 3.0.2: clock stretch (scaleX) + joined clock/date block with fixed proportional spacing.
     3.2.1: only write a style when its value changes – rewriting the transform every second can
     keep old Tizen WebViews from repainting the text inside. */
  function dateText(d) {
    var dt = new Date();
    var wd = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][dt.getDay()];
    var mo = ['Januar', 'Februar', 'M\u00e4rz', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][dt.getMonth()];
    var mos = ['Jan.', 'Feb.', 'M\u00e4rz', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
    if (d.date === 'long') return wd + ', ' + dt.getDate() + '. ' + mo;
    if (d.date === 'wdshort') return wd + ', ' + dt.getDate() + '. ' + mos[dt.getMonth()];
    if (d.date === 'weekday') return wd;
    if (d.date === 'num') return pad2(dt.getDate()) + '.' + pad2(dt.getMonth() + 1) + '.' + dt.getFullYear();
    return pad2(dt.getDate()) + '.' + pad2(dt.getMonth() + 1) + '.';
  }

  function layoutClockDate() {
    var d = state.design || DEFAULT_DESIGN;
    var cw = $('clock'), dw = $('date');
    if (!cw || !dw) return;
    var st = (typeof d.clockStretch === 'number') ? d.clockStretch : 1;
    var cl = d.clockX + 'px', ctop = d.clockY + 'px';
    if (cw.style.left !== cl) cw.style.left = cl;
    if (cw.style.top !== ctop) cw.style.top = ctop;
    var ct = 'scale(' + d.clockScale + ') scaleX(' + st + ')';
    if (cw.style.transform !== ct) { cw.style.webkitTransform = ct; cw.style.transform = ct; }
    var dt, dx, dy;
    if (d.clockDate === 'joined' && d.clock !== 'off' && d.date !== 'off') {
      var dsc = Math.round(d.dateScale * d.clockScale * 1000) / 1000;
      dt = 'scale(' + dsc + ')';
      var cww = cw.offsetWidth, cwh = cw.offsetHeight, dww = dw.offsetWidth;
      dx = Math.round(d.clockX + (cww * d.clockScale * st - dww * dsc) / 2) + 'px';
      dy = Math.round(d.clockY + cwh * d.clockScale + 34 * d.clockScale) + 'px';
    } else {
      dt = 'scale(' + d.dateScale + ')';
      dx = d.dateX + 'px';
      dy = d.dateY + 'px';
    }
    if (dw.style.transform !== dt) { dw.style.webkitTransform = dt; dw.style.transform = dt; }
    if (dw.style.left !== dx) dw.style.left = dx;
    if (dw.style.top !== dy) dw.style.top = dy;
  }

  /* 3.2.1: one fresh setTimeout per tick instead of a long-lived setInterval. A timer that was
     dropped or stalled by the TV restarts on the next remote key, resume, focus, pageshow or
     watchdog tick. An error in one frame never stops the chain. */
  var clockTimer = null;
  function clockSoon(ms) {
    if (clockTimer) { clearTimeout(clockTimer); clockTimer = null; }
    clockTimer = setTimeout(clockLoop, ms);
  }
  function clockLoop() {
    clockTimer = null;
    try { updateClock(false); } catch (e) { /* keep ticking */ }
    state.clockAt = new Date().getTime();
    var ms = 1000 - (new Date().getTime() % 1000);
    if (!(ms >= 100)) ms = 1000;
    clockTimer = setTimeout(clockLoop, ms + 25);
  }
  function clockKick() {
    try { updateClock(true); } catch (e) { /* ignore one bad frame */ }
    state.clockAt = new Date().getTime();
    clockSoon(1000);
  }
  function clockWatch() {
    if (new Date().getTime() - (state.clockAt || 0) > 4000) clockKick();
  }

  /* 3.8.0: ambient screensaver – idle for ambientMin minutes, then a huge clock over the drifting background. */
  function ambientDelayMs() {
    var d = state.design || DEFAULT_DESIGN;
    var ov = (typeof window.__rdAmbientMs === 'number') ? window.__rdAmbientMs : 0;
    if (ov > 0) return ov;
    var m = (typeof d.ambientMin === 'number') ? d.ambientMin : 5;
    if (AMBIENT_MIN.indexOf(m) < 0) m = 5;
    return m * 60000;
  }
  function ambientAllowed() {
    var d = state.design || DEFAULT_DESIGN;
    return d.ambient === 'on' && !state.welcome && !state.hdmiOn && !state.looksOn && !state.lyrExpanded && !atOpen();
  }
  function setAmbient(on) {
    if (on === state.ambientOn) return;
    state.ambientOn = on;
    var st = $('stage');
    if (st) st.className = on ? 'ambient' : '';
    if (on) updateAmbient(true);
  }
  function ambientTick() {
    var now = new Date().getTime();
    if (state.ambientOn) return;
    if (!ambientAllowed()) { state.lastAct = now; return; }
    if (state.lastAct && now - state.lastAct >= ambientDelayMs()) setAmbient(true);
  }
  function ambientStyle() {
    var d = state.design || DEFAULT_DESIGN;
    var el = $('ambient');
    if (!el) return;
    var cls = '';
    if (d.clockFace === 'serif') cls += ' cf-serif';
    else if (d.clockFace === 'mono') cls += ' cf-mono';
    else if (d.clockFace === 'wide') cls += ' cf-wide';
    if (d.clockLook === 'neon' || d.clockLook === 'outline') cls += ' look-' + d.clockLook + ' ac-' + (ACCENT[d.clockAccent] ? d.clockAccent : 'white');
    if (d.ambMove === 'off') cls += ' amb-still';
    cls = cls.replace(/^ /, '');
    if (el.className !== cls) el.className = cls;
    var st = $('stage');
    if (st) {
      var sc = 'ambient' + (d.ambMove === 'off' ? ' amb-still' : '');
      if (st.className !== sc) st.className = sc;
    }
  }
  function updateAmbient(force) {
    if (!state.ambientOn) return;
    ambientStyle();
    var d = state.design || DEFAULT_DESIGN;
    var now = nowCal();
    var days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    var daysShort = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
    var months = ['Januar', 'Februar', 'M\u00e4rz', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    var monthsShort = ['Jan.', 'Feb.', 'M\u00e4rz', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
    var h = now.getHours(), ampm = '', t;
    if (d.time === '12') { ampm = h < 12 ? 'AM' : 'PM'; h = h % 12; if (h === 0) h = 12; t = h + ':' + pad2(now.getMinutes()); }
    else t = (d.clockPad === 'off' ? String(h) : pad2(h)) + ':' + pad2(now.getMinutes());
    var txt = t + (ampm ? ' ' + ampm : '');
    var at = $('ambTime');
    if (at && (force || at.textContent !== txt)) at.textContent = txt;
    var dtxt = '';
    if (d.ambDate === 'off') dtxt = '';
    else if (d.date === 'long') dtxt = days[now.getDay()] + ', ' + now.getDate() + '. ' + months[now.getMonth()];
    else if (d.date === 'wdshort') dtxt = days[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'weekday') dtxt = days[now.getDay()];
    else if (d.date === 'num') dtxt = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear();
    else if (d.date !== 'off') dtxt = daysShort[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    var ad = $('ambDate');
    if (ad && (force || ad.textContent !== dtxt)) ad.textContent = dtxt;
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
  function musicOnVal(v) {
    return v === true || v === 1 || v === 'on' || v === 'true';
  }
  function musicOnOff(v, dflt) {
    if (v === 'on' || v === true || v === 1 || v === 'true') return 'on';
    if (v === 'off' || v === false || v === 0 || v === 'false') return 'off';
    return dflt;
  }
  function enumVal(v, list, dflt) {
    var s = String(v == null ? '' : v);
    return list.indexOf(s) >= 0 ? s : dflt;
  }

  function normalizeMusic(raw) {
    var out = defaultMusic();
    if (!raw || typeof raw !== 'object') return out;
    var p = (raw.player && typeof raw.player === 'object') ? raw.player : {};
    var l = (raw.lyrics && typeof raw.lyrics === 'object') ? raw.lyrics : {};
    var o = out.player;
    o.on = musicOnVal(p.on);
    o.x = Math.round(clampNum(p.x, -300, 2200, 96));
    o.y = Math.round(clampNum(p.y, -200, 1300, 330));
    o.w = Math.round(clampNum(p.w, 300, 1920, 680));
    o.h = Math.round(clampNum(p.h, 120, 1080, 250));
    o.style = enumVal(p.style, ['glass', 'dark', 'none'], 'glass');
    o.ink = enumVal(p.ink, INKS, 'white');
    o.accent = enumVal(p.accent, MUSIC_ACCENTS, 'mint');
    o.radius = enumVal(p.radius, ['soft', 'round', 'sharp'], 'soft');
    o.opacity = Math.round(clampNum(p.opacity, 40, 100, 100));
    o.cover = musicOnOff(p.cover, 'on');
    o.progress = musicOnOff(p.progress, 'on');
    o.controls = enumVal(p.controls, ['full', 'min', 'off'], 'full');
    o.align = enumVal(p.align, ['left', 'center'], 'left');
    o.main = enumVal(p.main, ['info', 'controls', 'progress'], 'info');
    var q = out.lyrics;
    q.on = musicOnVal(l.on);
    q.x = Math.round(clampNum(l.x, -300, 2200, 836));
    q.y = Math.round(clampNum(l.y, -200, 1300, 330));
    q.w = Math.round(clampNum(l.w, 300, 1920, 760));
    q.h = Math.round(clampNum(l.h, 200, 1080, 430));
    q.style = enumVal(l.style, ['glass', 'dark', 'none'], 'glass');
    q.ink = enumVal(l.ink, INKS, 'white');
    q.accent = enumVal(l.accent, MUSIC_ACCENTS, 'mint');
    q.radius = enumVal(l.radius, ['soft', 'round', 'sharp'], 'soft');
    q.opacity = Math.round(clampNum(l.opacity, 40, 100, 100));
    q.size = Math.round(clampNum(l.size, 28, 72, 44));
    q.align = enumVal(l.align, ['left', 'center'], 'left');
    q.look = enumVal(l.look, ['soft', 'clear'], 'soft');
    q.title = musicOnOff(l.title, 'on');
    return out;
  }

  // 3.10.0: photo and info widgets (missing/old designs -> both off; values clamped like Studio 5.9.0)
  function defaultPhoto() {
    return { on: false, x: 740, y: 360, w: 440, h: 300, fit: 'cover', frame: 'none', radius: 'soft', shadow: 'on', opacity: 100, slide: 0, focus: 'center', shuffle: 'off', items: [] };
  }
  function normalizePhoto(raw) {
    var p = defaultPhoto();
    if (!raw || typeof raw !== 'object') return p;
    p.on = raw.on === true || raw.on === 'on' || raw.on === 1;
    p.x = Math.round(clampNum(raw.x, -300, 2200, 740));
    p.y = Math.round(clampNum(raw.y, -200, 1300, 360));
    p.w = Math.round(clampNum(raw.w, 160, 1920, 440));
    p.h = Math.round(clampNum(raw.h, 120, 1080, 300));
    if (PHOTO_FITS.indexOf(String(raw.fit || '')) >= 0) p.fit = String(raw.fit);
    if (PHOTO_FRAMES.indexOf(String(raw.frame || '')) >= 0) p.frame = String(raw.frame);
    if (raw.radius === 'round' || raw.radius === 'sharp') p.radius = raw.radius;
    if (raw.shadow === 'off') p.shadow = 'off';
    p.opacity = Math.round(clampNum(raw.opacity, 40, 100, 100));
    var sl = parseInt(raw.slide, 10);
    if (sl === 5 || sl === 15 || sl === 30 || sl === 60) p.slide = sl;
    if (PHOTO_POS.indexOf(String(raw.focus || '')) >= 0) p.focus = String(raw.focus);
    if (raw.shuffle === 'on') p.shuffle = 'on';
    if (raw.items && typeof raw.items.length === 'number') {
      for (var i = 0; i < raw.items.length && p.items.length < 8; i++) {
        var it = String(raw.items[i] || '');
        if (IMG_RE.test(it) && p.items.indexOf(it) < 0) p.items.push(it);
      }
    }
    return p;
  }
  function defaultInfo() {
    return { on: false, x: 760, y: 70, w: 420, h: 380, style: 'glass', ink: 'white', accent: 'mint', radius: 'soft', opacity: 100, labels: 'on',
      icons: 'on', unit: 'c', scale: 100,
      items: { volume: 'on', temp: 'on', feels: 'off', weather: 'on', humidity: 'off', wind: 'off', time: 'off' }, place: '', lat: 0, lon: 0 };
  }
  function normalizeInfo(raw) {
    var o = defaultInfo();
    if (!raw || typeof raw !== 'object') return o;
    o.on = raw.on === true || raw.on === 'on' || raw.on === 1;
    o.x = Math.round(clampNum(raw.x, -300, 2200, 760));
    o.y = Math.round(clampNum(raw.y, -200, 1300, 70));
    o.w = Math.round(clampNum(raw.w, 280, 1920, 420));
    o.h = Math.round(clampNum(raw.h, 120, 1080, 380));
    if (raw.style === 'dark' || raw.style === 'none') o.style = raw.style;
    if (INKS.indexOf(String(raw.ink || '')) >= 0) o.ink = String(raw.ink);
    if (MUSIC_ACCENTS.indexOf(String(raw.accent || '')) >= 0) o.accent = String(raw.accent);
    if (raw.radius === 'round' || raw.radius === 'sharp') o.radius = raw.radius;
    o.opacity = Math.round(clampNum(raw.opacity, 40, 100, 100));
    if (raw.labels === 'off') o.labels = 'off';
    if (raw.icons === 'off') o.icons = 'off';
    if (raw.unit === 'f') o.unit = 'f';
    o.scale = Math.round(clampNum(raw.scale, 70, 130, 100));
    var it = (raw.items && typeof raw.items === 'object') ? raw.items : null;
    if (it) for (var i = 0; i < INFO_ITEMS.length; i++) { var k = INFO_ITEMS[i]; o.items[k] = (it[k] === 'on' || it[k] === true || it[k] === 1) ? 'on' : 'off'; }
    o.place = trim(String(raw.place || '').replace(/[\u0000-\u001f]/g, ' ')).slice(0, 40);
    var la = Number(raw.lat), lo = Number(raw.lon);
    if (isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180 && !(la === 0 && lo === 0)) {
      o.lat = Math.round(la * 10000) / 10000; o.lon = Math.round(lo * 10000) / 10000;
    }
    return o;
  }

  function normalizeLooks(raw) {
    var out = [];
    if (!raw || typeof raw.length !== 'number') return out;
    for (var i = 0; i < raw.length && out.length < 16; i++) {
      var it = raw[i] || {};
      var name = trim(String(it.name || '').replace(/[\u000c-\u001f]/g, ' ')).slice(0, 26);
      if (!name) continue;
      var dd = normalizeDesign(it.design);
      if (dd) out.push({ name: name, design: dd, sig: lookSig(dd) });
    }
    return out;
  }

  function normalizeDesign(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!raw.tiles || typeof raw.tiles.length !== 'number') return null;
    var d = {
      v: 2, bg: 'preset:aurora', dim: 'off',
      clock: 'on', clockX: 96, clockY: 62, clockScale: 1, clockStretch: 1, clockDate: 'separate',
      time: '24', seconds: 'off', ink: 'white', clockPad: 'on',
      date: 'short', dateX: 96, dateY: 240, dateScale: 1,
      tileSize: 'm', tileAlign: 'left', tileX: 0, tileY: 0, hideCode: false,
      clockFace: 'sans', clockShadow: 'on',
      tileTint: 'glass', tileAccent: 'mint', tileShape: 'soft', tileLabels: 'on', tileIconShape: 'soft', tileIconSize: 'm',
      tileGap: 'm', tileShadow: 'on', tileCaps: 'off',
      ambient: 'off', ambientMin: 5, ambDate: 'on', ambMove: 'on',
      bgBlur: 0, bgTone: 'normal', vignette: 'off',
      music: normalizeMusic(raw.music),
      photo: normalizePhoto(raw.photo), info: normalizeInfo(raw.info),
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
    d.clockStretch = Math.round(clampNum(raw.clockStretch, 0.6, 2, 1) * 100) / 100;
    if (raw.clockDate === 'joined') d.clockDate = 'joined';
    if (raw.time === '12') d.time = '12';
    if (raw.seconds === 'on') d.seconds = 'on';
    if (raw.clockPad === 'off') d.clockPad = 'off';
    if (INKS.indexOf(String(raw.ink || '')) >= 0) d.ink = String(raw.ink);
    if (raw.date === 'off' || raw.date === 'long' || raw.date === 'num' || raw.date === 'weekday' || raw.date === 'wdshort') d.date = raw.date;
    d.dateX = Math.round(clampNum(raw.dateX, -300, 2200, d.clockX));
    d.dateY = Math.round(clampNum(raw.dateY, -200, 1300, d.clockY + Math.round(178 * d.clockScale)));
    d.dateScale = Math.round(clampNum(raw.dateScale, 0.4, 2.5, 1) * 100) / 100;
    if (raw.tileSize === 's' || raw.tileSize === 'l' || raw.tileSize === 'xl') d.tileSize = raw.tileSize;
    if (raw.tileAlign === 'center' || raw.tileAlign === 'right') d.tileAlign = raw.tileAlign;
    d.tileX = Math.round(clampNum(raw.tileX, -200, 300, 0));
    d.tileY = Math.round(clampNum(raw.tileY, -100, 400, 0));
    if (raw.hideCode === true || raw.hideCode === 'on' || raw.hideCode === 1) d.hideCode = true;
    if (CLOCK_FACES.indexOf(String(raw.clockFace || '')) >= 0) d.clockFace = String(raw.clockFace);
    if (raw.clockShadow === 'strong') d.clockShadow = 'strong';
    else if (raw.clockShadow === 'off') d.clockShadow = 'off';
    if (CLOCK_WEAR.indexOf(String(raw.clockLook || '')) >= 0) d.clockLook = String(raw.clockLook);
    if (MUSIC_ACCENTS.indexOf(String(raw.clockAccent || '')) >= 0) d.clockAccent = String(raw.clockAccent);
    if (TILE_TINTS.indexOf(String(raw.tileTint || '')) >= 0) d.tileTint = String(raw.tileTint);
    if (MUSIC_ACCENTS.indexOf(String(raw.tileAccent || '')) >= 0) d.tileAccent = String(raw.tileAccent);
    if (TILE_SHAPES.indexOf(String(raw.tileShape || '')) >= 0) d.tileShape = String(raw.tileShape);
    if (TILE_ICON_SHAPES.indexOf(String(raw.tileIconShape || '')) >= 0) d.tileIconShape = String(raw.tileIconShape);
    if (TILE_ICON_SIZES.indexOf(String(raw.tileIconSize || '')) >= 0) d.tileIconSize = String(raw.tileIconSize);
    if (raw.tileLabels === 'off') d.tileLabels = 'off';
    if (TILE_FOCUS.indexOf(String(raw.tileFocus || '')) >= 0) d.tileFocus = String(raw.tileFocus);
    if (TILE_GAPS.indexOf(String(raw.tileGap || '')) >= 0) d.tileGap = String(raw.tileGap);
    if (raw.tileShadow === 'off') d.tileShadow = 'off';
    if (raw.tileCaps === 'on') d.tileCaps = 'on';
    if (raw.ambient === 'on') d.ambient = 'on';
    var amin = parseInt(raw.ambientMin, 10);
    if (AMBIENT_MIN.indexOf(amin) >= 0) d.ambientMin = amin;
    if (raw.ambDate === 'off') d.ambDate = 'off';
    if (raw.ambMove === 'off') d.ambMove = 'off';
    if (raw.vignette === 'on') d.vignette = 'on';
    d.bgBlur = Math.round(clampNum(raw.bgBlur, 0, 24, 0));
    if (BG_TONES.indexOf(String(raw.bgTone || '')) >= 0) d.bgTone = String(raw.bgTone);
    var tiles = raw.tiles;
    for (var i = 0; i < tiles.length && d.tiles.length < 9; i++) {
      var t = tiles[i] || {};
      var label = trim(String(t.label || '').replace(/[\u0000-\u001f]/g, ' ')).slice(0, 26) || 'App';
      var kind = t.kind === 'hdmi' ? 'hdmi' : (t.kind === 'at' ? 'at' : 'app');
      var icon = String(t.icon || '');
      if (!(/^preset:[a-z0-9]{1,20}$/.test(icon) || IMG_RE.test(icon))) icon = '';
      var tile = { id: String(t.id || ('t' + i)).slice(0, 40), label: label, kind: kind, icon: icon };
      if (kind === 'hdmi') {
        var p = parseInt(t.hdmi, 10);
        tile.hdmi = (p >= 1 && p <= 4) ? p : 1;
      } else if (kind === 'at') {
        if (!parseAtLink(t.link)) continue;
        tile.link = trim(String(t.link)).slice(0, 600);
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
      case 'archivetune':
        return '<span class="ic ic-archivetune"><svg width="124" height="124" viewBox="0 0 48 48" aria-hidden="true">'
          + '<path fill="#ffffff" d="M18 31.5V13l15.4-2.8v17.3h-2.6V13.2L20.6 15.8v15.7z"/>'
          + '<circle cx="16" cy="31.8" r="4.2" fill="#ffffff"/><circle cx="31" cy="27.8" r="4.2" fill="#ffffff"/></svg></span>';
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
    if (t.kind === 'at') return presetIcon('archivetune', t.label);
    var k = KNOWN_ICONS[String(t.app || '')];
    return presetIcon(k || 'letter', t.label);
  }

  // ------------------------------------------------------------------ music state
  function musicPaired() {
    return MUSIC_BASE_RE.test(state.musicBase) && MUSIC_KEY_RE.test(state.musicKey);
  }

  function atOpen() { return !!(state.at && state.at.open); }

  /* 3.3.0: what ArchiveTune plays (from the "Musik zusammen hören" room state), in the same shape as the
     RoomDeck Music payload so the player and lyrics widgets work unchanged. */
  function atView() {
    var a = state.at;
    if (!a || !a.open) return null;
    if (!a.hasState || !a.title || !a.queue || !a.queue[a.index]) return { mode: 'idle', at: true, status: a.status || 'connecting' };
    return {
      mode: 'track', at: true, status: a.status || 'connected', canControl: !!a.canControl,
      item: { videoId: '', title: a.title, sub: a.sub || '', thumb: a.thumb || '' },
      playing: !!a.playing, lyricsState: a.lyricsState, lyrics: a.lyrics, dur: a.dur, pos: a.posMs / 1000, rx: a.rx
    };
  }

  function musicView() {
    if (atOpen()) return atView() || { mode: 'idle', at: true, status: 'connecting' };
    if (!musicPaired()) return { mode: 'unpaired' };
    if (state.musicFail >= 2) return { mode: 'offline' };
    var m = state.music;
    if (!m || !m.item) return { mode: 'idle', lyricsState: (m && m.lyricsState) || 'idle' };
    return {
      mode: 'track', item: m.item, playing: !!m.playing, lyricsState: m.lyricsState,
      lyrics: m.lyrics, dur: m.dur, pos: m.pos, ts: m.ts
    };
  }

  function musicPosSec(view) {
    if (view && view.at) {
      var a = state.at;
      if (!a || view.mode !== 'track') return 0;
      var nowAt = new Date().getTime();
      var ageAt = Math.max(0, nowAt - (a.rx || nowAt));
      var posAt = (a.posMs || 0) / 1000 + (a.playing ? ageAt / 1000 : 0);
      if (posAt < 0) posAt = 0;
      if (a.dur > 0 && posAt > a.dur) posAt = a.dur;
      return posAt;
    }
    var m = state.music;
    if (!m || view.mode !== 'track') return 0;
    /* The phone stamps the payload with its own clock. A TV clock that runs behind would make
       (now - ts) negative and freeze the position at 0:00 (lyrics stuck on the first line), a TV
       clock ahead would jump to the end. So measure the phone-minus-TV clock offset (best sample,
       refreshed every minute) and count the age of the payload from the local receive time. */
    var now = new Date().getTime();
    var rx = state.musicRx || now;
    var age = now - rx;
    if (state.musicSkew !== null && state.musicSkew !== undefined && m.ts) {
      var lag = state.musicSkew - (m.ts - rx);
      if (lag > 0) age += lag;
    }
    var rate = clampNum(m.rate, 0.5, 2, 1);
    var pos = m.pos + (m.playing ? (age / 1000) * rate : 0);
    if (pos < 0) pos = 0;
    if (m.dur > 0 && pos > m.dur) pos = m.dur;
    return pos;
  }

  function normalizeMusicState(o) {
    var now = new Date().getTime();
    var out = { playing: false, pos: 0, dur: 0, rate: 1, ts: now, item: null, lyricsState: 'idle', lyrics: null };
    if (!o || typeof o !== 'object') return out;
    out.playing = o.playing === true || o.playing === 1 || o.playing === 'true';
    out.pos = clampNum(o.pos, 0, 86400, 0);
    out.dur = clampNum(o.dur, 0, 86400, 0);
    out.rate = clampNum(o.rate, 0.5, 2, 1);
    out.ts = clampNum(o.ts, 0, 9007199254740991, 0) || now;
    if (o.item && typeof o.item === 'object') {
      var it = o.item;
      var title = trim(String(it.title == null ? '' : it.title).replace(/[\u0000-\u001f]/g, ' ')).slice(0, 140) || 'Unbekannter Titel';
      var sub = trim(String(it.sub == null ? '' : it.sub).replace(/[\u0000-\u001f]/g, ' ')).slice(0, 160);
      var thumb = String(it.thumb == null ? '' : it.thumb);
      if (!/^https?:\/\//.test(thumb) || thumb.length > 600) thumb = '';
      out.item = { videoId: String(it.videoId || '').slice(0, 64), title: title, sub: sub, thumb: thumb };
    }
    if (!out.item) { out.lyricsState = 'idle'; return out; }
    var ls = enumVal(o.lyricsState, ['idle', 'loading', 'ready', 'none'], 'none');
    if (ls === 'ready') {
      var lines = [];
      var raw = (o.lyrics && o.lyrics.lines && typeof o.lyrics.lines.length === 'number') ? o.lyrics.lines : [];
      for (var i = 0; i < raw.length && lines.length < 400; i++) {
        var l = raw[i] || {};
        var t = trim(String(l.t == null ? '' : l.t).replace(/[\u0000-\u001f]/g, ' ')).slice(0, 320);
        if (!t) continue;
        var s = Math.round(clampNum(l.s, 0, 86400000, 0));
        var e = Math.round(clampNum(l.e, 0, 86400000, s));
        lines.push({ t: t === '♪' ? '♪' : t, s: s, e: e });
      }
      lines.sort(function (a, b) { return a.s - b.s; });
      var merged = [];
      for (i = 0; i < lines.length; i++) {
        var prev = merged[merged.length - 1];
        if (lines[i].t === '♪' && prev && prev.t === '♪') {
          if (lines[i].e > prev.e) prev.e = lines[i].e;
          continue;
        }
        merged.push(lines[i]);
      }
      if (merged.length) {
        out.lyrics = {
          source: trim(String((o.lyrics && o.lyrics.source) || '')).slice(0, 80),
          lines: merged
        };
        out.lyricsState = 'ready';
      } else {
        out.lyricsState = 'none';
      }
    } else {
      out.lyricsState = ls === 'loading' ? 'loading' : 'none';
    }
    return out;
  }

  // ------------------------------------------------------------------ music widgets
  function applyPlayerRoot(m, show) {
    var root = $('wPlayer');
    if (!root) return;
    root.className = 'w-music w-player sh-' + m.style + ' rd-' + m.radius + ' ink-' + m.ink
      + (m.align === 'center' ? ' al-center' : '') + (show ? '' : ' off');
    root.style.left = m.x + 'px';
    root.style.top = m.y + 'px';
    root.style.width = m.w + 'px';
    root.style.height = m.h + 'px';
    root.style.opacity = String(m.opacity / 100);
    root.style.color = INK_HEX[m.ink] || '#ffffff';
    root.style.textShadow = '0 4px 22px rgba(0,0,0,.35)';
  }

  function applyLyricsRoot(m, show) {
    var root = $('wLyrics');
    if (!root) return;
    root.className = 'w-music w-lyrics look-' + m.look + ' sh-' + m.style + ' rd-' + m.radius + ' ink-' + m.ink
      + (m.align === 'center' ? ' al-center' : '') + (show ? '' : ' off')
      + (state.lyrExpanded && show ? ' expanded' : '')
      + (state.focus === 'lyr' && show ? ' focused' : '');
    root.style.left = m.x + 'px';
    root.style.top = m.y + 'px';
    root.style.width = m.w + 'px';
    root.style.height = m.h + 'px';
    root.style.opacity = String(m.opacity / 100);
    root.style.color = INK_HEX[m.ink] || '#ffffff';
    root.style.textShadow = '0 4px 22px rgba(0,0,0,.35)';
  }

  function playerTexts(view) {
    if (view.mode === 'unpaired') {
      return { title: 'RoomDeck Music', sub: 'In RoomDeck Music unter TV verbinden (Code ' + state.code.toUpperCase() + ')' };
    }
    if (view.mode === 'offline') return { title: 'Handy nicht erreichbar', sub: 'RoomDeck Music öffnen (gleiches WLAN).' };
    if (view.mode === 'idle') return { title: 'Nichts läuft', sub: 'Starte Musik in RoomDeck Music auf dem Handy.' };
    return { title: view.item.title, sub: view.item.sub || '' };
  }

  function buildPlayer(m, view) {
    var root = $('wPlayer');
    if (!root) return;
    var s = m.h / 250;
    var pad = Math.round(26 * s), gap = Math.round(24 * s);
    var cov = Math.round(m.h - 52 * s), rcov = Math.round(22 * s);
    var titleSize = Math.max(15, Math.round(30 * s)), subSize = Math.max(11, Math.round(21 * s));
    var barH = Math.max(3, Math.round(6 * s)), tSize = Math.max(10, Math.round(17 * s));
    var acc = ACCENT[m.accent] || ACCENT.mint;
    var ink = INK_HEX[m.ink] || '#ffffff';
    var tx = playerTexts(view);
    var playing = view.mode === 'track' && !!view.playing;
    var acts;
    if (view.at) acts = (m.controls === 'off' || !view.canControl) ? [] : (m.controls === 'min' ? ['next'] : ['prev', 'toggle', 'next']);
    else acts = m.controls === 'full' ? ['prev', 'toggle', 'next', 'stop'] : (m.controls === 'min' ? ['next', 'stop'] : []);
    var labels = { prev: 'Zurück', toggle: 'Abspielen oder Pause', next: 'Weiter', stop: 'Stopp' };
    var icons = { prev: 'prev', toggle: playing ? 'pause' : 'play', next: 'next', stop: 'stop' };
    var center = m.align === 'center';
    var main = (m.main === 'controls' || m.main === 'progress') ? m.main : 'info';
    if (main === 'controls' && !acts.length) main = 'info';
    if (main === 'progress' && m.progress === 'off') main = 'info';
    var html = '';
    var toggleIco = Math.round(24 * s);

    function coverHtml(sz, rad, mr) {
      var inner;
      if (view.mode === 'track' && view.item.thumb) {
        inner = '<img src="' + escHtml(view.item.thumb) + '" alt="" style="width:100%;height:100%;display:block;object-fit:cover;">';
      } else {
        inner = '<div style="width:100%;height:100%;display:table;text-align:center;color:rgba(255,255,255,.88);">'
          + '<div style="display:table-cell;vertical-align:middle;">' + iconSvg('note', Math.round(sz * 0.44)) + '</div></div>';
      }
      return '<div class="mp-cover" style="width:' + sz + 'px;height:' + sz + 'px;border-radius:' + rad + 'px;margin-right:' + mr
        + 'px;background:linear-gradient(150deg, rgba(' + acc[1] + ',.42), rgba(' + acc[1] + ',.12));">' + inner + '</div>';
    }
    function ctrlsHtml(b, ic, bg, mt, flex, left) {
      var h = '<div class="mp-ctrls" style="margin-top:' + mt + 'px;'
        + (flex ? '-webkit-flex:1;flex:1;-webkit-align-items:center;align-items:center;display:-webkit-box;display:-webkit-flex;display:flex;' : '')
        + (left ? '-webkit-justify-content:flex-start;justify-content:flex-start;' : '-webkit-justify-content:center;justify-content:center;') + '">';
      for (var k = 0; k < acts.length; k++) {
        var act = acts[k];
        h += '<button type="button" class="wbtn" data-mact="' + act + '" data-fid="mact:' + act + '" aria-label="' + labels[act] + '"'
          + ' style="width:' + b + 'px;height:' + b + 'px;line-height:' + Math.max(0, b - 4) + 'px;color:' + (act === 'toggle' ? acc[0] : ink) + ';'
          + (k < acts.length - 1 ? 'margin-right:' + bg + 'px;' : '') + '">' + iconSvg(icons[act], ic) + '</button>';
      }
      return h + '</div>';
    }
    function progHtml(mt, bh, ts, tm) {
      return '<div class="mp-prog" style="margin-top:' + mt + 'px;">'
        + '<div class="mp-bar" style="height:' + bh + 'px;border-radius:' + bh + 'px;background:rgba(255,255,255,.18);">'
        + '<i style="border-radius:' + bh + 'px;background:' + acc[0] + ';"></i></div>'
        + '<div class="mp-times" style="font-size:' + ts + 'px;line-height:1.1;margin-top:' + tm + 'px;">'
        + '<span class="mp-cur">--:--</span><span class="mp-dur">--:--</span></div>'
        + '</div>';
    }

    if (main === 'info') {
      var btn = Math.round(52 * s), btnGap = Math.round(12 * s);
      html = '<div class="mp-in" style="padding:' + pad + 'px;">';
      if (m.cover === 'on') html += coverHtml(cov, rcov, gap);
      html += '<div class="mp-info" style="' + (center ? 'text-align:center;' : '') + '">';
      html += '<div class="mp-title" style="font-size:' + titleSize + 'px;line-height:1.2;">' + escHtml(tx.title) + '</div>';
      html += '<div class="mp-sub" style="font-size:' + subSize + 'px;line-height:1.25;margin-top:' + Math.round(3 * s) + 'px;">'
        + escHtml(tx.sub || '\u00a0') + '</div>';
      if (m.progress === 'on') html += progHtml(Math.round(14 * s), barH, tSize, Math.round(7 * s));
      if (acts.length) html += ctrlsHtml(btn, toggleIco, btnGap, Math.round(14 * s), false, !center);
      html += '</div></div>';
    } else {
      /* Compact header (small cover + title) and one dominant area: big controls or big progress. */
      var hpad = Math.min(56, Math.round(24 * s));
      var innerW = m.w - 2 * hpad;
      var hd = m.cover === 'on' ? Math.round(Math.min(m.h * (main === 'controls' ? 0.3 : 0.2), innerW * (main === 'controls' ? 0.26 : 0.18))) : 0;
      var hgap = hd ? Math.round(Math.max(8, Math.min(20 * s, hd * 0.26))) : 0;
      var headTitle = Math.max(12, Math.round(Math.min(m.h * (main === 'controls' ? 0.095 : 0.075), innerW * 0.055)));
      var headSub = Math.max(10, Math.round(headTitle * 0.68));
      var head = '<div class="mp-head" style="display:-webkit-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;'
        + (center ? '-webkit-justify-content:center;justify-content:center;text-align:center;' : '') + '">';
      if (hd) head += coverHtml(hd, Math.round(Math.min(22 * s, hd * 0.22)), hgap);
      head += '<div class="mp-info" style="' + (center ? 'text-align:center;' : '') + '">'
        + '<div class="mp-title" style="font-size:' + headTitle + 'px;line-height:1.18;">' + escHtml(tx.title) + '</div>'
        + '<div class="mp-sub" style="font-size:' + headSub + 'px;line-height:1.22;margin-top:2px;">' + escHtml(tx.sub || '\u00a0') + '</div>'
        + '</div></div>';
      if (main === 'controls') {
        var pgrH = m.progress === 'on' ? (barH + tSize + Math.round(6 * s) + Math.round(6 * s)) : 0;
        var headH = Math.max(hd, headTitle + headSub + 6);
        var ctrlSpace = m.h - 2 * hpad - headH - pgrH - Math.round(8 * s);
        var gapMin = Math.max(8, Math.round(8 * s));
        var btnFit = Math.floor(((innerW - (acts.length - 1) * gapMin) / acts.length) * 0.9);
        var b2 = Math.max(22, Math.round(Math.min(m.h * 0.46, ctrlSpace * 0.94, btnFit)));
        var g2 = Math.round(Math.max(8, Math.min(b2 * 0.16, innerW * 0.03)));
        var btnFit2 = Math.floor(((innerW - (acts.length - 1) * g2) / acts.length) * 0.92);
        if (btnFit2 < b2) b2 = Math.max(22, btnFit2);
        toggleIco = Math.round(b2 * 0.5);
        html = '<div class="mp-in mp-main-controls" style="padding:' + hpad + 'px;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;'
          + '-webkit-align-items:' + (center ? 'center' : 'stretch') + ';align-items:' + (center ? 'center' : 'stretch') + ';-webkit-justify-content:space-between;justify-content:space-between;">'
          + head
          + ctrlsHtml(b2, toggleIco, g2, Math.round(6 * s), true, !center)
          + (m.progress === 'on' ? progHtml(Math.round(6 * s), barH, tSize, Math.round(6 * s)) : '')
          + '</div>';
      } else {
        var big = Math.max(24, Math.round(Math.min(m.h * 0.27, innerW * 0.17)));
        var durSz = Math.max(14, Math.round(big * 0.42));
        var b3 = Math.max(22, Math.round(Math.min(m.h * 0.18, 70 * s)));
        var gap3 = Math.max(8, Math.round(8 * s));
        var fitH = Math.floor(((innerW - Math.max(0, acts.length - 1) * gap3) / Math.max(1, acts.length)) * 0.8);
        if (acts.length && fitH < b3) b3 = Math.max(22, fitH);
        var g3 = Math.round(Math.max(8, b3 * 0.24));
        toggleIco = Math.round(b3 * 0.5);
        var bh3 = Math.max(barH, Math.round(m.h * 0.04));
        html = '<div class="mp-in mp-main-progress" style="padding:' + hpad + 'px;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;-webkit-align-items:stretch;align-items:stretch;">'
          + head
          + '<div class="mp-bigtimes" style="display:-webkit-box;display:-webkit-flex;display:flex;-webkit-align-items:baseline;align-items:baseline;-webkit-justify-content:'
          + (center ? 'center' : 'space-between') + ';justify-content:' + (center ? 'center' : 'space-between') + ';margin-top:' + Math.round(10 * s) + 'px;">'
          + '<span class="mp-cur" style="font-size:' + big + 'px;font-weight:800;line-height:1;letter-spacing:-1px;">--:--</span>'
          + '<span class="mp-dur" style="font-size:' + durSz + 'px;opacity:.62;line-height:1;' + (center ? 'margin-left:' + Math.round(12 * s) + 'px;' : '') + '">--:--</span>'
          + '</div>'
          + '<div class="mp-prog" style="margin-top:' + Math.round(10 * s) + 'px;">'
          + '<div class="mp-bar" style="height:' + bh3 + 'px;border-radius:' + bh3 + 'px;background:rgba(255,255,255,.18);">'
          + '<i style="border-radius:' + bh3 + 'px;background:' + acc[0] + ';"></i></div></div>'
          + (acts.length ? ctrlsHtml(b3, toggleIco, g3, Math.round(10 * s), true, !center) : '')
          + '</div>';
      }
    }
    root.innerHTML = html;
    state.pcache = {};
    state.pToggle = playing;
    state.pIco = toggleIco;
    updatePlayerLive(view);
  }

  function updatePlayerLive(view) {
    var root = $('wPlayer');
    if (!root) return;
    var playing = view.mode === 'track' && !!view.playing;
    if (view.mode === 'track') {
      var pos = musicPosSec(view);
      var dur = view.at ? ((state.at && state.at.dur) || 0) : (state.music ? state.music.dur : 0);
      var pctS = (dur > 0 ? Math.max(0, Math.min(100, pos / dur * 100)) : 0).toFixed(1) + '%';
      var curS = fmtTime(pos), durS = dur > 0 ? fmtTime(dur) : '--:--';
      if (!state.pcache) state.pcache = {};
      if (state.pcache.pct !== pctS) {
        var bar = root.querySelector('.mp-bar i');
        if (bar) bar.style.width = pctS;
        state.pcache.pct = pctS;
      }
      if (state.pcache.cur !== curS) {
        var c = root.querySelector('.mp-cur');
        if (c) c.textContent = curS;
        state.pcache.cur = curS;
      }
      if (state.pcache.dur !== durS) {
        var d = root.querySelector('.mp-dur');
        if (d) d.textContent = durS;
        state.pcache.dur = durS;
      }
    }
    if (state.pToggle !== playing) {
      var tb = root.querySelector('.wbtn[data-mact="toggle"]');
      if (tb) tb.innerHTML = iconSvg(playing ? 'pause' : 'play', state.pIco || 24);
      state.pToggle = playing;
    }
  }

  function buildLyrics(m, view) {
    var root = $('wLyrics');
    if (!root) return;
    var acc = ACCENT[m.accent] || ACCENT.mint;
    state.lyrAccentRgb = acc[1];
    var title = '', sub = '';
    var lines = null, placeholder = '';
    if (view.mode === 'unpaired') placeholder = 'Mit RoomDeck Music verbinden – Code ' + state.code.toUpperCase();
    else if (view.mode === 'offline') placeholder = 'Handy nicht erreichbar';
    else if (view.mode === 'idle') placeholder = 'Kein Titel läuft';
    else if (view.mode === 'track') {
      title = view.item.title;
      sub = view.item.sub || '';
      if (view.lyricsState === 'loading' || (view.at && view.lyricsState === 'idle')) placeholder = 'Songtext wird geladen …';
      else if (view.lyricsState === 'ready' && view.lyrics && view.lyrics.lines && view.lyrics.lines.length) lines = view.lyrics.lines;
      else placeholder = 'Kein synchroner Songtext für diesen Titel.';
    }
    var headSize = Math.max(19, Math.round(m.size * 0.46));
    var html = '<div class="lp-in" style="padding:18px 38px;">';
    if (m.title === 'on' && view.mode === 'track' && title) {
      html += '<div class="lp-head" style="font-size:' + headSize + 'px;line-height:1.35;">'
        + '<span class="lp-dot" style="background:' + acc[0] + ';"></span>'
        + '<span class="lp-title">' + escHtml(title) + '</span>'
        + (sub ? '<span class="lp-sub">' + escHtml(sub) + '</span>' : '')
        + '</div>';
    }
    /* room for the scale(1.08) active line so the last word is never clipped at the view edge */
    var linePad = m.align === 'center' ? '8px 4.5%' : '8px 8% 8px 0';
    html += '<div class="lp-view"><div class="lp-track">';
    if (lines) {
      for (var i = 0; i < lines.length; i++) {
        var instr = lines[i].t === '♪';
        html += '<div class="lp-line' + (instr ? ' instr' : '') + '" data-i="' + i + '" style="font-size:' + m.size + 'px;padding:' + linePad + ';">'
          + (instr ? '<span class="lp-dots"><i></i><i></i><i></i></span>' : escHtml(lines[i].t)) + '</div>';
      }
    } else {
      html += '<div class="lp-line ph" data-i="0" style="font-size:' + Math.max(22, Math.round(m.size * 0.62)) + 'px;padding:' + linePad + ';">'
        + escHtml(placeholder) + '</div>';
    }
    html += '</div></div></div>';
    if (lines) {
      var expIco = state.lyrExpanded
        ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
      html += '<div class="lp-exp"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">' + expIco + '</svg><span>'
        + (state.lyrExpanded ? 'Verkleinern' : 'Vergrößern') + '</span></div>';
    }
    root.innerHTML = html;
    state.lpLines = lines || null;
    state.lyrIdx = -2;
    var v = root.querySelector('.lp-view');
    var track = root.querySelector('.lp-track');
    var vh = (v && v.clientHeight) || Math.max(40, m.h - 80);
    var padV = Math.round(vh * 0.42);
    if (track) {
      track.style.paddingTop = padV + 'px';
      track.style.paddingBottom = padV + 'px';
    }
    if (lines) {
      applyActiveLine(view, true);
    } else {
      state.lyrIdx = -1;
      centerLyrics(-1, true);
    }
  }

  function centerLyrics(idx, instant) {
    var root = $('wLyrics');
    if (!root) return;
    var viewEl = root.querySelector('.lp-view');
    var track = root.querySelector('.lp-track');
    if (!viewEl || !track) return;
    var line = track.children[idx >= 0 ? idx : 0];
    if (!line) return;
    var vh = viewEl.clientHeight;
    if (!vh) return;
    var ty = Math.round(vh / 2 - (line.offsetTop + line.offsetHeight / 2));
    var tf = 'translateY(' + ty + 'px)';
    if (instant) {
      track.style.webkitTransition = 'none';
      track.style.transition = 'none';
      track.style.webkitTransform = tf;
      track.style.transform = tf;
      var flush = track.offsetHeight; /* force layout so the jump is not animated */
      if (flush < 0) return;
      track.style.webkitTransition = '';
      track.style.transition = '';
    } else {
      track.style.webkitTransform = tf;
      track.style.transform = tf;
    }
  }

  function applyActiveLine(view, instant) {
    var root = $('wLyrics');
    if (!root) return;
    var track = root.querySelector('.lp-track');
    var lines = state.lpLines;
    if (!track || !lines || !lines.length) return;
    var posMs = (view.mode === 'track' ? musicPosSec(view) : 0) * 1000;
    var idx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].s <= posMs) idx = i; else break;
    }
    if (idx === state.lyrIdx && !instant) return;
    var nodes = track.children;
    var glow = '0 6px 28px rgba(0,0,0,.45), 0 0 30px rgba(' + state.lyrAccentRgb + ',.4)';
    for (var j = 0; j < nodes.length; j++) {
      if (nodes[j].nodeType !== 1) continue;
      var cls = 'lp-line' + (lines[j].t === '♪' ? ' instr' : '') + (j === idx ? ' on' : (j < idx ? ' was' : ''));
      if (nodes[j].className !== cls) nodes[j].className = cls;
      var ts = (j === idx) ? glow : '';
      if (nodes[j].style.textShadow !== ts) nodes[j].style.textShadow = ts;
    }
    state.lyrIdx = idx;
    centerLyrics(idx, instant);
  }

  // ------------------------------------------------------------------ photo & info widgets (3.10.0)
  function photoRefs(p) {
    var out = [], items = (p && p.items) || [];
    for (var i = 0; i < items.length; i++) if (state.images[items[i]]) out.push(items[i]);
    return out;
  }
  function photoIndex(p, n) {
    if (n <= 1) return 0;
    if (!(p.slide > 0)) return (state.photoIdx >= 0 && state.photoIdx < n) ? state.photoIdx : 0;
    var slot = Math.floor(new Date().getTime() / (p.slide * 1000));
    if (p.shuffle === 'on') return (((slot * 2654435761) + 40503) >>> 0) % n;
    return slot % n;
  }
  function renderPhoto() {
    var root = $('wPhoto');
    if (!root) return;
    var d = state.design || DEFAULT_DESIGN;
    var p = d.photo || defaultPhoto();
    var refs = photoRefs(p);
    var show = !!p.on && refs.length > 0;
    root.className = 'w-photo fr-' + p.frame + ' rd-' + p.radius + ' fit-' + p.fit + ' sh-' + p.shadow + ' pf-' + p.focus + (show ? '' : ' off');
    root.style.left = p.x + 'px';
    root.style.top = p.y + 'px';
    root.style.width = p.w + 'px';
    root.style.height = p.h + 'px';
    root.style.opacity = String(p.opacity / 100);
    if (!show) { root.innerHTML = ''; state.photoSig = ''; state.photoIdx = -1; return; }
    var idx = photoIndex(p, refs.length);
    var ref = refs[idx];
    var sig = JSON.stringify([ref, p.frame, p.fit, p.radius, p.shadow, p.focus, p.w, p.h, refs.length]);
    if (sig === state.photoSig) return;
    state.photoSig = sig;
    state.photoIdx = idx;
    var box = document.createElement('div');
    box.className = 'ph-in';
    var img = document.createElement('img');
    img.alt = '';
    img.src = state.images[ref];
    box.appendChild(img);
    root.innerHTML = '';
    root.appendChild(box);
  }
  function photoTick() {
    var d = state.design;
    if (!d || !d.photo || !d.photo.on || state.ambientOn) return;
    var p = d.photo;
    var refs = photoRefs(p);
    if (refs.length <= 1 || !(p.slide > 0)) return;
    var idx = photoIndex(p, refs.length);
    if (idx !== state.photoIdx) { state.photoIdx = idx; renderPhoto(); }
  }

  function infoHasWeather(items) {
    items = items || {};
    return items.temp === 'on' || items.feels === 'on' || items.weather === 'on' || items.humidity === 'on' || items.wind === 'on';
  }
  function weatherText(code) {
    code = Number(code);
    if (code === 0) return 'Klar';
    if (code === 1) return 'Meist klar';
    if (code === 2) return 'Teils bewölkt';
    if (code === 3) return 'Bewölkt';
    if (code === 45 || code === 48) return 'Nebel';
    if (code >= 51 && code <= 57) return 'Niesel';
    if (code >= 61 && code <= 67) return 'Regen';
    if (code >= 71 && code <= 77) return 'Schnee';
    if (code >= 80 && code <= 82) return 'Schauer';
    if (code === 85 || code === 86) return 'Schneeschauer';
    if (code >= 95) return 'Gewitter';
    return '—';
  }
  function infoLabel(key) {
    if (key === 'volume') return 'Lautstärke';
    if (key === 'temp') return 'Temperatur';
    if (key === 'feels') return 'Gefühlt';
    if (key === 'weather') return 'Wetter';
    if (key === 'humidity') return 'Luftfeuchte';
    if (key === 'wind') return 'Wind';
    if (key === 'time') return 'Uhrzeit';
    return '';
  }
  function infoIcon(key) {
    var open = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    if (key === 'volume') return open + '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
    if (key === 'temp') return open + '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v8"/></svg>';
    if (key === 'feels') return open + '<path d="M12 3v1.5M4.8 5.8l1.1 1.1M19.2 5.8l-1.1 1.1"/><path d="M14 14.8V7a2 2 0 0 0-4 0v7.8a4 4 0 1 0 4 0z"/><path d="M12 10.5v6.5"/></svg>';
    if (key === 'time') return open + '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>';
    if (key === 'weather') return open + '<circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.5M2.5 8H4M4.2 4.2l1.1 1.1M11.8 4.2l-1.1 1.1"/><path d="M9 19h9a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 9 11.5 4 4 0 0 0 9 19z"/></svg>';
    if (key === 'humidity') return open + '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/></svg>';
    if (key === 'wind') return open + '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12h16a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/></svg>';
    return '';
  }
  function readVolume() {
    var v = state.volume || { ok: false, vol: 0, mute: false };
    try {
      if (window.tizen && tizen.tvaudiocontrol) {
        if (typeof tizen.tvaudiocontrol.getVolume === 'function') { v.vol = Number(tizen.tvaudiocontrol.getVolume()) || 0; v.ok = true; }
        if (typeof tizen.tvaudiocontrol.isMute === 'function') v.mute = !!tizen.tvaudiocontrol.isMute();
      } else v.ok = false;
    } catch (e) { v.ok = false; }
    state.volume = v;
    return v;
  }
  function initVolume() {
    state.volume = { ok: false, vol: 0, mute: false };
    readVolume();
    try {
      if (window.tizen && tizen.tvaudiocontrol && typeof tizen.tvaudiocontrol.setVolumeChangeListener === 'function') {
        tizen.tvaudiocontrol.setVolumeChangeListener(function (vol) {
          state.volume = { ok: true, vol: Number(vol) || 0, mute: state.volume ? !!state.volume.mute : false };
          readVolume();
          renderInfo();
        });
      }
    } catch (e) { /* no TV audio API on this device */ }
  }
  function fetchWeather(force) {
    var d = state.design;
    if (!d || !d.info || !d.info.on || !infoHasWeather(d.info.items)) return;
    var lat = d.info.lat, lon = d.info.lon;
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || (lat === 0 && lon === 0)) return;
    var key = lat + ',' + lon;
    var now = new Date().getTime();
    if (!force && state.wKey === key) {
      if (state.weather && now - state.wAt < 15 * 60 * 1000) return;
      if (now - state.wTry < 60000) return;
    }
    if (state.wBusy) return;
    state.wBusy = true;
    state.wKey = key;
    state.wTry = now;
    var x = new XMLHttpRequest();
    x.open('GET', 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lon)
      + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto', true);
    x.timeout = 12000;
    x.onload = function () {
      state.wBusy = false;
      if (x.status !== 200) return;
      var o = null;
      try { o = JSON.parse(x.responseText); } catch (e) { o = null; }
      var c = o && o.current;
      if (!c || !isFinite(Number(c.temperature_2m))) return;
      state.weather = {
        temp: Number(c.temperature_2m), feels: Number(c.apparent_temperature), hum: Number(c.relative_humidity_2m),
        code: Number(c.weather_code), wind: Number(c.wind_speed_10m), at: new Date().getTime()
      };
      state.wAt = new Date().getTime();
      state.wKey = key;
      renderInfo();
    };
    x.onerror = x.ontimeout = function () { state.wBusy = false; };
    try { x.send(); } catch (e) { state.wBusy = false; }
  }
  /* 3.11.0: em-based sizing (base font size set from JS) instead of CSS variables – old Tizen WebKit (Chromium 47) does not know var() */
  function infoTimeText(d) {
    var now = nowCal();
    var h = now.getHours(), ap = '', ts;
    if (d.time === '12') {
      ap = h < 12 ? ' AM' : ' PM';
      h = h % 12;
      if (h === 0) h = 12;
      ts = h + ':' + pad2(now.getMinutes());
    } else {
      ts = (d.clockPad === 'off' ? String(h) : pad2(h)) + ':' + pad2(now.getMinutes());
    }
    if (d.seconds === 'on') ts += ':' + pad2(now.getSeconds());
    return ts + ap;
  }
  function formatTemp(c, unit) {
    if (!isFinite(Number(c))) return '—';
    if (unit === 'f') return Math.round(Number(c) * 9 / 5 + 32) + ' °F';
    return Math.round(Number(c)) + ' °C';
  }
  function renderInfo() {
    var root = $('wInfo');
    if (!root) return;
    var d = state.design || DEFAULT_DESIGN;
    var f = d.info || defaultInfo();
    var it = f.items || {};
    var keys = [];
    for (var i = 0; i < INFO_ITEMS.length; i++) if (it[INFO_ITEMS[i]] === 'on') keys.push(INFO_ITEMS[i]);
    var show = !!f.on && keys.length > 0;
    root.className = 'w-info sh-' + f.style + ' rd-' + f.radius + ' ink-' + f.ink + (f.labels === 'off' ? ' nolabels' : '') + (f.icons === 'off' ? ' noicons' : '') + (show ? '' : ' off');
    root.style.left = f.x + 'px';
    root.style.top = f.y + 'px';
    root.style.width = f.w + 'px';
    root.style.height = f.h + 'px';
    root.style.opacity = String(f.opacity / 100);
    root.style.color = INK_HEX[f.ink] || '#ffffff';
    var accHex = (ACCENT[f.accent] || ACCENT.mint)[0];
    var unitScale = Math.max(0.6, Math.min(2.2, Math.min(f.w / 420, f.h / 380)));
    var scale = Math.max(0.42, Math.min(2.6, unitScale * (f.scale || 100) / 100));
    root.style.fontSize = Math.round(scale * 30) + 'px';
    if (!show) { root.innerHTML = ''; state.infoSig = ''; return; }
    var vol = state.volume || readVolume();
    var w = (state.weather && infoHasWeather(it)) ? state.weather : null;
    var vals = [];
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k], val = '—';
      if (key === 'volume') val = vol.ok ? (vol.mute ? 'Stumm' : vol.vol + ' %') : '—';
      else if (key === 'time') val = infoTimeText(d);
      else if (w) {
        if (key === 'temp') val = formatTemp(w.temp, f.unit);
        else if (key === 'feels') val = formatTemp(w.feels, f.unit);
        else if (key === 'weather') val = weatherText(w.code);
        else if (key === 'humidity') val = Math.round(w.hum) + ' %';
        else if (key === 'wind') val = Math.round(w.wind) + ' km/h';
      }
      vals.push(val);
    }
    var sig = JSON.stringify([keys, vals, f.place, f.labels, f.icons, f.style, f.ink, f.accent, f.w, f.h, f.scale]);
    if (sig === state.infoSig) return;
    state.infoSig = sig;
    var html = '<div class="in-in">';
    if (w && f.place) html += '<div class="in-head">' + escHtml(f.place) + '</div>';
    html += '<div class="in-rows">';
    for (var r = 0; r < keys.length; r++) {
      html += '<div class="in-row"><span class="in-ico" style="color:' + accHex + '">' + infoIcon(keys[r]) + '</span>'
        + '<span class="in-lab">' + escHtml(infoLabel(keys[r])) + '</span>'
        + '<span class="in-val">' + escHtml(vals[r]) + '</span></div>';
    }
    html += '</div></div>';
    root.innerHTML = html;
  }
  function infoTick() {
    var d = state.design;
    if (!d || !d.info || !d.info.on) return;
    var before = state.volume ? (state.volume.ok ? '1' + state.volume.vol + (state.volume.mute ? 'm' : '') : '0') : '';
    readVolume();
    var after = state.volume.ok ? '1' + state.volume.vol + (state.volume.mute ? 'm' : '') : '0';
    if (before !== after) renderInfo();
    fetchWeather(false);
  }

  function renderMusic() {
    if (!state.design) return false;
    var mu = state.design.music || defaultMusic();
    var view = musicView();
    var atOn = atOpen();
    /* 3.1.0: the widgets belong to the music. Without a loaded track (idle, stopped, phone away,
       not paired) both stay hidden and give the screen back to clock, date and tiles.
       3.3.0: while the ArchiveTune view is open (Back closes it), player and lyrics show even if
       they are switched off in the design. */
    var live = view.mode === 'track';
    if (!live && state.lyrExpanded) {
      state.lyrExpanded = false;
      var st0 = $('stage');
      if (st0) st0.className = trim(String(st0.className || '').replace(/\blyr-open\b/g, ''));
    }
    var base = JSON.stringify([view.mode, view.item || null, view.lyricsState || '', view.lyrics || null, state.code,
      atOn ? 1 : 0, view.at && view.canControl ? 1 : 0]);
    var changed = false;
    var pOn = (mu.player.on || atOn) && live;
    var lOn = (mu.lyrics.on || atOn) && live;
    applyPlayerRoot(mu.player, pOn);
    var psig = base + '|live:' + (live ? 1 : 0) + '|' + JSON.stringify([mu.player.on, mu.player.style, mu.player.ink, mu.player.accent, mu.player.radius,
      mu.player.cover, mu.player.progress, mu.player.controls, mu.player.align, mu.player.main, mu.player.w, mu.player.h]);
    if (pOn && psig !== state.psig) {
      buildPlayer(mu.player, view);
      state.psig = psig;
      changed = true;
    }
    applyLyricsRoot(mu.lyrics, lOn);
    var lsig = base + '|live:' + (live ? 1 : 0) + '|exp:' + (state.lyrExpanded ? 1 : 0) + '|' + JSON.stringify([mu.lyrics.on, mu.lyrics.style, mu.lyrics.ink, mu.lyrics.accent, mu.lyrics.radius,
      mu.lyrics.size, mu.lyrics.align, mu.lyrics.look, mu.lyrics.title, mu.lyrics.w, mu.lyrics.h]);
    if (lOn && lsig !== state.lsig) {
      buildLyrics(mu.lyrics, view);
      state.lsig = lsig;
      changed = true;
    }
    if (changed) ensureFocus();
    updateHint();
    return changed;
  }

  /* 3.1.0: enlarge the lyrics widget to a glass panel over the blurred home screen (OK on the
     widget enlarges, OK or Back shrinks). Only available while a track is loaded. */
  function setLyricsExpanded(on) {
    on = !!on && !!(state.design && (state.design.music.lyrics.on || atOpen())) && musicView().mode === 'track';
    if (state.lyrExpanded === on) return;
    state.lyrExpanded = on;
    var stage = $('stage');
    if (stage) {
      var sc = trim(String(stage.className || '').replace(/\blyr-open\b/g, ''));
      stage.className = trim(sc + (on ? ' lyr-open' : ''));
    }
    renderMusic();
    var root = $('wLyrics');
    if (root && on && isShown(root)) setFocusEl(root);
    updateHint();
    /* The widget grows/shrinks with a .3 s size transition. Line padding and centering depend on
       the view height, so they are recomputed for the final size (after the transition). */
    if (state.lyrRecT) clearTimeout(state.lyrRecT);
    state.lyrRecT = setTimeout(function () { recenterLyrics(false); }, 380);
    if (state.lyrRecT2) clearTimeout(state.lyrRecT2);
    state.lyrRecT2 = setTimeout(function () { recenterLyrics(false); }, 1100);
    if (root && root.addEventListener) {
      if (state.lyrRecEnd) {
        root.removeEventListener('transitionend', state.lyrRecEnd);
        root.removeEventListener('webkitTransitionEnd', state.lyrRecEnd);
      }
      state.lyrRecEnd = function (ev) {
        if (ev && ev.target !== root) return;
        recenterLyrics(false);
      };
      root.addEventListener('transitionend', state.lyrRecEnd);
      root.addEventListener('webkitTransitionEnd', state.lyrRecEnd);
    }
  }
  function toggleLyricsExpand() { setLyricsExpanded(!state.lyrExpanded); }

  /* Recompute lyric padding and the scroll position of the active line for the current view size. */
  function recenterLyrics(instant) {
    var root = $('wLyrics');
    if (!root || !state.lpLines || !state.lpLines.length) return;
    var v = root.querySelector('.lp-view');
    var track = root.querySelector('.lp-track');
    if (!v || !track) return;
    var vh = v.clientHeight;
    if (!vh) return;
    var padV = Math.round(vh * 0.42);
    track.style.paddingTop = padV + 'px';
    track.style.paddingBottom = padV + 'px';
    centerLyrics(state.lyrIdx, !!instant);
  }

  function musicTick() {
    clockWatch();
    atWatch();
    if (!state.design || state.hdmiOn || document.hidden) return;
    /* Watchdog: if the poll loop ever stalls (dropped timer, one failed render), start it again. */
    if (!atOpen() && musicPaired() && !state.musicPolling) {
      var now = new Date().getTime();
      if (now - (state.musicLastOk || 0) > 4500) { state.musicLastOk = now; scheduleMusicPoll(30); }
    }
    var view = musicView();
    if (view.mode === 'track' && (state.design.music.player.on || (view.at && atOpen()))) updatePlayerLive(view);
    if (view.mode === 'track' && (state.design.music.lyrics.on || (view.at && atOpen())) && state.lpLines && state.lpLines.length) {
      applyActiveLine(view, false);
    }
  }

  // ------------------------------------------------------------------ ArchiveTune shortcut (3.3.0)
  /* RoomDeck TV cannot run the Android app ArchiveTune. The tile of kind "at" instead joins the
     "Musik zusammen hören" (Listen Together) session that ArchiveTune hosts on the phone: WebSocket
     ws://host:port/together, JSON messages as in ArchiveTune's TogetherServer/TogetherClient
     (type "client_hello" → "server_welcome" + "room_state" every 500 ms; "control_request" only
     when the host allows guests to control playback). */
  function updateAtChip() {
    var el = $('atChip');
    if (!el) return;
    var a = state.at;
    var on = !!(a && a.open);
    var txt = '';
    if (on) {
      if (a.status === 'connecting') txt = 'ArchiveTune · verbinde …';
      else if (a.status === 'pending') txt = 'ArchiveTune · warte auf Freigabe im Handy';
      else if (a.status === 'offline') txt = 'ArchiveTune · nicht erreichbar – versuche weiter';
      else if (a.status === 'ended') txt = 'ArchiveTune · ' + (a.msg || 'beendet') + ' · Zurück = Startbildschirm';
      else txt = 'ArchiveTune · verbunden';
    }
    var cls = 'at-chip' + (on ? ' on' : '') + (a && (a.status === 'offline' || a.status === 'ended') ? ' warn' : '');
    if (el.className !== cls) el.className = cls;
    if (el.textContent !== txt) el.textContent = txt;
  }

  function atSend(obj) {
    var a = state.at;
    if (!a || !a.ws || a.ws.readyState !== 1) return false;
    try { a.ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  function atCloseSocket(a) {
    if (a.retryT) { clearTimeout(a.retryT); a.retryT = null; }
    if (a.ws) {
      var ws = a.ws;
      a.ws = null;
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      try { ws.close(); } catch (e) { /* already closed */ }
    }
  }

  function atOffline() {
    var a = state.at;
    if (!a || !a.open) return;
    atCloseSocket(a);
    a.status = 'offline';
    a.pending = false;
    a.playing = false;
    a.retryT = setTimeout(function () {
      var cur = state.at;
      if (cur !== a || !a.open) return;
      a.retryT = null;
      atConnect();
    }, 4000);
    updateAtChip();
    try { renderMusic(); } catch (e) { /* keep the app alive */ }
    updateHint();
  }

  function atConnect() {
    var a = state.at;
    if (!a || !a.open || a.status === 'ended') return;
    atCloseSocket(a);
    a.status = 'connecting';
    var ws;
    try { ws = new WebSocket(a.wsUrl); } catch (e) { atOffline(); return; }
    a.ws = ws;
    a.lastMsgAt = new Date().getTime();
    ws.onopen = function () {
      if (state.at !== a) return;
      a.lastMsgAt = new Date().getTime();
      try {
        ws.send(JSON.stringify({
          type: 'client_hello', protocolVersion: 1, sessionId: a.sid, sessionKey: a.key,
          clientId: 'roomdeck-tv-' + state.code, displayName: 'RoomDeck TV'
        }));
      } catch (e) { atOffline(); }
    };
    ws.onmessage = function (ev) {
      if (state.at !== a) return;
      a.lastMsgAt = new Date().getTime();
      var m = null;
      try { m = JSON.parse(String(ev.data)); } catch (e) { m = null; }
      try { atHandle(m); } catch (e2) { /* ignore one bad message */ }
    };
    ws.onerror = function () { /* onclose follows and schedules a new try */ };
    ws.onclose = function () { if (state.at === a) atOffline(); };
    updateAtChip();
  }

  function atEnd(msg) {
    var a = state.at;
    if (!a) return;
    atCloseSocket(a);
    a.status = 'ended';
    a.msg = msg || '';
    a.playing = false;
    a.pending = false;
    a.queue = []; a.index = 0; a.title = ''; a.sub = ''; a.thumb = ''; a.dur = 0;
    a.trackKey = ''; a.lyrics = null; a.lyricsState = 'idle'; a.seq++;
    showToast(msg || 'ArchiveTune wurde beendet', 4500);
    updateAtChip();
    try { renderMusic(); } catch (e) { /* ignore */ }
    updateHint();
  }

  function atSettings(s) {
    state.at.canControl = !!(s && s.allowGuestsToControlPlayback === true);
  }

  function atHandle(m) {
    var a = state.at;
    if (!a || !a.open || !m || typeof m !== 'object') return;
    var type = String(m.type || '');
    if (type === 'server_error') {
      atEnd('ArchiveTune: ' + (m.message ? String(m.message) : 'Verbindung abgelehnt'));
      return;
    }
    if (type === 'server_welcome') {
      if (m.sessionId && m.sessionId !== a.sid) return;
      a.partId = String(m.participantId || '');
      a.pending = !!m.isPending;
      a.status = a.pending ? 'pending' : 'connected';
      atSettings(m.settings);
      updateAtChip(); updateHint();
      return;
    }
    if (type === 'join_decision') {
      if (m.participantId && a.partId && String(m.participantId) !== a.partId) return;
      if (m.approved === false) { atEnd('ArchiveTune: Beitritt nicht freigegeben.'); return; }
      a.pending = false;
      a.status = 'connected';
      updateAtChip(); updateHint();
      return;
    }
    if (type === 'kick' || type === 'ban') {
      if (!m.participantId || !a.partId || String(m.participantId) !== a.partId) return;
      atEnd('ArchiveTune: ' + (m.reason ? String(m.reason) : (type === 'kick' ? 'von der Sitzung getrennt' : 'gesperrt')));
      return;
    }
    if (type === 'room_state' && m.state && typeof m.state === 'object') {
      if (m.state.sessionId && m.state.sessionId !== a.sid) return;
      atState(m.state);
    }
  }

  function atState(st) {
    var a = state.at;
    if (!a || !a.open) return;
    atSettings(st.settings);
    var q = (st.queue && typeof st.queue.length === 'number') ? st.queue : [];
    var idx = parseInt(st.currentIndex, 10);
    if (!(idx >= 0) || idx >= q.length) idx = 0;
    var tr = q[idx] || null;
    a.queue = q; a.index = idx;
    a.playing = st.isPlaying === true;
    var pos = Number(st.positionMs);
    if (!isFinite(pos) || pos < 0) pos = 0;
    a.posMs = pos;
    a.rx = new Date().getTime();
    a.hasState = true;
    if (a.pending) { a.status = 'pending'; updateAtChip(); return; }
    a.status = 'connected';
    var title = '', artists = [], thumb = '', dur = 0;
    if (tr) {
      title = trim(String(tr.title == null ? '' : tr.title).replace(/[\u0000-\u001f]/g, ' ')).slice(0, 140);
      if (tr.artists && typeof tr.artists.length === 'number') {
        for (var i = 0; i < tr.artists.length && artists.length < 6; i++) {
          var ar = trim(String(tr.artists[i] == null ? '' : tr.artists[i]).replace(/[\u0000-\u001f]/g, ' ')).slice(0, 80);
          if (ar) artists.push(ar);
        }
      }
      thumb = tr.thumbnailUrl ? String(tr.thumbnailUrl) : '';
      if (!/^https?:\/\//.test(thumb) || thumb.length > 600) thumb = '';
      dur = Number(tr.durationSec);
      if (!isFinite(dur) || dur < 0) dur = 0;
    }
    var key = tr && title ? [String(tr.id || ''), title, artists.join(', ')].join('|') : '';
    if (key !== a.trackKey) {
      a.trackKey = key;
      a.title = title || 'Unbekannter Titel';
      a.sub = artists.join(', ');
      a.thumb = thumb;
      a.dur = dur;
      a.lyrics = null;
      a.lyricsState = title ? 'loading' : 'idle';
      a.seq++;
      if (key) atLoadLyrics(a, title, artists.join(' '), dur, a.seq);
    }
    updateAtChip();
    renderMusic();
    updateHint();
  }

  function atWatch() {
    var a = state.at;
    if (!a || !a.open) return;
    var now = new Date().getTime();
    if (a.ws) {
      if (now - (a.lastMsgAt || 0) > 9000) atOffline();
    } else if (!a.retryT && a.status !== 'ended' && a.status !== 'pending') {
      atConnect();
    }
    updateAtChip();
  }

  function openArchiveTune(i) {
    var d = state.design || DEFAULT_DESIGN;
    var t = (d.tiles || [])[i] || {};
    var info = parseAtLink(t.link);
    if (!info) { showToast('Für „' + (t.label || 'ArchiveTune') + '“ fehlt der ArchiveTune-Link – in RoomDeck Studio eintragen', 4500); return; }
    if (typeof window.WebSocket === 'undefined') { showToast('Dieser Fernseher kann keine ArchiveTune-Verbindung aufbauen', 4000); return; }
    closeArchiveTune(true);
    state.at = {
      open: true, wsUrl: info.ws, sid: info.sid, key: info.key, ws: null, status: 'connecting', msg: '',
      partId: '', pending: false, canControl: false, queue: [], index: 0, playing: false, posMs: 0, rx: 0,
      dur: 0, title: '', sub: '', thumb: '', hasState: false, trackKey: '', lyrics: null, lyricsState: 'idle',
      seq: 0, retryT: null, lastMsgAt: 0
    };
    showToast('Verbinde mit ArchiveTune …', 2200);
    atConnect();
    render();
  }

  function closeArchiveTune(silent) {
    var a = state.at;
    if (!a) return;
    a.open = false;
    a.seq++;
    atCloseSocket(a);
    if (state.lyrExpanded) {
      state.lyrExpanded = false;
      var stage = $('stage');
      if (stage) stage.className = trim(String(stage.className || '').replace(/\blyr-open\b/g, ''));
    }
    state.at = null;
    state.psig = '';
    state.lsig = '';
    updateAtChip();
    try { render(); } catch (e) { /* ignore */ }
    if (!silent) showToast('ArchiveTune geschlossen', 1800);
  }

  /* 3.3.0: timed lyrics for ArchiveTune tracks from LRCLIB (free, open, CORS "*"), then shown by the
     normal lyrics widget. Plain LRC parser like RoomDeck Music's core.js. */
  function atParseLrc(lrc) {
    var raw = String(lrc || '').replace(/\r\n?/g, '\n').split('\n');
    var found = [], order = 0, re = /^\s*\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/;
    for (var i = 0; i < raw.length; i++) {
      var rest = String(raw[i] || ''), times = [], m;
      while ((m = re.exec(rest))) {
        var min = parseInt(m[1], 10), sec = parseInt(m[2], 10), frac = m[3] || '0';
        if (frac.length === 1) frac += '00'; else if (frac.length === 2) frac += '0';
        times.push(min * 60000 + sec * 1000 + parseInt(frac, 10));
        rest = rest.slice(m[0].length);
      }
      if (!times.length) continue;
      var text = trim(rest.replace(/\s+/g, ' '));
      if (!text) continue;
      if (/^(\u266a|\u266b|[\-\u2013\u2014.\u2026\s])+$/.test(text) || /instrumental/i.test(text)) text = '♪';
      for (var j = 0; j < times.length; j++) found.push({ s: times[j], t: text, i: order++ });
    }
    found.sort(function (x, y) { return x.s - y.s || x.i - y.i; });
    var lines = [];
    for (var k = 0; k < found.length; k++) {
      var t = found[k].t, last = lines.length ? lines[lines.length - 1] : null;
      if (last && last.s === found[k].s && last.t === t) continue;
      if (t === '♪' && last && last.t === '♪') continue;
      lines.push({ t: t, s: found[k].s, e: found[k].s });
    }
    for (var n = 0; n < lines.length; n++) {
      lines[n].e = (n + 1 < lines.length && lines[n + 1].s > lines[n].s) ? lines[n + 1].s : lines[n].s + 6000;
    }
    return lines;
  }

  function atPickLyrics(body) {
    var list = (body && typeof body.length === 'number') ? body : (body ? [body] : []);
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || typeof e !== 'object') continue;
      if (e.syncedLyrics) {
        var ls = atParseLrc(e.syncedLyrics);
        if (ls.length) return { lines: ls };
      }
      if (e.instrumental === true) return { lines: [{ t: '♪', s: 0, e: 6000000 }] };
    }
    return null;
  }

  function atLoadLyrics(a, title, artist, dur, seq) {
    var done = false;
    var timer = setTimeout(function () { finish(null); }, 10000);
    function finish(out) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (state.at !== a || a.seq !== seq) return;
      if (out && out.lines && out.lines.length) { a.lyrics = { source: 'LRCLIB', lines: out.lines }; a.lyricsState = 'ready'; }
      else { a.lyrics = null; a.lyricsState = 'none'; }
      try { renderMusic(); } catch (e) { /* ignore */ }
    }
    var attempts = [
      'https://lrclib.net/api/get?track_name=' + encodeURIComponent(title) + '&artist_name=' + encodeURIComponent(artist)
        + (dur > 0 ? '&duration=' + encodeURIComponent(String(Math.round(dur))) : ''),
      'https://lrclib.net/api/search?q=' + encodeURIComponent((title + ' ' + artist).replace(/^\s+|\s+$/g, ''))
    ];
    var ai = 0;
    function next() {
      if (done) return;
      if (ai >= attempts.length) { finish(null); return; }
      var x;
      try { x = new XMLHttpRequest(); } catch (e) { finish(null); return; }
      x.open('GET', attempts[ai++], true);
      x.timeout = 7000;
      x.onload = function () {
        var out = null;
        if (x.status === 200) { try { out = atPickLyrics(JSON.parse(x.responseText)); } catch (e) { out = null; } }
        if (out && out.lines && out.lines.length) finish(out); else next();
      };
      x.onerror = x.ontimeout = function () { next(); };
      try { x.send(); } catch (e) { next(); }
    }
    next();
  }

  // ------------------------------------------------------------------ focus (tiles + widget buttons)
  function isShown(el) {
    if (!el || !el.getClientRects || !el.getClientRects().length) return false;
    var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
    return !cs || (cs.visibility !== 'hidden' && cs.display !== 'none');
  }

  function focusables() {
    var out = [], i;
    if (state.looksOn) {
      var chips = document.querySelectorAll('#looksMenu .looks-chip');
      for (i = 0; i < chips.length; i++) out.push(chips[i]);
      return out;
    }
    var lyr = $('wLyrics');
    var lyrShown = !!(lyr && isShown(lyr) && (' ' + lyr.className + ' ').indexOf(' off ') < 0);
    if (state.lyrExpanded) { if (lyrShown) out.push(lyr); return out; }
    var pc = $('pairChip');
    if (pc && state.looks.length && isShown(pc)) out.push(pc);
    var tiles = document.querySelectorAll('#tiles .tile');
    for (i = 0; i < tiles.length; i++) if (isShown(tiles[i])) out.push(tiles[i]);
    var btns = document.querySelectorAll('.w-music .wbtn');
    for (i = 0; i < btns.length; i++) if (isShown(btns[i])) out.push(btns[i]);
    if (lyrShown) out.push(lyr);
    return out;
  }

  function currentFocusEl() {
    var list = focusables();
    for (var i = 0; i < list.length; i++) {
      if (list[i].getAttribute('data-fid') === state.focus) return list[i];
      if (list[i] === $('pairChip') && state.focus === 'pair') return list[i];
    }
    return null;
  }

  function setFocusEl(el) {
    if (!el) return;
    var fid = el.getAttribute('data-fid');
    if (el === $('pairChip')) fid = 'pair';
    if (!fid) return;
    if (state.focus === fid && (' ' + el.className + ' ').indexOf(' focused ') >= 0) return;
    var all = document.querySelectorAll('.focused');
    for (var i = 0; i < all.length; i++) all[i].className = trim(all[i].className.replace(/\bfocused\b/g, ''));
    el.className = (' ' + el.className + ' ').indexOf(' focused ') >= 0 ? trim(el.className) : trim(el.className + ' focused');
    state.focus = fid;
    slideTiles();
  }

  /* 3.0.2: tile size "xl" shows one tile per screen; the row slides to the focused tile. */
  function slideTiles() {
    var d = state.design || DEFAULT_DESIGN;
    var box = $('tiles');
    if (!box) return;
    if (d.tileSize !== 'xl') {
      box.style.webkitTransition = '';
      box.style.transition = '';
      box.style.webkitTransform = '';
      box.style.transform = '';
      return;
    }
    var cur = currentFocusEl();
    var idx = 0;
    if (cur) {
      var i = parseInt(cur.getAttribute('data-i'), 10);
      if (!isNaN(i)) idx = i;
    }
    var tr = 'translateX(' + (-idx * 644) + 'px)';
    box.style.webkitTransition = 'transform .28s ease';
    box.style.transition = 'transform .28s ease';
    box.style.webkitTransform = tr;
    box.style.transform = tr;
  }

  function restoreFocus() {
    var list = focusables();
    var cur = null, i;
    if (state.focus) {
      for (i = 0; i < list.length; i++) {
        if (list[i].getAttribute('data-fid') === state.focus) { cur = list[i]; break; }
        if (state.focus === 'pair' && list[i] === $('pairChip')) { cur = list[i]; break; }
      }
    }
    if (!cur && list.length) cur = list[0];
    var all = document.querySelectorAll('.focused');
    for (i = 0; i < all.length; i++) all[i].className = trim(all[i].className.replace(/\bfocused\b/g, ''));
    state.focus = '';
    if (cur) setFocusEl(cur);
  }

  function ensureFocus() {
    var el = currentFocusEl();
    if (!el || (' ' + el.className + ' ').indexOf(' focused ') < 0) restoreFocus();
  }

  function navMove(dir) {
    if (state.looksOn) { if (dir === 37 || dir === 39) looksNav(dir === 37 ? -1 : 1); else if (dir === 38 || dir === 40) looksNav(dir === 38 ? -1 : 1); return; }
    var list = focusables();
    if (!list.length) return;
    var cur = currentFocusEl() || list[0];
    var cr = cur.getBoundingClientRect();
    var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    var best = null, bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === cur) continue;
      var r = el.getBoundingClientRect();
      var ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      var dx = ex - cx, dy = ey - cy;
      var pri, sec, overlap;
      if (dir === 37 || dir === 39) {
        /* left/right stay inside the row: the candidate must overlap vertically */
        overlap = Math.min(cr.bottom, r.bottom) - Math.max(cr.top, r.top);
        if (overlap <= 0) continue;
        if (dir === 37) { if (dx > -8) continue; pri = -dx; sec = Math.abs(dy); }
        else { if (dx < 8) continue; pri = dx; sec = Math.abs(dy); }
      } else {
        overlap = Math.min(cr.right, r.right) - Math.max(cr.left, r.left);
        if (dir === 38) { if (dy > -8) continue; pri = -dy; sec = Math.abs(dx); }
        else { if (dy < 8) continue; pri = dy; sec = Math.abs(dx); }
      }
      var score = pri + sec * 2.6 - (overlap > 0 ? overlap * 1.8 : 0);
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) setFocusEl(best);
  }

  function actionEl(target) {
    var el = target;
    while (el && el !== document && el.nodeType === 1) {
      if (typeof el.className === 'string') {
        var cn = ' ' + el.className + ' ';
        if (cn.indexOf(' wbtn ') >= 0) return el;
        if (cn.indexOf(' tile ') >= 0) return el;
        if (cn.indexOf(' w-lyrics ') >= 0) return el;
        if (cn.indexOf(' pair-chip ') >= 0) return el;
      }
      el = el.parentNode;
    }
    return null;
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

    var tone = d.bgTone === 'bw' ? 'grayscale(1)' : (d.bgTone === 'warm' ? 'sepia(.35) saturate(1.15)' : (d.bgTone === 'cool' ? 'saturate(1.1) hue-rotate(-14deg)' : (d.bgTone === 'vivid' ? 'saturate(1.35) contrast(1.06)' : '')));
    var bgFilter = (d.bgBlur > 0 ? 'blur(' + d.bgBlur + 'px) ' : '') + tone;
    bg.style.filter = bgFilter; bg.style.webkitFilter = bgFilter;
    bg.style.transform = d.bgBlur > 0 ? 'scale(1.08)' : ''; bg.style.webkitTransform = bg.style.transform;
    $('dim').className = 'bg-dim' + (d.dim === 'soft' ? ' soft' : (d.dim === 'strong' ? ' strong' : ''));
    var vig = $('vignette');
    if (vig) vig.className = 'bg-vignette' + (d.vignette === 'on' ? ' on' : '');

    var cw = $('clock');
    var cface = (d.clockFace !== 'sans' ? ' cf-' + d.clockFace : '') + (d.clockShadow === 'off' ? ' noshade' : (d.clockShadow === 'strong' ? ' sh-strong' : ''));
    var acc = (ACCENT[d.clockAccent] || ACCENT.white)[0];
    var wear = (d.clockLook && d.clockLook !== 'none') ? ' look-' + d.clockLook + ' ac-' + (d.clockAccent || 'white') : '';
    if (d.clockLook === 'card' || d.clockLook === 'tv') wear += ' cardoff-' + (d.date === 'off' ? 'on' : 'off');
    var look = d.clockLook || 'none';
    if ((look === 'card' || look === 'pill' || look === 'glass' || look === 'tv') && d.clock !== 'off') {
      var cdEl = $('clockDate');
      if (cdEl) cdEl.textContent = (d.date === 'off') ? '' : dateText(d);
      if (look !== 'glass') { var dateEl = $('date'); if (dateEl) dateEl.className = 'w-date off'; }
    }
    cw.className = 'w-clock ink-' + d.ink + cface + wear + (d.clock === 'off' ? ' off' : '');
    var dw = $('date');
    dw.className = 'w-date ink-' + d.ink + cface + wear + (d.date === 'off' ? ' off' : '');
    layoutClockDate();
    $('brandMini').className = 'brand-mini' + (d.clock === 'off' ? ' on' : '');
    $('pairChip').className = 'pair-chip' + (d.hideCode ? ' off' : '') + (state.looks.length ? ' haslooks' : '');
    $('tiles').className = 'tiles ts-' + d.tileSize + ' align-' + d.tileAlign
      + (d.tileGap !== 'm' ? ' gap-' + d.tileGap : '') + (d.tileShadow === 'off' ? ' noshadow' : '') + (d.tileCaps === 'on' ? ' caps' : '')
      + (d.tileTint !== 'glass' ? ' tint-' + d.tileTint : '') + (d.tileShape !== 'soft' ? ' shape-' + d.tileShape : '')
      + (d.tileLabels === 'off' ? ' nolabels' : '')
      + (d.tileIconShape !== 'soft' ? ' ics-' + d.tileIconShape : '') + (d.tileIconSize !== 'm' ? ' icsz-' + d.tileIconSize : '')
      + (d.tileFocus === 'zoom' ? ' focus-zoom' : '');
    $('tiles').style.left = (96 + d.tileX) + 'px';
    $('tiles').style.bottom = (126 + d.tileY) + 'px';

    var tiles = d.tiles || [];
    var html = '';
    var ahex = (ACCENT[d.tileAccent] || ACCENT.mint)[0];
    var tintStyle = d.tileTint === 'accent' ? ' style="background:linear-gradient(150deg,' + ahex + 'e6,' + ahex + '80);border-color:' + ahex + 'b3"' : '';
    for (var i = 0; i < tiles.length; i++) {
      html += '<div class="tile"' + tintStyle + ' data-i="' + i + '" data-fid="tile:' + i + '" role="button">'
        + iconHtml(tiles[i]) + '<div class="label">' + escHtml(tiles[i].label) + '</div></div>';
    }
    $('tiles').innerHTML = html;
    renderPhoto();
    renderInfo();
    fetchWeather(false);
    renderMusic();

    var up = state.code.toUpperCase();
    $('codeChip').textContent = up;
    $('bigCode').textContent = up;
    $('welcome').className = 'overlay' + (state.welcome ? ' on' : '');
    updateHint();
    updateClock();
    if (state.ambientOn && d.ambient !== 'on') setAmbient(false);
    restoreFocus();
  }

  function updateHint() {
    var el = $('hint');
    if (!el) return;
    if (state.looksOn) { el.textContent = 'Looks: Links/Rechts wählt  ·  OK = Wechseln  ·  Zurück = Schließen'; return; }
    if (state.lyrExpanded) { el.textContent = 'OK = Verkleinern  ·  Zurück = Verkleinern'; return; }
    var d = state.design || DEFAULT_DESIGN;
    var tiles = d.tiles || [];
    var mu = d.music || defaultMusic();
    var view = musicView();
    var live = view.mode === 'track';
    var atOn = atOpen();
    var hasBtns = live && (mu.player.on || atOn) && mu.player.controls !== 'off' && (!atOn || !!view.canControl);
    var hasLyr = !!(live && (mu.lyrics.on || atOn));
    var t2 = (tiles.length || hasBtns || hasLyr || atOn)
      ? 'OK = Auswahl  ·  Pfeile = Navigieren  ·  Zurück = Beenden'
      : 'Keine Kacheln – sende ein Design aus RoomDeck Studio.';
    if (hasLyr) t2 += '  ·  Songtext: OK = Vergrößern';
    if (state.looks.length) t2 += '  ·  Looks: OK auf TV-Code';
    if (atOn) t2 += '  ·  Zurück = ArchiveTune schließen';
    el.textContent = t2;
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

  function activateTile(i) {
    var d = state.design || DEFAULT_DESIGN;
    var t = (d.tiles || [])[i];
    if (!t) return;
    if (t.kind === 'hdmi') openHdmi(t.hdmi, t.label);
    else if (t.kind === 'at') openArchiveTuneOn(i);
    else launchApp(t);
  }

  function openArchiveTuneOn(i) {
    openArchiveTune(i);
  }

  function activateFocused() {
    if (state.looksOn) {
      var i0 = parseInt(state.looksFocus, 10);
      if (i0 >= 0 && i0 < state.looks.length) applyLook(i0, false);
      closeLooks();
      return;
    }
    var el = currentFocusEl();
    if (!el) {
      var list = focusables();
      if (!list.length) return;
      el = list[0];
      setFocusEl(el);
    }
    if (el === $('wLyrics')) { toggleLyricsExpand(); return; }
    if (el === $('pairChip')) { openLooks(); return; }
    var mact = el.getAttribute('data-mact');
    if (mact) { sendMusicCmd(mact); return; }
    var i = parseInt(el.getAttribute('data-i'), 10);
    if (!isNaN(i)) activateTile(i);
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

  function sendMusicCmd(cmd) {
    if (cmd !== 'prev' && cmd !== 'toggle' && cmd !== 'next' && cmd !== 'stop') return;
    if (atOpen()) {
      if (cmd === 'stop') return;
      var av = atView();
      if (!state.at || !state.at.canControl || !state.at.partId) {
        showToast('Im Handy unter „Musik zusammen hören“ erlauben, dass Gäste steuern', 3500);
        return;
      }
      var action = cmd === 'prev' ? { type: 'skip_previous' } : (cmd === 'next' ? { type: 'skip_next' } : (av && av.playing ? { type: 'pause' } : { type: 'play' }));
      atSend({ type: 'control_request', sessionId: state.at.sid, participantId: state.at.partId, action: action });
      return;
    }
    if (!musicPaired()) {
      showToast('Zuerst RoomDeck Music in der Handy-App unter TV mit diesem Code verbinden', 4000);
      return;
    }
    var x = new XMLHttpRequest();
    x.open('POST', state.musicBase + '/tvnowcmd?k=' + encodeURIComponent(state.musicKey), true);
    x.timeout = 3000;
    try { x.setRequestHeader('Content-Type', 'application/json'); } catch (e) { /* ignore */ }
    x.onload = function () {
      if (x.status === 200) scheduleMusicPoll(250);
      else showToast('Handy nicht erreichbar – RoomDeck Music öffnen (gleiches WLAN).', 3500);
    };
    x.onerror = x.ontimeout = function () {
      showToast('Handy nicht erreichbar – RoomDeck Music öffnen (gleiches WLAN).', 3500);
    };
    try { x.send(JSON.stringify({ cmd: cmd })); } catch (e) {
      showToast('Handy nicht erreichbar – RoomDeck Music öffnen (gleiches WLAN).', 3500);
    }
  }

  // ------------------------------------------------------------------ keys
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    state.lastAct = new Date().getTime();
    if (state.ambientOn) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      setAmbient(false);
      return;
    }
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
    if (state.looksOn) {
      e.preventDefault();
      if (k === 37) navMove(37);
      else if (k === 39) navMove(39);
      else if (k === 13) activateFocused();
      else if (k === 10009 || k === 415) closeLooks();
      return;
    }
    if (k === 37 || k === 38 || k === 39 || k === 40) { e.preventDefault(); navMove(k); }
    else if (k === 13) { e.preventDefault(); activateFocused(); }
    else if (k === 10009) {
      e.preventDefault();
      if (state.lyrExpanded) setLyricsExpanded(false);
      else if (atOpen()) closeArchiveTune();
      else exitApp();
    }
  }, true);

  document.addEventListener('mousemove', function () {
    state.lastAct = new Date().getTime();
    if (state.ambientOn) setAmbient(false);
  }, true);
  document.addEventListener('click', function (e) {
    state.lastAct = new Date().getTime();
    if (state.ambientOn) { setAmbient(false); if (e.stopPropagation) e.stopPropagation(); }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    $('welcome').addEventListener('click', function () { closeWelcome(); });
    document.addEventListener('click', function (e) {
      if (state.welcome || state.hdmiOn) return;
      var el = actionEl(e.target);
      if (!el) return;
      setFocusEl(el);
      if (el === $('wLyrics')) { toggleLyricsExpand(); return; }
      var mact = el.getAttribute('data-mact');
      if (mact) sendMusicCmd(mact);
      else activateTile(parseInt(el.getAttribute('data-i'), 10));
    });
    document.addEventListener('mouseover', function (e) {
      if (state.welcome || state.hdmiOn) return;
      /* Ignore the synthetic mouseover a browser fires when a rebuilt widget appears under a resting pointer. */
      var px = e.clientX || 0, py = e.clientY || 0;
      if (px === state.mx && py === state.my) return;
      state.mx = px; state.my = py;
      var el = actionEl(e.target);
      if (el) setFocusEl(el);
    });
  });

  function onVisibility() {
    if (document.hidden) {
      if (state.hdmiOn) closeHdmi();
    } else {
      clockKick();
      schedulePoll(200);
      if (musicPaired()) scheduleMusicPoll(150);
    }
  }
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('webkitvisibilitychange', onVisibility);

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
    var latest = '', designUrl = '', cmd = '', musicMsg = '', looksMsg = '';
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
      } else if (msg.indexOf('RDMUSIC ') === 0) {
        if (!m.time || now - m.time <= 120) musicMsg = trim(msg.substring(8));
      } else if (msg.indexOf('LOOKS ') === 0) {
        looksMsg = msg;
      }
    }
    if (latest && latest !== state.since) { state.since = latest; LS.set('since', latest); }
    if (designUrl) applyDesign(designUrl);
    if (cmd) handleCmd(cmd);
    if (musicMsg) handleMusicMsg(musicMsg);
    if (looksMsg) applyLooksMsg(looksMsg);
  }

  function handleCmd(text) {
    var m = /^hdmi\s+([1-4])$/i.exec(text);
    if (!m) return;
    if (state.welcome) closeWelcome();
    openHdmi(parseInt(m[1], 10), 'HDMI ' + m[1]);
  }

  function handleMusicMsg(text) {
    var parts = trim(text).split(/\s+/);
    if (parts.length !== 2) return;
    if (!MUSIC_BASE_RE.test(parts[0]) || !MUSIC_KEY_RE.test(parts[1])) return;
    var same = state.musicBase === parts[0] && state.musicKey === parts[1];
    state.musicBase = parts[0];
    state.musicKey = parts[1];
    LS.set('musicBase', parts[0]);
    LS.set('musicKey', parts[1]);
    if (same && state.musicFail < 2) { scheduleMusicPoll(50); return; }
    state.musicFail = 0;
    if (!same) { state.music = null; state.musicRx = 0; state.musicLastOk = 0; }
    renderMusic();
    showToast('RoomDeck Music verbunden', 3000);
    scheduleMusicPoll(50);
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

  // ------------------------------------------------------------------ saved looks (3.5.0)
  // A look is a complete design (background, clock, date, tiles, widgets) saved under a name.
  // The TV keeps up to 16 looks (design + known images in localStorage) and can switch between them
  // without the phone: OK on the TV-code chip opens the list, left/right chooses, OK applies, Back closes.
  function lookSig(d) {
    var c = JSON.parse(JSON.stringify(d));
    c.looks = []; c.lookActive = -1;
    var str = JSON.stringify(c), h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000007;
    return h;
  }
  function loadLooks() {
    try { state.looks = normalizeLooks(JSON.parse(LS.get('looks', '[]'))); } catch (e) { state.looks = []; }
    var a = parseInt(LS.get('lookActive', '-1'), 10);
    state.lookActive = (a >= 0 && a < state.looks.length) ? a : -1;
  }
  function saveLooks() {
    try {
      if (!LS.set('looks', JSON.stringify(state.looks))) showToast('Looks konnten nicht gespeichert werden (Speicher voll)', 4000);
      LS.set('lookActive', String(state.lookActive));
    } catch (e) { /* keep in memory */ }
  }
  function mergeImages(extra) {
    if (!extra || typeof extra !== 'object') return {};
    var out = {};
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k) && /^img\/[a-z0-9][a-z0-9-]{1,60}\.(jpg|jpeg|png)$/i.test(k)) out[k] = extra[k];
    for (var k2 in state.images) if (Object.prototype.hasOwnProperty.call(state.images, k2) && !out[k2]) out[k2] = state.images[k2];
    return out;
  }
  function applyLook(i, silent) {
    var it = state.looks[i];
    if (!it) return;
    state.design = it.design;
    state.lookActive = i;
    state.focus = 'pair';
    if (!state.looks.length) state.focus = 'tile:0';
    LS.set('design', JSON.stringify(state.design));
    saveLooks();
    render();
    if (!silent) showToast('Look: ' + it.name, 2200);
  }
  function applyLooksMsg(text) {
    // "LOOKS <json>" from Studio: { looks: [{ name, design, sig }], active, images }
    var m = null;
    try { m = JSON.parse(text.substring(6)); } catch (e) { m = null; }
    if (!m || typeof m !== 'object') return;
    if (m.images && typeof m.images === 'object') {
      state.images = mergeImages(m.images);
      LS.set('images', JSON.stringify(state.images));
    }
    if (m.looks && typeof m.looks.length === 'number') {
      var arr = normalizeLooks(m.looks);
      if (arr.length !== state.looks.length) state.looksOn = false;
      var next = [];
      for (var i = 0; i < arr.length && next.length < 16; i++) {
        if (!arr[i].sig) arr[i].sig = lookSig(arr[i].design);
        var keepItem = arr[i];
        for (var j = 0; j < state.looks.length; j++) if (state.looks[j].sig === arr[i].sig) { keepItem = state.looks[j]; break; }
        next.push(keepItem);
      }
      state.looks = next;
    }
    if (typeof m.active === 'number' && m.active >= 0 && m.active < state.looks.length) {
      state.lookActive = m.active;
      state.design = state.looks[m.active].design;
      LS.set('design', JSON.stringify(state.design));
      render();
    }
    saveLooks();
    if (state.looksOn) {
      /* 3.8.0: a repeated LOOKS message (Studio sends the list again) keeps the highlighted chip */
      var keepFocus = state.looksFocus;
      state.looksOn = false;
      openLooks();
      if (keepFocus >= 0 && keepFocus < state.looks.length && keepFocus !== state.looksFocus) {
        state.looksFocus = keepFocus;
        state.focus = 'look:' + keepFocus;
        renderLooks();
      }
    }
  }
  function looksMenuEl() {
    var el = $('looksMenu');
    if (!el) {
      el = document.createElement('div');
      el.id = 'looksMenu'; el.className = 'looks-menu';
      var ui = $('ui') || document.body;
      ui.appendChild(el);
    }
    return el;
  }
  function renderLooks() {
    var el = looksMenuEl();
    if (!state.looksOn) { el.className = 'looks-menu'; return; }
    var html = '<h3>Gespeicherte Looks</h3><p>Links/Rechts wählt · OK wechselt · Zurück schließt</p><div class="looks-row">';
    for (var i = 0; i < state.looks.length; i++) {
      html += '<div class="looks-chip' + (i === state.lookActive ? ' on' : '') + (i === state.looksFocus ? ' focused' : '') + '" data-fid="look:' + i + '" data-look="' + i + '" role="button">' + escHtml(state.looks[i].name) + '</div>';
    }
    if (!state.looks.length) html += '<div class="looks-empty">Noch keine Looks gespeichert. Speichere einen Look in RoomDeck Studio.</div>';
    el.innerHTML = html + '</div>';
    el.className = 'looks-menu on';
  }
  function openLooks() {
    state.looksOn = true;
    state.looksFocus = (state.lookActive >= 0) ? state.lookActive : 0;
    state.focus = 'look:' + state.looksFocus;
    renderLooks();
  }
  function closeLooks() {
    state.looksOn = false;
    renderLooks();
    restoreFocus();
  }
  function looksNav(dir) {
    var n = state.looks.length;
    if (!n) return;
    state.looksFocus = (state.looksFocus + dir + n) % n;
    state.focus = 'look:' + state.looksFocus;
    renderLooks();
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
      var phRefs = (d.photo && d.photo.items) || [];
      for (var pi = 0; pi < phRefs.length; pi++) {
        if (phRefs[pi].indexOf('img/') === 0 && refs.indexOf(phRefs[pi]) < 0) refs.push(phRefs[pi]);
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
        state.focus = 'tile:0'; state.welcome = false;
        var sg = lookSig(d), known = -1;
        for (var li = 0; li < state.looks.length; li++) if (state.looks[li].sig === sg) { known = li; break; }
        state.lookActive = known;
        saveLooks();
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

  // ------------------------------------------------------------------ music LAN polling
  function scheduleMusicPoll(delay) {
    clearTimeout(state.musicTimer);
    state.musicTimer = setTimeout(musicPoll, delay);
  }

  function musicPoll() {
    if (document.hidden || state.musicPolling || !musicPaired()) return;
    state.musicPolling = true;
    var x = new XMLHttpRequest();
    function done(ok, obj) {
      state.musicPolling = false;
      state.musicLastOk = new Date().getTime();
      if (ok && obj && typeof obj === 'object') {
        state.musicFail = 0;
        var rx = new Date().getTime();
        if (rx - (state.musicSkewAt || 0) > 60000) { state.musicSkew = null; state.musicSkewAt = rx; }
        var rawTs = (obj.ts === null || obj.ts === undefined) ? 0 : Number(obj.ts);
        if (isFinite(rawTs) && rawTs > 1000000000000) {
          var rawOffset = rawTs - rx;
          if (state.musicSkew === null || rawOffset > state.musicSkew) state.musicSkew = rawOffset;
        }
        state.music = normalizeMusicState(obj);
        state.musicRx = rx;
      } else {
        state.musicFail++;
      }
      /* Schedule the next poll before rendering: a render error must never stop the sync. */
      scheduleMusicPoll(1000);
      try { renderMusic(); } catch (e) { /* keep polling */ }
      try { musicTick(); } catch (e2) { /* ignore one bad tick */ }
    }
    x.open('GET', state.musicBase + '/tvnow?k=' + encodeURIComponent(state.musicKey) + '&_=' + (new Date().getTime()), true);
    x.timeout = 2500;
    x.onload = function () {
      var obj = null;
      if (x.status === 200) { try { obj = JSON.parse(x.responseText); } catch (e) { obj = null; } }
      done(x.status === 200, obj);
    };
    x.onerror = x.ontimeout = function () { done(false, null); };
    try { x.send(); } catch (e) { done(false, null); }
  }

  // ------------------------------------------------------------------ start
  function init() {
    state.code = LS.get('code', '');
    if (!/^[a-z0-9]{6}$/.test(state.code)) { state.code = genCode(); LS.set('code', state.code); }
    var saved = null;
    try { saved = JSON.parse(LS.get('design', '')); } catch (e) { saved = null; }
    state.design = normalizeDesign(saved) || DEFAULT_DESIGN;
    loadLooks();
    try {
      var imgs = JSON.parse(LS.get('images', '{}'));
      state.images = (imgs && typeof imgs === 'object') ? imgs : {};
    } catch (e) { state.images = {}; }
    state.paired = LS.get('paired', '0') === '1';
    state.since = LS.get('since', '') || 'all';
    state.welcome = !state.paired;
    state.musicBase = LS.get('musicBase', '') || '';
    state.musicKey = LS.get('musicKey', '') || '';
    if (!musicPaired()) { state.musicBase = ''; state.musicKey = ''; }
    state.lastAct = new Date().getTime();

    if (state.lookActive >= 0 && state.looks[state.lookActive]) state.design = state.looks[state.lookActive].design;
    initVolume();
    fit();
    render();
    if (state.lookActive >= 0 && state.looks[state.lookActive]) { state.focus = 'pair'; restoreFocus(); }
    clockKick();
    setInterval(musicTick, 250);
    window.addEventListener('resize', fit);
    window.addEventListener('focus', clockKick);
    window.addEventListener('pageshow', clockKick);
    document.addEventListener('keydown', clockKick, true);
    setInterval(clockWatch, 3000);
    setInterval(ambientTick, 1000);
    setInterval(photoTick, 1000);
    setInterval(infoTick, 2000);
    try {
      if (window.tizen && tizen.time) {
        if (typeof tizen.time.setDateTimeChangeListener === 'function') tizen.time.setDateTimeChangeListener(function () { clockKick(); });
        if (typeof tizen.time.setTimezoneChangeListener === 'function') tizen.time.setTimezoneChangeListener(function () { clockKick(); });
      }
    } catch (e) { /* Time API not available */ }
    schedulePoll(500);
    if (musicPaired()) scheduleMusicPoll(300);
  }

  init();
})();
