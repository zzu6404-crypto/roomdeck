/* RoomDeck Studio 5.10.0 – UI logic. Native side: window.Android (Bridge in MainActivity).
 * Three tabs: Start (connect + remote), TV-App (pair, read-only preview, fullscreen editor with
 * element rail + flat inspector, tiles, TV menus, TV apps, send), Chat (assistant code).
 * On every scrollable surface there are no range inputs and no draggable preview elements;
 * numbers use −/+ steppers, dragging/resizing only works inside the fullscreen editor. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var APP_RE = /^[A-Za-z0-9_.]{3,100}$/;
  // 5.2.0: ArchiveTune tile (kind 'at') – link to the "Musik zusammen hören" session of the phone app.
  var AT_HOST_RE = /^[A-Za-z0-9.\-]{1,64}$/;
  var AT_SID_RE = /^[A-Za-z0-9_\-]{1,120}$/;
  var AT_KEY_RE = /^[\x21-\x7e]{1,200}$/;
  var IMG_RE = /^img\/[a-z0-9][a-z0-9-]{1,60}\.(jpg|jpeg|png)$/i;
  var PRESET_RE = /^preset:(aurora|midnight|sunset|ocean|forest|ember|blossom|frost)$/;
  var PRESETS = ['aurora', 'midnight', 'sunset', 'ocean', 'forest', 'ember', 'blossom', 'frost'];
  var INKS = ['white', 'warm', 'ice', 'mint', 'rose', 'gold'];
  var ACCENTS = ['mint', 'blue', 'pink', 'amber', 'violet', 'red', 'cyan', 'lime', 'orange', 'white'];
  var M_STYLES = ['glass', 'dark', 'none'];
  var M_RADII = ['soft', 'round', 'sharp'];
  // 5.1.0: extra TV-wide settings (clock look, tile look, background tone) – shared with RoomDeck TV 3.2.
  var CLOCK_FACES = ['sans', 'serif', 'mono', 'light', 'heavy', 'thin', 'black', 'slant', 'wide'];
  var CLOCK_WEAR = ['none', 'glass', 'pill', 'card', 'tv', 'neon', 'outline'];
  var TILE_TINTS = ['glass', 'dark', 'light', 'accent', 'tv'];
  var TILE_SHAPES = ['soft', 'round', 'sharp'];
  var TILE_ICON_SHAPES = ['soft', 'circle', 'square'];
  var TILE_ICON_SIZES = ['s', 'm', 'l'];
  // 5.6.0: Apple-TV focus – ring (default) or zoom (focused tile grows and lifts)
  var TILE_FOCUS = ['ring', 'zoom'];
  // 5.10.0: 20 new settings (tile gap, vignette, photo focus, info unit/scale …) – same keys as RoomDeck TV 3.11.0
  var TILE_GAPS = ['s', 'm', 'l'];
  var PHOTO_POS = ['center', 'top', 'bottom'];
  // 5.7.0: ambient screensaver (big clock over a slowly drifting background after an idle time)
  var AMBIENT_MIN = [1, 3, 5, 10];
  var BG_TONES = ['normal', 'warm', 'cool', 'vivid', 'bw'];
  var M_HEX = {
    mint: '#9cffd6', blue: '#8fb8ff', pink: '#ff9ecb', amber: '#ffd58a', violet: '#c7adff',
    red: '#ff9b8f', cyan: '#7fe7f5', lime: '#c8f57a', orange: '#ffb37a', white: '#ffffff'
  };
  // Music widgets (RoomDeck Music): shared with RoomDeck TV 3.0 – same keys, values and clamps.
  var DEFAULT_MUSIC = {
    player: { on: false, x: 96, y: 330, w: 680, h: 250, style: 'glass', ink: 'white', accent: 'mint', radius: 'soft', opacity: 100, cover: 'on', progress: 'on', controls: 'full', align: 'left', main: 'info' },
    lyrics: { on: false, x: 836, y: 330, w: 760, h: 430, style: 'glass', ink: 'white', accent: 'mint', radius: 'soft', opacity: 100, size: 44, align: 'left', look: 'soft', title: 'on' }
  };
  // 5.9.0: photo and info widgets – same keys and clamps as RoomDeck TV 3.10.0.
  var PHOTO_FITS = ['cover', 'contain'];
  var PHOTO_FRAMES = ['none', 'glass', 'white', 'black'];
  var INFO_KEYS = ['volume', 'temp', 'feels', 'weather', 'humidity', 'wind', 'time'];
  var DEFAULT_PHOTO = { on: false, x: 740, y: 360, w: 440, h: 300, fit: 'cover', frame: 'none', radius: 'soft', shadow: 'on', opacity: 100, slide: 0, focus: 'center', shuffle: 'off', items: [] };
  var DEFAULT_INFO = { on: false, x: 760, y: 70, w: 420, h: 380, style: 'glass', ink: 'white', accent: 'mint', radius: 'soft', opacity: 100, labels: 'on',
    icons: 'on', unit: 'c', scale: 100,
    items: { volume: 'on', temp: 'on', feels: 'off', weather: 'on', humidity: 'off', wind: 'off', time: 'off' }, place: '', lat: 0, lon: 0 };
  var DEFAULT_QUICK_HINT = 'PS5 öffnet die RoomDeck-TV-App direkt im HDMI-Bild. Ohne TV-App geht die Quellenliste auf.';

  var DEFAULT_DESIGN = {
    v: 2, bg: 'preset:aurora', dim: 'off',
    clock: 'on', clockX: 96, clockY: 62, clockScale: 1, clockStretch: 1, clockDate: 'separate',
    time: '24', seconds: 'off', ink: 'white', clockPad: 'on',
    date: 'short', dateX: 96, dateY: 240, dateScale: 1,
    tileSize: 'm', tileAlign: 'left', tileX: 0, tileY: 0, hideCode: false,
    clockFace: 'sans', clockShadow: 'on', clockLook: 'none', clockAccent: 'white',
    tileTint: 'glass', tileAccent: 'mint', tileShape: 'soft', tileLabels: 'on', tileIconShape: 'soft', tileIconSize: 'm', tileFocus: 'ring',
    tileGap: 'm', tileShadow: 'on', tileCaps: 'off',
    ambient: 'off', ambientMin: 5, ambDate: 'on', ambMove: 'on',
    bgBlur: 0, bgTone: 'normal', vignette: 'off',
    music: DEFAULT_MUSIC,
    photo: clone(DEFAULT_PHOTO), info: clone(DEFAULT_INFO),
    tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' }
    ]
  };
  var KNOWN_ICONS = {
    '111299001912': 'youtube',
    '3201907018807': 'netflix', '11101200001': 'netflix',
    '3201910019365': 'prime', '3201512006785': 'prime',
    '3201901017640': 'disney',
    '3201807016597': 'appletv',
    'org.tizen.browser': 'browser'
  };
  var APP_NAMES = {
    '111299001912': 'YouTube', '3201907018807': 'Netflix', '11101200001': 'Netflix',
    '3201910019365': 'Prime Video', '3201512006785': 'Prime Video',
    '3201901017640': 'Disney+', '3201807016597': 'Apple TV', 'org.tizen.browser': 'Internet'
  };
  var PALETTE = ['#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#10b981', '#06b6d4', '#eab308', '#ef4444'];
  // Icons scale with their box: every glyph is an SVG with a 100x100 viewBox.
  var SVG_FONT = 'Inter, Arial, Helvetica, sans-serif';
  var ICON_DEFS = {
    youtube: {
      cls: 'ic-youtube',
      html: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fff" d="M30 22c0-4.8 5.3-7.4 9.1-4.9l42 25.8c3.8 2.4 3.8 7.6 0 10l-42 25.8C35.3 81.4 30 78.8 30 74V22z"/></svg>'
    },
    netflix: { cls: 'ic-netflix', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="79" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="900" font-size="84" fill="#e50914">N</text></svg>' },
    prime: { cls: 'ic-prime', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="61" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="800" font-size="28" letter-spacing="-1.5" fill="#fff">prime</text></svg>' },
    disney: { cls: 'ic-disney', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="59" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="800" font-size="20" letter-spacing="-.6" fill="#fff">Disney+</text></svg>' },
    appletv: { cls: 'ic-appletv', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="66" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="800" font-size="40" fill="#fff">tv+</text></svg>' },
    browser: {
      cls: 'ic-browser',
      html: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="6.5"><circle cx="50" cy="50" r="33"/><ellipse cx="50" cy="50" rx="15" ry="33"/><path d="M17 50h66M21.5 32h57M21.5 68h57"/></g></svg>'
    },
    ps5: { cls: 'ic-ps5', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="65" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="800" font-size="33" letter-spacing="1" fill="#fff">PS5</text></svg>' },
    roomdeck: { cls: 'ic-roomdeck', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="64" text-anchor="middle" font-family="' + SVG_FONT + '" font-weight="800" font-size="32" letter-spacing="3" fill="#fff">RD</text></svg>' },
    archivetune: {
      cls: 'ic-archivetune',
      html: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fff" d="M37 66V27l33-6v37h-5.6V31L42.6 36v30z"/><circle cx="33" cy="66.5" r="9" fill="#fff"/><circle cx="66" cy="58" r="9" fill="#fff"/></svg>'
    },
    letter: { cls: '', html: '' }
  };
  var ICON_CHOICES = [
    { v: '', name: 'Auto' }, { v: 'preset:youtube', name: 'YouTube' }, { v: 'preset:ps5', name: 'PS5' }, { v: 'preset:archivetune', name: 'ArchiveTune' },
    { v: 'preset:netflix', name: 'Netflix' }, { v: 'preset:prime', name: 'Prime' }, { v: 'preset:disney', name: 'Disney+' },
    { v: 'preset:appletv', name: 'Apple TV' }, { v: 'preset:browser', name: 'Browser' }, { v: 'preset:letter', name: 'Buchstabe' },
    { v: 'own', name: 'Eigenes Bild' }
  ];
  // Darkify-Color-Icon-Bibliothek (js/icons-darkify.js): 97 TV-Apps, PNG als Data-URL eingebettet.
  var LIB_ICONS = (window.RD_DARKIFY_ICONS || []).slice();
  var LIB_BY_ID = {}, LIB_BY_APP = {};
  (function () {
    for (var i = 0; i < LIB_ICONS.length; i++) {
      var e = LIB_ICONS[i];
      LIB_BY_ID[e.id] = e;
      for (var j = 0; j < (e.pkgs || []).length; j++) LIB_BY_APP[String(e.pkgs[j]).toLowerCase()] = e;
      for (var t = 0; t < (e.tizen || []).length; t++) LIB_BY_APP[String(e.tizen[t]).toLowerCase()] = e;
    }
  })();
  var LIB_CATS = ['Alle', 'Streaming', 'TV & Mediatheken', 'Musik', 'Medien & Player', 'Gaming', 'Google & Alltag'];
  function libRef(e) { return 'img/darkify-' + e.id + '.png'; }
  function libMatchApp(app) { return LIB_BY_APP[String(app || '').trim().toLowerCase()] || null; }
  function libFold(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  }
  var CHIPS = [
    { cls: 'idle', text: 'Nicht verbunden' },
    { cls: 'wait', text: 'Verbinde …' },
    { cls: 'wait', text: 'Wartet auf Zulassen' },
    { cls: 'ok', text: 'TV verbunden' },
    { cls: 'err', text: 'Nicht verbunden' }
  ];

  // ------------------------------------------------------------------ native bridge / browser demo
  var A = window.Android;
  if (!A) {
    var demo = {
      code: 'k7m2qx9w3t', topic: 'rdb-k7m2qx9w3t', tvIp: '192.168.1.50', tvName: 'Wohnzimmer-TV', tvModel: 'QE55Q60T',
      power: 'on', ws: 3, wsDetail: 'Verbunden', discovering: false,
      found: [{ ip: '192.168.1.50', name: 'Wohnzimmer-TV', model: 'QE55Q60T' }],
      relay: 1, relayMode: 'live', relayDetail: 'Live verbunden', battery: 0, cameraOn: 0, cameraPerm: 0,
      cameraMsg: '', testing: 0, selftest: '', service: 1, version: '5.10.0',
      log: ['10:42:10  TV verbunden (192.168.1.50)'],
      tvCode: '', design: JSON.stringify(DEFAULT_DESIGN), lanIp: '192.168.1.23', lanPort: 8787, lanOn: 1,
      sending: 0, sendMsg: '', ps5Msg: '', images: {}, looks: [], looksActive: -1, looksSent: null,
      tvApps: '', tvAppsBusy: 0, tvAppsMsg: '',
      update: { state: 'idle', version: '', url: '', msg: '', progress: -1 }
    };
    window.__demoKeys = [];
    A = {
      getState: function () {
        return JSON.stringify({
          code: demo.code, topic: demo.topic, tvIp: demo.tvIp, tvName: demo.tvName, tvModel: demo.tvModel,
          power: demo.power, ws: demo.ws, wsDetail: demo.wsDetail, discovering: demo.discovering, found: demo.found,
          relay: demo.relay, relayMode: demo.relayMode, relayDetail: demo.relayDetail, battery: demo.battery,
          cameraOn: demo.cameraOn, cameraPerm: demo.cameraPerm, cameraMsg: demo.cameraMsg, testing: demo.testing,
          selftest: demo.selftest, service: demo.service, log: demo.log, version: demo.version
        });
      },
      getStudio: function () {
        return JSON.stringify({
          tvCode: demo.tvCode, design: demo.design, lanIp: demo.lanIp, lanPort: demo.lanPort, lanOn: demo.lanOn,
          sending: demo.sending, sendMsg: demo.sendMsg, ps5Msg: demo.ps5Msg,
          tvApps: demo.tvApps, tvAppsBusy: demo.tvAppsBusy, tvAppsMsg: demo.tvAppsMsg
        });
      },
      setIp: function (ip) {
        if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
        demo.tvIp = ip; demo.tvName = 'Wohnzimmer-TV'; demo.ws = 3; demo.wsDetail = 'Verbunden';
        demo.log.unshift('10:42:11  TV verbunden (' + ip + ')');
        return true;
      },
      connect: function () {}, disconnect: function () { demo.ws = 0; demo.wsDetail = 'Getrennt'; },
      discover: function () {
        demo.discovering = true;
        setTimeout(function () { demo.discovering = false; }, 700);
      },
      sendKey: function (k) { window.__demoKeys.push(k); demo.log.unshift('10:42:12  Taste ' + String(k).toUpperCase()); },
      openApp: function (n) { window.__demoKeys.push('open:' + n); demo.log.unshift('10:42:12  App geöffnet: ' + n); },
      newCode: function () { demo.code = 'p4x8nt2wq6'; demo.topic = 'rdb-' + demo.code; demo.log.unshift('10:42:13  Neuer Chat-Code erzeugt'); },
      askBattery: function () { demo.battery = 1; demo.log.unshift('10:42:14  Akku: nicht eingeschränkt'); },
      selfTest: function () {
        demo.selftest = 'Läuft …';
        setTimeout(function () { demo.selftest = 'Senden: OK (120 ms) | Abrufen: OK, 1 Nachricht(en) (140 ms) | Dienst: läuft | Kanal: live (Live verbunden) | Akku: frei'; }, 600);
      },
      mouseClick: function () { window.__demoKeys.push('mouse-click'); },
      openMouse: function () { window.__demoMouse = (window.__demoMouse || 0) + 1; },
      setCameraView: function (on) {
        demo.cameraOn = on ? 1 : 0; demo.cameraPerm = 1;
        demo.cameraMsg = on ? 'Kamera-Blick an: Fotos gehen in den Chat' : 'Kamera-Blick aus';
      },
      copy: function (t) { try { if (navigator.clipboard) navigator.clipboard.writeText(t); } catch (e) {} },
      getVersion: function () { return demo.version; },
      setTvCode: function (raw) {
        var c = String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (c.length < 4 || c.length > 10) return '';
        demo.tvCode = c; demo.sendMsg = '';
        return c.toUpperCase();
      },
      setDesign: function (json) {
        if (typeof json !== 'string' || json.charAt(0) !== '{') return false;
        demo.design = json; return true;
      },
      checkUpdate: function () {
        demo.update = { state: 'checking', version: '', url: '', msg: '', progress: -1 };
        setTimeout(function () {
          /* the browser demo only pretends an update exists when the test sets window.__demoUpdate */
          demo.update = window.__demoUpdate
            ? { state: 'available', version: '5.9.0', url: 'https://github.com/zzu6404-crypto/roomdeck/releases/latest', msg: 'Version 5.9.0 ist da.', progress: -1 }
            : { state: 'none', version: '', url: '', msg: '', progress: -1 };
        }, 250);
        return JSON.stringify(demo.update);
      },
      getUpdate: function () { return JSON.stringify(demo.update); },
      applyUpdate: function () {
        if (demo.update.state === 'available') {
          demo.update = { state: 'downloading', version: demo.update.version, url: '', msg: '', progress: 45 };
          setTimeout(function () {
            demo.update = { state: 'installing', version: demo.update.version, url: '', msg: 'Bestätige die Installation im nächsten Fenster.', progress: 100 };
          }, 350);
        }
        return JSON.stringify(demo.update);
      },
      getLooks: function () { return JSON.stringify(demo.looks || []); },
      setLooks: function (json, active) { demo.looks = parseJson(json) || []; demo.looksActive = active; return true; },
      getLooksActive: function () { return String(demo.looksActive == null ? -1 : demo.looksActive); },
      sendLooks: function (json) { demo.looksSent = parseJson(json); return true; },
      saveImage: function (name, dataUrl) {
        if (!/^[a-z0-9][a-z0-9-]{1,40}\.(jpg|png)$/.test(String(name || '')) || !dataUrl) return false;
        demo.images[name] = dataUrl; return true;
      },
      getImage: function (name) { return demo.images[name] || ''; },
      tvApps: function () {
        if (demo.tvAppsBusy) return true;
        demo.tvAppsBusy = 1; demo.tvAppsMsg = 'Suche Apps auf dem Fernseher …'; demo.tvApps = '';
        setTimeout(function () {
          demo.tvAppsBusy = 0;
          demo.tvApps = JSON.stringify([
            { id: '111299001912', name: 'YouTube' },
            { id: '3201907018807', name: 'Netflix' },
            { id: '3201910019365', name: 'Prime Video' },
            { id: '3202301029760', name: 'WOW' },
            { id: 'org.tizen.browser', name: 'Internet' }
          ]);
          demo.tvAppsMsg = '5 Apps auf dem Fernseher gefunden.';
          demo.log.unshift('10:42:15  TV-Apps geladen: 5');
        }, 600);
        return true;
      },
      sendDesign: function () {
        if (!demo.tvCode) { demo.sendMsg = 'Zuerst den TV-Code eintragen.'; return; }
        demo.sending = 1; demo.sendMsg = 'Wird gesendet …';
        setTimeout(function () {
          demo.sending = 0;
          demo.sendMsg = 'Gesendet. Der TV aktualisiert sich in wenigen Sekunden.';
          demo.log.unshift('10:42:16  Design an TV gesendet');
        }, 700);
      },
      openPs5: function (hdmi) {
        var port = hdmi >= 1 && hdmi <= 4 ? hdmi : 1;
        if (!demo.tvIp) { demo.ps5Msg = 'Erst den Fernseher verbinden.'; return; }
        if (!demo.tvCode) {
          demo.ps5Msg = 'Quellenliste geöffnet – HDMI ' + port + ' wählen. Mit TV-Code öffnet PS5 direkt.';
          return;
        }
        demo.ps5Msg = 'RoomDeck TV wird geöffnet …';
        setTimeout(function () { demo.ps5Msg = 'RoomDeck TV öffnet HDMI ' + port + ' in wenigen Sekunden.'; }, 800);
      }
    };
    window.Android = A;
  }

  // ------------------------------------------------------------------ state
  var S = null;              // bridge state (getState)
  var ST = null;             // studio state (getStudio)
  var design = clone(DEFAULT_DESIGN);
  var imgCache = {};         // 'img/name.jpg' -> data URL
  var imgVersion = 0;
  var studioInit = false;
  var pairEditing = false;
  var editing = null;        // { index, tile }
  var edLibCat = 'Alle', edLibQuery = '';
  var activeTab = 'start';
  var lastFound = '', lastLog = '', lastCode = '', copiedTimer = 0;
  var lastBgSig = '', lastTileSig = '', lastAppsSig = '';
  var pvDrag = null;
  var fullEdit = false, selEl = 'clock', lastRailSig = '';
  var toastTimer = 0;
  var looks = [];       // [{ name, design, sig }] – complete TV pictures saved under a name
  var lookCur = -1;
  var looksSig = '';
  // 5.6.0: undo/redo for the fullscreen editor (snapshots of the normalized design, max 40 steps)
  var HIST = { undo: [], redo: [], cur: '', at: 0, key: '' };
  var CLOCK_PRESETS = {
    apple: { label: 'Apple-TV', set: { clockLook: 'tv', clockFace: 'wide', clockAccent: 'white', clockShadow: 'off', clockDate: 'separate', ink: 'white' } },
    neon: { label: 'Neon', set: { clockLook: 'neon', clockFace: 'slant', clockAccent: 'pink', clockShadow: 'on' } },
    kino: { label: 'Kino', set: { clockLook: 'card', clockFace: 'serif', clockAccent: 'amber', clockShadow: 'on', ink: 'warm' } },
    minimal: { label: 'Minimal', set: { clockLook: 'none', clockFace: 'thin', clockShadow: 'off', ink: 'white' } }
  };

  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast on';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, ms || 2600);
  }
  function parseJson(s) { try { return JSON.parse(s); } catch (e) { return null; } }

  // ------------------------------------------------------------------ design model
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function clampNum(v, lo, hi, dflt) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    if (isNaN(n) || !isFinite(n)) return dflt;
    if (n < lo) n = lo;
    if (n > hi) n = hi;
    return n;
  }
  // Same link parser as RoomDeck TV 3.3.0: archivetune://together?host=..&port=..&sid=..&key=..,
  // ws/wss/http/https URLs or the compact form host|port|sid|key. Returns null when unusable.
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
    var s = String(raw == null ? '' : raw).replace(/^\s+|\s+$/g, '');
    if (!s || s.length > 600) return null;
    var host = '', port = 0, sid = '', key = '', scheme = 'ws', m, q, parts, hp, ci;
    m = /^archivetune:\/\/together\?([^#]*)$/i.exec(s);
    if (m) {
      q = atQuery(m[1]);
      host = String(q.host || '').replace(/^\s+|\s+$/g, ''); port = parseInt(q.port, 10);
      sid = String(q.sid || '').replace(/^\s+|\s+$/g, ''); key = String(q.key || '').replace(/^\s+|\s+$/g, '');
    } else if ((m = /^(wss?|https?):\/\/([^\/\s?#]+)(?:\/[^\s?#]*)?(?:\?([^\s#]*))?/i.exec(s))) {
      scheme = /^(wss|https)$/i.test(m[1]) ? 'wss' : 'ws';
      hp = m[2]; ci = hp.lastIndexOf(':');
      if (ci > 0 && /^\d+$/.test(hp.substring(ci + 1))) { host = hp.substring(0, ci); port = parseInt(hp.substring(ci + 1), 10); }
      else { host = hp; port = scheme === 'wss' ? 443 : 80; }
      q = atQuery(m[3] || '');
      sid = String(q.sid || '').replace(/^\s+|\s+$/g, ''); key = String(q.key || '').replace(/^\s+|\s+$/g, '');
    } else {
      parts = s.replace(/\s+/g, '').split('|');
      if (parts.length === 4) { host = parts[0]; port = parseInt(parts[1], 10); sid = parts[2]; key = parts[3]; }
    }
    host = String(host || '').replace(/^\s+|\s+$/g, '');
    if (!AT_HOST_RE.test(host)) return null;
    if (!(port >= 1 && port <= 65535)) return null;
    if (!AT_SID_RE.test(String(sid || ''))) return null;
    if (!AT_KEY_RE.test(String(key || ''))) return null;
    return { host: host, port: port, sid: sid, key: key, ws: scheme + '://' + host + ':' + port + '/together' };
  }
  function normalizeDesign(raw) {
    if (!raw || typeof raw !== 'object' || !raw.tiles || typeof raw.tiles.length !== 'number') return clone(DEFAULT_DESIGN);
    var d = clone(DEFAULT_DESIGN);
    d.tiles = [];
    if (PRESET_RE.test(String(raw.bg || '')) || IMG_RE.test(String(raw.bg || ''))) d.bg = String(raw.bg);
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
    d.hideCode = (raw.hideCode === true || raw.hideCode === 'on' || raw.hideCode === 1);
    if (CLOCK_FACES.indexOf(String(raw.clockFace || '')) >= 0) d.clockFace = String(raw.clockFace);
    if (raw.clockShadow === 'off') d.clockShadow = 'off';
    if (CLOCK_WEAR.indexOf(String(raw.clockLook || '')) >= 0) d.clockLook = String(raw.clockLook);
    if (ACCENTS.indexOf(String(raw.clockAccent || '')) >= 0) d.clockAccent = String(raw.clockAccent);
    if (TILE_TINTS.indexOf(String(raw.tileTint || '')) >= 0) d.tileTint = String(raw.tileTint);
    if (ACCENTS.indexOf(String(raw.tileAccent || '')) >= 0) d.tileAccent = String(raw.tileAccent);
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
    for (var i = 0; i < raw.tiles.length && d.tiles.length < 9; i++) {
      var t = raw.tiles[i] || {};
      var kind = t.kind === 'hdmi' ? 'hdmi' : (t.kind === 'at' ? 'at' : 'app');
      var icon = String(t.icon || '');
      if (!(/^preset:[a-z0-9]{1,20}$/.test(icon) || IMG_RE.test(icon))) icon = '';
      var tile = {
        id: String(t.id || ('t' + i)).slice(0, 40),
        label: String(t.label == null ? 'App' : t.label).slice(0, 26),
        kind: kind, icon: icon
      };
      if (kind === 'hdmi') {
        var p = parseInt(t.hdmi, 10);
        tile.hdmi = (p >= 1 && p <= 4) ? p : 1;
      } else if (kind === 'at') {
        tile.link = String(t.link || '').replace(/^\s+|\s+$/g, '').slice(0, 600);
      } else {
        tile.app = String(t.app || '').replace(/^\s+|\s+$/g, '');
      }
      d.tiles.push(tile);
    }
    d.music = normalizeMusic(raw.music);
    d.photo = normalizePhoto(raw.photo);
    d.info = normalizeInfo(raw.info);
    return d;
  }

  // 5.9.0: photo widget – 1 to 8 photos (img/... references), frame, fit, corners, shadow, optional slideshow.
  function normalizePhoto(raw) {
    var p = clone(DEFAULT_PHOTO);
    if (!raw || typeof raw !== 'object') return p;
    p.on = (raw.on === true || raw.on === 'on' || raw.on === 1);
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

  // 5.9.0: info widget – TV volume/mute (read on the TV) and weather values (open-meteo for the place picked here).
  function normalizeInfo(raw) {
    var o = clone(DEFAULT_INFO);
    if (!raw || typeof raw !== 'object') return o;
    o.on = (raw.on === true || raw.on === 'on' || raw.on === 1);
    o.x = Math.round(clampNum(raw.x, -300, 2200, 760));
    o.y = Math.round(clampNum(raw.y, -200, 1300, 70));
    o.w = Math.round(clampNum(raw.w, 280, 1920, 420));
    o.h = Math.round(clampNum(raw.h, 120, 1080, 380));
    if (M_STYLES.indexOf(raw.style) >= 0) o.style = raw.style;
    if (INKS.indexOf(raw.ink) >= 0) o.ink = raw.ink;
    if (ACCENTS.indexOf(raw.accent) >= 0) o.accent = raw.accent;
    if (M_RADII.indexOf(raw.radius) >= 0) o.radius = raw.radius;
    o.opacity = Math.round(clampNum(raw.opacity, 40, 100, 100));
    if (raw.labels === 'off') o.labels = 'off';
    if (raw.icons === 'off') o.icons = 'off';
    if (raw.unit === 'f') o.unit = 'f';
    o.scale = Math.round(clampNum(raw.scale, 70, 130, 100));
    var it = (raw.items && typeof raw.items === 'object') ? raw.items : null;
    if (it) for (var i = 0; i < INFO_KEYS.length; i++) { var k = INFO_KEYS[i]; o.items[k] = (it[k] === 'on' || it[k] === true || it[k] === 1) ? 'on' : 'off'; }
    o.place = String(raw.place == null ? '' : raw.place).replace(/^\s+|\s+$/g, '').slice(0, 40);
    var la = Number(raw.lat), lo = Number(raw.lon);
    if (isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180 && !(la === 0 && lo === 0)) {
      o.lat = Math.round(la * 10000) / 10000; o.lon = Math.round(lo * 10000) / 10000;
    }
    return o;
  }

  // Music widgets: missing/old -> defaults (both off); values are clamped exactly like RoomDeck TV 3.0.
  function normalizeMusic(raw) {
    var m = clone(DEFAULT_MUSIC);
    if (!raw || typeof raw !== 'object') return m;
    var p = (raw.player && typeof raw.player === 'object') ? raw.player : {};
    var l = (raw.lyrics && typeof raw.lyrics === 'object') ? raw.lyrics : {};
    m.player.on = (p.on === true || p.on === 1 || p.on === 'on');
    m.player.x = Math.round(clampNum(p.x, -300, 2200, 96));
    m.player.y = Math.round(clampNum(p.y, -200, 1300, 330));
    m.player.w = Math.round(clampNum(p.w, 300, 1920, 680));
    m.player.h = Math.round(clampNum(p.h, 120, 1080, 250));
    if (M_STYLES.indexOf(p.style) >= 0) m.player.style = p.style;
    if (INKS.indexOf(p.ink) >= 0) m.player.ink = p.ink;
    if (ACCENTS.indexOf(p.accent) >= 0) m.player.accent = p.accent;
    if (M_RADII.indexOf(p.radius) >= 0) m.player.radius = p.radius;
    m.player.opacity = Math.round(clampNum(p.opacity, 40, 100, 100));
    if (p.cover === 'off') m.player.cover = 'off';
    if (p.progress === 'off') m.player.progress = 'off';
    if (p.controls === 'min' || p.controls === 'off') m.player.controls = p.controls;
    if (p.align === 'center') m.player.align = 'center';
    if (p.main === 'controls' || p.main === 'progress') m.player.main = p.main;
    m.lyrics.on = (l.on === true || l.on === 1 || l.on === 'on');
    m.lyrics.x = Math.round(clampNum(l.x, -300, 2200, 836));
    m.lyrics.y = Math.round(clampNum(l.y, -200, 1300, 330));
    m.lyrics.w = Math.round(clampNum(l.w, 300, 1920, 760));
    m.lyrics.h = Math.round(clampNum(l.h, 200, 1080, 430));
    if (M_STYLES.indexOf(l.style) >= 0) m.lyrics.style = l.style;
    if (INKS.indexOf(l.ink) >= 0) m.lyrics.ink = l.ink;
    if (ACCENTS.indexOf(l.accent) >= 0) m.lyrics.accent = l.accent;
    if (M_RADII.indexOf(l.radius) >= 0) m.lyrics.radius = l.radius;
    m.lyrics.opacity = Math.round(clampNum(l.opacity, 40, 100, 100));
    m.lyrics.size = Math.round(clampNum(l.size, 28, 72, 44));
    if (l.align === 'center') m.lyrics.align = 'center';
    if (l.look === 'clear') m.lyrics.look = 'clear';
    if (l.title === 'off') m.lyrics.title = 'off';
    return m;
  }

  // ------------------------------------------------------------------ saved looks (5.3.0)
  function lookSig(d) {
    var c = clone(d);
    delete c.looks; delete c.lookActive;
    var str = JSON.stringify(c), h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000007;
    return h;
  }
  function loadLooks() {
    try { looks = parseJson(A.getLooks()) || []; } catch (e) { looks = []; }
    if (!looks || typeof looks.length !== 'number') looks = [];
    var a = 0;
    try { a = parseInt(A.getLooksActive(), 10); } catch (e2) { a = -1; }
    lookCur = (a >= 0 && a < looks.length) ? a : -1;
  }
  function saveLooks(msg) {
    var out = [];
    for (var i = 0; i < looks.length; i++) out.push({ name: looks[i].name, design: looks[i].design, sig: looks[i].sig || lookSig(looks[i].design) });
    var ok = false;
    try { ok = A.setLooks(JSON.stringify(out), lookCur); } catch (e) { ok = false; }
    if (!ok) toast('Looks konnten nicht gespeichert werden.');
    if (msg) toast(msg);
  }
  // 5.6.0: ready-made looks (templates) – one tap sets a complete TV picture; saving as a look stays optional.
  var LOOK_TEMPLATES = [
    { id: 'apple', name: 'Apple-TV', design: { bg: 'preset:midnight', dim: 'soft', clockLook: 'tv', clockAccent: 'white', clockFace: 'wide', clockShadow: 'off', tileTint: 'tv', tileFocus: 'zoom', tileIconShape: 'soft', tileIconSize: 'l', tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'netflix', label: 'Netflix', kind: 'app', app: '3201907018807', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' } ] } },
    { id: 'neon', name: 'Neon', design: { bg: 'preset:midnight', dim: 'soft', clockLook: 'neon', clockAccent: 'pink', clockFace: 'wide', tileTint: 'tv', tileFocus: 'zoom', tileIconShape: 'circle', tileIconSize: 'm', tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'netflix', label: 'Netflix', kind: 'app', app: '3201907018807', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' } ] } },
    { id: 'kino', name: 'Kino', design: { bg: 'preset:ember', dim: 'strong', clockLook: 'card', clockAccent: 'amber', clockFace: 'serif', ink: 'warm', tileTint: 'dark', tileShape: 'round', tileFocus: 'ring', tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' } ] } },
    { id: 'ruhig', name: 'Ruhig', design: { bg: 'preset:ocean', dim: 'soft', clockLook: 'glass', clockAccent: 'white', clockFace: 'light', clockShadow: 'off', tileTint: 'glass', tileFocus: 'zoom', tileIconShape: 'circle', tileIconSize: 's', tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' } ] } },
    { id: 'ambient', name: 'Ambient', design: { bg: 'preset:forest', dim: 'soft', clockLook: 'tv', clockAccent: 'mint', clockFace: 'wide', clockShadow: 'off', tileTint: 'tv', tileFocus: 'zoom', tileIconShape: 'circle', tileIconSize: 'l', ambient: 'on', ambientMin: 3, tiles: [
      { id: 'youtube', label: 'YouTube', kind: 'app', app: '111299001912', icon: '' },
      { id: 'netflix', label: 'Netflix', kind: 'app', app: '3201907018807', icon: '' },
      { id: 'ps5', label: 'PS5', kind: 'hdmi', hdmi: 1, icon: '' } ] } }
  ];
  function applyTemplate(id) {
    var t = null;
    for (var i = 0; i < LOOK_TEMPLATES.length; i++) if (LOOK_TEMPLATES[i].id === id) t = LOOK_TEMPLATES[i];
    if (!t) return;
    design = normalizeDesign(clone(t.design));
    lookCur = -1;
    persistDesign();
    sendLooks();
    if (ST) renderStudio(ST); else renderPreview();
    toast('Vorlage „' + t.name + '“ geladen. Speichere sie als Look oder sende sie an den TV.');
  }
  /* 5.8.0: a template chip is marked while the design matches that template. */
  function tplVal(v) {
    if (v && typeof v === 'object') {
      if (Object.prototype.toString.call(v) === '[object Array]') {
        var a = [];
        for (var i = 0; i < v.length; i++) a.push(tplVal(v[i]));
        return a;
      }
      var o = {}, ks = Object.keys(v).sort();
      for (var j = 0; j < ks.length; j++) o[ks[j]] = tplVal(v[ks[j]]);
      return o;
    }
    return v;
  }
  function templateActive(t) {
    var T = t.design;
    for (var k in T) {
      if (!Object.prototype.hasOwnProperty.call(T, k)) continue;
      if (JSON.stringify(tplVal(T[k])) !== JSON.stringify(tplVal(design[k]))) return false;
    }
    return true;
  }
  function syncTemplates() {
    var wrap = $('lookTpl');
    if (!wrap) return;
    var btns = wrap.querySelectorAll('[data-tpl]');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-tpl'), on = false;
      for (var j = 0; j < LOOK_TEMPLATES.length; j++) if (LOOK_TEMPLATES[j].id === id && templateActive(LOOK_TEMPLATES[j])) on = true;
      if (on) btns[i].classList.add('on'); else btns[i].classList.remove('on');
    }
  }
  function applyLook(i) {
    var it = looks[i];
    if (!it) return;
    design = normalizeDesign(clone(it.design));
    lookCur = i;
    persistDesign();
    saveLooks('Look „' + it.name + '“ geladen. Jetzt „An TV senden“ für den Fernseher.');
    sendLooks();
    if (ST) renderStudio(ST);
  }
  function saveCurrentLook() {
    var inp = $('look-name');
    var name = String((inp && inp.value) || '').replace(/\s+/g, ' ').trim().slice(0, 26);
    if (!name) { toast('Bitte einen Namen eingeben, z. B. Herbst.'); if (inp) inp.focus(); return; }
    var sg = lookSig(design), idx = -1;
    for (var i = 0; i < looks.length; i++) if (looks[i].name.toLowerCase() === name.toLowerCase()) { idx = i; break; }
    var entry = { name: name, design: normalizeDesign(clone(design)), sig: sg };
    if (idx >= 0) looks[idx] = entry; else looks.push(entry);
    lookCur = looks.indexOf(entry);
    if (inp) inp.value = '';
    saveLooks('Look „' + name + '“ gespeichert.');
    sendLooks();
    if (ST) renderStudio(ST);
  }
  function removeLook(i) {
    if (!looks[i]) return;
    var name = looks[i].name;
    looks.splice(i, 1);
    if (lookCur > i) lookCur--; else if (lookCur === i) lookCur = -1;
    saveLooks('Look „' + name + '“ gelöscht.');
    sendLooks();
    if (ST) renderStudio(ST);
  }
  /* Send the look list to the TV: names, complete designs and the small images they use. */
  function sendLooks() {
    if (!ST || !ST.tvCode) return;
    var out = [], imgs = {};
    for (var i = 0; i < looks.length; i++) {
      var d = normalizeDesign(clone(looks[i].design));
      out.push({ name: looks[i].name, design: d, sig: lookSig(d) });
      var refs = [];
      if (String(d.bg).indexOf('img/') === 0) refs.push(d.bg);
      for (var t = 0; t < d.tiles.length; t++) if (String(d.tiles[t].icon || '').indexOf('img/') === 0) refs.push(d.tiles[t].icon);
      var phs = (d.photo && d.photo.items) || [];
      for (var p = 0; p < phs.length; p++) if (refs.indexOf(phs[p]) < 0) refs.push(phs[p]);
      for (var r = 0; r < refs.length; r++) {
        var data = imgCache[refs[r]] || '';
        if (!data) { try { data = A.getImage(refs[r].substring(4)) || ''; } catch (e) { data = ''; } }
        if (data && data.length <= 700000 && JSON.stringify(imgs).length + data.length < 1400000) imgs[refs[r]] = data;
      }
    }
    try { A.sendLooks(JSON.stringify({ looks: out, active: lookCur, images: imgs })); } catch (e) { /* TV sync is best effort */ }
  }
  function lookThumb(d) {
    var b = String(d.bg || '');
    if (b.indexOf('img/') === 0 && imgCache[b]) return 'background-image:url(\'' + imgCache[b] + '\')';
    var pm = /^preset:([a-z]+)$/.exec(b);
    var pn = (pm && PRESETS.indexOf(pm[1]) >= 0) ? pm[1] : 'aurora';
    return 'background-image:linear-gradient(140deg,#0b1024,#22305c);';
  }
  function renderLooks() {
    var box = $('looksList');
    if (!box) return;
    var sig = JSON.stringify(looks) + '|' + lookCur + '|' + imgVersion;
    if (sig === looksSig) return;
    looksSig = sig;
    var html = '';
    for (var i = 0; i < looks.length; i++) {
      var d = normalizeDesign(clone(looks[i].design));
      html += '<div class="look-row' + (i === lookCur ? ' on' : '') + '" data-look-row="' + i + '">'
        + '<i class="look-thumb pvp-' + (String(d.bg).indexOf('preset:') === 0 ? String(d.bg).split(':')[1] : 'own') + '" style="' + lookThumb(d) + '"></i>'
        + '<button type="button" class="look-name" data-look-use="' + i + '">' + esc(looks[i].name) + '<small>' + (i === lookCur ? 'Gerade aktiv' : 'Antippen zum Wechseln') + '</small></button>'
        + '<button type="button" class="btn ghost sm look-del" data-look-del="' + i + '" aria-label="Look löschen">Löschen</button></div>';
    }
    box.innerHTML = html;
    if ($('looksPill')) $('looksPill').textContent = looks.length + (looks.length === 1 ? ' gespeichert' : ' gespeichert');
    if ($('looks-hint')) $('looks-hint').textContent = looks.length
      ? 'Antippen wechselt das ganze TV-Bild. „An TV senden“ bringt die Looks auch auf den Fernseher (dort: OK auf den TV-Code).'
      : 'Noch keine Looks gespeichert.';
  }

  function snapDesign() { return JSON.stringify(normalizeDesign(clone(design))); }
  function saveDesignNative() {
    var ok = false;
    try { ok = A.setDesign(JSON.stringify(design)); } catch (e) { ok = false; }
    if (!ok) toast('Design konnte nicht gespeichert werden.');
  }
  function histReset() {
    HIST.undo = []; HIST.redo = []; HIST.cur = snapDesign(); HIST.at = 0; HIST.key = '';
    syncHist();
  }
  /* Quick repeats of the same control (holding −/+, e.g. coal = 'step:clockScale') collapse into one undo step;
     every other change is its own step. */
  function histRecord(coal) {
    var snap = snapDesign();
    if (snap === HIST.cur) return;
    var now = Date.now();
    var sameBurst = !!(coal && coal === HIST.key && now - HIST.at < 450);
    if (!sameBurst && HIST.cur) { HIST.undo.push(HIST.cur); if (HIST.undo.length > 40) HIST.undo.shift(); }
    HIST.cur = snap; HIST.redo = []; HIST.at = now; HIST.key = coal || '';
    syncHist();
  }
  function syncHist() {
    var u = $('fsUndo'), r = $('fsRedo');
    if (u) u.disabled = !HIST.undo.length;
    if (r) r.disabled = !HIST.redo.length;
  }
  function histGo(undo) {
    var from = undo ? HIST.undo : HIST.redo, to = undo ? HIST.redo : HIST.undo;
    if (!from.length) return false;
    to.push(snapDesign());
    var prev = from.pop();
    design = normalizeDesign(parseJson(prev)) || clone(DEFAULT_DESIGN);
    HIST.cur = snapDesign(); HIST.at = 0; HIST.key = '';
    syncLookCur();
    saveDesignNative();
    if (ST) renderStudio(ST); else renderPreview();
    if (fullEdit) { renderInspector(); syncRail(); }
    syncHist();
    return true;
  }
  function doUndo() { if (histGo(true)) toast('Rückgängig'); }
  function doRedo() { if (histGo(false)) toast('Wiederholen'); }
  function persistDesign(coal) {
    histRecord(coal);
    saveDesignNative();
  }

  function loadImageRefs(cb) {
    var refs = [];
    if (String(design.bg).indexOf('img/') === 0) refs.push(design.bg);
    for (var i = 0; i < design.tiles.length; i++) {
      var ic = String(design.tiles[i].icon || '');
      if (ic.indexOf('img/') === 0 && refs.indexOf(ic) < 0) refs.push(ic);
    }
    var phItems = (design.photo && design.photo.items) || [];
    for (var pi = 0; pi < phItems.length; pi++) if (refs.indexOf(phItems[pi]) < 0) refs.push(phItems[pi]);
    var changed = false;
    for (var j = 0; j < refs.length; j++) {
      if (imgCache[refs[j]]) continue;
      var data = '';
      try { data = A.getImage(refs[j].substring(4)) || ''; } catch (e) { data = ''; }
      if (data) { imgCache[refs[j]] = data; changed = true; }
    }
    if (changed) imgVersion++;
    if (cb) cb();
  }

  // ------------------------------------------------------------------ icons
  function iconBoxHtml(tile, px) {
    var icon = String(tile && tile.icon || '');
    var base = 'width:' + px + 'px;height:' + px + 'px;border-radius:' + Math.round(px * 0.3) + 'px;font-size:' + Math.round(px * 0.56) + 'px;';
    var m = /^preset:([a-z0-9]+)$/.exec(icon);
    var name = m ? m[1] : '';
    if (!name && icon.indexOf('img/') === 0) {
      var data = imgCache[icon];
      if (data) return '<span class="icbox" style="' + base + '"><img src="' + data + '" alt=""></span>';
      name = 'letter';
    }
    if (!name) {
      if (tile && tile.kind === 'hdmi') name = 'ps5';
      else if (tile && tile.kind === 'at') name = 'archivetune';
      else name = KNOWN_ICONS[String(tile && tile.app || '')] || 'letter';
    }
    var def = ICON_DEFS[name] || ICON_DEFS.letter;
    var inner = def.html, extra = '';
    if (name === 'letter') {
      var label = String(tile && tile.label || '?').replace(/^\s+|\s+$/g, '') || '?';
      var h = 0;
      for (var i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) % 9973;
      extra = 'background:linear-gradient(150deg,' + PALETTE[h % PALETTE.length] + ',' + PALETTE[(h + 3) % PALETTE.length] + ');';
      inner = '<span class="t">' + esc(label.charAt(0).toUpperCase()) + '</span>';
    }
    return '<span class="icbox ' + def.cls + '" style="' + base + extra + '">' + inner + '</span>';
  }

  function tileSub(t) {
    if (t.kind === 'hdmi') return 'HDMI ' + (t.hdmi || 1) + ' · öffnet direkt';
    if (t.kind === 'at') return parseAtLink(t.link) ? 'ArchiveTune · Musik zusammen hören' : 'ArchiveTune · Link fehlt';
    var name = APP_NAMES[t.app];
    if (name) return name + ' · ' + t.app;
    if (t.app) return 'App · ' + t.app;
    return 'App · App-ID fehlt';
  }

  // ------------------------------------------------------------------ render: TV-App tab
  function updateBgPicker() {
    if (!$('bgpicker')) return;
    var btns = document.querySelectorAll('#bgpicker [data-bg]');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', design.bg === btns[i].getAttribute('data-bg'));
    var own = $('bg-own'), sw = $('bg-own-sw');
    if (!own || !sw) return;
    var isOwn = String(design.bg).indexOf('img/') === 0;
    own.classList.toggle('on', isOwn);
    sw.classList.toggle('has', isOwn);
    if (isOwn && imgCache[design.bg]) sw.style.backgroundImage = 'url("' + imgCache[design.bg] + '")';
    else sw.style.backgroundImage = '';
  }

  function renderTileList() {
    if (!$('tilelist')) return;
    var html = '';
    for (var i = 0; i < design.tiles.length; i++) {
      var t = design.tiles[i];
      html += '<div class="tilerow" data-i="' + i + '" role="button" tabindex="0">'
        + iconBoxHtml(t, 46)
        + '<span class="tinfo"><strong>' + esc(t.label) + '</strong><small>' + esc(tileSub(t)) + '</small></span>'
        + '<span class="tmove">'
        + '<button type="button" data-move="-1" aria-label="Nach oben"' + (i === 0 ? ' disabled' : '') + '>↑</button>'
        + '<button type="button" data-move="1" aria-label="Nach unten"' + (i === design.tiles.length - 1 ? ' disabled' : '') + '>↓</button>'
        + '</span></div>';
    }
    $('tilelist').innerHTML = html || '<p class="hint">Noch keine Kacheln. Füge unten YouTube, PS5 oder eine eigene App hinzu.</p>';
    if ($('tilecount')) $('tilecount').textContent = design.tiles.length + (design.tiles.length === 1 ? ' Kachel' : ' Kacheln');
  }

  function markSeg(id, attr, val) {
    var bs = document.querySelectorAll('#' + id + ' [' + attr + ']');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute(attr) === val);
  }
  function formatNow(d, now) {
    var daysShort = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
    var daysLong = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    var monthsShort = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
    var monthsLong = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    var h = now.getHours(), ampm = '', timeText;
    if (d.time === '12') {
      ampm = h < 12 ? 'AM' : 'PM';
      h = h % 12;
      if (h === 0) h = 12;
      timeText = h + ':' + pad2(now.getMinutes());
    } else {
      timeText = (d.clockPad === 'off' ? String(h) : pad2(h)) + ':' + pad2(now.getMinutes());
    }
    if (d.seconds === 'on') timeText += ':' + pad2(now.getSeconds());
    var dateText = '';
    if (d.date === 'long') dateText = daysLong[now.getDay()] + ', ' + now.getDate() + '. ' + monthsLong[now.getMonth()];
    else if (d.date === 'short') dateText = daysShort[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'wdshort') dateText = daysLong[now.getDay()] + ', ' + now.getDate() + '. ' + monthsShort[now.getMonth()];
    else if (d.date === 'num') dateText = pad2(now.getDate()) + '.' + pad2(now.getMonth() + 1) + '.' + now.getFullYear();
    else if (d.date === 'weekday') dateText = daysLong[now.getDay()];
    return { time: timeText, ampm: ampm, date: dateText };
  }
  function clockPreview() {
    var txt = 'Auf dem TV z. B.: ' + (design.time === '12' ? '5:10 PM' : '17:10');
    if (design.seconds === 'on') txt += ' (mit Sekunden)';
    if (design.date === 'num') txt += ' · 24.12.2026';
    else if (design.date === 'short' || design.date === 'long' || design.date === 'weekday') txt += ' · ' + formatNow(design, new Date()).date;
    else txt += ' · ohne Datum';
    return txt;
  }

  // ------------------------------------------------------------------ live preview (same look as RoomDeck TV)
  function pvScale() {
    var box = $('pvBox');
    var w = box ? box.clientWidth : 0;
    return (w > 0) ? w / 1920 : 1;
  }
  function pvFit() {
    var stage = $('pvStage');
    var s = pvScale();
    if (stage) {
      stage.style.webkitTransform = 'scale(' + s + ')';
      stage.style.transform = 'scale(' + s + ')';
    }
    return s;
  }
  function renderPreviewClock() {
    if (!design) return;
    var f = formatNow(design, new Date());
    $('pvTimeText').textContent = f.time;
    $('pvAmpm').textContent = f.ampm;
    $('pvAmpm').style.display = f.ampm ? 'inline-block' : 'none';
    $('pvDateText').textContent = f.date;
  }

  // ------------------------------------------------------------------ music widgets in the preview (same look as RoomDeck TV 3.0)
  var DEMO_LYRICS = [
    { t: 'Mitternachtslicht fällt auf die Stadt' },
    { t: '♪' },
    { t: 'Wir drehen uns im Takt der Sterne' },
    { t: 'Und die Nacht wird für uns zum Zuhaus' },
    { t: 'Jeder Ton trägt uns höher hinauf' },
    { t: 'Halt mich fest, bis der Morgen graut' },
    { t: '♪' },
    { t: 'Die Lichter ziehn vorbei, wir bleiben hier' },
    { t: 'Und die Nacht wird für uns zum Zuhaus' }
  ];
  var DEMO_LYRIC_ACTIVE = 3;
  var MIC = {
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5.2v13.6L8.5 12z" fill="currentColor" stroke="none"/><path d="M5.5 5v14"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5.2v13.6L15.5 12z" fill="currentColor" stroke="none"/><path d="M18.5 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.2"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.6" fill="currentColor" stroke="none"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 17.4a2.5 2.5 0 1 1-1.6-2.34V6.2l9.6-1.9v10.7a2.5 2.5 0 1 1-1.6-2.34V6.7l-6.4 1.3z" fill="currentColor"/></svg>'
  };
  function hexRgba(hex, a) {
    var n = parseInt(String(hex || '').slice(1), 16);
    if (isNaN(n)) return 'rgba(255,255,255,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function musicPlayerHtml(p) {
    var btns = p.controls === 'off' ? [] : (p.controls === 'min' ? ['next', 'stop'] : ['prev', 'toggle', 'next', 'stop']);
    var labels = { prev: 'Zurück', toggle: 'Abspielen oder Pause', next: 'Weiter', stop: 'Stopp' };
    var main = (p.main === 'controls' || p.main === 'progress') ? p.main : 'info';
    if (main === 'controls' && !btns.length) main = 'info';
    if (main === 'progress' && p.progress === 'off') main = 'info';
    var center = p.align === 'center';
    var html = '', i, k;
    var handle = '<span class="pv-rsz" data-rsz="player" aria-hidden="true"></span>';
    if (main === 'info') {
      html = '<div class="mp-in">';
      if (p.cover !== 'off') html += '<div class="mp-cover">' + MIC.note + '</div>';
      html += '<div class="mp-info"><div class="mp-title">Mitternachtslicht</div><div class="mp-sub">RoomDeck Demo · Album</div>';
      if (p.progress !== 'off') html += '<div class="mp-prog"><div class="mp-bar"><i style="width:34%"></i></div><div class="mp-times"><span class="mp-cur">1:12</span><span class="mp-dur">3:30</span></div></div>';
      if (btns.length) {
        html += '<div class="mp-ctrls">';
        for (i = 0; i < btns.length; i++) {
          k = btns[i];
          html += '<button type="button" class="wbtn" data-mact="' + k + '" tabindex="-1" aria-label="' + labels[k] + '">' + (k === 'toggle' ? MIC.pause : MIC[k]) + '</button>';
        }
        html += '</div>';
      }
      html += '</div></div>';
      return html + handle;
    }
    /* Same formulas as RoomDeck TV: compact header + one dominant area (big controls or big progress). */
    function icoSvg(name, sz) {
      var svg = name === 'toggle' ? MIC.pause : MIC[name];
      return svg.replace('<svg ', '<svg width="' + sz + '" height="' + sz + '" style="width:' + sz + 'px;height:' + sz + 'px;" ');
    }
    function coverTag(sz, rad, mr) {
      return '<div class="mp-cover" style="width:' + sz + 'px;height:' + sz + 'px;border-radius:' + rad + 'px;margin-right:' + mr + 'px;">' + MIC.note + '</div>';
    }
    function ctrlsTag(bs, ic, gap, mt, flex) {
      var h = '<div class="mp-ctrls" style="margin-top:' + mt + 'px;' + (flex ? 'flex:1;display:flex;align-items:center;' : '') + (center ? 'justify-content:center;' : 'justify-content:flex-start;') + '">';
      for (var n = 0; n < btns.length; n++) {
        var b = btns[n];
        h += '<button type="button" class="wbtn" data-mact="' + b + '" tabindex="-1" aria-label="' + labels[b] + '" style="width:' + bs + 'px;height:' + bs + 'px;margin-right:' + (n < btns.length - 1 ? gap : 0) + 'px;display:inline-flex;align-items:center;justify-content:center;">' + icoSvg(b, ic) + '</button>';
      }
      return h + '</div>';
    }
    function progTag(mt, bh, ts, tm) {
      return '<div class="mp-prog" style="margin-top:' + mt + 'px;width:100%;">'
        + '<div class="mp-bar" style="height:' + bh + 'px;"><i style="width:34%"></i></div>'
        + '<div class="mp-times" style="font-size:' + ts + 'px;margin-top:' + tm + 'px;"><span class="mp-cur">1:12</span><span class="mp-dur">3:30</span></div></div>';
    }
    var s0 = p.h / 250;
    var barH = Math.max(3, Math.round(6 * s0)), tSize = Math.max(10, Math.round(17 * s0));
    var hpad = Math.min(56, Math.round(24 * s0));
    var innerW = p.w - 2 * hpad;
    var hd = p.cover !== 'off' ? Math.round(Math.min(p.h * (main === 'controls' ? 0.3 : 0.2), innerW * (main === 'controls' ? 0.26 : 0.18))) : 0;
    var hgap = hd ? Math.round(Math.max(8, Math.min(20 * s0, hd * 0.26))) : 0;
    var headTitle = Math.max(12, Math.round(Math.min(p.h * (main === 'controls' ? 0.095 : 0.075), innerW * 0.055)));
    var headSub = Math.max(10, Math.round(headTitle * 0.68));
    var head = '<div class="mp-head" style="display:flex;align-items:center;width:100%;' + (center ? 'justify-content:center;text-align:center;' : '') + '">'
      + (hd ? coverTag(hd, Math.round(Math.min(22 * s0, hd * 0.22)), hgap) : '')
      + '<div class="mp-info" style="display:block;height:auto;flex:1;min-width:0;' + (center ? 'text-align:center;' : '') + '">'
      + '<div class="mp-title" style="font-size:' + headTitle + 'px;line-height:1.18;">Mitternachtslicht</div>'
      + '<div class="mp-sub" style="font-size:' + headSub + 'px;line-height:1.22;margin-top:2px;">RoomDeck Demo · Album</div></div></div>';
    if (main === 'controls') {
      var pgrH = p.progress !== 'off' ? (barH + tSize + 2 * Math.round(6 * s0)) : 0;
      var headH = Math.max(hd, headTitle + headSub + 6);
      var ctrlSpace = p.h - 2 * hpad - headH - pgrH - Math.round(8 * s0);
      var gapMin = Math.max(8, Math.round(8 * s0));
      var btnFit = Math.floor(((innerW - (btns.length - 1) * gapMin) / btns.length) * 0.9);
      var b2 = Math.max(22, Math.round(Math.min(p.h * 0.46, ctrlSpace * 0.94, btnFit)));
      var g2 = Math.round(Math.max(8, Math.min(b2 * 0.16, innerW * 0.03)));
      var btnFit2 = Math.floor(((innerW - (btns.length - 1) * g2) / btns.length) * 0.92);
      if (btnFit2 < b2) b2 = Math.max(22, btnFit2);
      html = '<div class="mp-in mp-main-controls" style="padding:' + hpad + 'px;display:flex;flex-direction:column;align-items:' + (center ? 'center' : 'stretch') + ';justify-content:space-between;' + (center ? '' : 'text-align:left;') + '">'
        + head
        + ctrlsTag(b2, Math.round(b2 * 0.5), g2, Math.round(6 * s0), true)
        + (p.progress !== 'off' ? progTag(Math.round(6 * s0), barH, tSize, Math.round(6 * s0)) : '')
        + '</div>';
      return html + handle;
    }
    var big = Math.max(24, Math.round(Math.min(p.h * 0.27, innerW * 0.17)));
    var durSz = Math.max(14, Math.round(big * 0.42));
    var b3 = Math.max(22, Math.round(Math.min(p.h * 0.18, 70 * s0)));
    var gap3 = Math.max(8, Math.round(8 * s0));
    var fitH = Math.floor(((innerW - Math.max(0, btns.length - 1) * gap3) / Math.max(1, btns.length)) * 0.8);
    if (btns.length && fitH < b3) b3 = Math.max(22, fitH);
    var g3 = Math.round(Math.max(8, b3 * 0.24));
    var bh3 = Math.max(barH, Math.round(p.h * 0.04));
    html = '<div class="mp-in mp-main-progress" style="padding:' + hpad + 'px;display:flex;flex-direction:column;align-items:stretch;' + (center ? '' : 'text-align:left;') + '">'
      + head
      + '<div class="mp-bigtimes" style="display:flex;align-items:baseline;justify-content:' + (center ? 'center' : 'space-between') + ';margin-top:' + Math.round(10 * s0) + 'px;">'
      + '<span class="mp-cur" style="font-size:' + big + 'px;font-weight:800;line-height:1;letter-spacing:-1px;">1:12</span>'
      + '<span class="mp-dur" style="font-size:' + durSz + 'px;opacity:.62;line-height:1;' + (center ? 'margin-left:' + Math.round(12 * s0) + 'px;' : '') + '">3:30</span></div>'
      + '<div class="mp-prog" style="margin-top:' + Math.round(10 * s0) + 'px;width:100%;">'
      + '<div class="mp-bar" style="height:' + bh3 + 'px;"><i style="width:34%"></i></div></div>'
      + (btns.length ? ctrlsTag(b3, Math.round(b3 * 0.5), g3, Math.round(10 * s0), true) : '')
      + '</div>';
    return html + handle;
  }
  function musicLyricsHtml(l) {
    var html = '<div class="lp-in">';
    if (l.title !== 'off') html += '<div class="lp-head"><span class="lp-title">Mitternachtslicht</span><span class="lp-sub">RoomDeck Demo</span></div>';
    html += '<div class="lp-view"><div class="lp-track">';
    for (var i = 0; i < DEMO_LYRICS.length; i++) {
      var t = DEMO_LYRICS[i].t;
      var instr = t === '♪';
      var cls = 'lp-line' + (instr ? ' instr' : '') + (i === DEMO_LYRIC_ACTIVE ? ' on' : '') + (i < DEMO_LYRIC_ACTIVE ? ' was' : '');
      html += '<div class="' + cls + '" data-i="' + i + '">' + (instr ? '<span class="lp-dots"><i></i><i></i><i></i></span>' : esc(t)) + '</div>';
    }
    html += '</div></div><span class="pv-rsz" data-rsz="lyrics" aria-hidden="true"></span></div>';
    return html;
  }
  var lastMusicSig = '';
  // Center the active lyric line in the preview view (same idea as the TV: translateY by measured offsets).
  function centerPreviewLyrics() {
    var root = $('pvLyrics');
    if (!root || root.classList.contains('off')) return;
    var view = root.querySelector('.lp-view');
    var line = view ? view.querySelector('.lp-line.on') : null;
    var track = view ? view.querySelector('.lp-track') : null;
    if (!view || !line || !track) return;
    var vh = view.clientHeight;
    if (!(vh > 0)) return;
    var y = Math.round(vh / 2 - (line.offsetTop + line.offsetHeight / 2));
    track.style.webkitTransform = 'translateY(' + y + 'px)';
    track.style.transform = 'translateY(' + y + 'px)';
  }
  function applyMusicRoot(el, w, kind) {
    var acc = M_HEX[w.accent] || M_HEX.mint;
    var cls = 'pv-w pv-music ' + (kind === 'player' ? 'pv-player' : 'pv-lyrics')
      + ' st-' + w.style + ' ink-' + w.ink + ' rd-' + w.radius + ' align-' + w.align
      + (kind === 'lyrics' ? ' look-' + w.look : '') + (w.on ? '' : ' off');
    el.className = cls;
    el.style.left = w.x + 'px';
    el.style.top = w.y + 'px';
    el.style.width = w.w + 'px';
    el.style.height = w.h + 'px';
    el.style.opacity = String(w.opacity / 100);
    el.style.setProperty('--acc', acc);
    el.style.setProperty('--glow', hexRgba(acc, 0.4));
    if (kind === 'player') {
      var s = w.h / 250;
      el.style.setProperty('--s', String(s));
      el.style.setProperty('--cov', Math.round(w.h - 52 * s) + 'px');
    } else {
      el.style.setProperty('--sz', w.size + 'px');
      el.style.setProperty('--hs', Math.round(Math.max(19, w.size * 0.46)) + 'px');
    }
  }
  function renderPreviewMusic() {
    if (!design || !design.music || !$('pvPlayer')) return;
    var m = design.music;
    applyMusicRoot($('pvPlayer'), m.player, 'player');
    applyMusicRoot($('pvLyrics'), m.lyrics, 'lyrics');
    var sig = JSON.stringify(m);
    if (sig !== lastMusicSig) {
      lastMusicSig = sig;
      $('pvPlayer').innerHTML = m.player.on ? musicPlayerHtml(m.player) : '';
      $('pvLyrics').innerHTML = m.lyrics.on ? musicLyricsHtml(m.lyrics) : '';
    }
    centerPreviewLyrics();
  }

  // 5.9.0: photo and info widgets in the preview (same classes/values as RoomDeck TV 3.10.0)
  var lastPhotoSig = '', lastInfoSig = '';
  function pvInfoLabel(key) {
    if (key === 'volume') return 'Lautstärke';
    if (key === 'temp') return 'Temperatur';
    if (key === 'feels') return 'Gefühlt';
    if (key === 'weather') return 'Wetter';
    if (key === 'humidity') return 'Luftfeuchte';
    if (key === 'wind') return 'Wind';
    if (key === 'time') return 'Uhrzeit';
    return '';
  }
  function pvInfoIcon(key) {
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
  function photoPreviewHtml(p) {
    var data = '';
    for (var i = 0; i < p.items.length; i++) if (imgCache[p.items[i]]) { data = imgCache[p.items[i]]; break; }
    var html = data ? '<div class="ph-in"><img src="' + data + '" alt=""></div>' : '<div class="pv-ph-empty">Foto hinzufügen</div>';
    return html + '<span class="pv-rsz" data-rsz="photo" aria-hidden="true"></span>';
  }
  function renderPreviewPhoto() {
    if (!design || !design.photo || !$('pvPhoto')) return;
    var p = design.photo;
    var el = $('pvPhoto');
    el.className = 'pv-w pv-photo fr-' + p.frame + ' rd-' + p.radius + ' fit-' + p.fit + ' sh-' + p.shadow + ' pf-' + p.focus + (p.on ? '' : ' off');
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    el.style.width = p.w + 'px';
    el.style.height = p.h + 'px';
    el.style.opacity = String(p.opacity / 100);
    var sig = JSON.stringify([p.on, p.items, p.frame, p.fit, p.radius, p.shadow, p.focus, imgVersion]);
    if (sig !== lastPhotoSig) {
      lastPhotoSig = sig;
      el.innerHTML = p.on ? photoPreviewHtml(p) : '';
    }
  }
  function infoPreviewHtml(f) {
    var w = f.place ? { temp: 21, feels: 20, code: 2, hum: 54, wind: 12 } : null;
    var ft = function (c) { return f.unit === 'f' ? Math.round(c * 9 / 5 + 32) + ' °F' : c + ' °C'; };
    var tdemo = design.time === '12' ? '9:41 AM' : (design.clockPad === 'off' ? '9:41' : '09:41');
    var html = '<div class="in-in">';
    if (w) html += '<div class="in-head">' + esc(f.place) + '</div>';
    html += '<div class="in-rows">';
    for (var i = 0; i < INFO_KEYS.length; i++) {
      var key = INFO_KEYS[i];
      if (f.items[key] !== 'on') continue;
      var val = '—';
      if (key === 'volume') val = '14 %';
      else if (key === 'time') val = tdemo;
      else if (w) {
        if (key === 'temp') val = ft(w.temp);
        else if (key === 'feels') val = ft(w.feels);
        else if (key === 'weather') val = 'Teils bewölkt';
        else if (key === 'humidity') val = w.hum + ' %';
        else if (key === 'wind') val = w.wind + ' km/h';
      }
      html += '<div class="in-row"><span class="in-ico" style="color:' + (M_HEX[f.accent] || M_HEX.mint) + '">' + pvInfoIcon(key) + '</span><span class="in-lab">' + pvInfoLabel(key) + '</span><span class="in-val">' + esc(val) + '</span></div>';
    }
    html += '</div></div><span class="pv-rsz" data-rsz="info" aria-hidden="true"></span>';
    return html;
  }
  function renderPreviewInfo() {
    if (!design || !design.info || !$('pvInfo')) return;
    var f = design.info;
    var el = $('pvInfo');
    el.className = 'pv-w pv-info sh-' + f.style + ' rd-' + f.radius + ' ink-' + f.ink + (f.labels === 'off' ? ' nolabels' : '') + (f.icons === 'off' ? ' noicons' : '') + (f.on ? '' : ' off');
    el.style.left = f.x + 'px';
    el.style.top = f.y + 'px';
    el.style.width = f.w + 'px';
    el.style.height = f.h + 'px';
    el.style.opacity = String(f.opacity / 100);
    el.style.setProperty('--acc', M_HEX[f.accent] || M_HEX.mint);
    var scale = Math.max(0.6, Math.min(2.2, Math.min(f.w / 420, f.h / 380))) * (f.scale || 100) / 100;
    el.style.setProperty('--s', String(Math.round(Math.max(0.42, Math.min(2.6, scale)) * 100) / 100));
    var sig = JSON.stringify([f.on, f.items, f.labels, f.icons, f.unit, f.scale, f.style, f.ink, f.accent, f.place, f.w, f.h, design.time, design.clockPad]);
    if (sig !== lastInfoSig) {
      lastInfoSig = sig;
      el.innerHTML = f.on ? infoPreviewHtml(f) : '';
    }
  }

  /* Clock/date layout – clock can be stretched (scaleX), date can join the clock as one block. */
  function layoutPreviewCD() {
    var cw = $('pvClock'), dw = $('pvDate');
    cw.style.left = design.clockX + 'px';
    cw.style.top = design.clockY + 'px';
    cw.style.webkitTransform = 'scale(' + design.clockScale + ') scaleX(' + design.clockStretch + ')';
    cw.style.transform = cw.style.webkitTransform;
    if (design.clockDate === 'joined' && design.clock !== 'off' && design.date !== 'off') {
      var dsc = Math.round(design.dateScale * design.clockScale * 1000) / 1000;
      dw.style.webkitTransform = 'scale(' + dsc + ')';
      dw.style.transform = dw.style.webkitTransform;
      var cww = cw.offsetWidth, cwh = cw.offsetHeight, dww = dw.offsetWidth;
      var x = Math.round(design.clockX + (cww * design.clockScale * design.clockStretch - dww * dsc) / 2);
      var y = Math.round(design.clockY + cwh * design.clockScale + 34 * design.clockScale);
      dw.style.left = x + 'px';
      dw.style.top = y + 'px';
    } else {
      dw.style.left = design.dateX + 'px';
      dw.style.top = design.dateY + 'px';
      dw.style.webkitTransform = 'scale(' + design.dateScale + ')';
      dw.style.transform = dw.style.webkitTransform;
    }
  }

  function previewDateText() {
    return formatNow(design, new Date()).date;
  }

  function renderPreview() {
    if (!design || !$('pvStage')) return;
    pvFit();
    var bg = $('pvBg');
    var b = String(design.bg || '');
    bg.className = 'pv-bg';
    bg.style.backgroundImage = '';
    if (b.indexOf('img/') === 0) {
      if (imgCache[b]) bg.style.backgroundImage = 'url("' + imgCache[b] + '")';
      else bg.className = 'pv-bg pvp-aurora';
    } else {
      var pm = /^preset:([a-z]+)$/.exec(b);
      var pn = (pm && PRESETS.indexOf(pm[1]) >= 0) ? pm[1] : 'aurora';
      bg.className = 'pv-bg pvp-' + pn;
    }
    var tone = design.bgTone === 'bw' ? 'grayscale(1)' : (design.bgTone === 'warm' ? 'sepia(.35) saturate(1.15)' : (design.bgTone === 'cool' ? 'saturate(1.1) hue-rotate(-14deg)' : (design.bgTone === 'vivid' ? 'saturate(1.35) contrast(1.06)' : '')));
    var bgFilter = (design.bgBlur > 0 ? 'blur(' + design.bgBlur + 'px) ' : '') + tone;
    bg.style.filter = bgFilter; bg.style.webkitFilter = bgFilter;
    bg.style.transform = design.bgBlur > 0 ? 'scale(1.08)' : ''; bg.style.webkitTransform = bg.style.transform;
    $('pvDim').className = 'pv-dim' + (design.dim === 'soft' ? ' soft' : (design.dim === 'strong' ? ' strong' : ''));
    if ($('pvVignette')) $('pvVignette').className = 'pv-vignette' + (design.vignette === 'on' ? ' on' : '');
    var cw = $('pvClock'), dw = $('pvDate');
    var cface = (design.clockFace !== 'sans' ? ' cf-' + design.clockFace : '') + (design.clockShadow === 'off' ? ' noshade' : (design.clockShadow === 'strong' ? ' sh-strong' : ''));
    var cwear = (design.clockLook && design.clockLook !== 'none') ? ' look-' + design.clockLook + ' ac-' + (design.clockAccent || 'white') : '';
    cw.className = 'pv-w pv-clock ink-' + design.ink + cface + cwear + (design.clock === 'off' ? ' off' : '');
    dw.className = 'pv-w pv-date ink-' + design.ink + cface + ((design.clockLook === 'card' || design.clockLook === 'pill' || design.clockLook === 'tv') ? ' off' : '') + (design.date === 'off' ? ' off' : '');
    var cdate = $('pvClockDate');
    if (cdate) {
      cdate.textContent = (cwear && design.date !== 'off') ? previewDateText() : '';
      var am = $('pvAmpm');
      if (am) am.style.display = (cwear && design.time === '12') ? 'inline-block' : 'none';
    }
    $('pvStage').className = 'pv-stage' + (design.clockDate === 'joined' ? ' joined' : '') + (fullEdit ? ' sel-' + selEl : '');
    renderPreviewClock();
    layoutPreviewCD();
    $('pvCode').className = 'pv-code' + (design.hideCode ? ' off' : '');
    $('pvCodeText').textContent = String((ST && ST.tvCode) || 'K7M2QX').toUpperCase();
    renderPreviewMusic();
    renderPreviewPhoto();
    renderPreviewInfo();
    var px = design.tileSize === 's' ? 100 : (design.tileSize === 'l' ? 149 : (design.tileSize === 'xl' ? 320 : 124));
    var html = '';
    var ahex = M_HEX[design.tileAccent] || M_HEX.mint;
    var tintStyle = design.tileTint === 'accent' ? ' style="background:linear-gradient(150deg,' + ahex + 'e6,' + ahex + '80);border-color:' + ahex + 'b3"' : '';
    for (var i = 0; i < design.tiles.length; i++) {
      var t = design.tiles[i];
      html += '<div class="pv-tile' + (design.tileFocus === 'zoom' && i === 0 ? ' focused' : '') + '"' + tintStyle + '>' + iconBoxHtml(t, px) + '<span class="pv-label">' + esc(t.label) + '</span></div>';
    }
    $('pvTiles').className = 'pv-tiles ts-' + design.tileSize + ' align-' + design.tileAlign
      + (design.tileGap !== 'm' ? ' gap-' + design.tileGap : '') + (design.tileShadow === 'off' ? ' noshadow' : '') + (design.tileCaps === 'on' ? ' caps' : '')
      + (design.tileTint !== 'glass' ? ' tint-' + design.tileTint : '') + (design.tileShape !== 'soft' ? ' shape-' + design.tileShape : '')
      + (design.tileLabels === 'off' ? ' nolabels' : '')
      + (design.tileIconShape !== 'soft' ? ' ics-' + design.tileIconShape : '') + (design.tileIconSize !== 'm' ? ' icsz-' + design.tileIconSize : '')
      + (design.tileFocus === 'zoom' ? ' focus-zoom' : '');
    $('pvTiles').style.left = (96 + design.tileX) + 'px';
    $('pvTiles').style.bottom = (126 + design.tileY) + 'px';
    $('pvTiles').innerHTML = html;
    layoutPreviewCD();
    var pa = $('pvAmb');
    if (pa) {
      if (design.ambient === 'on') { pa.hidden = false; $('pvAmbMin').textContent = design.ambientMin + ' Min.'; }
      else pa.hidden = true;
    }
    syncTemplates();
  }

  // Drag clock/date/music widgets in the preview (pointer events, with mouse/touch fallback for older WebViews)
  var PV_OFF_MSG = {
    clock: 'Die Uhr ist aus – schalte sie oben ein.',
    date: 'Das Datum ist aus – schalte es oben ein.',
    player: 'Das Player-Widget ist aus – schalte es oben ein.',
    lyrics: 'Das Songtext-Widget ist aus – schalte es oben ein.',
    photo: 'Das Foto-Widget ist aus – schalte es oben ein.',
    info: 'Das Info-Widget ist aus – schalte es oben ein.'
  };
  var PV_MUSIC_MIN = { player: { w: 300, h: 120 }, lyrics: { w: 300, h: 200 }, photo: { w: 160, h: 120 }, info: { w: 280, h: 120 } };
  var PV_MUSIC_MAX = { player: { w: 1920, h: 1080 }, lyrics: { w: 1920, h: 1080 }, photo: { w: 1920, h: 1080 }, info: { w: 1920, h: 1080 } };
  function pvWidget(kind) {
    if (kind === 'player' || kind === 'lyrics') return design.music[kind];
    if (kind === 'photo') return design.photo;
    if (kind === 'info') return design.info;
    return null;
  }
  function pvRenderWidget(kind) {
    if (kind === 'photo') renderPreviewPhoto();
    else if (kind === 'info') renderPreviewInfo();
    else renderPreviewMusic();
  }
  function pvStart(el, x, y) {
    if (!fullEdit) return;
    var kind = el.getAttribute('data-drag');
    if (!kind || !design) return;
    if (el.classList.contains('off')) { toast(PV_OFF_MSG[kind] || 'Dieses Element ist aus.'); return; }
    if (kind === 'date' && design.clockDate === 'joined') { kind = 'clock'; el = $('pvClock'); }
    var s = pvScale();
    if (!(s > 0)) s = 1;
    var wdg = pvWidget(kind);
    var ox = wdg ? wdg.x : (kind === 'tiles' ? design.tileX : design[kind + 'X']);
    var oy = wdg ? wdg.y : (kind === 'tiles' ? design.tileY : design[kind + 'Y']);
    pvDrag = { kind: kind, el: el, sx: x, sy: y, ox: ox, oy: oy, s: s, moved: false };
    el.classList.add('drag');
  }
  /* Corner grip (bottom right): only inside the fullscreen editor and only for the selected element. */
  function pvDown(el, e) {
    if (!fullEdit) return;
    var t = e && e.target;
    var rz = (t && t.closest) ? t.closest('.pv-rsz') : null;
    if (rz && design) {
      var kind = rz.getAttribute('data-rsz');
      if (!kind || kind !== selEl) return;
      if (el.classList.contains('off')) { toast(PV_OFF_MSG[kind] || 'Dieses Element ist aus.'); return; }
      var s = pvScale();
      if (!(s > 0)) s = 1;
      if (kind === 'clock' || kind === 'date') {
        pvDrag = { size: true, kind: kind, el: el, sx: e.clientX, sy: e.clientY,
          oscale: kind === 'clock' ? design.clockScale : design.dateScale,
          ostretch: kind === 'clock' ? design.clockStretch : 1, s: s, moved: false };
        el.classList.add('drag');
        return;
      }
      var rg = pvWidget(kind);
      if (!rg) return;
      pvDrag = { size: true, kind: kind, el: el, sx: e.clientX, sy: e.clientY, ow: rg.w, oh: rg.h, s: s, moved: false };
      el.classList.add('drag');
      return;
    }
    pvStart(el, e.clientX, e.clientY);
  }
  function pvMove(x, y) {
    if (!pvDrag) return;
    var dx = (x - pvDrag.sx) / pvDrag.s, dy = (y - pvDrag.sy) / pvDrag.s;
    if (Math.abs(dx) + Math.abs(dy) > 2) pvDrag.moved = true;
    if (pvDrag.size && (pvDrag.kind === 'clock' || pvDrag.kind === 'date')) {
      if (pvDrag.kind === 'clock') {
        design.clock = 'on';
        design.clockScale = Math.round(clampNum(pvDrag.oscale * (1 + dy / 260), 0.35, 3, pvDrag.oscale) * 100) / 100;
        design.clockStretch = Math.round(clampNum(pvDrag.ostretch * (1 + dx / 420), 0.6, 2, pvDrag.ostretch) * 100) / 100;
      } else {
        if (design.date === 'off') design.date = 'short';
        design.dateScale = Math.round(clampNum(pvDrag.oscale * (1 + dy / 180), 0.4, 2.5, pvDrag.oscale) * 100) / 100;
      }
      renderPreviewClock();
      layoutPreviewCD();
      syncInspector();
      return;
    }
    if (pvDrag.size) {
      var k = pvDrag.kind, lim = PV_MUSIC_MIN[k], mx = PV_MUSIC_MAX[k];
      var rg = pvWidget(k);
      if (!lim || !rg) return;
      var nw = Math.round(clampNum(pvDrag.ow + dx, lim.w, mx.w, pvDrag.ow));
      var nh = Math.round(clampNum(pvDrag.oh + dy, lim.h, mx.h, pvDrag.oh));
      rg.w = nw; rg.h = nh;
      pvDrag.el.style.width = nw + 'px';
      pvDrag.el.style.height = nh + 'px';
      pvRenderWidget(k);
      syncInspector();
      return;
    }
    var nx = Math.round(clampNum(pvDrag.ox + dx, -300, 2200, pvDrag.ox));
    var ny = Math.round(clampNum(pvDrag.oy + dy, -200, 1300, pvDrag.oy));
    if (pvDrag.kind === 'tiles') {
      var tx = Math.round(clampNum(pvDrag.ox + dx, -200, 300, pvDrag.ox));
      var ty = Math.round(clampNum(pvDrag.oy - dy, -100, 400, pvDrag.oy));
      design.tileX = tx; design.tileY = ty;
      pvDrag.el.style.left = (96 + tx) + 'px';
      pvDrag.el.style.bottom = (126 + ty) + 'px';
      syncInspector();
      return;
    }
    var wdg = pvWidget(pvDrag.kind);
    if (wdg) {
      wdg.x = nx;
      wdg.y = ny;
    } else {
      design[pvDrag.kind + 'X'] = nx;
      design[pvDrag.kind + 'Y'] = ny;
    }
    if (pvDrag.kind === 'clock') {
      renderPreviewClock();
      layoutPreviewCD();
      syncInspector();
      return;
    }
    pvDrag.el.style.left = nx + 'px';
    pvDrag.el.style.top = ny + 'px';
    syncInspector();
  }
  function pvEnd() {
    if (!pvDrag) return;
    var d = pvDrag;
    pvDrag = null;
    if (d.el && d.el.classList) d.el.classList.remove('drag');
    if (d.moved) { persistDesign(); if (ST) renderStudio(ST); }
  }

  /* ================================================================== fullscreen editor (5.0.0)
     The page preview is read-only. Only here (body.full-edit) can elements be moved/resized.
     All numeric settings use −/+ steppers (press and hold repeats) instead of range inputs, so
     scrolling over the page or the inspector never changes a value. */
  var EL_NAMES = { clock: 'Uhr', date: 'Datum', tiles: 'Kacheln', player: 'Player', lyrics: 'Songtext', photo: 'Foto', info: 'Infos', bg: 'Hintergrund', code: 'TV-Code' };
  var EL_ORDER = ['clock', 'date', 'tiles', 'player', 'lyrics', 'photo', 'info', 'bg', 'code'];
  var INK_OPTS = [['white', 'Weiß'], ['warm', 'Warm'], ['ice', 'Eis'], ['mint', 'Mint'], ['rose', 'Rosé'], ['gold', 'Gold']];
  var ACCENT_OPTS = [['mint', 'Mint'], ['blue', 'Blau'], ['pink', 'Rosa'], ['amber', 'Bernstein'], ['violet', 'Violett'], ['red', 'Rot'], ['cyan', 'Cyan'], ['lime', 'Limette'], ['orange', 'Orange'], ['white', 'Weiß']];
  var PRESET_OPTS = [['aurora', 'Aurora'], ['midnight', 'Mitternacht'], ['sunset', 'Abendrot'], ['ocean', 'Ozean'], ['forest', 'Wald'], ['ember', 'Glut'], ['blossom', 'Blüte'], ['frost', 'Frost']];
  var inspBuilt = { el: '', tileSig: '', bgSig: '' };
  var hold = { timer: 0, interval: 0, key: '', dir: 0, held: false, x: 0, y: 0, btn: null, skipClick: 0 };

  function elState(k) {
    if (k === 'clock') return design.clock === 'off' ? 'Aus' : 'An';
    if (k === 'date') return design.date === 'off' ? 'Aus' : (design.date === 'num' ? 'Zahlen' : (design.date === 'long' ? 'Lang' : (design.date === 'weekday' ? 'Wochentag' : 'Kurz')));
    if (k === 'tiles') return design.tiles.length + (design.tiles.length === 1 ? ' Kachel' : ' Kacheln');
    if (k === 'player') return design.music.player.on ? 'An' : 'Aus';
    if (k === 'lyrics') return design.music.lyrics.on ? 'An' : 'Aus';
    if (k === 'photo') return design.photo.on ? (design.photo.items.length + (design.photo.items.length === 1 ? ' Foto' : ' Fotos')) : 'Aus';
    if (k === 'info') return design.info.on ? 'An' : 'Aus';
    if (k === 'bg') { var b = String(design.bg || ''); return b.indexOf('img/') === 0 ? 'Foto' : (b.split(':')[1] || 'Aurora'); }
    if (k === 'code') return design.hideCode ? 'Aus' : 'An';
    return '';
  }
  function elOn(k) {
    if (k === 'clock') return design.clock !== 'off';
    if (k === 'date') return design.date !== 'off';
    if (k === 'player') return !!design.music.player.on;
    if (k === 'lyrics') return !!design.music.lyrics.on;
    if (k === 'photo') return !!design.photo.on;
    if (k === 'info') return !!design.info.on;
    if (k === 'code') return !design.hideCode;
    return true;
  }
  function railSig() {
    var s = (fullEdit ? selEl : '') + '|';
    for (var i = 0; i < EL_ORDER.length; i++) {
      var k = EL_ORDER[i];
      s += k + ':' + elState(k) + ':' + (elOn(k) ? '1' : '0') + '|';
    }
    return s;
  }
  function renderRail() {
    var html = '';
    for (var i = 0; i < EL_ORDER.length; i++) {
      var k = EL_ORDER[i];
      html += '<button type="button" class="elchip' + (fullEdit && selEl === k ? ' on' : '') + (elOn(k) ? '' : ' off') + '" data-el="' + k + '"><i></i><span class="elname">' + EL_NAMES[k] + '</span><em data-elstate="' + k + '">' + esc(elState(k)) + '</em></button>';
    }
    if ($('elRail')) $('elRail').innerHTML = html;
    if ($('fsRail')) $('fsRail').innerHTML = html;
    lastRailSig = railSig();
  }
  function syncRail() { if (railSig() !== lastRailSig) renderRail(); }

  function segHtml(id, attr, opts, cur, cls) {
    var h = '<div class="seg' + (cls ? ' ' + cls : '') + '" id="' + id + '">';
    for (var i = 0; i < opts.length; i++) {
      h += '<button type="button" ' + attr + '="' + opts[i][0] + '"' + (String(cur) === String(opts[i][0]) ? ' class="on"' : '') + '>' + esc(opts[i][1]) + '</button>';
    }
    return h + '</div>';
  }
  function fgroup(label, inner) {
    return '<div class="fgroup"><div class="flabel">' + label + '</div>' + inner + '</div>';
  }
  function stepper(key) {
    return '<div class="stepper" data-stepper="' + key + '"><button type="button" class="stepbtn" data-dec="' + key + '" aria-label="Kleiner">−</button><div class="stepmid"><output class="stepout" data-out="' + key + '"></output><div class="meter"><i data-meter="' + key + '"></i></div></div><button type="button" class="stepbtn" data-inc="' + key + '" aria-label="Größer">+</button></div>';
  }
  var STEPS = {
    clockScale: { min: 35, max: 300, step: 5, unit: '%', get: function () { return Math.round(design.clockScale * 100); }, set: function (v) { design.clock = 'on'; design.clockScale = Math.round(clampNum(v / 100, 0.35, 3, 1) * 100) / 100; } },
    dateScale: { min: 50, max: 250, step: 5, unit: '%', get: function () { return Math.round(design.dateScale * 100); }, set: function (v) { if (design.date === 'off') design.date = 'short'; design.dateScale = Math.round(clampNum(v / 100, 0.4, 2.5, 1) * 100) / 100; } },
    clockStretch: { min: 60, max: 200, step: 5, unit: '%', get: function () { return Math.round(design.clockStretch * 100); }, set: function (v) { design.clock = 'on'; design.clockStretch = Math.round(clampNum(v / 100, 0.6, 2, 1) * 100) / 100; } },
    tileX: { min: -200, max: 300, step: 10, unit: 'px', get: function () { return design.tileX; }, set: function (v) { design.tileX = Math.round(clampNum(v, -200, 300, 0)); } },
    tileY: { min: -100, max: 400, step: 10, unit: 'px', get: function () { return design.tileY; }, set: function (v) { design.tileY = Math.round(clampNum(v, -100, 400, 0)); } },
    pW: { min: 300, max: 1920, step: 20, unit: 'px', music: true, get: function () { return design.music.player.w; }, set: function (v) { design.music.player.w = Math.round(clampNum(v, 300, 1920, 680)); } },
    pH: { min: 120, max: 1080, step: 10, unit: 'px', music: true, get: function () { return design.music.player.h; }, set: function (v) { design.music.player.h = Math.round(clampNum(v, 120, 1080, 250)); } },
    pOpacity: { min: 40, max: 100, step: 5, unit: '%', music: true, get: function () { return design.music.player.opacity; }, set: function (v) { design.music.player.opacity = Math.round(clampNum(v, 40, 100, 100)); } },
    lW: { min: 300, max: 1920, step: 20, unit: 'px', music: true, get: function () { return design.music.lyrics.w; }, set: function (v) { design.music.lyrics.w = Math.round(clampNum(v, 300, 1920, 760)); } },
    lH: { min: 200, max: 1080, step: 10, unit: 'px', music: true, get: function () { return design.music.lyrics.h; }, set: function (v) { design.music.lyrics.h = Math.round(clampNum(v, 200, 1080, 430)); } },
    lSize: { min: 28, max: 72, step: 2, unit: 'px', music: true, get: function () { return design.music.lyrics.size; }, set: function (v) { design.music.lyrics.size = Math.round(clampNum(v, 28, 72, 44)); } },
    lOpacity: { min: 40, max: 100, step: 5, unit: '%', music: true, get: function () { return design.music.lyrics.opacity; }, set: function (v) { design.music.lyrics.opacity = Math.round(clampNum(v, 40, 100, 100)); } },
    phW: { min: 160, max: 1920, step: 20, unit: 'px', music: true, get: function () { return design.photo.w; }, set: function (v) { design.photo.w = Math.round(clampNum(v, 160, 1920, 440)); } },
    phH: { min: 120, max: 1080, step: 10, unit: 'px', music: true, get: function () { return design.photo.h; }, set: function (v) { design.photo.h = Math.round(clampNum(v, 120, 1080, 300)); } },
    phOpacity: { min: 40, max: 100, step: 5, unit: '%', music: true, get: function () { return design.photo.opacity; }, set: function (v) { design.photo.opacity = Math.round(clampNum(v, 40, 100, 100)); } },
    inW: { min: 280, max: 1920, step: 20, unit: 'px', music: true, get: function () { return design.info.w; }, set: function (v) { design.info.w = Math.round(clampNum(v, 280, 1920, 420)); } },
    inH: { min: 120, max: 1080, step: 10, unit: 'px', music: true, get: function () { return design.info.h; }, set: function (v) { design.info.h = Math.round(clampNum(v, 120, 1080, 380)); } },
    inOpacity: { min: 40, max: 100, step: 5, unit: '%', music: true, get: function () { return design.info.opacity; }, set: function (v) { design.info.opacity = Math.round(clampNum(v, 40, 100, 100)); } },
    inScale: { min: 70, max: 130, step: 5, unit: '%', music: true, get: function () { return design.info.scale || 100; }, set: function (v) { design.info.scale = Math.round(clampNum(v, 70, 130, 100)); } },
    bgBlur: { min: 0, max: 24, step: 2, unit: 'px', get: function () { return design.bgBlur; }, set: function (v) { design.bgBlur = Math.round(clampNum(v, 0, 24, 0)); } }
  };
  function stepBy(key, dir) {
    var s = STEPS[key];
    if (!s) return;
    var cur = s.get();
    var next = Math.round(clampNum(cur + dir * s.step, s.min, s.max, cur));
    if (next === cur) return;
    s.set(next);
    if (s.music) applyMusicChange('step:' + key);
    else { persistDesign('step:' + key); if (ST) renderStudio(ST); else renderPreview(); }
  }
  function syncInspector() {
    var ins = $('fsInspector');
    if (!ins) return;
    for (var key in STEPS) {
      if (!Object.prototype.hasOwnProperty.call(STEPS, key)) continue;
      var s = STEPS[key];
      var out = ins.querySelector('[data-out="' + key + '"]');
      if (!out) continue;
      var v = s.get();
      out.textContent = v + ' ' + s.unit;
      var met = ins.querySelector('[data-meter="' + key + '"]');
      if (met) met.style.width = Math.max(0, Math.min(100, Math.round((v - s.min) / (s.max - s.min) * 100))) + '%';
    }
    var cp = $('clock-preview');
    if (cp) cp.textContent = clockPreview();
    var stEl = $('fsElState');
    if (stEl) { stEl.textContent = elState(selEl); stEl.className = 'pill' + (elOn(selEl) || selEl === 'date' ? ' ok' : ''); }
    syncHist();
  }
  function syncSegs() {
    markSeg('clockseg', 'data-clock', design.clock === 'off' ? 'off' : 'on');
    markSeg('faceseg', 'data-face', design.clockFace);
    markSeg('lookseg', 'data-look', design.clockLook);
    markSeg('caccseg', 'data-cacc', design.clockAccent);
    markSeg('shseg', 'data-shadow', design.clockShadow);
    markSeg('tintseg', 'data-tint', design.tileTint);
    markSeg('taccentseg', 'data-taccent', design.tileAccent);
    markSeg('shapeseg', 'data-shape', design.tileShape);
    markSeg('tlabelseg', 'data-tlabels', design.tileLabels);
    markSeg('ishapeseg', 'data-ishape', design.tileIconShape);
    markSeg('isizeseg', 'data-isize', design.tileIconSize);
    markSeg('focusseg', 'data-focus', design.tileFocus);
    markSeg('ambseg', 'data-amb', design.ambient === 'on' ? 'on' : 'off');
    markSeg('ambminseg', 'data-ambmin', String(design.ambientMin));
    markSeg('ambdateseg', 'data-ambdate', design.ambDate === 'off' ? 'off' : 'on');
    markSeg('ambmoveseg', 'data-ambmove', design.ambMove === 'off' ? 'off' : 'on');
    markSeg('toneseg', 'data-tone', design.bgTone);
    markSeg('vigseg', 'data-vig', design.vignette === 'on' ? 'on' : 'off');
    markSeg('timeseg', 'data-time', design.time);
    markSeg('secseg', 'data-seconds', design.seconds);
    markSeg('clockpadseg', 'data-clockpad', design.clockPad === 'off' ? 'off' : 'on');
    markSeg('dateseg', 'data-date', design.date);
    markSeg('joinseg', 'data-join', design.clockDate);
    markSeg('dimseg', 'data-dim', design.dim);
    markSeg('inkseg', 'data-ink', design.ink);
    markSeg('tilesizeseg', 'data-size', design.tileSize);
    markSeg('tilealignseg', 'data-align', design.tileAlign);
    markSeg('tgap', 'data-tgap', design.tileGap);
    markSeg('tshadowseg', 'data-tshadow', design.tileShadow);
    markSeg('tcapsseg', 'data-tcaps', design.tileCaps);
    markSeg('codeseg', 'data-code', design.hideCode ? 'hide' : 'show');
    var mp = design.music.player, ml = design.music.lyrics;
    markSeg('mp-onseg', 'data-mp-on', mp.on ? 'on' : 'off');
    markSeg('mp-style', 'data-mp-style', mp.style);
    markSeg('mp-ink', 'data-mp-ink', mp.ink);
    markSeg('mp-accent', 'data-mp-accent', mp.accent);
    markSeg('mp-radius', 'data-mp-radius', mp.radius);
    markSeg('mp-cover', 'data-mp-cover', mp.cover);
    markSeg('mp-progress', 'data-mp-progress', mp.progress);
    markSeg('mp-controls', 'data-mp-controls', mp.controls);
    markSeg('mp-align', 'data-mp-align', mp.align);
    markSeg('mp-main', 'data-mp-main', mp.main);
    markSeg('ml-onseg', 'data-ml-on', ml.on ? 'on' : 'off');
    markSeg('ml-look', 'data-ml-look', ml.look);
    markSeg('ml-style', 'data-ml-style', ml.style);
    markSeg('ml-ink', 'data-ml-ink', ml.ink);
    markSeg('ml-accent', 'data-ml-accent', ml.accent);
    markSeg('ml-radius', 'data-ml-radius', ml.radius);
    markSeg('ml-align', 'data-ml-align', ml.align);
    markSeg('ml-title', 'data-ml-title', ml.title);
    var ph = design.photo, inf = design.info;
    markSeg('ph-onseg', 'data-ph-on', ph.on ? 'on' : 'off');
    markSeg('ph-slide', 'data-ph-slide', String(ph.slide));
    markSeg('ph-fit', 'data-ph-fit', ph.fit);
    markSeg('ph-frame', 'data-ph-frame', ph.frame);
    markSeg('ph-focus', 'data-ph-focus', ph.focus);
    markSeg('ph-shuffle', 'data-ph-shuffle', ph.shuffle === 'on' ? 'on' : 'off');
    markSeg('ph-radius', 'data-ph-radius', ph.radius);
    markSeg('ph-shadow', 'data-ph-shadow', ph.shadow);
    markSeg('in-onseg', 'data-in-on', inf.on ? 'on' : 'off');
    markSeg('in-style', 'data-in-style', inf.style);
    markSeg('in-ink', 'data-in-ink', inf.ink);
    markSeg('in-accent', 'data-in-accent', inf.accent);
    markSeg('in-radius', 'data-in-radius', inf.radius);
    markSeg('in-labels', 'data-in-labels', inf.labels);
    markSeg('in-icons', 'data-in-icons', inf.icons === 'off' ? 'off' : 'on');
    markSeg('in-unit', 'data-in-unit', inf.unit === 'f' ? 'f' : 'c');
  }

  function inspectorHtml(k) {
    var html = '', mp = design.music.player, ml = design.music.lyrics, i;
    if (k === 'clock') {
      html += fgroup('Uhr anzeigen', segHtml('clockseg', 'data-clock', [['on', 'Uhr an'], ['off', 'Uhr aus']], design.clock === 'off' ? 'off' : 'on'));
      html += fgroup('Uhrzeit', segHtml('timeseg', 'data-time', [['24', '24 Stunden'], ['12', '12 Stunden']], design.time));
      html += fgroup('Führende Null (24 Stunden)', segHtml('clockpadseg', 'data-clockpad', [['on', 'An (09:41)'], ['off', 'Aus (9:41)']], design.clockPad === 'off' ? 'off' : 'on', 'tight wrap'));
      html += fgroup('Sekunden', segHtml('secseg', 'data-seconds', [['off', 'Ohne Sekunden'], ['on', 'Mit Sekunden']], design.seconds));
      html += fgroup('Schriftart', segHtml('faceseg', 'data-face', [['sans', 'Standard'], ['serif', 'Serif'], ['mono', 'Mono'], ['light', 'Dünn'], ['heavy', 'Fett'], ['thin', 'Ultra dünn'], ['black', 'Schwer'], ['slant', 'Schräg'], ['wide', 'Breit']], design.clockFace, 'tight wrap'));
      html += fgroup('Uhr-Stil', segHtml('lookseg', 'data-look', [['none', 'Schlicht'], ['glass', 'Glas'], ['pill', 'Kapsel'], ['card', 'Karte (mit Datum)'], ['tv', 'TV-Kachel'], ['neon', 'Leuchten'], ['outline', 'Kontur']], design.clockLook, 'tight wrap'));
      if (design.clockLook === 'card' || design.clockLook === 'tv' || design.clockLook === 'neon' || design.clockLook === 'outline') html += fgroup('Akzentfarbe', segHtml('caccseg', 'data-cacc', [['white', 'Weiß'], ['mint', 'Mint'], ['blue', 'Blau'], ['pink', 'Rosa'], ['amber', 'Bernstein'], ['violet', 'Violett'], ['red', 'Rot'], ['cyan', 'Cyan'], ['lime', 'Limette'], ['orange', 'Orange']], design.clockAccent, 'tight wrap'));
      html += fgroup('Schatten', segHtml('shseg', 'data-shadow', [['on', 'Weich'], ['strong', 'Stark'], ['off', 'Aus']], design.clockShadow, 'tight'));
      html += '<div class="fgroup"><div class="flabel"><span>Schnell-Stil</span></div><div class="addchips" id="cpresets"><button class="chipbtn" type="button" data-cpreset="apple">Apple-TV</button><button class="chipbtn" type="button" data-cpreset="neon">Neon</button><button class="chipbtn" type="button" data-cpreset="kino">Kino</button><button class="chipbtn" type="button" data-cpreset="minimal">Minimal</button></div><p class="hint">Ein Tipp setzt Stil, Schrift, Akzent und Schatten zusammen.</p></div>';
      html += fgroup('Uhr &amp; Datum', segHtml('joinseg', 'data-join', [['separate', 'Getrennt'], ['joined', 'Zusammen (ein Block)']], design.clockDate));
      html += fgroup('Größe', stepper('clockScale'));
      html += fgroup('Breite (länglich)', stepper('clockStretch'));
      html += fgroup('Textfarbe für Uhr &amp; Datum', segHtml('inkseg', 'data-ink', INK_OPTS, design.ink, 'tight'));
      html += '<p class="hint" id="clock-preview" aria-live="polite"></p>';
      html += '<p class="hint">Ziehe die Uhr im Bild oben, um sie zu verschieben. Die Ecke unten rechts macht sie größer (nach unten) und breiter (nach rechts). Uhrzeit und Datum stellt der TV selbst.</p>';
      html += '<div class="pactions"><button type="button" class="btn ghost sm" id="pvReset">Uhr &amp; Datum zurücksetzen</button></div>';
      return html;
    }
    if (k === 'date') {
      html += fgroup('Datum', segHtml('dateseg', 'data-date', [['off', 'Aus'], ['short', 'Kurz'], ['long', 'Lang'], ['wdshort', 'Wochentag & kurz'], ['num', 'Zahlen'], ['weekday', 'Wochentag']], design.date, 'tight wrap'));
      html += fgroup('Größe', stepper('dateScale'));
      html += fgroup('Schriftart', segHtml('faceseg', 'data-face', [['sans', 'Standard'], ['serif', 'Serif'], ['mono', 'Mono'], ['light', 'Dünn'], ['heavy', 'Fett']], design.clockFace, 'tight wrap'));
      html += fgroup('Schatten', segHtml('shseg', 'data-shadow', [['on', 'Weich'], ['strong', 'Stark'], ['off', 'Aus']], design.clockShadow, 'tight'));
      html += fgroup('Textfarbe für Uhr &amp; Datum', segHtml('inkseg', 'data-ink', INK_OPTS, design.ink, 'tight'));
      html += '<p class="hint" id="clock-preview" aria-live="polite"></p>';
      html += '<p class="hint">Ziehe das Datum im Bild oben, um es zu verschieben. Die Ecke unten rechts ändert die Größe. Bei „Zusammen“ wandert das Datum mit der Uhr mit.</p>';
      html += '<div class="pactions"><button type="button" class="btn ghost sm" id="pvReset">Uhr &amp; Datum zurücksetzen</button></div>';
      return html;
    }
    if (k === 'tiles') {
      html += fgroup('Kachel-Größe', segHtml('tilesizeseg', 'data-size', [['s', 'Klein'], ['m', 'Mittel'], ['l', 'Groß'], ['xl', 'Riesig']], design.tileSize));
      html += fgroup('Ausrichtung', segHtml('tilealignseg', 'data-align', [['left', 'Links'], ['center', 'Mitte'], ['right', 'Rechts']], design.tileAlign));
      html += fgroup('Abstand', segHtml('tgap', 'data-tgap', [['s', 'Kompakt'], ['m', 'Normal'], ['l', 'Weit']], design.tileGap, 'tight'));
      html += fgroup('Kachel-Stil', segHtml('tintseg', 'data-tint', [['glass', 'Glas'], ['dark', 'Dunkel'], ['light', 'Hell'], ['accent', 'Farbig'], ['tv', 'Apple-TV']], design.tileTint, 'tight wrap'));
      if (design.tileTint === 'accent') html += fgroup('Kachel-Farbe', segHtml('taccentseg', 'data-taccent', ACCENT_OPTS, design.tileAccent, 'tight wrap'));
      html += fgroup('Kachel-Form', segHtml('shapeseg', 'data-shape', [['soft', 'Weich'], ['round', 'Rund'], ['sharp', 'Kantig']], design.tileShape, 'tight'));
      html += fgroup('Kachel-Schatten', segHtml('tshadowseg', 'data-tshadow', [['on', 'An'], ['off', 'Aus']], design.tileShadow, 'tight'));
      html += fgroup('Icon-Form', segHtml('ishapeseg', 'data-ishape', [['soft', 'Weich'], ['circle', 'Rund'], ['square', 'Kantig']], design.tileIconShape, 'tight'));
      html += fgroup('Icon-Größe', segHtml('isizeseg', 'data-isize', [['s', 'Klein'], ['m', 'Mittel'], ['l', 'Groß']], design.tileIconSize, 'tight'));
      html += fgroup('Fokus auf dem TV', segHtml('focusseg', 'data-focus', [['ring', 'Rahmen'], ['zoom', 'Zoom (Apple-TV)']], design.tileFocus, 'tight'));
      html += '<p class="hint">Zoom: Die gewählte Kachel wächst auf dem TV und hebt sich mit einem weichen Schatten ab, die anderen treten zurück – wie bei Apple TV. Im Bild oben ist die erste Kachel so hervorgehoben.</p>';
      html += fgroup('Beschriftung', segHtml('tlabelseg', 'data-tlabels', [['on', 'Anzeigen'], ['off', 'Ausblenden']], design.tileLabels, 'tight'));
      html += fgroup('Beschriftung: Großbuchstaben', segHtml('tcapsseg', 'data-tcaps', [['off', 'Normal'], ['on', 'Groß']], design.tileCaps, 'tight'));
      html += fgroup('Seitlich', stepper('tileX'));
      html += fgroup('Höher / tiefer', stepper('tileY'));
      html += '<div class="fgroup"><div class="flabel"><span>Kacheln</span><span class="fcount" id="tilecount"></span></div><div class="tilelist" id="tilelist"></div>' +
        '<div class="addchips"><button class="chipbtn" id="add-youtube" type="button">+ YouTube</button><button class="chipbtn" id="add-ps5" type="button">+ PS5 (HDMI)</button><button class="chipbtn" id="add-app" type="button">+ Eigene App</button><button class="chipbtn" id="add-at" type="button">+ ArchiveTune</button></div>' +
        '<p class="hint" id="tile-hint">Tippe eine Kachel an, um Name, App und Icon zu ändern. Mit ↑ ↓ sortierst du sie. Bekannte Apps haben ihr Icon eingebaut; für andere trägst du die App-ID ein.</p></div>';
      html += '<p class="hint">Ziehe die Kachel-Reihe im Bild oben, um sie zu verschieben. „Riesig“ zeigt eine große Kachel pro Bild.</p>';
      return html;
    }
    if (k === 'player') {
      html += fgroup('Player anzeigen', segHtml('mp-onseg', 'data-mp-on', [['on', 'An'], ['off', 'Aus']], mp.on ? 'on' : 'off'));
      html += fgroup('Größter Bereich', segHtml('mp-main', 'data-mp-main', [['info', 'Titel & Cover'], ['controls', 'Steuerung'], ['progress', 'Fortschritt']], mp.main));
      html += fgroup('Breite', stepper('pW'));
      html += fgroup('Höhe', stepper('pH'));
      html += fgroup('Deckkraft', stepper('pOpacity'));
      html += fgroup('Hintergrund', segHtml('mp-style', 'data-mp-style', [['glass', 'Glas'], ['dark', 'Dunkel'], ['none', 'Transparent']], mp.style, 'tight'));
      html += fgroup('Textfarbe', segHtml('mp-ink', 'data-mp-ink', INK_OPTS, mp.ink, 'tight'));
      html += fgroup('Akzentfarbe (Fortschritt &amp; Play)', segHtml('mp-accent', 'data-mp-accent', ACCENT_OPTS, mp.accent, 'tight wrap'));
      html += fgroup('Ecken', segHtml('mp-radius', 'data-mp-radius', [['soft', 'Weich'], ['round', 'Rund'], ['sharp', 'Kantig']], mp.radius, 'tight'));
      html += fgroup('Cover', segHtml('mp-cover', 'data-mp-cover', [['on', 'Anzeigen'], ['off', 'Ausblenden']], mp.cover, 'tight'));
      html += fgroup('Fortschritt', segHtml('mp-progress', 'data-mp-progress', [['on', 'Anzeigen'], ['off', 'Ausblenden']], mp.progress, 'tight'));
      html += fgroup('Steuerung', segHtml('mp-controls', 'data-mp-controls', [['full', 'Alle'], ['min', 'Nur Weiter & Stopp'], ['off', 'Keine']], mp.controls, 'tight'));
      html += fgroup('Ausrichtung', segHtml('mp-align', 'data-mp-align', [['left', 'Links'], ['center', 'Mitte']], mp.align, 'tight'));
      html += '<p class="hint">Ziehe den Player im Bild oben, um ihn zu verschieben. Die Ecke unten rechts ändert die Größe.</p>';
      html += '<div class="pactions"><button type="button" class="btn ghost sm" id="mReset">Musik-Widgets zurücksetzen</button></div>';
      return html;
    }
    if (k === 'lyrics') {
      html += fgroup('Songtext anzeigen', segHtml('ml-onseg', 'data-ml-on', [['on', 'An'], ['off', 'Aus']], ml.on ? 'on' : 'off'));
      html += fgroup('Breite', stepper('lW'));
      html += fgroup('Höhe', stepper('lH'));
      html += fgroup('Schriftgröße', stepper('lSize'));
      html += fgroup('Deckkraft', stepper('lOpacity'));
      html += fgroup('Schriftstil', segHtml('ml-look', 'data-ml-look', [['soft', 'Sanft'], ['clear', 'Klar']], ml.look));
      html += '<p class="hint">Sanft: Die aktuelle Zeile leuchtet, die anderen sind gedimmt und leicht unscharf. Klar: ohne Unschärfe.</p>';
      html += fgroup('Hintergrund', segHtml('ml-style', 'data-ml-style', [['glass', 'Glas'], ['dark', 'Dunkel'], ['none', 'Transparent']], ml.style, 'tight'));
      html += fgroup('Textfarbe', segHtml('ml-ink', 'data-ml-ink', INK_OPTS, ml.ink, 'tight'));
      html += fgroup('Akzentfarbe (Leuchten)', segHtml('ml-accent', 'data-ml-accent', ACCENT_OPTS, ml.accent, 'tight wrap'));
      html += fgroup('Ecken', segHtml('ml-radius', 'data-ml-radius', [['soft', 'Weich'], ['round', 'Rund'], ['sharp', 'Kantig']], ml.radius, 'tight'));
      html += fgroup('Ausrichtung', segHtml('ml-align', 'data-ml-align', [['left', 'Links'], ['center', 'Mitte']], ml.align, 'tight'));
      html += fgroup('Songtitel oben', segHtml('ml-title', 'data-ml-title', [['on', 'Anzeigen'], ['off', 'Ausblenden']], ml.title, 'tight'));
      html += '<p class="hint">Ziehe das Songtext-Widget im Bild oben, um es zu verschieben. Die Ecke unten rechts ändert die Größe.</p>';
      html += '<div class="pactions"><button type="button" class="btn ghost sm" data-act="reset-music">Musik-Widgets zurücksetzen</button></div>';
      return html;
    }
    if (k === 'photo') {
      var ph = design.photo;
      html += fgroup('Foto-Widget anzeigen', segHtml('ph-onseg', 'data-ph-on', [['on', 'An'], ['off', 'Aus']], ph.on ? 'on' : 'off'));
      html += '<div class="fgroup"><div class="flabel">Fotos (' + ph.items.length + ' von 8)</div><div class="phlist" id="phlist">';
      for (i = 0; i < ph.items.length; i++) {
        var pr = ph.items[i];
        html += '<div class="phitem">' + (imgCache[pr] ? '<img src="' + imgCache[pr] + '" alt="">' : '<span>Foto</span>') + '<button type="button" class="btn ghost sm" data-ph-del="' + i + '">Entfernen</button></div>';
      }
      if (!ph.items.length) html += '<p class="hint">Noch keine Fotos. „Foto hinzufügen“ wählt ein Bild vom Handy.</p>';
      html += '</div><div class="pactions"><button type="button" class="btn primary sm" id="ph-add">Foto hinzufügen</button><input type="file" id="file-photo" accept="image/*" hidden></div></div>';
      html += fgroup('Wechseln', segHtml('ph-slide', 'data-ph-slide', [['0', 'Aus'], ['5', 'Alle 5 s'], ['15', 'Alle 15 s'], ['30', 'Alle 30 s'], ['60', 'Alle 60 s']], String(ph.slide), 'tight wrap'));
      html += fgroup('Zufällige Reihenfolge', segHtml('ph-shuffle', 'data-ph-shuffle', [['off', 'Aus'], ['on', 'An']], ph.shuffle === 'on' ? 'on' : 'off', 'tight'));
      html += fgroup('Bild füllt', segHtml('ph-fit', 'data-ph-fit', [['cover', 'Füllen'], ['contain', 'Ganz zeigen']], ph.fit, 'tight'));
      html += fgroup('Bildausschnitt', segHtml('ph-focus', 'data-ph-focus', [['center', 'Mitte'], ['top', 'Oben'], ['bottom', 'Unten']], ph.focus, 'tight'));
      html += fgroup('Rahmen', segHtml('ph-frame', 'data-ph-frame', [['none', 'Ohne'], ['glass', 'Glas'], ['white', 'Weiß'], ['black', 'Schwarz']], ph.frame, 'tight wrap'));
      html += fgroup('Ecken', segHtml('ph-radius', 'data-ph-radius', [['soft', 'Weich'], ['round', 'Rund'], ['sharp', 'Kantig']], ph.radius, 'tight'));
      html += fgroup('Schatten', segHtml('ph-shadow', 'data-ph-shadow', [['on', 'An'], ['off', 'Aus']], ph.shadow, 'tight'));
      html += fgroup('Breite', stepper('phW'));
      html += fgroup('Höhe', stepper('phH'));
      html += fgroup('Deckkraft', stepper('phOpacity'));
      html += '<p class="hint">Ziehe das Foto-Widget im Bild oben, um es zu verschieben. Die Ecke unten rechts ändert die Größe. Mit mehreren Fotos und „Wechseln“ zeigt der TV eine Diashow.</p>';
      return html;
    }
    if (k === 'info') {
      var inf = design.info;
      html += fgroup('Info-Widget anzeigen', segHtml('in-onseg', 'data-in-on', [['on', 'An'], ['off', 'Aus']], inf.on ? 'on' : 'off'));
      html += '<div class="fgroup"><div class="flabel">Was soll drauf?</div><div class="tplchips">';
      for (i = 0; i < INFO_KEYS.length; i++) html += '<button type="button" class="chipbtn' + (inf.items[INFO_KEYS[i]] === 'on' ? ' on' : '') + '" data-in-item="' + INFO_KEYS[i] + '">' + esc(pvInfoLabel(INFO_KEYS[i])) + '</button>';
      html += '</div></div>';
      html += '<div class="fgroup"><div class="flabel">Ort für Wetter &amp; Temperatur</div><div class="row"><input id="in-place" type="text" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Ort, z. B. Berlin" value="' + esc(inf.place) + '"><button class="btn primary" id="in-place-go" type="button">Suchen</button></div><p class="hint" id="in-place-hint">' + (inf.place ? 'Ort gesetzt: ' + esc(inf.place) + '. Der TV holt die Werte selbst aus dem Internet.' : 'Ort eingeben, damit der TV Temperatur und Wetter anzeigen kann.') + '</p></div>';
      html += fgroup('Hintergrund', segHtml('in-style', 'data-in-style', [['glass', 'Glas'], ['dark', 'Dunkel'], ['none', 'Transparent']], inf.style, 'tight'));
      html += fgroup('Textfarbe', segHtml('in-ink', 'data-in-ink', INK_OPTS, inf.ink, 'tight'));
      html += fgroup('Akzentfarbe (Symbole)', segHtml('in-accent', 'data-in-accent', ACCENT_OPTS, inf.accent, 'tight wrap'));
      html += fgroup('Ecken', segHtml('in-radius', 'data-in-radius', [['soft', 'Weich'], ['round', 'Rund'], ['sharp', 'Kantig']], inf.radius, 'tight'));
      html += fgroup('Beschriftung', segHtml('in-labels', 'data-in-labels', [['on', 'Mit Namen'], ['off', 'Nur Werte']], inf.labels, 'tight'));
      html += fgroup('Schriftgröße', stepper('inScale'));
      html += fgroup('Symbole', segHtml('in-icons', 'data-in-icons', [['on', 'Anzeigen'], ['off', 'Ausblenden']], inf.icons === 'off' ? 'off' : 'on', 'tight'));
      html += fgroup('Einheit (Temperatur)', segHtml('in-unit', 'data-in-unit', [['c', '°C'], ['f', '°F']], inf.unit === 'f' ? 'f' : 'c', 'tight'));
      html += fgroup('Breite', stepper('inW'));
      html += fgroup('Höhe', stepper('inH'));
      html += fgroup('Deckkraft', stepper('inOpacity'));
      html += '<p class="hint">Ziehe das Info-Widget im Bild oben, um es zu verschieben. Die Ecke unten rechts ändert die Größe. Die Vorschau zeigt Beispielwerte, sobald ein Ort gesetzt ist. Die Lautstärke liest der TV direkt am Gerät.</p>';
      return html;
    }
    if (k === 'bg') {
      html += '<div class="fgroup"><div class="flabel">Hintergrund</div><div class="bgpicker" id="bgpicker">';
      for (i = 0; i < PRESET_OPTS.length; i++) html += '<button class="bgsw" data-bg="preset:' + PRESET_OPTS[i][0] + '" type="button"><i class="sw sw-' + PRESET_OPTS[i][0] + '"></i><span>' + PRESET_OPTS[i][1] + '</span></button>';
      html += '<button class="bgsw" id="bg-own" type="button"><i class="sw sw-own" id="bg-own-sw"></i><span>Eigenes Foto</span></button><input type="file" id="file-bg" accept="image/*" hidden></div></div>';
      html += fgroup('Abdunkeln', segHtml('dimseg', 'data-dim', [['off', 'Aus'], ['soft', 'Leicht'], ['strong', 'Stark']], design.dim));
      html += fgroup('Vignette (Ränder abdunkeln)', segHtml('vigseg', 'data-vig', [['off', 'Aus'], ['on', 'An']], design.vignette === 'on' ? 'on' : 'off', 'tight'));
      html += fgroup('Weichzeichnen', stepper('bgBlur'));
      html += fgroup('Farbton', segHtml('toneseg', 'data-tone', [['normal', 'Original'], ['warm', 'Warm'], ['cool', 'Kühl'], ['vivid', 'Kräftig'], ['bw', 'Schwarz-Weiß']], design.bgTone, 'tight wrap'));
      html += fgroup('Bildschirmschoner (Ambient)', segHtml('ambseg', 'data-amb', [['off', 'Aus'], ['on', 'An']], design.ambient === 'on' ? 'on' : 'off'));
      if (design.ambient === 'on') {
        html += fgroup('Startet nach', segHtml('ambminseg', 'data-ambmin', [['1', '1 Minute'], ['3', '3 Minuten'], ['5', '5 Minuten'], ['10', '10 Minuten']], String(design.ambientMin), 'tight wrap'));
        html += fgroup('Datum im Schoner', segHtml('ambdateseg', 'data-ambdate', [['on', 'Anzeigen'], ['off', 'Ausblenden']], design.ambDate === 'off' ? 'off' : 'on', 'tight'));
        html += fgroup('Hintergrund bewegt sich', segHtml('ambmoveseg', 'data-ambmove', [['on', 'An'], ['off', 'Aus']], design.ambMove === 'off' ? 'off' : 'on', 'tight'));
      }
      html += '<p class="hint">Ambient: Wenn eine Zeit lang keine Taste gedrückt wird, zeigt der TV nur noch eine riesige Uhr über dem langsam wandernden Hintergrund. Jede Taste holt das normale Bild zurück.</p>';
      html += fgroup('Textfarbe für Uhr &amp; Datum', segHtml('inkseg', 'data-ink', INK_OPTS, design.ink, 'tight'));
      html += '<p class="hint">Abdunkeln macht den Hintergrund dunkler, damit Uhr und Kacheln auf hellen Fotos besser lesbar sind. Ein eigenes Foto wird auf 1920 × 1080 verkleinert.</p>';
      return html;
    }
    if (k === 'code') {
      html += fgroup('TV-Code auf dem TV', segHtml('codeseg', 'data-code', [['show', 'Anzeigen'], ['hide', 'Ausblenden']], design.hideCode ? 'hide' : 'show'));
      html += '<p class="hint">Der Code oben rechts auf dem TV. Du brauchst ihn nur zum Verbinden – danach kannst du ihn ausblenden.</p>';
      return html;
    }
    return '';
  }

  function renderInspector() {
    var ins = $('fsInspector');
    if (!ins) return;
    if ($('fsElTitle')) $('fsElTitle').textContent = EL_NAMES[selEl] || '';
    ins.innerHTML = inspectorHtml(selEl);
    if (selEl === 'tiles') renderTileList();
    if (selEl === 'bg') updateBgPicker();
    syncSegs();
    syncInspector();
    inspBuilt = { el: selEl, tileSig: selEl === 'tiles' ? (JSON.stringify(design.tiles) + '|' + imgVersion) : '', bgSig: selEl === 'bg' ? (design.bg + '|' + imgVersion) : '' };
  }
  function syncEditor() {
    syncRail();
    if (!fullEdit || !$('fsInspector')) return;
    var ts = selEl === 'tiles' ? (JSON.stringify(design.tiles) + '|' + imgVersion) : '';
    var bs = selEl === 'bg' ? (design.bg + '|' + imgVersion) : '';
    if (inspBuilt.el !== selEl || inspBuilt.tileSig !== ts || inspBuilt.bgSig !== bs) { renderInspector(); return; }
    if (selEl === 'bg') updateBgPicker();
    syncSegs();
    syncInspector();
  }
  function selectEl(k) {
    if (EL_NAMES[k] === undefined) return;
    if (k === 'date' && design.clockDate === 'joined') k = 'clock';
    selEl = k;
    renderPreview();
    renderInspector();
    syncRail();
    var ins = $('fsInspector');
    if (ins) ins.scrollTop = 0;
  }
  function openFullEditor(el) {
    if (el && EL_NAMES[el] !== undefined) selEl = el;
    if (EL_NAMES[selEl] === undefined) selEl = 'clock';
    if (selEl === 'date' && design.clockDate === 'joined') selEl = 'clock';
    var box = $('pvBox'), slot = $('fsStageSlot');
    if (box && slot && box.parentNode !== slot) slot.appendChild(box);
    fullEdit = true;
    $('fullEditor').hidden = false;
    document.body.classList.add('full-edit');
    renderPreview();
    renderInspector();
    syncRail();
    var ins = $('fsInspector');
    if (ins) ins.scrollTop = 0;
    setTimeout(function () { renderPreview(); }, 60);
  }
  function closeFullEditor() {
    if (!fullEdit) return;
    pvDrag = null;
    clearHold();
    fullEdit = false;
    var box = $('pvBox'), slot = $('pvSlot');
    if (box && slot && box.parentNode !== slot) slot.appendChild(box);
    $('fullEditor').hidden = true;
    document.body.classList.remove('full-edit');
    renderPreview();
    syncRail();
  }

  function startHold(b, e) {
    clearHold();
    var key = b.getAttribute('data-dec') || b.getAttribute('data-inc');
    if (!STEPS[key]) return;
    hold.key = key; hold.dir = b.hasAttribute('data-dec') ? -1 : 1; hold.held = false;
    hold.x = e.clientX || 0; hold.y = e.clientY || 0; hold.btn = b;
    hold.timer = setTimeout(function () {
      hold.timer = 0; hold.held = true;
      b.classList.add('down');
      stepBy(key, hold.dir);
      hold.interval = setInterval(function () { stepBy(key, hold.dir); }, 110);
    }, 450);
  }
  function clearHold() {
    if (hold.timer) { clearTimeout(hold.timer); hold.timer = 0; }
    if (hold.interval) { clearInterval(hold.interval); hold.interval = 0; }
    if (hold.btn) { hold.btn.classList.remove('down'); hold.btn = null; }
    hold.key = ''; hold.dir = 0; hold.held = false;
  }
  function cancelHoldIfMove(e) {
    if (!hold.key || hold.held) return;
    var dx = (e.clientX || 0) - hold.x, dy = (e.clientY || 0) - hold.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearHold();
  }
  function endHold() {
    if (hold.key && hold.held) {
      hold.skipClick = Date.now();
      setTimeout(function () { hold.skipClick = 0; }, 600);
    }
    clearHold();
  }

  function syncLookCur() {
    var sg = lookSig(design);
    for (var i = 0; i < looks.length; i++) if (looks[i].sig === sg) { lookCur = i; return; }
  }
  function saveChange() { syncLookCur(); persistDesign(); if (ST) renderStudio(ST); else renderPreview(); if (fullEdit && selEl === 'clock') renderInspector(); }
  function resetClockDate() {
    design.clockX = 96; design.clockY = 62; design.clockScale = 1; design.clockStretch = 1; design.clockDate = 'separate';
    design.dateX = 96; design.dateY = 240; design.dateScale = 1;
    design.tileX = 0; design.tileY = 0;
    persistDesign();
    if (ST) renderStudio(ST); else renderPreview();
    toast('Uhr und Datum zurückgesetzt.');
  }
  function resetMusic() {
    design.music = clone(DEFAULT_MUSIC);
    persistDesign();
    if (ST) renderStudio(ST); else renderPreview();
    toast('Musik-Widgets zurückgesetzt.');
  }
  function setBg(v) {
    if (!v || design.bg === v) return;
    design.bg = v;
    persistDesign();
    if (ST) renderStudio(ST);
  }
  function addTileYoutube() {
    var i = findTileIndex(function (t) { return t.kind === 'app' && t.app === '111299001912'; });
    if (i < 0) {
      design.tiles.push({ id: newId(), label: 'YouTube', kind: 'app', app: '111299001912', icon: '' });
      i = design.tiles.length - 1;
      persistDesign();
      if (ST) renderStudio(ST);
    }
    openEditor(i);
  }
  function addTilePs5() {
    var i = findTileIndex(function (t) { return t.kind === 'hdmi'; });
    if (i < 0) {
      var used = {};
      for (var k = 0; k < design.tiles.length; k++) if (design.tiles[k].kind === 'hdmi') used[design.tiles[k].hdmi] = 1;
      var port = 1;
      while (port < 4 && used[port]) port++;
      design.tiles.push({ id: newId(), label: 'PS5', kind: 'hdmi', hdmi: port, icon: '' });
      i = design.tiles.length - 1;
      persistDesign();
      if (ST) renderStudio(ST);
    }
    openEditor(i);
  }
  function addTileApp() {
    design.tiles.push({ id: newId(), label: 'Meine App', kind: 'app', app: '', icon: '' });
    var i = design.tiles.length - 1;
    persistDesign();
    if (ST) renderStudio(ST);
    openEditor(i);
  }
  function addTileAt() {
    if (design.tiles.length >= 9) { toast('Mehr als 9 Kacheln gehen nicht.'); return; }
    design.tiles.push({ id: newId(), label: 'ArchiveTune', kind: 'at', link: '', icon: '' });
    var i = design.tiles.length - 1;
    persistDesign();
    if (ST) renderStudio(ST);
    openEditor(i);
  }

  function onInspectorClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b;
    if ((b = t.closest('[data-dec],[data-inc]'))) {
      if (Date.now() - hold.skipClick < 500) { hold.skipClick = 0; return; }
      stepBy(b.getAttribute('data-dec') || b.getAttribute('data-inc'), b.hasAttribute('data-dec') ? -1 : 1);
      return;
    }
    if ((b = t.closest('[data-move]'))) {
      var row = b.closest('.tilerow');
      if (!row || b.disabled) return;
      var i = parseInt(row.getAttribute('data-i'), 10);
      var to = i + parseInt(b.getAttribute('data-move'), 10);
      if (to < 0 || to >= design.tiles.length) return;
      var tmp = design.tiles[to]; design.tiles[to] = design.tiles[i]; design.tiles[i] = tmp;
      persistDesign();
      if (ST) renderStudio(ST);
      return;
    }
    if ((b = t.closest('.tilerow'))) { openEditor(parseInt(b.getAttribute('data-i'), 10)); return; }
    if ((b = t.closest('#add-youtube'))) { addTileYoutube(); return; }
    if ((b = t.closest('#add-ps5'))) { addTilePs5(); return; }
    if ((b = t.closest('#add-app'))) { addTileApp(); return; }
    if ((b = t.closest('#add-at'))) { addTileAt(); return; }
    if ((b = t.closest('[data-cpreset]'))) {
      var cp = CLOCK_PRESETS[b.getAttribute('data-cpreset')];
      if (cp) {
        for (var kk in cp.set) if (Object.prototype.hasOwnProperty.call(cp.set, kk)) design[kk] = cp.set[kk];
        saveChange();
        toast('Uhr-Stil „' + cp.label + '“ gesetzt.');
      }
      return;
    }
    if ((b = t.closest('#pvReset'))) { resetClockDate(); return; }
    if ((b = t.closest('#mReset')) || (b = t.closest('[data-act="reset-music"]'))) { resetMusic(); return; }
    if ((b = t.closest('#bg-own'))) { var f = $('file-bg'); if (f) f.click(); return; }
    if ((b = t.closest('#ph-add'))) { var pf = $('file-photo'); if (pf) pf.click(); return; }
    if ((b = t.closest('[data-ph-del]'))) {
      var pdel = parseInt(b.getAttribute('data-ph-del'), 10);
      if (isNaN(pdel) || pdel < 0 || pdel >= design.photo.items.length) return;
      design.photo.items.splice(pdel, 1);
      persistDesign();
      if (ST) renderStudio(ST); else renderPreview();
      renderInspector();
      return;
    }
    if ((b = t.closest('[data-in-item]'))) {
      var ik = b.getAttribute('data-in-item');
      if (INFO_KEYS.indexOf(ik) < 0) return;
      design.info.items[ik] = (design.info.items[ik] === 'on') ? 'off' : 'on';
      persistDesign();
      if (ST) renderStudio(ST); else renderPreview();
      renderInspector();
      return;
    }
    if ((b = t.closest('#in-place-go'))) { geocodePlace(); return; }
    if ((b = t.closest('[data-bg]'))) { setBg(b.getAttribute('data-bg')); return; }
    b = t.closest('[data-clock],[data-time],[data-seconds],[data-clockpad],[data-date],[data-join],[data-dim],[data-ink],[data-size],[data-align],[data-tgap],[data-code],[data-face],[data-look],[data-cacc],[data-shadow],[data-tint],[data-taccent],[data-shape],[data-ishape],[data-isize],[data-focus],[data-amb],[data-ambmin],[data-ambdate],[data-ambmove],[data-tlabels],[data-tcaps],[data-tshadow],[data-tone],[data-vig],[data-mp-on],[data-mp-main],[data-mp-style],[data-mp-ink],[data-mp-accent],[data-mp-radius],[data-mp-cover],[data-mp-progress],[data-mp-controls],[data-mp-align],[data-ml-on],[data-ml-look],[data-ml-style],[data-ml-ink],[data-ml-accent],[data-ml-radius],[data-ml-align],[data-ml-title],[data-ph-on],[data-ph-slide],[data-ph-fit],[data-ph-frame],[data-ph-focus],[data-ph-shuffle],[data-ph-radius],[data-ph-shadow],[data-in-on],[data-in-style],[data-in-ink],[data-in-accent],[data-in-radius],[data-in-labels],[data-in-icons],[data-in-unit]');
    if (!b) return;
    if (b.hasAttribute('data-clock')) { design.clock = b.getAttribute('data-clock'); saveChange(); return; }
    if (b.hasAttribute('data-time')) { design.time = b.getAttribute('data-time'); saveChange(); return; }
    if (b.hasAttribute('data-seconds')) { design.seconds = b.getAttribute('data-seconds'); saveChange(); return; }
    if (b.hasAttribute('data-clockpad')) { design.clockPad = b.getAttribute('data-clockpad') === 'off' ? 'off' : 'on'; saveChange(); return; }
    if (b.hasAttribute('data-date')) { design.date = b.getAttribute('data-date'); saveChange(); return; }
    if (b.hasAttribute('data-join')) { design.clockDate = b.getAttribute('data-join'); saveChange(); return; }
    if (b.hasAttribute('data-dim')) { design.dim = b.getAttribute('data-dim'); saveChange(); return; }
    if (b.hasAttribute('data-face')) { design.clockFace = b.getAttribute('data-face'); saveChange(); return; }
    if (b.hasAttribute('data-look')) { design.clockLook = b.getAttribute('data-look'); saveChange(); return; }
    if (b.hasAttribute('data-cacc')) { design.clockAccent = b.getAttribute('data-cacc'); saveChange(); return; }
    if (b.hasAttribute('data-look-use')) { applyLook(parseInt(b.getAttribute('data-look-use'), 10)); return; }
    if (b.hasAttribute('data-look-del')) { removeLook(parseInt(b.getAttribute('data-look-del'), 10)); return; }
    if (b.hasAttribute('data-shadow')) { design.clockShadow = b.getAttribute('data-shadow'); saveChange(); return; }
    if (b.hasAttribute('data-tint')) { design.tileTint = b.getAttribute('data-tint'); persistDesign(); if (ST) renderStudio(ST); else renderPreview(); renderInspector(); return; }
    if (b.hasAttribute('data-taccent')) { design.tileAccent = b.getAttribute('data-taccent'); saveChange(); return; }
    if (b.hasAttribute('data-shape')) { design.tileShape = b.getAttribute('data-shape'); saveChange(); return; }
    if (b.hasAttribute('data-ishape')) { design.tileIconShape = b.getAttribute('data-ishape'); saveChange(); return; }
    if (b.hasAttribute('data-isize')) { design.tileIconSize = b.getAttribute('data-isize'); saveChange(); return; }
    if (b.hasAttribute('data-focus')) { design.tileFocus = b.getAttribute('data-focus') === 'zoom' ? 'zoom' : 'ring'; saveChange(); return; }
    if (b.hasAttribute('data-tlabels')) { design.tileLabels = b.getAttribute('data-tlabels'); saveChange(); return; }
    if (b.hasAttribute('data-tone')) { design.bgTone = b.getAttribute('data-tone'); saveChange(); return; }
    if (b.hasAttribute('data-amb')) { design.ambient = b.getAttribute('data-amb') === 'on' ? 'on' : 'off'; saveChange(); renderInspector(); return; }
    if (b.hasAttribute('data-ambmin')) { design.ambientMin = parseInt(b.getAttribute('data-ambmin'), 10) || 5; saveChange(); return; }
    if (b.hasAttribute('data-ink')) { design.ink = b.getAttribute('data-ink'); saveChange(); return; }
    if (b.hasAttribute('data-size')) { design.tileSize = b.getAttribute('data-size'); saveChange(); return; }
    if (b.hasAttribute('data-align')) { design.tileAlign = b.getAttribute('data-align'); saveChange(); return; }
    if (b.hasAttribute('data-tgap')) { design.tileGap = b.getAttribute('data-tgap'); saveChange(); return; }
    if (b.hasAttribute('data-tshadow')) { design.tileShadow = b.getAttribute('data-tshadow'); saveChange(); return; }
    if (b.hasAttribute('data-tcaps')) { design.tileCaps = b.getAttribute('data-tcaps'); saveChange(); return; }
    if (b.hasAttribute('data-vig')) { design.vignette = b.getAttribute('data-vig') === 'on' ? 'on' : 'off'; saveChange(); return; }
    if (b.hasAttribute('data-ambdate')) { design.ambDate = b.getAttribute('data-ambdate') === 'off' ? 'off' : 'on'; saveChange(); return; }
    if (b.hasAttribute('data-ambmove')) { design.ambMove = b.getAttribute('data-ambmove') === 'off' ? 'off' : 'on'; saveChange(); return; }
    if (b.hasAttribute('data-code')) { design.hideCode = b.getAttribute('data-code') === 'hide'; saveChange(); return; }
    if (b.hasAttribute('data-mp-on')) { design.music.player.on = b.getAttribute('data-mp-on') === 'on'; applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-main')) { design.music.player.main = b.getAttribute('data-mp-main'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-style')) { design.music.player.style = b.getAttribute('data-mp-style'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-ink')) { design.music.player.ink = b.getAttribute('data-mp-ink'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-accent')) { design.music.player.accent = b.getAttribute('data-mp-accent'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-radius')) { design.music.player.radius = b.getAttribute('data-mp-radius'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-cover')) { design.music.player.cover = b.getAttribute('data-mp-cover'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-progress')) { design.music.player.progress = b.getAttribute('data-mp-progress'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-controls')) { design.music.player.controls = b.getAttribute('data-mp-controls'); applyMusicChange(); return; }
    if (b.hasAttribute('data-mp-align')) { design.music.player.align = b.getAttribute('data-mp-align'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-on')) { design.music.lyrics.on = b.getAttribute('data-ml-on') === 'on'; applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-look')) { design.music.lyrics.look = b.getAttribute('data-ml-look'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-style')) { design.music.lyrics.style = b.getAttribute('data-ml-style'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-ink')) { design.music.lyrics.ink = b.getAttribute('data-ml-ink'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-accent')) { design.music.lyrics.accent = b.getAttribute('data-ml-accent'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-radius')) { design.music.lyrics.radius = b.getAttribute('data-ml-radius'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-align')) { design.music.lyrics.align = b.getAttribute('data-ml-align'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ml-title')) { design.music.lyrics.title = b.getAttribute('data-ml-title'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-on')) { design.photo.on = b.getAttribute('data-ph-on') === 'on'; applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-slide')) { design.photo.slide = parseInt(b.getAttribute('data-ph-slide'), 10) || 0; applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-fit')) { design.photo.fit = b.getAttribute('data-ph-fit'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-frame')) { design.photo.frame = b.getAttribute('data-ph-frame'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-focus')) { design.photo.focus = b.getAttribute('data-ph-focus'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-shuffle')) { design.photo.shuffle = b.getAttribute('data-ph-shuffle') === 'on' ? 'on' : 'off'; applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-radius')) { design.photo.radius = b.getAttribute('data-ph-radius'); applyMusicChange(); return; }
    if (b.hasAttribute('data-ph-shadow')) { design.photo.shadow = b.getAttribute('data-ph-shadow'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-on')) { design.info.on = b.getAttribute('data-in-on') === 'on'; applyMusicChange(); return; }
    if (b.hasAttribute('data-in-style')) { design.info.style = b.getAttribute('data-in-style'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-ink')) { design.info.ink = b.getAttribute('data-in-ink'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-accent')) { design.info.accent = b.getAttribute('data-in-accent'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-radius')) { design.info.radius = b.getAttribute('data-in-radius'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-labels')) { design.info.labels = b.getAttribute('data-in-labels'); applyMusicChange(); return; }
    if (b.hasAttribute('data-in-icons')) { design.info.icons = b.getAttribute('data-in-icons') === 'off' ? 'off' : 'on'; applyMusicChange(); return; }
    if (b.hasAttribute('data-in-unit')) { design.info.unit = b.getAttribute('data-in-unit') === 'f' ? 'f' : 'c'; applyMusicChange(); return; }
  }

  /* 5.9.0: pick a photo for the photo widget – scale it down (long side 1280 px) and store it like the background. */
  function renderPhotoJpeg(img, maxSide, q) {
    var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
    if (!sw || !sh) return '';
    var s = Math.min(1, maxSide / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    try { g.imageSmoothingQuality = 'high'; } catch (e) {}
    g.drawImage(img, 0, 0, w, h);
    try { return c.toDataURL('image/jpeg', q); } catch (e) { return ''; }
  }
  function handlePhotoFile(input) {
    var file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (design.photo.items.length >= 8) { toast('Mehr als 8 Fotos gehen nicht – erst eins entfernen.'); return; }
    toast('Foto wird vorbereitet …');
    fileToImage(file, function (img) {
      if (!img) { toast('Bild konnte nicht gelesen werden.'); return; }
      var data = renderPhotoJpeg(img, 1280, 0.78);
      if (data.length > 800000) data = renderPhotoJpeg(img, 1280, 0.6);
      if (data.length > 800000) data = renderPhotoJpeg(img, 960, 0.62);
      if (!data || data.length > 1500000) { toast('Bild ist zu groß – bitte ein kleineres Foto wählen.'); return; }
      var name = 'photo-' + stamp() + '.jpg';
      var ok = false;
      try { ok = A.saveImage(name, data); } catch (e) { ok = false; }
      if (!ok) { toast('Foto konnte nicht gespeichert werden.'); return; }
      imgCache['img/' + name] = data;
      imgVersion++;
      design.photo.items.push('img/' + name);
      design.photo.on = true;
      persistDesign();
      if (ST) renderStudio(ST); else renderPreview();
      renderInspector();
      toast('Foto hinzugefügt (' + design.photo.items.length + '). Jetzt „An TV senden“.');
    });
  }

  /* 5.9.0: look up the place for the info widget's weather/temperature via open-meteo geocoding (no key, no account). */
  function geocodePlace() {
    var inp = $('in-place');
    if (!inp) return;
    var q = String(inp.value || '').replace(/^\s+|\s+$/g, '').slice(0, 40);
    var hint = $('in-place-hint');
    if (!q) { if (hint) hint.textContent = 'Bitte einen Ort eingeben, z. B. Berlin.'; return; }
    if (hint) hint.textContent = 'Suche „' + q + '“ …';
    var x = new XMLHttpRequest();
    x.open('GET', 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=1&language=de&format=json', true);
    x.timeout = 10000;
    x.onload = function () {
      var o = null;
      if (x.status === 200) { try { o = JSON.parse(x.responseText); } catch (e) { o = null; } }
      var r = o && o.results && o.results[0];
      if (!r || !isFinite(Number(r.latitude)) || !isFinite(Number(r.longitude))) {
        if (hint) hint.textContent = 'Ort nicht gefunden. Andere Schreibweise versuchen (z. B. „München“).';
        return;
      }
      design.info.place = String(r.name || q).slice(0, 40);
      design.info.lat = Math.round(Number(r.latitude) * 10000) / 10000;
      design.info.lon = Math.round(Number(r.longitude) * 10000) / 10000;
      persistDesign();
      if (ST) renderStudio(ST); else renderPreview();
      renderInspector();
      toast('Ort gesetzt: ' + design.info.place + '. Der TV holt Temperatur und Wetter selbst.');
    };
    x.onerror = x.ontimeout = function () {
      if (hint) hint.textContent = 'Kein Internet – Ort konnte nicht gesucht werden.';
    };
    try { x.send(); } catch (e) { if (hint) hint.textContent = 'Kein Internet – Ort konnte nicht gesucht werden.'; }
  }

  function handleBgFile(input) {
    var file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    toast('Foto wird vorbereitet …');
    fileToImage(file, function (img) {
      if (!img) { toast('Bild konnte nicht gelesen werden.'); return; }
      var data = renderJpeg(img, 1920, 1080, 0.72);
      if (data.length > 1400000) data = renderJpeg(img, 1920, 1080, 0.5);
      if (data.length > 1400000) data = renderJpeg(img, 1280, 720, 0.6);
      if (!data || data.length > 1900000) { toast('Bild ist zu groß – bitte ein kleineres Foto wählen.'); return; }
      var name = 'bg-' + stamp() + '.jpg';
      var ok = false;
      try { ok = A.saveImage(name, data); } catch (e) { ok = false; }
      if (!ok) { toast('Foto konnte nicht gespeichert werden.'); return; }
      imgCache['img/' + name] = data;
      imgVersion++;
      design.bg = 'img/' + name;
      persistDesign();
      if (ST) renderStudio(ST);
      toast('Hintergrund gesetzt. Jetzt „An TV senden“.');
    });
  }

  /* Stage gestures: select by tap; drag/resize only the selected element and only in fullscreen. */
  function stagePick(e) {
    if (!fullEdit) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var el = e.target && e.target.closest ? e.target.closest('[data-drag]') : null;
    if (!el) return;
    var kind = el.getAttribute('data-drag');
    if (!kind) return;
    if (kind === 'date' && design.clockDate === 'joined') kind = 'clock';
    if (selEl !== kind) { selectEl(kind); return; }
    pvDown(el, e);
    if (pvDrag) {
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    }
  }
  if (window.PointerEvent) {
    $('pvStage').addEventListener('pointerdown', stagePick);
    window.addEventListener('pointermove', function (e) { if (pvDrag) pvMove(e.clientX, e.clientY); });
    window.addEventListener('pointerup', function () { pvEnd(); });
    window.addEventListener('pointercancel', function () { pvEnd(); });
  } else {
    $('pvStage').addEventListener('mousedown', function (e) { if (e.button !== 0) return; stagePick(e); if (pvDrag) e.preventDefault(); });
    $('pvStage').addEventListener('touchstart', function (e) {
      var t = e.touches[0]; if (!t || !fullEdit) return;
      var el = e.target && e.target.closest ? e.target.closest('[data-drag]') : null;
      if (!el) return;
      var kind = el.getAttribute('data-drag');
      if (kind === 'date' && design.clockDate === 'joined') kind = 'clock';
      if (selEl !== kind) { selectEl(kind); return; }
      pvDown(el, { target: e.target, clientX: t.clientX, clientY: t.clientY });
      if (pvDrag) e.preventDefault();
    }, { passive: false });
    window.addEventListener('mousemove', function (e) { if (pvDrag) pvMove(e.clientX, e.clientY); });
    window.addEventListener('mouseup', function () { pvEnd(); });
    window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t && pvDrag) { pvMove(t.clientX, t.clientY); e.preventDefault(); } }, { passive: false });
    window.addEventListener('touchend', function () { pvEnd(); });
  }

  $('openEditor').addEventListener('click', function () { openFullEditor(selEl); });
  $('fsDone').addEventListener('click', closeFullEditor);
  $('fsSend').addEventListener('click', function () { doSend(); });
  $('fsUndo').addEventListener('click', doUndo);
  $('fsRedo').addEventListener('click', doRedo);
  $('lookTpl').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-tpl]') : null;
    if (b) applyTemplate(b.getAttribute('data-tpl'));
  });
  $('elRail').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (b) openFullEditor(b.getAttribute('data-el'));
  });
  $('fsRail').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (b) selectEl(b.getAttribute('data-el'));
  });
  $('fsInspector').addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var b = e.target && e.target.closest ? e.target.closest('[data-dec],[data-inc]') : null;
    if (b) startHold(b, e);
  });
  $('fsInspector').addEventListener('pointermove', function (e) { cancelHoldIfMove(e); });
  document.addEventListener('pointerup', function () { endHold(); });
  document.addEventListener('pointercancel', function () { endHold(); });
  $('fsInspector').addEventListener('scroll', function () { if (!hold.held) clearHold(); }, true);
  $('fsInspector').addEventListener('click', onInspectorClick);
  $('looksList').addEventListener('click', onInspectorClick);
  $('looksList').addEventListener('click', function (e) {
    var u = e.target && e.target.closest ? e.target.closest('[data-look-use]') : null;
    if (u) { applyLook(parseInt(u.getAttribute('data-look-use'), 10)); return; }
    var d = e.target && e.target.closest ? e.target.closest('[data-look-del]') : null;
    if (d) { removeLook(parseInt(d.getAttribute('data-look-del'), 10)); return; }
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'file-bg') handleBgFile(e.target);
    else if (e.target && e.target.id === 'file-photo') handlePhotoFile(e.target);
  });
  document.addEventListener('keydown', function (e) {
    if (e.keyCode === 27 && fullEdit && !editing) closeFullEditor();
    /* 5.6.0: Ctrl/Cmd+Z = undo, Ctrl+Shift+Z or Ctrl+Y = redo (inside the fullscreen editor) */
    if (!fullEdit || !(e.ctrlKey || e.metaKey)) return;
    var tag = e.target && e.target.tagName ? String(e.target.tagName).toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea') return;
    var k = String(e.key || '').toLowerCase();
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if (k === 'y') { e.preventDefault(); doRedo(); }
  });

  function renderStudio(st) {
    var paired = !!st.tvCode;
    var pp = $('pairPill');
    pp.textContent = paired ? 'Verbunden' : 'Nicht verbunden';
    pp.className = 'pill' + (paired ? ' ok' : '');
    if (!pairEditing && document.activeElement !== $('tvcode')) {
      var want = String(st.tvCode || '').toUpperCase();
      if ($('tvcode').value.toUpperCase() !== want) $('tvcode').value = want;
    }
    $('pair-hint').textContent = paired
      ? 'Code gespeichert: ' + String(st.tvCode).toUpperCase() + '. „An TV senden“ schickt dein Design an RoomDeck TV.'
      : 'Noch kein Code gespeichert. Der Code steht in RoomDeck TV oben rechts.';

    renderLooks();
    var bgSig = design.bg + '|' + imgVersion;
    if (bgSig !== lastBgSig) { lastBgSig = bgSig; updateBgPicker(); }
    var tileSig = JSON.stringify(design.tiles) + '|' + imgVersion;
    if (tileSig !== lastTileSig) { lastTileSig = tileSig; renderTileList(); }
    renderPreview();
    syncEditor();
    renderTvApps(st);

    var sendEl = $('send-hint');
    if (st.sending) sendEl.textContent = 'Wird gesendet …';
    else if (st.sendMsg) sendEl.textContent = st.sendMsg;
    else sendEl.textContent = 'Noch nichts gesendet.';

    var qh = $('quick-hint');
    qh.textContent = st.ps5Msg ? st.ps5Msg : DEFAULT_QUICK_HINT;
  }

  // ------------------------------------------------------------------ render: Start + Chat
  function render(s) {
    if (!s) return;
    $('ver').textContent = s.version || '';

    var ws = Number(s.ws) || 0;
    var chip = CHIPS[ws] || CHIPS[0];
    var chipEl = $('chip');
    chipEl.className = 'chip ' + chip.cls;
    $('chipText').textContent = chip.text;
    chipEl.title = s.wsDetail || '';

    // discovered TVs
    var found = s.found || [];
    var fsig = JSON.stringify(found) + '|' + (s.discovering ? '1' : '0');
    if (fsig !== lastFound) {
      lastFound = fsig;
      var ul = $('found');
      ul.innerHTML = '';
      for (var i = 0; i < found.length; i++) {
        var f = found[i];
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-ip', f.ip);
        b.innerHTML = '<div><strong>' + esc(f.name || 'Samsung-TV') + '</strong><span>'
          + esc(f.model || '') + (f.model ? ' · ' : '') + esc(f.ip) + '</span></div><em>Verbinden</em>';
        li.appendChild(b);
        ul.appendChild(li);
      }
      var hint = $('find-hint');
      if (s.discovering) hint.textContent = 'Suche läuft … der TV muss an sein und im gleichen WLAN.';
      else if (found.length) hint.textContent = 'Tippe auf deinen Fernseher:';
      else hint.textContent = '';
      $('btn-find').disabled = !!s.discovering;
      $('btn-find').textContent = s.discovering ? 'Suche läuft …' : 'Fernseher suchen';
    }

    // connected TV
    var box = $('tvbox'), pill = $('wsPill');
    if (s.tvIp) {
      box.hidden = false;
      $('tvname').textContent = s.tvName || ('Fernseher ' + s.tvIp);
      var meta = [];
      if (s.tvModel) meta.push(s.tvModel);
      meta.push(s.tvIp);
      if (ws !== 3 && s.wsDetail) meta.push(s.wsDetail);
      $('tvmeta').textContent = meta.join(' · ');
      box.className = 'tvbox' + (ws === 3 ? '' : (ws === 1 || ws === 2 ? ' warn' : ' bad'));
      if (ws === 3) { pill.textContent = 'Verbunden'; pill.className = 'pill ok'; }
      else if (ws === 1 || ws === 2) { pill.textContent = s.wsDetail || 'Verbinde …'; pill.className = 'pill warn'; }
      else { pill.textContent = 'Nicht verbunden'; pill.className = 'pill err'; }
    } else {
      box.hidden = true;
      pill.textContent = 'Nicht verbunden';
      pill.className = 'pill';
    }

    // chat code
    if (s.code && s.code !== lastCode) {
      lastCode = s.code;
      $('code').textContent = s.code;
      var cb = $('btn-copy');
      cb.textContent = 'Kopieren';
      cb.classList.remove('copied');
    }
    var rh = $('relay-hint');
    if (!s.service) rh.textContent = 'Hintergrunddienst startet …';
    else if (s.relay === 1) rh.textContent = s.relayMode === 'poll'
      ? 'Chat-Kanal bereit (Abholung, Sofort-Kanal startet gleich). Schick den Code oben im Chat.'
      : 'Chat-Kanal ist bereit. Schick den Code oben im Chat.';
    else rh.textContent = 'Chat-Kanal wird geprüft … (Internet nötig)' + (s.relayDetail ? ' – ' + s.relayDetail : '');

    $('selftest').textContent = s.selftest || '';
    $('btn-cam').textContent = s.cameraOn ? 'Kamera-Blick aus' : 'Kamera-Blick an';
    $('cam-hint').textContent = s.cameraMsg || (s.cameraPerm ? 'Kamera-Blick aus.' : 'Kamera-Blick braucht die Kamera-Erlaubnis.');

    var log = s.log || [];
    var lsig = JSON.stringify(log);
    if (lsig !== lastLog) {
      lastLog = lsig;
      var lu = $('log');
      lu.innerHTML = '';
      for (var j = 0; j < log.length && j < 8; j++) {
        var item = document.createElement('li');
        item.textContent = log[j];
        lu.appendChild(item);
      }
      if (!log.length) {
        var empty = document.createElement('li');
        empty.textContent = 'Noch nichts passiert.';
        lu.appendChild(empty);
      }
    }
  }

  // ------------------------------------------------------------------ app update (5.4.0)
  // Native side: Updater.java looks for the newest "RoomDeck-Studio-<version>.apk" asset of the
  // latest GitHub release, downloads it and opens the Android installer.
  var UPD = { state: 'idle', version: '', url: '', msg: '', progress: -1 };
  var updDismissed = '', updManual = false, updAutoAsked = false;
  function updKey() { return UPD.state === 'available' ? 'v' + UPD.version : UPD.state; }
  function renderUpdate() {
    var bar = $('updbar');
    var key = updKey();
    var show = key !== updDismissed && (UPD.state === 'available' || UPD.state === 'downloading' || UPD.state === 'permission' || UPD.state === 'installing' || UPD.state === 'error');
    var title = '', sub = '', yes = 'Jetzt updaten', no = 'Später';
    if (UPD.state === 'available') {
      title = 'Update verfügbar';
      sub = 'Version ' + UPD.version + ' ist da. Willst du updaten?';
    } else if (UPD.state === 'downloading') {
      title = 'Update wird geladen …';
      sub = UPD.progress > 0 ? UPD.progress + ' %' : 'Einen Moment …';
      yes = ''; no = '';
    } else if (UPD.state === 'permission') {
      title = 'Update bereit';
      sub = UPD.msg || 'Erlaube Studio, die neue Version zu installieren, und tippe dann auf „Weiter“.';
      yes = 'Weiter'; no = 'Später';
    } else if (UPD.state === 'installing') {
      title = 'Update wird installiert';
      sub = UPD.msg || 'Bestätige die Installation auf dem Handy.';
      yes = ''; no = '';
    } else if (UPD.state === 'error') {
      title = 'Update nicht möglich';
      sub = UPD.msg || 'Bitte später nochmal versuchen.';
      yes = 'Nochmal versuchen'; no = 'Schließen';
    }
    if (bar) {
      bar.hidden = !show;
      $('updTitle').textContent = title;
      $('updSub').textContent = sub;
      $('updYes').hidden = !yes; $('updYes').textContent = yes;
      $('updNo').hidden = !no; $('updNo').textContent = no;
    }
    var cs = $('updCardStatus');
    if (cs) {
      cs.textContent = UPD.state === 'available' ? 'Update ' + UPD.version + ' verfügbar.'
        : UPD.state === 'checking' ? 'Suche nach Update …'
        : UPD.state === 'downloading' ? 'Update wird geladen … ' + (UPD.progress > 0 ? UPD.progress + ' %' : '')
        : UPD.state === 'permission' ? 'Update ist geladen. Studio darf die neue Version noch nicht installieren.'
        : UPD.state === 'installing' ? 'Update wird installiert …'
        : UPD.state === 'error' ? (UPD.msg || 'Suche fehlgeschlagen.')
        : UPD.state === 'none' ? 'RoomDeck Studio ' + ((S && S.version) || '') + ' ist aktuell.'
        : 'Noch nicht gesucht.';
    }
  }
  function pollUpdate() {
    if (!A || !A.getUpdate) return;
    var u = parseJson(A.getUpdate());
    if (!u) return;
    var was = UPD.state;
    if (!(u.state === UPD.state && u.version === UPD.version && u.msg === UPD.msg && u.progress === UPD.progress)) {
      UPD = u;
      if (was === 'checking' && u.state === 'none' && updManual) toast('RoomDeck Studio ist aktuell (' + ((S && S.version) || '') + ').');
      if (was === 'checking' && u.state === 'available' && updManual) toast('Update ' + u.version + ' verfügbar.');
      if (was === 'checking') updManual = false;
      renderUpdate();
    }
    /* download and check finish fast: keep polling every 250 ms while they run */
    if (UPD.state === 'checking' || UPD.state === 'downloading') setTimeout(pollUpdate, 250);
  }
  function startUpdateCheck(manual) {
    if (!A || !A.checkUpdate) return;
    if (manual) { updManual = true; updDismissed = ''; toast('Suche nach Update …', 1400); }
    UPD = parseJson(A.checkUpdate()) || UPD;
    renderUpdate();
    setTimeout(pollUpdate, 250);
  }

  // ------------------------------------------------------------------ poll native state
  function tick() {
    if (document.hidden) return;
    var s = parseJson(A.getState());
    if (s) S = s;
    var st = parseJson(A.getStudio());
    if (st) {
      ST = st;
      if (!studioInit) {
        studioInit = true;
        design = normalizeDesign(parseJson(st.design));
        histReset();
        loadLooks();
        loadImageRefs(function () { if (ST) renderStudio(ST); sendLooks(); });
      }
      renderStudio(st);
    }
    render(s);
    pollUpdate();
    if (!updAutoAsked && studioInit && A && A.checkUpdate) {
      updAutoAsked = true;
      setTimeout(function () { startUpdateCheck(false); }, 1200);
    }
  }
  function tickSoon() { setTimeout(tick, 250); }

  // ------------------------------------------------------------------ tabs
  function showTab(name) {
    activeTab = name;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === name);
    var pages = document.querySelectorAll('.page');
    for (var j = 0; j < pages.length; j++) pages[j].hidden = pages[j].getAttribute('data-page') !== name;
    if (name === 'tv') { renderPreview(); setTimeout(renderPreview, 60); }
    window.scrollTo(0, 0);
  }
  var tabBtns = document.querySelectorAll('.tab');
  for (var ti = 0; ti < tabBtns.length; ti++) {
    tabBtns[ti].addEventListener('click', function () { showTab(this.getAttribute('data-tab')); });
  }

  // ------------------------------------------------------------------ connect + remote
  $('btn-find').addEventListener('click', function () {
    A.discover();
    $('find-hint').textContent = 'Suche läuft … der TV muss an sein und im gleichen WLAN.';
    $('btn-find').disabled = true;
    $('btn-find').textContent = 'Suche läuft …';
    setTimeout(tick, 400);
  });

  $('found').addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-ip]') : null;
    if (!btn) return;
    A.setIp(btn.getAttribute('data-ip'));
    $('ip').value = btn.getAttribute('data-ip');
    tick();
    setTimeout(tick, 700);
  });

  $('btn-toggle-ip').addEventListener('click', function () {
    var row = $('iprow');
    row.hidden = !row.hidden;
    if (!row.hidden) $('ip').focus();
  });

  function validIp(v) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return false;
    var p = v.split('.');
    for (var i = 0; i < 4; i++) if (Number(p[i]) > 255) return false;
    return true;
  }

  $('btn-ip').addEventListener('click', function () {
    var v = $('ip').value.trim();
    if (!validIp(v)) {
      $('find-hint').textContent = 'Bitte eine IP wie 192.168.1.50 eingeben (4 Zahlen mit Punkten).';
      $('ip').focus();
      return;
    }
    A.setIp(v);
    $('ip').blur();
    $('find-hint').textContent = 'Verbinde mit ' + v + ' … beim ersten Mal am TV auf „Zulassen“ tippen.';
    tick();
    setTimeout(tick, 700);
  });

  $('ip').addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); $('btn-ip').click(); }
  });

  $('btn-disc').addEventListener('click', function () { A.disconnect(); tick(); });

  var keyButtons = document.querySelectorAll('[data-key]');
  for (var ki = 0; ki < keyButtons.length; ki++) {
    keyButtons[ki].addEventListener('click', function () {
      if (this.closest && this.closest('#tvkeys')) return; // TV menu buttons have their own handler below
      var k = this.getAttribute('data-key');
      if (!k) return;
      A.sendKey(k);
      tickSoon();
    });
  }

  $('btn-mouse').addEventListener('click', function () { A.openMouse(); });

  $('q-youtube').addEventListener('click', function () {
    if (!S || !S.tvIp) { toast('Erst den Fernseher verbinden.'); return; }
    A.openApp('youtube');
    toast('YouTube wird geöffnet …');
    tickSoon();
  });
  $('q-tv').addEventListener('click', function () {
    if (!S || !S.tvIp) { toast('Erst den Fernseher verbinden.'); return; }
    A.openApp('roomdeck tv');
    toast('RoomDeck TV wird geöffnet …');
    tickSoon();
  });
  $('q-ps5').addEventListener('click', function () {
    if (!S || !S.tvIp) { toast('Erst den Fernseher verbinden.'); return; }
    var port = 1;
    for (var i = 0; i < design.tiles.length; i++) {
      if (design.tiles[i].kind === 'hdmi') { port = design.tiles[i].hdmi || 1; break; }
    }
    A.openPs5(port);
    $('quick-hint').textContent = 'RoomDeck TV wird geöffnet …';
    setTimeout(tick, 700); setTimeout(tick, 2000); setTimeout(tick, 4000);
  });

  // ------------------------------------------------------------------ TV-App: pairing
  $('tvcode').addEventListener('input', function () {
    pairEditing = true;
    this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  $('tvcode').addEventListener('keydown', function (e) {
    if (e.keyCode === 13) { e.preventDefault(); $('btn-pair').click(); }
  });
  $('btn-look-save').addEventListener('click', function () { saveCurrentLook(); });
  $('look-name').addEventListener('keydown', function (e) { if (e.keyCode === 13) { e.preventDefault(); saveCurrentLook(); } });
  $('btn-pair').addEventListener('click', function () {
    var saved = '';
    try { saved = A.setTvCode($('tvcode').value) || ''; } catch (e) { saved = ''; }
    pairEditing = false;
    if (!saved) {
      $('pair-hint').textContent = 'Bitte den Code vom TV eintragen (z. B. K7M2QX).';
      toast('Code nicht erkannt.');
      return;
    }
    $('tvcode').value = saved;
    $('tvcode').blur();
    if (ST) { ST.tvCode = saved.toLowerCase(); renderStudio(ST); }
    toast('TV-Code gespeichert: ' + saved);
    setTimeout(tick, 300);
  });
  $('tvcode').addEventListener('blur', function () { pairEditing = false; });

  // ------------------------------------------------------------------ TV-App: music widgets
  // Every TV-App control lives in the fullscreen editor's inspector; clicks are handled
  // by the delegated onInspectorClick() handler above.
  function applyMusicChange(coal) {
    design.music = normalizeMusic(design.music);
    persistDesign(coal);
    if (ST) renderStudio(ST); else renderPreview();
  }

  // ------------------------------------------------------------------ TV settings (direct TV menus) + TV app list
  var TVKEY_NAMES = {
    pmode: 'Bildmodus', psize: 'Bildformat', tools: 'Tools', menu: 'Einstellungen',
    ambient: 'Art Mode', caption: 'Untertitel', info: 'Info', source: 'Quelle'
  };
  $('tvkeys').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-key]') : null;
    if (!b) return;
    var k = b.getAttribute('data-key');
    try { A.sendKey(k); } catch (er) {}
    var name = TVKEY_NAMES[k] || k;
    $('tvkey-hint').textContent = '„' + name + '“ wurde an den Fernseher geschickt. Schau auf den TV – falls nichts aufgeht, ist der Fernseher nicht verbunden.';
    toast(name + ' an den TV gesendet.');
  });

  function renderTvApps(st) {
    var hint = $('tvapps-hint');
    if (st.tvAppsBusy) hint.textContent = 'Suche Apps auf dem Fernseher …';
    else if (st.tvAppsMsg) hint.textContent = st.tvAppsMsg;
    else hint.textContent = 'Noch nicht geladen. Tippe auf „Apps vom TV laden“ – der Fernseher muss an und verbunden sein.';
    var arr = parseJson(st.tvApps);
    if (!arr || typeof arr.length !== 'number') arr = [];
    var sig = JSON.stringify(arr);
    if (sig === lastAppsSig) return;
    lastAppsSig = sig;
    var html = '';
    for (var i = 0; i < arr.length; i++) {
      var a = arr[i] || {};
      var id = String(a.id || '');
      if (!APP_RE.test(id)) continue;
      var name = String(a.name || id).slice(0, 40);
      html += '<button class="chipbtn solid" type="button" data-app="' + esc(id) + '" data-name="' + esc(name) + '">+ ' + esc(name) + '</button>';
    }
    $('tvapps-list').innerHTML = html;
  }
  $('btn-tvapps').addEventListener('click', function () {
    var ok = false;
    try { ok = A.tvApps(); } catch (er) { ok = false; }
    if (ok) {
      $('tvapps-hint').textContent = 'Suche Apps auf dem Fernseher …';
      setTimeout(tick, 350); setTimeout(tick, 1000); setTimeout(tick, 2200); setTimeout(tick, 4200); setTimeout(tick, 7500);
    } else {
      tick();
    }
  });
  $('tvapps-list').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-app]') : null;
    if (!b) return;
    var id = b.getAttribute('data-app');
    var name = String(b.getAttribute('data-name') || 'App').slice(0, 24) || 'App';
    if (findTileIndex(function (t) { return t.kind === 'app' && t.app === id; }) >= 0) { toast('„' + name + '“ ist schon als Kachel drin.'); return; }
    if (design.tiles.length >= 9) { toast('Mehr als 9 Kacheln gehen nicht.'); return; }
    design.tiles.push({ id: newId(), label: name, kind: 'app', app: id, icon: '' });
    persistDesign();
    if (ST) renderStudio(ST);
    toast('Kachel „' + name + '“ hinzugefügt. Icon unten in der Kachel-Liste änderbar.');
  });

  // ------------------------------------------------------------------ TV-App: tile list + add buttons
  function findTileIndex(test) {
    for (var i = 0; i < design.tiles.length; i++) if (test(design.tiles[i])) return i;
    return -1;
  }
  function newId() { return 't' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }

  $('fsInspector').addEventListener('keydown', function (e) {
    if (e.keyCode !== 13 && e.keyCode !== 32) return;
    var row = e.target && e.target.classList && e.target.classList.contains('tilerow') ? e.target : null;
    if (!row) return;
    e.preventDefault();
    openEditor(parseInt(row.getAttribute('data-i'), 10));
  });

  // ------------------------------------------------------------------ tile editor
  function openEditor(i) {
    if (i < 0 || i >= design.tiles.length) return;
    editing = { index: i, tile: clone(design.tiles[i]) };
    edLibCat = 'Alle'; edLibQuery = '';
    if ($('ed-icon-q')) $('ed-icon-q').value = '';
    $('ed-label').value = editing.tile.label || '';
    $('ed-app').value = editing.tile.app || '';
    if ($('ed-at-link')) $('ed-at-link').value = editing.tile.link || '';
    $('ed-hint').textContent = '';
    renderEditor();
    $('editor').hidden = false;
    document.body.classList.add('editing');
  }
  function closeEditor() {
    editing = null;
    $('editor').hidden = true;
    document.body.classList.remove('editing');
  }

  function renderEditor(skipLib) {
    if (!editing) return;
    var t = editing.tile;
    var isHdmi = t.kind === 'hdmi';
    var isAt = t.kind === 'at';
    $('ed-approw').hidden = isHdmi || isAt;
    $('ed-hdmirow').hidden = !isHdmi;
    if ($('ed-atrow')) $('ed-atrow').hidden = !isAt;
    var kindText = isHdmi ? ('HDMI ' + (t.hdmi || 1) + ' · öffnet den Eingang direkt')
      : (isAt ? (parseAtLink(t.link) ? 'ArchiveTune · verbindet mit dem Handy' : 'ArchiveTune · Link fehlt')
        : (t.app ? ('App · ' + t.app) : 'App · noch ohne App-ID'));
    $('ed-preview').innerHTML = iconBoxHtml(t, 58) + '<span class="ed-meta"><strong>' + esc(t.label || 'App') + '</strong><span>' + esc(kindText) + '</span></span>';
    var ports = document.querySelectorAll('#ed-hdmi [data-port]');
    for (var i = 0; i < ports.length; i++) {
      ports[i].classList.toggle('on', parseInt(ports[i].getAttribute('data-port'), 10) === (t.hdmi || 1));
    }
    var html = '';
    for (var j = 0; j < ICON_CHOICES.length; j++) {
      var c = ICON_CHOICES[j], active, ic;
      if (c.v === '') {
        active = !t.icon;
        ic = '<span class="icbox ic-auto" style="width:26px;height:26px;border-radius:8px"><span class="t" style="font-size:12px">A</span></span>';
      } else if (c.v === 'own') {
        active = String(t.icon || '').indexOf('img/') === 0;
        ic = '<span class="icbox ic-upload" style="width:26px;height:26px;border-radius:8px;color:#fff;font-size:15px">+</span>';
      } else {
        active = t.icon === c.v;
        ic = iconBoxHtml({ icon: c.v, label: c.name, kind: 'app', app: '' }, 26);
      }
      html += '<button type="button" data-icon="' + c.v + '"' + (active ? ' class="on"' : '') + '>' + ic + '<span>' + esc(c.name) + '</span></button>';
    }
    $('ed-icons').innerHTML = html;
    var sug = $('ed-suggest');
    if (sug) {
      var se = (t.kind === 'app' && t.app) ? libMatchApp(t.app) : null;
      sug.innerHTML = (se && t.icon !== libRef(se)) ? '<button type="button" class="btn ghost sm" data-suggest-icon="' + esc(se.id) + '">Icon „' + esc(se.name) + '“ aus der Bibliothek nehmen</button>' : '';
    }
    if (!skipLib) renderIconLib();
  }

  // Darkify-Color-Icon-Bibliothek: Suche, Kategorien, Auswahl (PNG wird in den Studio-Speicher kopiert).
  function libMatches(e, q) {
    if (edLibCat !== 'Alle' && e.cat !== edLibCat) return false;
    if (!q) return true;
    var hay = libFold([e.name, e.id, e.pkg || '', (e.pkgs || []).join(' ')].join(' '));
    var toks = q.split(/\s+/);
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false;
    return true;
  }
  function chooseLibIcon(e) {
    if (!editing || !e) return;
    var name = 'darkify-' + e.id + '.png', ref = 'img/' + name;
    if (!imgCache[ref]) {
      var ok = false;
      try { ok = A.saveImage(name, e.d); } catch (er) { ok = false; }
      if (!ok) { toast('Icon konnte nicht gespeichert werden.'); return; }
      imgCache[ref] = e.d;
      imgVersion++;
    }
    editing.tile.icon = ref;
    renderEditor();
    if (ST) renderStudio(ST);
    toast('Icon „' + e.name + '“ gesetzt. Tippe auf „Fertig“.');
  }
  function renderIconLib() {
    var cats = $('ed-icon-cats'), grid = $('ed-icon-lib'), count = $('ed-lib-count');
    if (!cats || !grid || !editing) return;
    var ch = '';
    for (var i = 0; i < LIB_CATS.length; i++) {
      var c = LIB_CATS[i], n = 0;
      for (var k = 0; k < LIB_ICONS.length; k++) if (c === 'Alle' || LIB_ICONS[k].cat === c) n++;
      if (!n) continue;
      ch += '<button type="button" data-libcat="' + esc(c) + '"' + (edLibCat === c ? ' class="on"' : '') + '>' + esc(c) + '</button>';
    }
    cats.innerHTML = ch;
    var q = libFold(edLibQuery).replace(/^\s+|\s+$/g, '');
    var cur = String(editing.tile.icon || '');
    var html = '', shown = 0;
    for (var j = 0; j < LIB_ICONS.length; j++) {
      var e = LIB_ICONS[j];
      if (!libMatches(e, q)) continue;
      shown++;
      var on = cur === libRef(e);
      html += '<button type="button" class="libitem' + (on ? ' on' : '') + '" data-lib="' + esc(e.id) + '" title="' + esc(e.name + (e.pkg ? ' · ' + e.pkg : '')) + '"><img src="' + e.d + '" alt=""><span>' + esc(e.name) + '</span></button>';
    }
    if (!shown) html = '<div class="libempty">Keine App gefunden. Anderen Namen probieren oder „Eigenes Bild“ nehmen.</div>';
    grid.innerHTML = html;
    if (count) count.textContent = shown === LIB_ICONS.length ? (LIB_ICONS.length + ' Icons') : (shown + ' von ' + LIB_ICONS.length + ' Icons');
  }

  $('ed-label').addEventListener('input', function () {
    if (!editing) return;
    editing.tile.label = this.value;
    renderEditor(true);
  });
  $('ed-app').addEventListener('input', function () {
    if (!editing) return;
    editing.tile.app = this.value.replace(/\s+/g, '');
    renderEditor(true);
  });
  if ($('ed-at-link')) $('ed-at-link').addEventListener('input', function () {
    if (!editing) return;
    editing.tile.link = this.value;
    renderEditor(true);
  });
  $('ed-icon-lib').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-lib]') : null;
    if (!b || !editing) return;
    chooseLibIcon(LIB_BY_ID[b.getAttribute('data-lib')]);
  });
  $('ed-icon-cats').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-libcat]') : null;
    if (!b) return;
    edLibCat = b.getAttribute('data-libcat');
    renderIconLib();
  });
  $('ed-icon-q').addEventListener('input', function () {
    edLibQuery = this.value || '';
    renderIconLib();
  });
  $('ed-suggest').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-suggest-icon]') : null;
    if (!b || !editing) return;
    chooseLibIcon(LIB_BY_ID[b.getAttribute('data-suggest-icon')]);
  });
  $('ed-hdmi').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-port]') : null;
    if (!b || !editing) return;
    editing.tile.hdmi = parseInt(b.getAttribute('data-port'), 10) || 1;
    renderEditor();
  });
  $('ed-icons').addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-icon]') : null;
    if (!b || !editing) return;
    var v = b.getAttribute('data-icon');
    if (v === 'own') { $('file-icon').click(); return; }
    editing.tile.icon = v || '';
    renderEditor();
  });
  $('ed-save').addEventListener('click', function () {
    if (!editing) return;
    var t = editing.tile;
    t.label = String(t.label || '').replace(/^\s+|\s+$/g, '').slice(0, 24) || 'App';
    if (t.kind === 'app') {
      t.app = String(t.app || '').replace(/^\s+|\s+$/g, '');
      if (!APP_RE.test(t.app)) {
        $('ed-hint').textContent = 'Bitte eine gültige App-ID eintragen (Buchstaben, Zahlen, Punkt – z. B. 111299001912).';
        $('ed-app').focus();
        return;
      }
    }
    if (t.kind === 'at') {
      t.link = String(t.link || '').replace(/^\s+|\s+$/g, '');
      if (!parseAtLink(t.link)) {
        $('ed-hint').textContent = 'Bitte den ArchiveTune-Link einfügen (in ArchiveTune: Musik zusammen hören → Sitzung starten → Link kopieren).';
        if ($('ed-at-link')) $('ed-at-link').focus();
        return;
      }
    }
    design.tiles[editing.index] = t;
    persistDesign();
    closeEditor();
    if (ST) renderStudio(ST);
    toast('Kachel gespeichert');
  });
  $('ed-delete').addEventListener('click', function () {
    if (!editing) return;
    design.tiles.splice(editing.index, 1);
    persistDesign();
    closeEditor();
    if (ST) renderStudio(ST);
    toast('Kachel entfernt');
  });
  $('ed-close').addEventListener('click', closeEditor);
  $('editor').addEventListener('click', function (e) { if (e.target === this) closeEditor(); });
  document.addEventListener('keydown', function (e) {
    if (e.keyCode === 27 && editing) closeEditor();
  });

  // ------------------------------------------------------------------ images (canvas: crop + resize + JPEG)
  function stamp() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  function fileToImage(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () { cb(img); };
      img.onerror = function () { cb(null); };
      img.src = fr.result;
    };
    fr.onerror = function () { cb(null); };
    fr.readAsDataURL(file);
  }

  function renderJpeg(img, tw, th, q) {
    var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
    if (!sw || !sh) return '';
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var g = c.getContext('2d');
    var s = Math.max(tw / sw, th / sh), dw = sw * s, dh = sh * s;
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, tw, th);
    g.imageSmoothingEnabled = true;
    try { g.imageSmoothingQuality = 'high'; } catch (e) {}
    g.drawImage(img, (tw - dw) / 2, (th - dh) / 2, dw, dh);
    try { return c.toDataURL('image/jpeg', q); } catch (e) { return ''; }
  }

  $('file-icon').addEventListener('change', function () {
    var file = this.files && this.files[0];
    this.value = '';
    if (!file || !editing) return;
    fileToImage(file, function (img) {
      if (!img) { toast('Bild konnte nicht gelesen werden.'); return; }
      var data = renderJpeg(img, 256, 256, 0.86);
      if (!data || data.length > 400000) { toast('Bild ist zu groß.'); return; }
      var safe = String(editing.tile.id || 'app').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'app';
      var name = 'icon-' + safe + '-' + stamp() + '.jpg';
      var ok = false;
      try { ok = A.saveImage(name, data); } catch (e) { ok = false; }
      if (!ok) { toast('Icon konnte nicht gespeichert werden.'); return; }
      imgCache['img/' + name] = data;
      imgVersion++;
      editing.tile.icon = 'img/' + name;
      renderEditor();
      toast('Icon gesetzt. Tippe auf „Fertig“.');
    });
  });

  // ------------------------------------------------------------------ send to TV
  function doSend() {
    if (!ST || !ST.tvCode) {
      toast('Zuerst den TV-Code aus RoomDeck TV eintragen.');
      $('tvcode').focus();
      return;
    }
    if (!design.tiles.length) { toast('Lege mindestens eine Kachel an.'); return; }
    for (var i = 0; i < design.tiles.length; i++) {
      var t = design.tiles[i];
      if (t.kind === 'app' && !APP_RE.test(String(t.app || '').trim())) {
        openEditor(i);
        $('ed-hint').textContent = 'Bitte eine gültige App-ID eintragen (z. B. 111299001912 für YouTube).';
        return;
      }
      if (t.kind === 'at' && !parseAtLink(t.link)) {
        openEditor(i);
        $('ed-hint').textContent = 'Bitte den ArchiveTune-Link einfügen (in ArchiveTune: Musik zusammen hören → Sitzung starten → Link kopieren).';
        return;
      }
    }
    for (var j = 0; j < design.tiles.length; j++) {
      design.tiles[j].label = String(design.tiles[j].label || 'App').trim().slice(0, 24) || 'App';
      if (design.tiles[j].kind === 'app') design.tiles[j].app = String(design.tiles[j].app || '').trim();
      if (design.tiles[j].kind === 'at') design.tiles[j].link = String(design.tiles[j].link || '').trim();
    }
    persistDesign();
    try { A.sendDesign(); } catch (e) { toast('Senden nicht möglich.'); return; }
    $('send-hint').textContent = 'Wird gesendet …';
    toast('Design wird an den TV gesendet …');
    setTimeout(tick, 400); setTimeout(tick, 1300); setTimeout(tick, 2800);
  }
  $('btn-send').addEventListener('click', doSend);

  // ------------------------------------------------------------------ chat tab
  $('btn-copy').addEventListener('click', function () {
    var s = S;
    if (!s || !s.code) return;
    A.copy(s.code);
    var cb = this;
    cb.textContent = 'Kopiert';
    cb.classList.add('copied');
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(function () { cb.textContent = 'Kopieren'; cb.classList.remove('copied'); }, 1600);
  });
  $('btn-new').addEventListener('click', function () {
    if (!window.confirm('Neuen Code erzeugen? Der bisherige Code gilt dann nicht mehr.')) return;
    A.newCode();
    tick();
    setTimeout(tick, 500);
  });
  $('btn-batt').addEventListener('click', function () {
    A.askBattery();
    $('selftest').textContent = 'Bitte im Dialog „Erlauben“ wählen.';
    setTimeout(tick, 800);
    setTimeout(tick, 2500);
  });
  $('btn-test').addEventListener('click', function () {
    A.selfTest();
    $('selftest').textContent = 'Läuft …';
    setTimeout(tick, 600);
    setTimeout(tick, 2500);
    setTimeout(tick, 5000);
  });
  $('btn-cam').addEventListener('click', function () {
    A.setCameraView(!(S && S.cameraOn));
    tick();
    setTimeout(tick, 800);
  });

  $('updYes').addEventListener('click', function () {
    if (!A || !A.applyUpdate) return;
    if (UPD.state === 'error') { updDismissed = ''; startUpdateCheck(false); return; }
    UPD = parseJson(A.applyUpdate()) || UPD;
    renderUpdate();
    setTimeout(pollUpdate, 250);
  });
  $('updNo').addEventListener('click', function () { updDismissed = updKey(); renderUpdate(); });
  $('updCheck').addEventListener('click', function () { startUpdateCheck(true); });

  // ------------------------------------------------------------------ start
  window.onNativeResume = function () { tick(); };
  window.addEventListener('resize', function () { renderPreview(); });
  tick();
  setInterval(tick, 900);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
})();
