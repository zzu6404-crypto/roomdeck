/* RoomDeck 1.1.0 – Logik der Handy-App. Offline, ohne Framework. */
'use strict';

var STORAGE_KEY = 'roomdeck.state.v1';
var HELPER_URL = 'https://github.com/Apps2Samsung/Apps2Samsung/releases/download/v3.3.3-beta/Apps2Samsung-v3.3.3-beta-android.apk';
var HELPER_RELEASES = 'https://github.com/Apps2Samsung/Apps2Samsung/releases';
var COUCHTV_WGT_URL = 'https://github.com/Seagey/couch-tv/releases/latest/download/couch-tv-samsung.wgt';
var STUDIO_URL = 'https://couchtv.joshuaseage.com/design/';
var REPO_URL = 'https://github.com/zzu6404-crypto/roomdeck';
var REVERSE_DOC_URL = REPO_URL + '/blob/main/docs/REVERSE_ENGINEERING.md';
var DESIGN_FILENAME = 'game-room.roomdeck.json';
var APP_VERSION = '1.1.0';

var ICONS = {
  design: '<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M8 21h8M12 17v4"/><path d="m10 8.5 4 2.2-4 2.2z" fill="currentColor" stroke="none"/>',
  setup: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  remote: '<rect x="7" y="2.5" width="10" height="19" rx="3.5"/><circle cx="12" cy="8" r="1.8"/><path d="M9.6 13h.01M12 13h.01M14.4 13h.01M9.6 16.5h.01M12 16.5h.01M14.4 16.5h.01" stroke-width="2.4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5h.01" stroke-width="2.6"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  arrowRight: '<path d="M4 12h16M13 5l7 7-7 7"/>',
  arrowLeft: '<path d="M20 12H4M11 5l-7 7 7 7"/>',
  chevronDown: '<path d="m5 9 7 7 7-7"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.3"/><circle cx="9" cy="17" r="2.3"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  expand: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 5v4h4M4 13a8 8 0 0 0 14.5 3.5L20 15M20 19v-4h-4"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.5a9.5 9.5 0 0 1 12.4 0M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01" stroke-width="2.8"/>',
  tv: '<rect x="3" y="4.5" width="18" height="12.5" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
  gamepad: '<path d="M7 8h10c2.6 0 4.2 2 4.7 5l.8 4.2c.4 2-2 3.2-3.6 1.8L16 16.5H8L5.1 19c-1.6 1.4-4 .2-3.6-1.8L2.3 13C2.8 10 4.4 8 7 8z"/><path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01" stroke-width="2.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  battery: '<path d="M4 11.5 13 5v6h6.5L11 19v-6H4z" fill="currentColor" stroke="none"/>',
  headphone: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4.5" height="7" rx="2"/><rect x="16.5" y="13" width="4.5" height="7" rx="2"/>',
  apps: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  home: '<path d="M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z"/>',
  back: '<path d="M11 6 5 12l6 6M5 12h9a5 5 0 0 1 5 5v1"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  shield: '<path d="M12 3 5 6v5c0 4.4 2.9 8.2 7 10 4.1-1.8 7-5.6 7-10V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  warn: '<path d="M12 4 3 20h18z"/><path d="M12 10v5M12 17.5h.01" stroke-width="2.2"/>',
  code: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M13.5 5l-3 14"/>',
  send: '<path d="M20 4 3 11l7 3 3 7zM10 14l10-10"/>',
  bolt: '<path d="M13 2 5 13h6l-1 9 8-12h-6z" fill="currentColor" stroke="none"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.4A5.5 5.5 0 0 1 21 20"/>',
  folder: '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 10v7A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z"/>'
};

/* Eingebettete TV-Symbole (viewBox 0 0 96 96, Flächen in currentColor) */
var TV_GLYPHS = {
  cloud: '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M31 76h40a19 19 0 0 0 2.4-37.8A27 27 0 0 0 21 45.5 16 16 0 0 0 31 76z"/></svg>',
  bolt: '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" d="M56 5 19 55h23l-7 36 38-53H50z"/></svg>',
  monitor: '<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="9" y="11" width="78" height="53" rx="10" fill="currentColor"/><rect x="40" y="64" width="16" height="11" fill="currentColor"/><rect x="24" y="75" width="48" height="8" rx="4" fill="currentColor"/></svg>',
  pad: '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M24 20h48c13 0 21 10 23 25l3 20c1 10-10 16-18 9L67 64H29L16 74c-8 7-19 1-18-9l3-20c2-15 10-25 23-25zM31 33h-6v8h-8v6h8v8h6v-8h8v-6h-8zM62 34a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM74 46a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"/></svg>',
  twitch: '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="M17 9h62v43L62 69H46L33 82V69H17zM35 26h8v21h-8zM53 26h8v21h-8z"/></svg>',
  youtube: '<svg viewBox="0 0 96 96" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="M23 24h50a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13H23A13 13 0 0 1 10 59V37a13 13 0 0 1 13-13zM41 36v25l21-12.5z"/></svg>',
  crunchy: '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M65 25a28 28 0 1 0 8 38" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="66" cy="63" r="6" fill="#fff"/></svg>',
  spotify: '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M23 31c15-5 34-4 49 5M26 46c12-4 27-3 40 4M30 60c9-3 19-2 29 3" fill="none" stroke="#07210f" stroke-width="9" stroke-linecap="round"/></svg>',
  stremio: '<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="24" y="24" width="48" height="48" rx="7" transform="rotate(45 48 48)" fill="#EEF0FF"/><path d="M40 33v30l26-15z" fill="#6453e0"/></svg>',
  netflix: '<svg viewBox="0 0 132 84" aria-hidden="true"><text x="66" y="54" text-anchor="middle" font-family="\'Arial Black\',Arial,Helvetica,sans-serif" font-weight="900" font-size="36" textLength="118" lengthAdjust="spacingAndGlyphs" fill="#e50914">NETFLIX</text></svg>',
  play: '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M34 25v46l38-23z" fill="currentColor"/></svg>'
};

var ACCENTS = [
  { id: 'lime', name: 'Limette', hex: '#9cff8f' },
  { id: 'cyan', name: 'Cyan', hex: '#7de8ff' },
  { id: 'amber', name: 'Amber', hex: '#ffc94d' },
  { id: 'pink', name: 'Pink', hex: '#ff8fc7' }
];

var ZONES = ['games', 'clock', 'pads', 'keep', 'apps'];
var ZONE_NAMES = { games: 'Spiele', clock: 'Uhr', pads: 'Batterien', keep: 'Weiterschauen', apps: 'App-Ordner' };

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function defaultState() {
  return { accent: '#9cff8f', clock24: false, pads: { p1: 72, p2: 12, headset: 55 }, step: 0, done: [], keepAwake: false, lastRoute: '#/design' };
}

function loadState() {
  var s = defaultState();
  try {
    var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return s;
    if (ACCENTS.some(function (a) { return a.hex === raw.accent; })) s.accent = raw.accent;
    s.clock24 = !!raw.clock24;
    s.keepAwake = !!raw.keepAwake;
    if (['#/design', '#/setup', '#/remote', '#/info'].indexOf(raw.lastRoute) >= 0) s.lastRoute = raw.lastRoute;
    if (raw.pads) {
      ['p1', 'p2', 'headset'].forEach(function (k) {
        var v = Number(raw.pads[k]);
        if (isFinite(v)) s.pads[k] = Math.max(0, Math.min(100, Math.round(v)));
      });
    }
    if (isFinite(Number(raw.step))) s.step = Math.max(0, Math.min(9, Math.round(Number(raw.step))));
    if (Array.isArray(raw.done)) {
      s.done = raw.done.filter(function (n, i, arr) {
        return Number.isInteger(n) && n >= 0 && n < 10 && arr.indexOf(n) === i;
      });
    }
  } catch (e) { /* localStorage nicht verfügbar: Standardwerte */ }
  return s;
}

var state = loadState();

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignorieren */ }
}

/* ---------- Allgemeine Helfer ---------- */
function ic(name, extra) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra ? ' ' + extra : '') + '>' + (ICONS[name] || '') + '</svg>';
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function qs(sel, root) { return (root || document).querySelector(sel); }
function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function hexToRgba(hex, a) {
  var h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var n = parseInt(h, 16);
  if (!isFinite(n)) return 'rgba(156, 255, 143, ' + a + ')';
  return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + a + ')';
}
function accentName(hex) {
  var a = ACCENTS.filter(function (x) { return x.hex === hex; })[0];
  return a ? a.name : 'Limette';
}
function clockParts(now24) {
  var d = now24 || new Date();
  var h = d.getHours(), m = d.getMinutes();
  if (state.clock24) return { main: pad2(h) + ':' + pad2(m), ap: '' };
  var ap = h >= 12 ? 'pm' : 'am';
  var h12 = h % 12; if (h12 === 0) h12 = 12;
  return { main: h12 + ':' + pad2(m), ap: ap };
}
function clockLabel(now24) {
  var p = clockParts(now24);
  return p.ap ? p.main + ' ' + p.ap : p.main;
}

/* ---------- Design-Export (bare Couch-TV-Design-JSON v1) ---------- */
function buildDesign() {
  return {
    v: 1,
    look: {
      rim: hexToRgba(state.accent, 0.18),
      icons: 'solid',
      panel: 'rgba(255, 255, 255, 0.07)'
    },
    objects: [
      { h: 560, w: 1160, x: 80, y: 60, id: 'games', kind: 'games', size: 'xl', type: 'widget', start: true },
      { h: 160, w: 560, x: 1280, y: 60, id: 'clock', kind: 'clock', opts: { date: false, align: 'right' }, size: '6x2', type: 'widget', style: { ink: 'accent', accent: state.accent } },
      { h: 360, w: 560, x: 1280, y: 260, id: 'pads', kind: 'battery', size: '6x4', type: 'widget', style: { show: 'live' } },
      { h: 360, w: 1160, x: 80, y: 660, id: 'keep', kind: 'keeprow', opts: { label: '' }, size: 'wide', type: 'widget' },
      { h: 360, w: 560, x: 1280, y: 660, id: 'apps', kind: 'folder', opts: { apps: ['twitch', 'youtube', 'crunchyroll', 'netflix', 'spotify', 'stremio'], cols: 3 }, size: '6x4', type: 'widget' }
    ],
    elements: {
      date: { hidden: true }, dock: { hidden: true }, clock: { hidden: true }, quick: { hidden: true },
      people: { hidden: true }, weather: { hidden: true }, keep_watching: { hidden: true }
    },
    background: { colour: '#1f3d1a', radial: true, colour2: '#0b0d10' }
  };
}
function designJson() { return JSON.stringify(buildDesign(), null, 2) + '\n'; }

/* ---------- TV-Vorschau (Bühne 1920 × 1080, skaliert auf die Handybreite) ---------- */
ICONS.play = '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>';

var RING_R = 56;
var RING_C = 2 * Math.PI * RING_R;

var GAME_TILES = [
  { cls: 'xbox', glyph: 'cloud', name: 'Xbox Cloud', sub: 'Last played: Forza' },
  { cls: 'gfn', glyph: 'bolt', name: 'GeForce NOW', sub: 'Fortnite, 2h ago' },
  { cls: 'steam', glyph: 'monitor', name: 'Steam Link', sub: 'From the study PC' },
  { cls: 'retro', glyph: 'pad', name: 'Retro', sub: 'Mario Kart 64' }
];

var APP_TILES = [
  { cls: 'twitch', glyph: 'twitch', name: 'Twitch' },
  { cls: 'youtube', glyph: 'youtube', name: 'YouTube' },
  { cls: 'crunchy', glyph: 'crunchy', name: 'Crunchyroll' },
  { cls: 'netflix', glyph: 'netflix', name: 'Netflix' },
  { cls: 'spotify', glyph: 'spotify', name: 'Spotify' },
  { cls: 'stremio', glyph: 'stremio', name: 'Stremio' }
];

var KEEP_CARDS = [
  { name: 'The Bear', img: 'img/scene-lake.jpg', pct: 86, badge: '#2563eb' },
  { name: 'Slow Horses', img: 'img/scene-coast.jpg', pct: 44, badge: '#101820' },
  { name: 'Bay of Fires', img: 'img/scene-clouds.jpg', pct: 22, badge: '#1d6ff2' }
];

function ringHTML(key, ico, name) {
  var p = state.pads[key];
  var off = RING_C * (1 - p / 100);
  return '<div class="rd-ring' + (p < 20 ? ' is-low' : '') + '" data-ring="' + key + '">' +
    '<div class="rd-ring-wrap">' +
      '<svg viewBox="0 0 136 136" aria-hidden="true"><circle class="rd-ring-track" cx="68" cy="68" r="' + RING_R + '"/><circle class="rd-ring-arc" data-arc="' + key + '" cx="68" cy="68" r="' + RING_R + '" stroke-dasharray="' + RING_C.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"/></svg>' +
      '<span class="rd-ring-ico">' + ic(ico) + '</span>' +
    '</div>' +
    '<span class="rd-ring-pct" data-pct="' + key + '">' + p + '%</span>' +
    '<span class="rd-ring-name">' + name + '</span>' +
  '</div>';
}

function tvCanvasHTML(mode) {
  var clock = clockParts();
  var tiles = GAME_TILES.map(function (t) {
    return '<div class="rd-tile rd-tile--' + t.cls + '">' + TV_GLYPHS[t.glyph] +
      '<div class="rd-tile-txt"><div class="rd-tile-name">' + esc(t.name) + '</div><div class="rd-tile-sub">' + esc(t.sub) + '</div></div></div>';
  }).join('');
  var cards = KEEP_CARDS.map(function (c) {
    return '<div class="rd-kcard"><img src="' + c.img + '" alt="">' +
      '<div class="rd-kcard-meta"><span class="rd-kcard-badge" style="background:' + c.badge + '">' + TV_GLYPHS.play + '</span><span class="rd-kcard-name">' + esc(c.name) + '</span></div>' +
      '<div class="rd-kcard-bar"><i style="width:' + c.pct + '%"></i></div></div>';
  }).join('');
  var apps = APP_TILES.map(function (a) {
    return '<div class="rd-app rd-app--' + a.cls + '" aria-label="' + esc(a.name) + '">' + TV_GLYPHS[a.glyph] + '</div>';
  }).join('');
  var focus = mode === 'remote' ? ' is-focused' : '';
  return '<div class="rd-tv" data-tv data-mode="' + (mode || 'live') + '" aria-hidden="true">' +
    '<div class="rd-bg"></div>' +
    '<div class="rd-games rd-zone' + focus + '" data-zone="games" style="left:80px;top:60px;width:1160px;height:560px">' +
      '<div class="rd-games-head rd-head">' + ic('gamepad') + '<span>Play</span></div>' +
      '<div class="rd-games-grid">' + tiles + '</div>' +
    '</div>' +
    '<div class="rd-clock rd-zone" data-zone="clock" style="left:1280px;top:60px;width:560px;height:160px">' +
      '<div class="rd-clock-time"><span class="rd-clock-main" data-clock-main>' + clock.main + '</span><span class="rd-clock-ap" data-clock-ap' + (clock.ap ? '' : ' hidden') + '>' + clock.ap + '</span></div>' +
    '</div>' +
    '<div class="rd-pads rd-panel rd-zone" data-zone="pads" style="left:1280px;top:260px;width:560px;height:360px">' +
      '<div class="rd-head">' + ic('bolt') + '<span>Batteries</span></div>' +
      '<div class="rd-pads-row">' + ringHTML('p1', 'gamepad', 'Pad 1') + ringHTML('p2', 'gamepad', 'Pad 2') + ringHTML('headset', 'headphone', 'Headset') + '</div>' +
    '</div>' +
    '<div class="rd-keep rd-zone" data-zone="keep" style="left:80px;top:660px;width:1160px;height:360px">' +
      '<div class="rd-keep-label">Keep watching</div><div class="rd-keep-row">' + cards + '</div>' +
    '</div>' +
    '<div class="rd-apps rd-panel rd-zone" data-zone="apps" style="left:1280px;top:660px;width:560px;height:360px" aria-label="App-Ordner">' + apps + '</div>' +
  '</div>';
}

function fitTvStages() {
  qsa('[data-tv-fit]').forEach(function (stage) {
    var tv = qs('.rd-tv', stage);
    if (!tv) return;
    var w = stage.clientWidth || 0;
    if (w > 0) tv.style.transform = 'scale(' + (w / 1920) + ')';
  });
}

function applyTvVars(root) {
  qsa('.rd-tv', root || document).forEach(function (tv) {
    tv.style.setProperty('--acc', state.accent);
    tv.style.setProperty('--acc-glow', hexToRgba(state.accent, 0.42));
    tv.style.setProperty('--rim', hexToRgba(state.accent, 0.34));
  });
}

function updateTvDynamic(root) {
  var scope = root || document;
  var parts = clockParts();
  qsa('[data-clock-main]', scope).forEach(function (el) { el.textContent = parts.main; });
  qsa('[data-clock-ap]', scope).forEach(function (el) { el.textContent = parts.ap; el.hidden = !parts.ap; });
  ['p1', 'p2', 'headset'].forEach(function (k) {
    var p = state.pads[k];
    var off = RING_C * (1 - p / 100);
    qsa('[data-arc="' + k + '"]', scope).forEach(function (el) { el.setAttribute('stroke-dashoffset', off.toFixed(2)); });
    qsa('[data-pct="' + k + '"]', scope).forEach(function (el) { el.textContent = p + '%'; });
    qsa('[data-ring="' + k + '"]', scope).forEach(function (el) { el.classList.toggle('is-low', p < 20); });
  });
}

function focusZone(zone, root) {
  qsa('.rd-zone', root || document).forEach(function (el) {
    el.classList.toggle('is-focused', el.getAttribute('data-zone') === zone);
  });
}

/* ---------- Vollbild-Vorschau ---------- */
function openFullscreen() {
  var layer = qs('#tvFull');
  var hint = window.innerHeight > window.innerWidth ? 'Dreh dein Handy quer für ein größeres Bild.' : 'Vorschau · 16:9 · 1920 × 1080';
  layer.innerHTML = '<div class="tv-full-inner">' +
    '<div class="tv-full-stage" data-tv-fit>' + tvCanvasHTML('live') + '</div>' +
    '<div class="tv-full-actions"><p class="tv-full-hint">' + hint + '</p>' +
    '<button class="tv-full-close" type="button" data-action="close-full">' + ic('close') + 'Vollbild schließen</button></div></div>';
  layer.hidden = false;
  document.body.classList.add('is-locked');
  applyTvVars(layer);
  updateTvDynamic(layer);
  fitTvStages();
  var btn = qs('.tv-full-close', layer);
  if (btn) btn.focus();
}

function closeFullscreen() {
  var layer = qs('#tvFull');
  if (!layer || layer.hidden) return false;
  layer.hidden = true;
  layer.innerHTML = '';
  if (qs('#sheetLayer').hidden) document.body.classList.remove('is-locked');
  return true;
}
function refreshFullscreenHint() {
  var hint = qs('.tv-full-hint');
  if (!hint) return;
  hint.textContent = window.innerHeight > window.innerWidth
    ? 'Dreh dein Handy quer für ein größeres Bild.'
    : 'Vorschau · 16:9 · 1920 × 1080';
}

/* ---------- Seite: Design ---------- */
function renderDesign() {
  var main = qs('#main');
  main.innerHTML = '<section class="hero hero-design">' +
      '<p class="eyebrow">Dein Design · nachgebaut</p>' +
      '<div class="hero-title-row"><h1>Gamers Room</h1><span class="hero-tag">Kostenlos</span></div>' +
      '<p class="hero-sub">Spiele zuerst, Controller-Akku im Blick, Streams genau da, wo du aufgehört hast. Für deinen Samsung-TV – direkt aufs Handy geholt.</p>' +
      '<div class="tv-bezel">' +
        '<div class="tv-stage" data-tv-fit role="img" aria-label="TV-Vorschau des Designs Gamers Room: vier Spiel-Kacheln, Uhr, Batterien, Weiterschauen und ein App-Ordner.">' + tvCanvasHTML('live') + '</div>' +
      '</div>' +
      '<div class="hero-meta"><span>46 TVs nutzen es</span><span>5 Widgets</span><button class="meta-btn" type="button" data-action="fullscreen" aria-label="Vorschau im Vollbild öffnen">' + ic('expand') + 'Vollbild</button></div>' +
    '</section>' +
    '<section class="sheet-body">' +
      '<div class="cta-stack">' +
        '<a class="btn btn-primary btn-xl" href="#/setup"><span>Samsung-TV einrichten</span><span class="btn-ico">' + ic('arrowRight') + '</span></a>' +
        '<div class="cta-row">' +
          '<button class="btn btn-soft" type="button" data-action="customize">' + ic('sliders') + 'Anpassen</button>' +
          '<button class="btn btn-soft" type="button" data-action="export">' + ic('share') + 'Design teilen</button>' +
        '</div>' +
      '</div>' +
      '<div class="section-head"><h2>Was auf dem TV steckt</h2><span>5 Widgets</span></div>' +
      '<ul class="feature-list">' +
        '<li class="feature"><span class="feature-ico">' + ic('gamepad') + '</span><div><b>Spiele</b><span>Xbox Cloud, GeForce NOW, Steam Link und Retro – vier Kacheln, ein Druck.</span></div></li>' +
        '<li class="feature"><span class="feature-ico">' + ic('clock') + '</span><div><b>Uhr</b><span>Groß rechts oben, in deiner Akzentfarbe, ohne Datum.</span></div></li>' +
        '<li class="feature"><span class="feature-ico">' + ic('battery') + '</span><div><b>Controller-Akku</b><span>Drei Ringe für Pad 1, Pad 2 und Headset. Unter 20 % wird der Ring rot.</span></div></li>' +
        '<li class="feature"><span class="feature-ico">' + ic('play') + '</span><div><b>Weiterschauen</b><span>Drei Karten mit Fortschritt: The Bear, Slow Horses und Bay of Fires.</span></div></li>' +
        '<li class="feature"><span class="feature-ico">' + ic('apps') + '</span><div><b>App-Ordner</b><span>Twitch, YouTube, Crunchyroll, Netflix, Spotify und Stremio in drei Spalten.</span></div></li>' +
      '</ul>' +
      '<div class="note-card"><b>Original &amp; Nachbau:</b> „Gamers Room“ (Game Room) stammt von Joshua Seage und ist auf Couch TV Studio kostenlos. RoomDeck ist eine unabhängige Handy-App: Das Design wurde aus den öffentlichen Daten nachgebaut, Szenenbilder und Symbole sind eigene Nachbildungen.</div>' +
    '</section>';
  afterRender();
}

/* ---------- Schritt-Illustrationen (eigene SVGs, 320 × 132) ---------- */
function stepIllustration(kind) {
  var head = '<rect width="320" height="132" fill="#E7F2E2"/><circle cx="292" cy="10" r="44" fill="#D8EDD2"/><circle cx="18" cy="128" r="36" fill="#DDF0D7"/>';
  var tv = '<rect x="188" y="30" width="112" height="68" rx="10" fill="#0F1A14"/><rect x="195" y="37" width="98" height="54" rx="6" fill="#1C2F23"/><rect x="232" y="98" width="24" height="7" rx="3" fill="#0F1A14"/><rect x="214" y="105" width="60" height="5" rx="2.5" fill="#0F1A14"/>';
  var phone = '<rect x="40" y="14" width="60" height="104" rx="13" fill="#0F1A14"/><rect x="45" y="22" width="50" height="84" rx="7" fill="#FBFAF7"/><rect x="60" y="18" width="20" height="2.6" rx="1.3" fill="#33443A"/>';
  var A = 'font-family="Arial, Helvetica, sans-serif"';
  var body = '';
  if (kind === 'wifi') {
    body = '<path d="M106 54h74" stroke="#0F1A14" stroke-width="2.4" stroke-dasharray="2 6" stroke-linecap="round"/><circle cx="143" cy="54" r="5" fill="#FFC94D"/>' +
      '<g transform="translate(70 52)" fill="none" stroke="#0F1A14" stroke-width="3.4" stroke-linecap="round"><path d="M-15 -6a21 21 0 0 1 30 0"/><path d="M-9.5 0a13.5 13.5 0 0 1 19 0"/><path d="M-4 6a6 6 0 0 1 8 0"/></g><circle cx="70" cy="66" r="2.6" fill="#0F1A14"/>' +
      '<rect x="54" y="82" width="32" height="12" rx="6" fill="#14131A"/><circle cx="61" cy="88" r="2.2" fill="#9CFF8F"/><rect x="66" y="86.5" width="15" height="3" rx="1.5" fill="#9CFF8F"/>' +
      '<g transform="translate(244 59)" fill="none" stroke="#9CFF8F" stroke-width="4.4" stroke-linecap="round"><path d="M-21 -7a30 30 0 0 1 42 0"/><path d="M-13.5 0a19.5 19.5 0 0 1 27 0"/><path d="M-6 7a8.5 8.5 0 0 1 12 0"/></g><circle cx="244" cy="77" r="3.4" fill="#9CFF8F"/>';
  } else if (kind === 'helper') {
    body = '<circle cx="70" cy="55" r="20" fill="#9CFF8F"/><path d="M70 44v17M62 55l8 8 8-8M58 74h24" fill="none" stroke="#0F1A14" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="56" y="86" width="28" height="4.5" rx="2.2" fill="#D8D4CA"/><rect x="56" y="94" width="18" height="4.5" rx="2.2" fill="#E3DFD5"/>' +
      '<path d="M108 64h64" stroke="#0F1A14" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/><path d="m167 56 11 8-11 8" fill="none" stroke="#0F1A14" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="224" y="48" width="40" height="32" rx="5" fill="#9CFF8F"/><path d="M224 58h40M244 48v32" stroke="#0F1A14" stroke-width="3"/>';
  } else if (kind === 'devmode') {
    var keys = [1, 2, 3, 4, 5].map(function (n) {
      var x = 206.5 + (n - 1) * 16.5;
      return '<rect x="' + x + '" y="53" width="13.5" height="19" rx="4" fill="' + (n === 5 ? '#9CFF8F' : '#F7F7F2') + '"/><text x="' + (x + 6.75) + '" y="66.5" ' + A + ' font-size="11" font-weight="800" text-anchor="middle" fill="#0F1A14">' + n + '</text>';
    }).join('');
    body = '<rect x="53" y="40" width="34" height="20" rx="10" fill="#9CFF8F"/><circle cx="77" cy="50" r="7" fill="#0F1A14"/><rect x="56" y="70" width="28" height="4.5" rx="2.2" fill="#D8D4CA"/><rect x="56" y="78" width="18" height="4.5" rx="2.2" fill="#E3DFD5"/>' + keys;
  } else if (kind === 'restart') {
    body = '<circle cx="70" cy="58" r="21" fill="#0F1A14"/><path d="M70 46v12M61.5 51a12.5 12.5 0 1 0 17 0" fill="none" stroke="#9CFF8F" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M108 42c10 8 10 34 0 42" fill="none" stroke="#2C8A2C" stroke-width="3" stroke-linecap="round"/><path d="M116 34c18 14 18 52 0 66" fill="none" stroke="#2C8A2C" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
      '<circle cx="244" cy="64" r="21" fill="#9CFF8F"/><path d="M244 51v14M235 56a13.5 13.5 0 1 0 18 0" fill="none" stroke="#0F1A14" stroke-width="4.4" stroke-linecap="round"/>';
  } else if (kind === 'connect') {
    body = '<rect x="52" y="40" width="36" height="26" rx="5" fill="#0F1A14"/><rect x="57" y="45" width="26" height="16" rx="2.5" fill="#9CFF8F"/><rect x="66" y="68" width="8" height="4" fill="#0F1A14"/><rect x="54" y="82" width="28" height="4.5" rx="2.2" fill="#D8D4CA"/>' +
      '<g fill="none" stroke="#2C8A2C" stroke-width="3.2" stroke-linecap="round"><path d="M104 48c8 9 8 23 0 32"/><path d="M113 40c14 14 14 38 0 52"/></g><circle cx="97" cy="64" r="4.5" fill="#FFC94D"/>' +
      '<circle cx="244" cy="64" r="20" fill="#9CFF8F"/><path d="m235 64 6.5 6.5 12.5-13.5" fill="none" stroke="#0F1A14" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>';
  } else if (kind === 'source') {
    body = '<path d="M60 36h16l10 10v34H60z" fill="#fff" stroke="#0F1A14" stroke-width="2.6" stroke-linejoin="round"/><path d="M76 36v10h10" fill="none" stroke="#0F1A14" stroke-width="2.6" stroke-linejoin="round"/><rect x="64" y="62" width="18" height="10" rx="3" fill="#FFC94D"/><text x="73" y="69.4" ' + A + ' font-size="6.2" font-weight="800" text-anchor="middle" fill="#0F1A14">WGT</text>' +
      '<path d="M110 64h62" stroke="#0F1A14" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/><path d="m165 56 11 8-11 8" fill="none" stroke="#0F1A14" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="216" y="47" width="22" height="22" rx="6" fill="#6DA700"/><rect x="249" y="47" width="22" height="22" rx="6" fill="#9CFF8F"/><rect x="216" y="73" width="22" height="11" rx="4" fill="#FAFAF7" opacity=".35"/><rect x="249" y="73" width="22" height="11" rx="4" fill="#FAFAF7" opacity=".35"/><path d="M255 53v10l9-5z" fill="#0F1A14"/>';
  } else if (kind === 'login') {
    body = '<path d="M70 36l18 6.5V54c0 11-7.5 19-18 23.5C59.5 73 52 65 52 54v-11.5z" fill="#9CFF8F"/><rect x="63" y="55" width="14" height="11" rx="3" fill="#0F1A14"/><path d="M66 55v-3.2a4 4 0 0 1 8 0V55" fill="none" stroke="#0F1A14" stroke-width="2.6"/><rect x="56" y="88" width="28" height="4.5" rx="2.2" fill="#D8D4CA"/>' +
      '<rect x="214" y="49" width="60" height="32" rx="8" fill="#F7F7F2"/><circle cx="229" cy="65" r="7" fill="#0F1A14"/><path d="M223 78a8 8 0 0 1 12 0z" fill="#0F1A14"/><rect x="242" y="58" width="25" height="4.5" rx="2.2" fill="#B9C7BC"/><rect x="242" y="67" width="17" height="4.5" rx="2.2" fill="#D8D4CA"/>';
  } else if (kind === 'allow') {
    body = '<circle cx="70" cy="55" r="20" fill="#9CFF8F"/><path d="m61 55 6.5 6.5 12-13" fill="none" stroke="#0F1A14" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="86" width="28" height="4.5" rx="2.2" fill="#D8D4CA"/>' +
      '<rect x="208" y="52" width="72" height="24" rx="12" fill="#9CFF8F"/><text x="244" y="68" ' + A + ' font-size="11.5" font-weight="800" text-anchor="middle" fill="#0F1A14">Erlauben</text>';
  } else if (kind === 'autorun') {
    body = '<rect x="53" y="40" width="34" height="20" rx="10" fill="#9CFF8F"/><circle cx="77" cy="50" r="7" fill="#0F1A14"/><text x="55" y="78" ' + A + ' font-size="10" font-weight="800" fill="#0F1A14">ON</text><rect x="73" y="72" width="20" height="4.5" rx="2.2" fill="#D8D4CA"/>' +
      '<path d="M258 50a19 19 0 1 0 8 27" fill="none" stroke="#9CFF8F" stroke-width="4.6" stroke-linecap="round"/><path d="m250 42 10 8-12 6z" fill="#9CFF8F"/><path d="M235 59v11l11-5.5z" fill="#FFC94D"/>';
  } else {
    body = '<rect x="53" y="38" width="18" height="20" rx="5" fill="#0E670E"/><rect x="73" y="38" width="18" height="20" rx="5" fill="#5D9300"/><rect x="53" y="60" width="18" height="20" rx="5" fill="#1F3647"/><rect x="73" y="60" width="18" height="20" rx="5" fill="#B4010E"/>' +
      '<path d="M106 64h62" stroke="#0F1A14" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/><path d="m165 56 11 8-11 8" fill="none" stroke="#0F1A14" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="201" y="47" width="11" height="34" rx="3" fill="#0E670E"/><rect x="214.5" y="47" width="11" height="34" rx="3" fill="#5D9300"/><rect x="228" y="47" width="11" height="34" rx="3" fill="#1F3647"/><rect x="241.5" y="47" width="11" height="34" rx="3" fill="#B4010E"/><rect x="261" y="47" width="24" height="9" rx="3" fill="#9CFF8F"/><rect x="261" y="60" width="11" height="21" rx="3" fill="#F7F7F2" opacity=".85"/><rect x="274" y="60" width="11" height="21" rx="3" fill="#FFC94D" opacity=".9"/>';
  }
  return '<svg viewBox="0 0 320 132" aria-hidden="true">' + head + tv + phone + body + '</svg>';
}

/* ---------- Die 10 Schritte für Samsung (ohne PC) ---------- */
var SETUP_STEPS = [
  {
    illo: 'wifi', time: 'ca. 1 Min', title: 'Mit dem TV-WLAN verbinden',
    lead: 'Handy und Samsung-TV müssen im selben WLAN sein. RoomDeck zeigt dir die WLAN-Adresse (IP) deines Handys – die brauchst du gleich am TV.',
    points: [
      '<b>WLAN öffnen</b> und dein Heimnetz wählen – dasselbe, in dem der TV hängt.',
      '<b>Kein Gast-WLAN, kein Hotspot:</b> Der TV muss dein Handy im Netz erreichen können.',
      '<b>IP-Adresse kopieren</b> und für Schritt 3 bereithalten.'
    ],
    note: 'Die IP beginnt meist mit 192.168.… und kann sich nach einem WLAN-Wechsel ändern. Dann einfach hier aktualisieren.'
  },
  {
    illo: 'helper', time: 'ca. 2 Min', title: 'Apps2Samsung installieren',
    lead: 'RoomDeck bringt die offizielle Open-Source-App Apps2Samsung (v3.3.3-beta) als Helfer mit. Sie installiert Couch TV später auf deinem Samsung-TV – RoomDeck lädt sie hier herunter und prüft sie.',
    points: [
      '<b>„Laden &amp; installieren“</b> antippen. Die APK ist etwa 42 MB groß.',
      '<b>Android fragt</b>, ob RoomDeck „unbekannte Apps installieren“ darf. Für die Installation erlauben.',
      '<b>Im Installer</b> „Installieren“ tippen. Warnt Google Play Protect: „Trotzdem installieren“ wählen.',
      '<b>Wichtig:</b> In Apps2Samsung muss <b>3.3.3-beta</b> laufen, auf dem App-Blatt <b>„Unter neuer Paket-ID installieren“ aus</b> bleiben und unter <b>Einstellungen → Installieren → Signierung</b> <b>„Tizen certificate“ (Tizen-Zertifikat)</b> gewählt sein – so nimmt dein 2017er-TV die Signatur an.'
    ],
    note: 'Apps2Samsung ist ein unabhängiges Community-Projekt (GPL-3.0), nicht von Samsung. RoomDeck prüft die Datei vor dem Öffnen gegen die bekannte SHA-256-Prüfsumme.'
  },
  {
    illo: 'devmode', time: 'ca. 3 Min', title: 'Entwicklermodus am TV einschalten',
    lead: 'Der TV muss einmal wissen, dass dein Handy die Couch-TV-App installieren darf.',
    points: [
      '<b>Am TV:</b> Apps öffnen und auf der Fernbedienung <b>1 2 3 4 5</b> drücken.',
      '<b>Keine Zifferntasten</b> (z. B. The Frame)? Drücke <b>123</b> oder die vier Farbpunkte. Ab 2022: unten in Apps <b>App-Einstellungen</b> öffnen und dort 1 2 3 4 5 drücken.',
      '<b>Developer mode</b> auf On stellen und die <b>IP deines Handys</b> eintippen. Jede Gruppe ohne führende Nullen: 1 statt 001.',
      '<b>OK</b> drücken und mit Zurück den Dialog verlassen.'
    ],
    note: 'Die IP von eben steht hier direkt zum Kopieren. Tippe sie am TV genau so ein, wie sie angezeigt wird.'
  },
  {
    illo: 'restart', time: 'ca. 2 Min', title: 'TV neu starten',
    lead: 'Damit der Entwicklermodus aktiv wird, muss der TV einmal komplett neu starten.',
    points: [
      '<b>Power-Taste</b> der TV-Fernbedienung etwa <b>5 Sekunden</b> halten, bis der TV aus- und wieder angeht.',
      '<b>The Frame:</b> Ein kurzer Druck wechselt nur in den Art Mode – deshalb gedrückt halten.',
      '<b>Warten</b>, bis der TV wieder im normalen Bild ist und im selben WLAN hängt.'
    ],
    note: 'Kein Bild oder hängt der TV? Einmal vom Strom trennen, 1 Minute warten, wieder einstecken.'
  },
  {
    illo: 'connect', time: 'ca. 2 Min', title: 'TV in Apps2Samsung verbinden',
    lead: 'Jetzt prüft Apps2Samsung, ob dein TV im WLAN erreichbar ist und der Entwicklermodus stimmt.',
    points: [
      '<b>Apps2Samsung öffnen</b> und deinen Samsung-TV aus der Liste wählen.',
      '<b>TV wird nicht gefunden?</b> TV einschalten, gleiches WLAN prüfen und Schritt 3–4 wiederholen.',
      '<b>Meldung „nicht bereit“?</b> IP im Entwicklermodus ohne führende Nullen prüfen, TV kurz vom Strom trennen und neu versuchen.'
    ],
    note: 'TV wird nicht gefunden? Er muss richtig an sein, nicht nur im Standby (The Frame: langer Druck auf Power). Am TV: Einstellungen → Allgemein → Netzwerk → Experten-Einstellungen → „Power On with Mobile“ auf On. Handy und TV bleiben im selben Netz – auch während der Installation.'
  },
  {
    illo: 'source', time: 'ca. 1 Min', title: 'Couch-TV-App laden',
    lead: 'Couch TV ist die App, die dein Design auf dem TV anzeigt. RoomDeck übergibt Apps2Samsung den offiziellen Download-Link – du musst keine Datei suchen.',
    points: [
      '<b>„Couch TV in Apps2Samsung öffnen“</b> antippen. Apps2Samsung öffnet sich mit der Couch-TV-Quelle.',
      '<b>Falls Apps2Samsung nachfragt:</b> Quelle hinzufügen bzw. installieren erlauben.',
      '<b>Alternativ</b> in Apps2Samsung eine eigene .wgt-Quelle wählen und den kopierten Link einfügen: <span class="mono">…/couch-tv-samsung.wgt</span>'
    ],
    note: 'Die App ist die offizielle Couch-TV-App für Samsung von Joshua Seage (MIT-Lizenz). RoomDeck lädt sie nicht selbst herunter, sondern öffnet nur den offiziellen Link.'
  },
  {
    illo: 'login', time: 'ca. 3 Min', title: 'Mit Samsung anmelden',
    lead: 'Für die Installation braucht Samsung eine Bestätigung. Apps2Samsung öffnet dafür Samsungs eigene Anmeldeseite und legt ein Zertifikat nur für deinen TV an.',
    points: [
      '<b>Anmeldung</b> auf der Samsung-Seite abschließen. RoomDeck sieht dein Passwort nie.',
      '<b>Samsung kann Seiten dazwischenschieben:</b> Code per E-Mail, neue Bedingungen (optionale Kästchen dürfen leer bleiben, dann <b>Agree</b>) oder Passwort-Erinnerung (<b>Skip for now</b>). Folge der Seite.',
      '<b>Erst fertig</b>, wenn die Seite <b>„Signed in“</b> meldet. Danach geht es in Apps2Samsung weiter.'
    ],
    note: 'Du brauchst ein kostenloses Samsung-Konto. Das Konto, das schon auf dem TV läuft, funktioniert meist am einfachsten.'
  },
  {
    illo: 'allow', time: 'ca. 2 Min', title: 'Auf dem TV erlauben',
    lead: 'Jetzt installiert Apps2Samsung die App auf deinem TV. Samsung zeigt dabei eventuell einen Dialog auf dem Fernseher.',
    points: [
      '<b>Am TV erscheint</b> evtl. „Zulassen?“ bzw. „Allow“ – mit der TV-Fernbedienung bestätigen.',
      '<b>Couch TV startet</b> danach auf dem TV und zeigt das Couch-TV-Zuhause.',
      '<b>Nichts passiert?</b> In Apps2Samsung die Installation erneut anstoßen und am TV bleiben.'
    ],
    note: 'Samsung erlaubt keinen echten Startbildschirm-Ersatz durch Couch TV: Die App erscheint in der App-Leiste und wird von dort geöffnet.'
  },
  {
    illo: 'autorun', time: 'ca. 1 Min', title: 'Autorun Last App einschalten',
    lead: 'Ohne PC kann Couch TV nicht bei jedem Einschalten automatisch starten. Samsung kann aber die zuletzt genutzte App wieder öffnen.',
    points: [
      '<b>Am TV:</b> Einstellungen → Allgemein → Smart Features → <b>Autorun Last App</b> → <b>On</b>.',
      '<b>Couch TV einmal öffnen</b> und als letzte App stehen lassen. Beim nächsten Einschalten kommt es zurück.',
      '<b>Home-Taste</b> öffnet weiterhin Samsungs eigene Oberfläche – Couch TV liegt in der App-Leiste.'
    ],
    note: 'Automatischer Start bei jedem Einschalten und eine echte TV-Fernbedienung per Handy brauchen einen Computer, der zu Hause läuft. RoomDeck ersetzt das nicht.'
  },
  {
    illo: 'design', time: 'ca. 4 Min', title: 'Design aufs TV bringen',
    lead: 'Zum Schluss kommt dein Design auf den TV – ohne PC über das Couch-TV-Studio und einen Code. RoomDeck speichert dein Design zusätzlich als Couch-TV-Design-Datei (JSON).',
    points: [
      '<b>Design speichern</b> legt die Datei unter Downloads/RoomDeck ab, <b>Design teilen</b> öffnet das Android-Teilen-Menü. So hast du dein Design als Datei und kannst es weitergeben.',
      '<b>Im Couch-TV-Studio</b> (couchtv.joshuaseage.com/design) anmelden, dein Design öffnen und <b>Send to my TV</b> antippen, dann <b>Make my code</b> wählen.',
      '<b>Am TV:</b> Couch TV öffnen → Zahnrad (Home settings) → More → Designs → <b>Get a design</b> (bei neueren Versionen: couch-tv Studio → Get a design). Den Code mit der Fernbedienung eintippen. Der kurze Code gilt einmal für 30 Minuten, der QR-Code bis zu 7 Tage.',
      '<b>Mit Konto ohne Code:</b> Am TV Zahnrad → couch-tv Studio → <b>Link this TV to your account</b>, QR-Code mit dem Handy scannen, anmelden und bestätigen. Danach geht „Send to my TV“ direkt an den TV.'
    ],
    note: 'Der TV fragt vor dem Wechsel „Use this design?“ – bestätige dort mit OK. RoomDeck zeigt und speichert das Design; auf den TV kommt es erst über Couch TV. Die Vorschau in der App ist eine Nachbildung und keine Live-Verbindung zum Fernseher.'
  }
];

/* ---------- Native Brücke + Browser-Ersatz ---------- */
var netInfo = { ip: '', type: '', connected: false, hint: '' };
var helperState = { phase: 'idle', percent: 0, message: '', received: 0, total: 0 };

function isNativeApp() {
  var b = window.RoomDeckNative;
  return !!(b && typeof b.getAppInfo === 'function');
}
function callNative(name) {
  var b = window.RoomDeckNative;
  if (!b || typeof b[name] !== 'function') return undefined;
  try { return b[name].apply(b, Array.prototype.slice.call(arguments, 1)); } catch (e) { return undefined; }
}
function vibrate(ms) {
  if (isNativeApp()) callNative('vibrate', ms || 8);
}
function openExternal(url) {
  if (isNativeApp()) {
    if (callNative('openUrl', url) === true) return true;
  }
  try { window.open(url, '_blank', 'noopener'); } catch (e) { /* Popup blockiert */ }
  return false;
}
function readNetworkInfo() {
  var raw = callNative('getNetworkInfo');
  if (typeof raw === 'string' && raw) {
    try {
      var o = JSON.parse(raw);
      netInfo = { ip: String(o.ip || ''), type: String(o.type || ''), connected: !!o.connected, hint: String(o.hint || '') };
      return netInfo;
    } catch (e) { /* ungültige Antwort */ }
  }
  netInfo = { ip: '', type: '', connected: false, hint: '' };
  return netInfo;
}
function ipBoxHTML() {
  var native = isNativeApp();
  var info = native ? readNetworkInfo() : null;
  var ip = info && info.ip ? info.ip : '';
  var hint;
  if (!native) hint = 'Nur in der RoomDeck-App auf Android verfügbar. Der Browser zeigt keine Geräte-IP.';
  else if (ip) hint = (info.type || 'WLAN') + ' verbunden · Handy und TV im selben Netz' + (info.hint ? ' · ' + info.hint : '');
  else hint = info.hint || 'Keine WLAN-IP gefunden. Verbinde dein Handy mit dem WLAN.';
  return '<div class="ip-box"><div><small>Handy-IP im WLAN</small><strong id="ipValue">' + (ip ? esc(ip) : '—') + '</strong><em id="ipHint">' + esc(hint) + '</em></div><span class="pill-state' + (ip ? ' is-ok' : '') + '">' + (ip ? 'Bereit' : (native ? 'Offen' : 'Browser')) + '</span></div>';
}
function installedHelperVersion() { var v = callNative('helperVersion'); return typeof v === 'string' ? v : ''; }
function helperOutdated() {
  var v = installedHelperVersion();
  if (!/^\d/.test(v)) return false;
  var p = v.split(/[^0-9]+/);
  var a = parseInt(p[0], 10) || 0, b = parseInt(p[1], 10) || 0, c = parseInt(p[2], 10) || 0;
  return a < 3 || (a === 3 && (b < 3 || (b === 3 && c < 3)));
}
function helperPillHTML() {
  if (!isNativeApp()) return '<span class="pill-state">Browser-Vorschau · Helfer nur in der App</span>';
  if (callNative('isHelperInstalled') !== true) return '<span class="pill-state">Apps2Samsung noch nicht installiert</span>';
  if (helperOutdated()) return '<span class="pill-state" style="background:#FFE9E5;color:#9B1C1C">Apps2Samsung ' + esc(installedHelperVersion()) + ' ist veraltet – bitte 3.3.3-beta installieren</span>';
  return '<span class="pill-state is-ok">Apps2Samsung ist installiert</span>';
}
function mbText(bytes) {
  return (Math.max(0, bytes) / 1048576).toFixed(1).replace('.', ',') + ' MB';
}
function helperMessage() {
  var installed = callNative('isHelperInstalled') === true;
  if (helperState.phase === 'progress' && helperState.total > 0 && helperState.received > 0) {
    return (helperState.message || 'Lade Apps2Samsung …') + ' ' + mbText(Math.min(helperState.received, helperState.total)) + ' von ' + mbText(helperState.total);
  }
  if (helperState.message) return helperState.message;
  if (!isNativeApp()) return 'Browser-Vorschau: In der Android-App lädt RoomDeck die Helfer-APK hier herunter und prüft sie.';
  if (installed && helperOutdated()) return 'Auf dem Handy ist Apps2Samsung ' + installedHelperVersion() + ' installiert. Bitte „Neu installieren“ antippen: Version 3.3.3-beta behebt Fehler beim Umbenennen und Signieren.';
  if (installed) return 'Apps2Samsung ist auf diesem Handy installiert.';
  return 'Noch nicht installiert. RoomDeck lädt die APK von GitHub und prüft die SHA-256-Prüfsumme.';
}
function helperBoxHTML() {
  var installed = callNative('isHelperInstalled') === true;
  var native = isNativeApp();
  var msg = helperMessage();
  var cls = helperState.phase === 'error' ? ' is-err' : ((helperState.phase === 'ready' || helperState.phase === 'installer' || (installed && helperState.phase !== 'progress')) ? ' is-ok' : '');
  var pct = helperState.phase === 'idle' ? 0 : helperState.percent;
  var busy = helperState.phase === 'progress' || helperState.phase === 'ready' || helperState.phase === 'permission' || helperState.phase === 'installer';
  var dlLabel = installed ? (helperOutdated() ? 'Auf 3.3.3-beta aktualisieren' : 'Neu installieren') : (native ? 'Laden &amp; installieren' : 'APK herunterladen');
  return '<div class="helper-box" id="helperBox">' +
    '<div class="helper-head"><span class="helper-ico">' + ic('download') + '</span><div><b>Apps2Samsung 3.3.3-beta</b><span>Helfer-APK · ca. 42 MB · SHA-256 geprüft</span></div></div>' +
    '<div class="helper-bar" role="progressbar" aria-label="Download-Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i id="helperBar" style="width:' + pct + '%"></i></div>' +
    '<div class="helper-msg' + cls + '" id="helperMsg" aria-live="polite">' + esc(msg) + '</div>' +
    '<div class="helper-actions">' +
      '<button class="btn btn-primary btn-sm btn-block" type="button" data-action="download-helper" id="helperDlBtn"' + (busy ? ' disabled' : '') + '>' + ic('download') + dlLabel + '</button>' +
      '<button class="btn btn-soft btn-sm btn-block" type="button" data-action="open-helper" id="helperOpenBtn"' + (native && installed ? '' : ' disabled') + '>' + ic('external') + 'Apps2Samsung öffnen</button>' +
    '</div>' +
  '</div>';
}
function updateHelperUI() {
  var box = qs('#helperBox');
  if (!box) return;
  var installed = callNative('isHelperInstalled') === true;
  var native = isNativeApp();
  var msgEl = qs('#helperMsg', box), bar = qs('#helperBar', box), wrap = qs('.helper-bar', box), dl = qs('#helperDlBtn', box), open = qs('#helperOpenBtn', box);
  var pct = helperState.phase === 'idle' ? 0 : helperState.percent;
  if (msgEl) {
    msgEl.textContent = helperMessage();
    msgEl.classList.toggle('is-err', helperState.phase === 'error');
    msgEl.classList.toggle('is-ok', helperState.phase === 'ready' || helperState.phase === 'installer' || (installed && helperState.phase !== 'progress' && helperState.phase !== 'error'));
  }
  if (bar) bar.style.width = pct + '%';
  if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
  var busy = helperState.phase === 'progress' || helperState.phase === 'ready' || helperState.phase === 'permission' || helperState.phase === 'installer';
  if (dl) {
    dl.disabled = busy;
    var label = installed ? (helperOutdated() ? 'Auf 3.3.3-beta aktualisieren' : 'Neu installieren') : (native ? 'Laden & installieren' : 'APK herunterladen');
    dl.innerHTML = ic('download') + label;
  }
  if (open) open.disabled = !(native && installed);
}

/* ---------- Seite: Einrichten ---------- */
function stepActionsHTML(i) {
  if (i === 0) {
    return '<div class="step-actions">' + ipBoxHTML() +
      '<div class="btn-row"><button class="btn btn-primary" type="button" data-action="copy-ip">' + ic('copy') + 'IP kopieren</button>' +
      '<button class="btn btn-soft" type="button" data-action="refresh-ip">' + ic('refresh') + 'Aktualisieren</button></div></div>';
  }
  if (i === 1) return '<div class="step-actions">' + helperBoxHTML() + '</div>';
  if (i === 2) {
    return '<div class="step-actions">' + ipBoxHTML() +
      '<div class="btn-row"><button class="btn btn-primary" type="button" data-action="copy-ip">' + ic('copy') + 'IP kopieren</button></div></div>';
  }
  if (i === 4) {
    return '<div class="step-actions">' + helperPillHTML() +
      '<div class="btn-row"><button class="btn btn-primary" type="button" data-action="open-helper">' + ic('external') + 'Apps2Samsung öffnen</button>' +
      '<button class="btn btn-soft" type="button" data-action="refresh-helper">' + ic('refresh') + 'Status prüfen</button></div></div>';
  }
  if (i === 5) {
    return '<div class="step-actions">' +
      '<button class="btn btn-primary btn-block" type="button" data-action="open-source">' + ic('send') + 'Couch TV in Apps2Samsung öffnen</button>' +
      '<div class="btn-row"><button class="btn btn-soft" type="button" data-action="open-helper">' + ic('external') + 'Apps2Samsung öffnen</button>' +
      '<button class="btn btn-soft" type="button" data-action="copy-wgt">' + ic('copy') + 'WGT-Link kopieren</button></div></div>';
  }
  if (i === 6) {
    return '<div class="step-actions"><div class="btn-row"><button class="btn btn-soft" type="button" data-action="open-helper">' + ic('external') + 'Apps2Samsung öffnen</button></div></div>';
  }
  if (i === 9) {
    return '<div class="step-actions">' +
      '<button class="btn btn-primary btn-block" type="button" data-action="save-design">' + ic('download') + 'Design speichern</button>' +
      '<div class="btn-row"><button class="btn btn-soft" type="button" data-action="share-design">' + ic('share') + 'Design teilen</button>' +
      '<button class="btn btn-soft" type="button" data-action="open-studio">' + ic('external') + 'Studio öffnen</button></div></div>';
  }
  return '';
}

function renderSetup(keepScroll) {
  var i = Math.max(0, Math.min(9, state.step));
  state.step = i;
  var st = SETUP_STEPS[i];
  var doneCount = state.done.length;
  var ringC = 2 * Math.PI * 27;
  var dots = SETUP_STEPS.map(function (s, idx) {
    var isDone = state.done.indexOf(idx) >= 0;
    var inner = (isDone && idx !== i) ? ic('check') : String(idx + 1);
    return '<button class="step-dot' + (isDone ? ' is-done' : '') + (idx === i ? ' is-current' : '') + '" type="button" data-step="' + idx + '" role="tab" aria-selected="' + (idx === i) + '" aria-label="Schritt ' + (idx + 1) + ': ' + esc(s.title) + (isDone ? ', erledigt' : '') + '">' + inner + '</button>';
  }).join('');
  var list = SETUP_STEPS.map(function (s, idx) {
    var isDone = state.done.indexOf(idx) >= 0;
    return '<button type="button" data-step="' + idx + '" class="' + (isDone ? 'is-done ' : '') + (idx === i ? 'is-current' : '') + '" aria-current="' + (idx === i) + '"><span class="all-num">' + (isDone ? ic('check') : (idx + 1)) + '</span><span>' + esc(s.title) + '</span></button>';
  }).join('');
  var main = qs('#main');
  main.innerHTML = '<section class="hero hero-setup">' +
      '<p class="eyebrow">Samsung · 10 Schritte</p>' +
      '<div class="progress-row">' +
        '<div><h1>Schritt ' + (i + 1) + ' von 10</h1><p class="hero-sub">' + esc(st.title) + '</p></div>' +
        '<div class="progress-ring" role="img" aria-label="' + doneCount + ' von 10 Schritten erledigt"><svg viewBox="0 0 66 66" aria-hidden="true"><circle class="pr-track" cx="33" cy="33" r="27"/><circle class="pr-val" cx="33" cy="33" r="27" stroke-dasharray="' + ringC.toFixed(2) + '" stroke-dashoffset="' + (ringC * (1 - doneCount / 10)).toFixed(2) + '"/></svg><b>' + doneCount + '/10</b></div>' +
      '</div>' +
      '<div class="step-dots" role="tablist" aria-label="Schritte">' + dots + '</div>' +
    '</section>' +
    '<section class="sheet-body setup-body">' +
      '<article class="step-card" data-step-card="' + i + '">' +
        '<div class="step-illo">' + stepIllustration(st.illo) + '</div>' +
        '<div class="step-kicker"><span>Schritt ' + (i + 1) + ' von 10</span><span class="step-time">' + esc(st.time) + '</span></div>' +
        '<h2>' + esc(st.title) + '</h2>' +
        '<p class="step-lead">' + st.lead + '</p>' +
        '<ul class="step-points">' + st.points.map(function (p) { return '<li><span class="tick">' + ic('check') + '</span><div>' + p + '</div></li>'; }).join('') + '</ul>' +
        stepActionsHTML(i) +
        (st.note ? '<div class="step-note">' + st.note + '</div>' : '') +
      '</article>' +
      '<div class="step-nav">' +
        '<button class="btn btn-soft" type="button" data-action="step-prev"' + (i === 0 ? ' disabled' : '') + '>' + ic('arrowLeft') + 'Zurück</button>' +
        '<button class="btn btn-primary" type="button" data-action="step-next">' + (i === 9 ? 'Fertig' : 'Erledigt &amp; weiter') + ' ' + ic('arrowRight') + '</button>' +
      '</div>' +
      '<details class="all-steps"><summary><span>Alle 10 Schritte ansehen</span>' + ic('chevronDown') + '</summary><div class="all-list">' + list + '</div></details>' +
      '<div class="setup-foot">' +
        '<button class="link-btn' + (state.keepAwake ? ' is-on' : '') + '" type="button" data-action="toggle-keepawake" id="keepAwakeBtn" aria-pressed="' + (state.keepAwake ? 'true' : 'false') + '">' + ic('clock') + (state.keepAwake ? 'Bildschirm bleibt an' : 'Bildschirm anlassen') + '</button>' +
        '<button class="link-btn" type="button" data-action="help">' + ic('info') + 'Hilfe &amp; Fehlersuche</button>' +
        '<button class="link-btn" type="button" data-action="reset-progress" id="resetProgressBtn">Fortschritt zurücksetzen</button>' +
      '</div>' +
    '</section>';
  afterRender();
  if (!keepScroll) window.scrollTo(0, 0);
}

function copyText(text, okMsg) {
  if (!text) { toast('Nichts zum Kopieren gefunden.'); return; }
  if (isNativeApp()) {
    if (callNative('copyText', text) === true) { toast(okMsg); vibrate(8); return; }
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { toast('Kopieren nicht möglich: ' + text); });
    return;
  }
  toast('Kopieren nicht möglich: ' + text);
}
function copyIp() {
  var info = isNativeApp() ? readNetworkInfo() : { ip: '' };
  if (!info.ip) { toast(isNativeApp() ? 'Keine WLAN-IP gefunden. Verbinde dein Handy mit dem WLAN.' : 'Die Handy-IP zeigt nur die RoomDeck-App auf Android.'); return; }
  copyText(info.ip, 'IP ' + info.ip + ' kopiert.');
}
function refreshIp() {
  renderSetup(true);
  var info = readNetworkInfo();
  if (!isNativeApp()) toast('Im Browser gibt es keine Geräte-IP – nur in der Android-App.');
  else if (info.ip) toast('Aktuelle IP: ' + info.ip);
  else toast(info.hint || 'Keine WLAN-IP gefunden. Verbinde dein Handy mit dem WLAN.');
}
function stepGo(idx) {
  state.step = Math.max(0, Math.min(9, idx));
  saveState();
  renderSetup();
  vibrate(6);
}
function stepNext() {
  var i = state.step;
  var wasDone = state.done.indexOf(i) >= 0;
  if (!wasDone) state.done.push(i);
  state.done.sort(function (a, b) { return a - b; });
  if (i < 9) {
    state.step = i + 1;
    saveState();
    renderSetup();
    vibrate(10);
    if (state.done.length === 10) openDoneSheet();
  } else {
    saveState();
    renderSetup(true);
    vibrate(14);
    if (state.done.length === 10) openDoneSheet();
    else toast('Schritt 10 gespeichert.');
  }
}
function openDoneSheet() {
  openSheet(
    '<div class="sheet-head"><div><h2>Alles erledigt</h2><p>10 von 10 Schritten geschafft – RoomDeck ist eingerichtet.</p></div><button class="icon-btn" type="button" data-close-sheet aria-label="Schließen">' + ic('close') + '</button></div>' +
    '<div class="sheet-scroll">' +
      '<div class="zone-detail-hero"><span class="zd-ico">' + ic('check') + '</span><div><b>Dein TV, dein Design.</b><span>Auf dem Samsung-TV sollte jetzt „Gamers Room“ laufen. Manchmal dauert es ein paar Sekunden, bis das Design erscheint.</span></div></div>' +
      '<p class="field-hint">Falls am TV etwas fehlt, hilft „Hilfe &amp; Fehlersuche“ weiter. Der Autostart bei jedem Einschalten braucht weiterhin einen Rechner.</p>' +
    '</div>' +
    '<div class="sheet-foot"><button class="btn btn-soft" type="button" data-action="done-help">Hilfe öffnen</button><button class="btn btn-primary" type="button" data-action="done-design">Design ansehen</button></div>',
    'Alles erledigt');
  vibrate(18);
}
function resetProgress() {
  state.done = [];
  state.step = 0;
  saveState();
  renderSetup();
  toast('Fortschritt zurückgesetzt.');
}
var resetArmedUntil = 0;
function resetProgressClick() {
  if (Date.now() < resetArmedUntil) {
    resetArmedUntil = 0;
    resetProgress();
    return;
  }
  resetArmedUntil = Date.now() + 4000;
  var b = qs('#resetProgressBtn');
  if (b) b.textContent = 'Wirklich zurücksetzen? Nochmal tippen';
  toast('Nochmal tippen, um den Fortschritt zu löschen.');
  setTimeout(function () {
    if (resetArmedUntil && Date.now() >= resetArmedUntil) {
      resetArmedUntil = 0;
      var btn = qs('#resetProgressBtn');
      if (btn) btn.textContent = 'Fortschritt zurücksetzen';
    }
  }, 4100);
}

/* ---------- Bildschirm anlassen, Hilfe ---------- */
function applyKeepAwake() {
  if (isNativeApp() && state.keepAwake) callNative('setKeepScreenOn', true);
}
function syncKeepAwakeButton() {
  var b = qs('#keepAwakeBtn');
  if (!b) return;
  b.classList.toggle('is-on', !!state.keepAwake);
  b.setAttribute('aria-pressed', state.keepAwake ? 'true' : 'false');
  b.innerHTML = ic('clock') + (state.keepAwake ? 'Bildschirm bleibt an' : 'Bildschirm anlassen');
}
function toggleKeepAwake() {
  var next = !state.keepAwake;
  if (isNativeApp()) {
    if (callNative('setKeepScreenOn', next) !== true) { toast('Bildschirm-an wird auf diesem Gerät nicht unterstützt.'); return; }
  }
  state.keepAwake = next;
  saveState();
  syncKeepAwakeButton();
  if (next) toast(isNativeApp() ? 'Der Bildschirm bleibt an, solange RoomDeck offen ist.' : 'Nur in der Android-App. Die Einstellung wird gemerkt.');
  else toast('Der Bildschirm darf wieder ausgehen.');
  vibrate(6);
}
function helpItem(title, items) {
  return '<section class="help-item"><h3>' + esc(title) + '</h3><ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></section>';
}
function openHelpSheet() {
  openSheet(
    '<div class="sheet-head"><div><h2>Hilfe &amp; Fehlersuche</h2><p>Die häufigsten Stolpersteine – kurz und ehrlich erklärt.</p></div><button class="icon-btn" type="button" data-close-sheet aria-label="Schließen">' + ic('close') + '</button></div>' +
    '<div class="sheet-scroll">' +
      helpItem('TV wird nicht gefunden', [
        '<b>TV richtig einschalten:</b> nicht nur Standby. Beim The Frame weckt ein kurzer Druck nur aus dem Standby, nicht aus dem Art Mode – dann die Power-Taste etwa 5 Sekunden halten.',
        '<b>Gleiches WLAN:</b> Handy und TV im selben Heimnetz, kein Gast-WLAN und kein Hotspot.',
        '<b>Erreichbar bleiben:</b> Am TV Einstellungen → Allgemein → Netzwerk → Experten-Einstellungen → <b>Power On with Mobile</b> auf <b>On</b>.',
        '<b>Entwicklermodus prüfen:</b> IP ohne führende Nullen (1 statt 001) eintippen und den TV danach neu starten (Schritte 3 und 4).'
      ]) +
      helpItem('„The TV is not ready yet“', [
        'Die IP im Entwicklermodus Stück für Stück mit der Handy-IP vergleichen: Jede Gruppe ohne führende Nullen (1 statt 001).',
        'TV vom Strom trennen, 1 Minute warten, wieder einstecken und in Apps2Samsung neu verbinden.'
      ]) +
      helpItem('Samsung-Anmeldung hängt', [
        'Die Anmeldung ist erst fertig, wenn die Seite <b>„Signed in“</b> zeigt. Erst dann geht es in Apps2Samsung weiter.',
        '<b>E-Mail-Code, neue Bedingungen</b> (optionale Kästchen dürfen leer bleiben, dann <b>Agree</b>) oder <b>Passwort-Erinnerung</b> (<b>Skip for now</b>): der Seite einfach folgen.',
        'Das Samsung-Konto, das schon auf dem TV läuft, funktioniert meist am einfachsten. RoomDeck sieht dein Passwort nie.'
      ]) +
      helpItem('Apps2Samsung installiert nicht', [
        'RoomDeck muss „Unbekannte Apps installieren“ dürfen. Nach dem Erlauben öffnet sich der Installer automatisch.',
        'Warnt Google Play Protect: <b>„Trotzdem installieren“</b> wählen.',
        'Die Datei wird vor dem Öffnen per SHA-256 geprüft. Schlägt der Download fehl: Internetverbindung prüfen und noch einmal tippen.'
      ]) +
      helpItem('Fehler 118 beim Installieren der TV-App', [
        '<b>Ursache (gefunden):</b> Tizen-TV-Pakete brauchen eine Paket-ID aus <b>genau 10 Buchstaben oder Ziffern</b>. Die alten IDs <span class="mono">roomdecktv3</span> (11 Zeichen) und <span class="mono">roomdeckmusictv3</span> (16 Zeichen) waren ungültig. Dein TV brach deshalb nach <span class="mono">install start</span> in etwa 0,4 s mit <span class="mono">install failed[118]</span> ab – ohne <span class="mono">installing[…]</span>-Zeilen.',
        '<b>Behoben in RoomDeck TV 3.1.2 und RoomDeck Music TV 1.4.2:</b> Die Paket-IDs sind jetzt <span class="mono">roomdecktv</span> (App-ID <span class="mono">roomdecktv.home</span>) und <span class="mono">roomdeckmt</span> (App-ID <span class="mono">roomdeckmt.home</span>) – je 10 Zeichen. Im Protokoll muss genau das stehen. Zufalls-IDs wie <span class="mono">PoKa1ridstO</span> oder <span class="mono">ZO5f…</span> waren ebenfalls 11 bzw. 16 Zeichen lang und damit ungültig.',
        '<b>Apps2Samsung:</b> Auf dem App-Blatt <b>„Unter neuer Paket-ID installieren“ ausschalten</b>. Unter <b>Einstellungen → Installieren → Signierung</b> <b>„Tizen certificate“ (Tizen-Zertifikat)</b> wählen: Dein 2017er-TV (Tizen 3.0) lehnt neu ausgestellte Samsung-Zertifikate ab, weil Samsung die Root-CA gewechselt hat; das Tizen-Zertifikat hängt an der alten CA, die der TV noch kennt.',
        '<b>Wenn <span class="mono">installing[…]</span> erscheint und es trotzdem bei 118 bleibt:</b> Platz am TV schaffen (ca. 250 MB frei, nicht benötigte Apps entfernen), Datum und Uhrzeit am TV prüfen und die alte Kopie löschen (Apps → App halten → Entfernen).',
        '<b>Dein TV (UE55M6399, Tizen 3.0):</b> Die TV-Apps sind für Chromium M47 gebaut (keine CSS-Variablen, ES5). Ob die Installation klappt, zeigt das Protokoll; ohne deinen Fernseher kann ich es hier nicht testen.'
      ]) +
      helpItem('Design kommt nicht auf den TV', [
        'Am TV: Couch TV öffnen → Zahnrad (Home settings) → <b>More</b> → <b>Designs</b> → <b>Get a design</b>. Bei neueren Versionen: Zahnrad → <b>couch-tv Studio</b> → <b>Get a design</b>.',
        'Im Studio <b>Send to my TV</b> antippen und <b>Make my code</b> wählen. Der kurze Code gilt einmal für 30 Minuten, der QR-Code bis zu 7 Tage.',
        'Mit Konto: Am TV Zahnrad → couch-tv Studio → <b>Link this TV to your account</b>, QR-Code scannen und bestätigen. Danach sendet „Send to my TV“ direkt an den TV.'
      ]) +
      helpItem('Autostart und Fernbedienung', [
        'Ohne Computer zu Hause klappt nur Samsungs <b>Autorun Last App</b> (Schritt 9).',
        'Die Fernbedienung in RoomDeck ist eine Vorschau und sendet keine Tasten an den TV.'
      ]) +
      '<p class="field-hint">Quelle der TV-Schritte: Couch-TV-Doku (SAMSUNG.md) und Couch-TV-Studio-Hilfe „Send a design to your TV with a code“.</p>' +
    '</div>' +
    '<div class="sheet-foot"><button class="btn btn-primary" type="button" data-close-sheet>Schließen</button></div>', 'Hilfe & Fehlersuche');
  vibrate(6);
}

/* ---------- Sheets (Bottom-Sheets für Anpassen, Export, Details) ---------- */
var sheetState = { open: false, lastFocus: null };

function openSheet(innerHTML, label) {
  var layer = qs('#sheetLayer');
  sheetState.lastFocus = document.activeElement;
  layer.className = 'sheet-layer';
  layer.innerHTML = '<div class="sheet-backdrop" data-close-sheet></div>' +
    '<section class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label || 'Dialog') + '" tabindex="-1">' +
    '<div class="sheet-grip" aria-hidden="true"></div>' + innerHTML + '</section>';
  layer.hidden = false;
  sheetState.open = true;
  document.body.classList.add('is-locked');
  var sheet = qs('.sheet', layer);
  if (sheet) sheet.focus();
}
function closeSheet() {
  var layer = qs('#sheetLayer');
  if (!layer || layer.hidden) return false;
  layer.hidden = true;
  layer.innerHTML = '';
  sheetState.open = false;
  if (qs('#tvFull').hidden) document.body.classList.remove('is-locked');
  var f = sheetState.lastFocus;
  sheetState.lastFocus = null;
  if (f && document.contains(f) && typeof f.focus === 'function') { try { f.focus(); } catch (e) { /* egal */ } }
  return true;
}

function openCustomizeSheet() {
  var padRows = [['p1', 'Pad 1'], ['p2', 'Pad 2'], ['headset', 'Headset']].map(function (row) {
    var k = row[0], label = row[1];
    return '<div class="slider-row"><label for="pad-' + k + '">' + label + '</label>' +
      '<input id="pad-' + k + '" type="range" min="0" max="100" step="1" value="' + state.pads[k] + '" data-pad="' + k + '">' +
      '<output for="pad-' + k + '" data-pad-out="' + k + '">' + state.pads[k] + '%</output></div>';
  }).join('');
  var swatches = ACCENTS.map(function (a) {
    var on = a.hex === state.accent;
    return '<button class="swatch' + (on ? ' is-on' : '') + '" type="button" role="radio" aria-checked="' + on + '" data-accent="' + a.hex + '"><i style="background:' + a.hex + '">' + ic('check') + '</i>' + a.name + '</button>';
  }).join('');
  openSheet(
    '<div class="sheet-head"><div><h2>Design anpassen</h2><p>Änderungen erscheinen sofort in der Vorschau.</p></div><button class="icon-btn" type="button" data-close-sheet aria-label="Schließen">' + ic('close') + '</button></div>' +
    '<div class="sheet-scroll">' +
      '<section class="field"><div class="field-head"><h3>Akzentfarbe</h3><span id="accentName">' + accentName(state.accent) + '</span></div>' +
        '<div class="swatches" role="radiogroup" aria-label="Akzentfarbe">' + swatches + '</div>' +
        '<p class="field-hint">Färbt Uhr und Rahmen. Der Akzent wird in die Design-Datei geschrieben.</p></section>' +
      '<section class="field"><h3 style="margin-bottom:10px">Uhrzeit</h3>' +
        '<div class="segmented" role="group" aria-label="Uhrzeitformat">' +
          '<button type="button" data-clock-mode="12" class="' + (!state.clock24 ? 'is-on' : '') + '" aria-pressed="' + (!state.clock24) + '">12 h · 9:03 pm</button>' +
          '<button type="button" data-clock-mode="24" class="' + (state.clock24 ? 'is-on' : '') + '" aria-pressed="' + state.clock24 + '">24 h · 21:03</button>' +
        '</div></section>' +
      '<section class="field"><h3 style="margin-bottom:6px">Akku-Stände</h3>' + padRows + '</section>' +
      '<p class="field-hint" style="padding:0 4px">Uhrformat und Akku-Stände sind reine Vorschau. Im Export ändern sich nur Akzentfarbe (Uhr und Rahmen) – alles andere bleibt wie im Original.</p>' +
    '</div>' +
    '<div class="sheet-foot"><button class="btn btn-ghost" type="button" data-action="reset-design">Zurücksetzen</button><button class="btn btn-primary" type="button" data-close-sheet>Fertig</button></div>',
    'Design anpassen');
}
function syncCustomizeSheet() {
  qsa('.swatch').forEach(function (b) {
    var on = b.getAttribute('data-accent') === state.accent;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  var nm = qs('#accentName'); if (nm) nm.textContent = accentName(state.accent);
  qsa('[data-clock-mode]').forEach(function (b) {
    var on = (b.getAttribute('data-clock-mode') === '24') === state.clock24;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  qsa('[data-pad]').forEach(function (inp) {
    var k = inp.getAttribute('data-pad');
    inp.value = state.pads[k];
    var out = qs('[data-pad-out="' + k + '"]');
    if (out) out.textContent = state.pads[k] + '%';
  });
}
function setAccent(hex) {
  if (!ACCENTS.some(function (a) { return a.hex === hex; })) return;
  state.accent = hex;
  saveState();
  applyTvVars();
  syncCustomizeSheet();
  vibrate(6);
}
function setClockMode(mode) {
  state.clock24 = String(mode) === '24';
  saveState();
  updateTvDynamic();
  syncCustomizeSheet();
  vibrate(6);
}
function resetDesignPreview() {
  var d = defaultState();
  state.accent = d.accent;
  state.clock24 = d.clock24;
  state.pads = d.pads;
  saveState();
  applyTvVars();
  updateTvDynamic();
  syncCustomizeSheet();
  toast('Vorschau auf den Ausgangszustand zurückgesetzt.');
}

function openExportSheet() {
  openSheet(
    '<div class="sheet-head"><div><h2>Design teilen</h2><p>Fertige Couch-TV-Design-Datei (JSON) – für Studio oder TV.</p></div><button class="icon-btn" type="button" data-close-sheet aria-label="Schließen">' + ic('close') + '</button></div>' +
    '<div class="sheet-scroll">' +
      '<div class="export-card"><span class="export-ico" aria-hidden="true">{ }</span><div><b>' + DESIGN_FILENAME + '</b><span>Couch TV Design v1 · 5 Widgets · bare JSON</span></div></div>' +
      '<div class="export-ok">Format geprüft: besteht die Couch-TV-Prüfung (unmapped 0 · dropped 0)</div>' +
      '<div class="export-actions">' +
        '<button class="btn btn-primary btn-block" type="button" data-action="save-design">' + ic('download') + 'Design speichern</button>' +
        '<button class="btn btn-soft btn-block" type="button" data-action="share-design">' + ic('share') + 'Design teilen</button>' +
        '<button class="btn btn-soft btn-block" type="button" data-action="open-studio">' + ic('external') + 'Couch-TV-Studio öffnen</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-action="copy-json">' + ic('copy') + 'JSON kopieren</button>' +
      '</div>' +
      '<details class="json-preview"><summary>JSON ansehen</summary><pre>' + esc(designJson()) + '</pre></details>' +
      '<p class="field-hint">„Design speichern“ legt die Datei in Downloads/RoomDeck ab (Android). „Design teilen“ öffnet das Android-Teilen-Menü. Auf den TV kommt das Design ohne PC im Couch-TV-Studio: „Send to my TV“ antippen, Code am TV unter „Get a design“ eintippen – oder den TV mit deinem Konto verknüpfen.</p>' +
    '</div>',
    'Design teilen');
}

/* ---------- Speichern, Teilen, Studio ---------- */
function downloadBlob(text, filename, mime) {
  try {
    var blob = new Blob([text], { type: mime || 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  } catch (e) { toast('Download nicht möglich.'); }
}
function doSaveDesign() {
  var json = designJson();
  if (isNativeApp()) {
    var path = callNative('saveDesign', json, DESIGN_FILENAME);
    if (typeof path === 'string' && path) { toast('Gespeichert: ' + path); vibrate(12); return; }
    toast('Speichern hat nicht geklappt. Versuche „Design teilen“.');
    return;
  }
  downloadBlob(json, DESIGN_FILENAME, 'application/json');
  toast(DESIGN_FILENAME + ' heruntergeladen.');
}
function doShareDesign() {
  var json = designJson();
  if (isNativeApp()) {
    if (callNative('shareDesign', json, DESIGN_FILENAME, 'Gamers Room – RoomDeck Design') === true) { vibrate(10); return; }
    toast('Teilen konnte nicht geöffnet werden. Nutze „Design speichern“.');
    return;
  }
  try {
    if (typeof File === 'function' && navigator.canShare) {
      var file = new File([json], DESIGN_FILENAME, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Gamers Room – RoomDeck Design' }).then(function () { toast('Geteilt.'); }, function () { /* abgebrochen */ });
        return;
      }
    }
  } catch (e) { /* Fallback unten */ }
  downloadBlob(json, DESIGN_FILENAME, 'application/json');
  toast('Im Browser geteilt: Datei heruntergeladen.');
}
function openStudio() {
  openExternal(STUDIO_URL);
  if (!isNativeApp()) toast('Couch-TV-Studio in neuem Tab geöffnet.');
}

/* ---------- Apps2Samsung-Helfer ---------- */
function startHelperDownload() {
  if (isNativeApp()) {
    if (helperState.phase === 'progress' || helperState.phase === 'ready') return;
    helperState = { phase: 'progress', percent: 0, message: 'Lade Apps2Samsung …', received: 0, total: 0 };
    updateHelperUI();
    callNative('downloadHelper');
    return;
  }
  openExternal(HELPER_URL);
  toast('Browser: Download der Apps2Samsung-APK geöffnet.');
}
function openHelper() {
  if (isNativeApp()) {
    if (callNative('isHelperInstalled') !== true) { toast('Apps2Samsung ist noch nicht installiert. Lade es zuerst in Schritt 2.'); return; }
    if (callNative('openHelper') === true) return;
    toast('Apps2Samsung konnte nicht geöffnet werden.');
    return;
  }
  openExternal(HELPER_RELEASES);
  toast('Apps2Samsung öffnet sich nur in der Android-App.');
}
function openSourceInHelper() {
  if (isNativeApp()) {
    if (callNative('isHelperInstalled') !== true) { toast('Installiere zuerst Apps2Samsung (Schritt 2).'); return; }
    if (callNative('openApps2SamsungSource') === true) { toast('Couch-TV-Quelle an Apps2Samsung übergeben.'); vibrate(10); return; }
    var opened = callNative('openHelper') === true;
    callNative('copyText', COUCHTV_WGT_URL);
    toast(opened
      ? 'Apps2Samsung hat den Link nicht angenommen. Die App ist offen, der WGT-Link ist kopiert.'
      : 'Apps2Samsung hat den Link nicht angenommen. Der WGT-Link ist kopiert – füge ihn in Apps2Samsung als Quelle hinzu.');
    return;
  }
  openExternal(HELPER_RELEASES);
  toast('Der Apps2Samsung-Link braucht die Android-App.');
}
function refreshHelperStatus() {
  renderSetup(true);
  if (!isNativeApp()) { toast('Helfer-Status gibt es nur in der Android-App.'); return; }
  toast(callNative('isHelperInstalled') === true ? 'Apps2Samsung ist installiert.' : 'Apps2Samsung ist noch nicht installiert.');
}

/* ---------- Seite: Fernbedienung (Vorschau-Fokus) ---------- */
var remoteFocus = 'games';
var ZONE_CENTERS = { games: [660, 340], clock: [1560, 140], pads: [1560, 440], keep: [660, 840], apps: [1560, 840] };

function renderRemote() {
  var main = qs('#main');
  main.innerHTML = '<section class="hero hero-remote">' +
      '<p class="eyebrow">Fernbedienung · Vorschau</p><h1>Steuere deinen TV</h1>' +
      '<p class="hero-sub">So ist das Design aufgebaut: Mit dem Steuerkreuz springst du durch die Widgets, OK öffnet Details. Eine Verbindung zu einem echten TV gibt es hier nicht.</p>' +
      '<div class="tv-bezel"><div class="tv-stage" data-tv-fit role="img" aria-label="TV-Vorschau mit Fokusrahmen um das aktive Widget.">' + tvCanvasHTML('remote') + '</div></div>' +
    '</section>' +
    '<section class="sheet-body">' +
      '<div class="focus-readout"><span>Fokus</span><strong id="focusName">' + ZONE_NAMES[remoteFocus] + '</strong><span class="focus-count" id="focusCount">' + (ZONES.indexOf(remoteFocus) + 1) + ' / 5</span></div>' +
      '<div class="remote-panel">' +
        '<div class="dpad" role="group" aria-label="Steuerkreuz">' +
          '<button class="dpad-btn dpad-up" type="button" data-remote="up" aria-label="Nach oben">' + ic('up') + '</button>' +
          '<button class="dpad-btn dpad-left" type="button" data-remote="left" aria-label="Nach links">' + ic('left') + '</button>' +
          '<button class="dpad-ok" type="button" data-remote="ok" aria-label="OK – Details öffnen">OK</button>' +
          '<button class="dpad-btn dpad-right" type="button" data-remote="right" aria-label="Nach rechts">' + ic('right') + '</button>' +
          '<button class="dpad-btn dpad-down" type="button" data-remote="down" aria-label="Nach unten">' + ic('down') + '</button>' +
        '</div>' +
        '<div class="remote-side">' +
          '<button class="side-btn" type="button" data-remote="home">' + ic('home') + 'Home</button>' +
          '<button class="side-btn" type="button" data-remote="back">' + ic('back') + 'Zurück</button>' +
        '</div>' +
      '</div>' +
      '<div class="zone-shortcuts" role="group" aria-label="Widgets direkt wählen">' + ZONES.map(function (z, idx) {
        return '<button type="button" data-zone-pick="' + z + '" class="' + (z === remoteFocus ? 'is-on' : '') + '"><b>' + (idx + 1) + '</b>' + ZONE_NAMES[z] + '</button>';
      }).join('') + '</div>' +
      '<p class="remote-hint">Tipp: Diese Fernbedienung steuert nur die Vorschau auf dem Handy. Deinen echten Samsung-TV bedienst du weiter mit der TV-Fernbedienung oder Apps2Samsung. Mit einer Tastatur funktionieren Pfeiltasten, Enter, Pos1 und 1–5.</p>' +
    '</section>';
  afterRender();
  applyRemoteFocus();
}
function applyRemoteFocus() {
  qsa('.rd-tv[data-mode="remote"] .rd-zone').forEach(function (el) {
    el.classList.toggle('is-focused', el.getAttribute('data-zone') === remoteFocus);
  });
  var name = qs('#focusName'); if (name) name.textContent = ZONE_NAMES[remoteFocus];
  var cnt = qs('#focusCount'); if (cnt) cnt.textContent = (ZONES.indexOf(remoteFocus) + 1) + ' / 5';
  qsa('[data-zone-pick]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-zone-pick') === remoteFocus); });
}
function setRemoteFocus(zone) {
  if (ZONES.indexOf(zone) < 0) return;
  remoteFocus = zone;
  applyRemoteFocus();
  vibrate(6);
}
function moveRemote(dir) {
  var c = ZONE_CENTERS[remoteFocus];
  var dx = dir === 'left' ? -1 : (dir === 'right' ? 1 : 0);
  var dy = dir === 'up' ? -1 : (dir === 'down' ? 1 : 0);
  var best = null, bestScore = Infinity;
  ZONES.forEach(function (z) {
    if (z === remoteFocus) return;
    var d = ZONE_CENTERS[z];
    var vx = d[0] - c[0], vy = d[1] - c[1];
    var along = vx * dx + vy * dy;
    var across = Math.abs(vx * dy - vy * dx);
    if (along < 80) return;
    var score = along + across * 0.45;
    if (score < bestScore) { bestScore = score; best = z; }
  });
  if (best) setRemoteFocus(best); else vibrate(4);
}
function remoteAction(kind) {
  if (kind === 'up' || kind === 'down' || kind === 'left' || kind === 'right') { moveRemote(kind); return; }
  if (kind === 'ok') { openZoneSheet(remoteFocus); return; }
  if (kind === 'home') { setRemoteFocus('games'); toast('Fokus auf Spiele.'); return; }
  if (kind === 'back') { if (!closeSheet()) toast('Kein Dialog offen.'); }
}

function zoneDetail(zone) {
  if (zone === 'games') {
    return '<div class="zone-detail-hero"><span class="zd-ico">' + ic('gamepad') + '</span><div><b>Spiele</b><span>Widget games · 1160 × 560 · links oben</span></div></div>' +
      '<ul class="zone-detail-list">' + [['Xbox Cloud', '#0e670e', 'X', 'Last played: Forza'], ['GeForce NOW', '#5d9300', 'G', 'Fortnite, 2h ago'], ['Steam Link', '#1f3647', 'S', 'From the study PC'], ['Retro', '#b4010e', 'R', 'Mario Kart 64']].map(function (g) {
        return '<li><i style="background:' + g[1] + '">' + g[2] + '</i>' + g[0] + '<small>' + g[3] + '</small></li>';
      }).join('') + '</ul>' +
      '<p class="field-hint">Auf dem TV öffnen die Kacheln die jeweilige App. In dieser Vorschau passiert beim Antippen nichts.</p>';
  }
  if (zone === 'clock') {
    return '<div class="zone-detail-hero"><span class="zd-ico">' + ic('clock') + '</span><div><b>Uhr</b><span>Widget clock · 560 × 160 · rechts oben</span></div></div>' +
      '<div class="ip-box"><div><small>Aktuelle Vorschau-Uhr</small><strong style="font-size:30px">' + clockLabel() + '</strong><em>' + (state.clock24 ? '24-Stunden-Format' : '12-Stunden-Format mit am/pm') + ' · Akzent ' + accentName(state.accent) + '</em></div></div>' +
      '<p class="field-hint">Groß, rechtsbündig und ohne Datum – wie im Original. Die Farbe kommt aus der Akzentfarbe des Designs; das Format ist nur Vorschau.</p>';
  }
  if (zone === 'pads') {
    return '<div class="zone-detail-hero"><span class="zd-ico">' + ic('battery') + '</span><div><b>Batterien</b><span>Widget battery · 560 × 360 · rechts mitte</span></div></div>' +
      '<ul class="zone-detail-list">' + [['p1', 'P1', 'Pad 1'], ['p2', 'P2', 'Pad 2'], ['headset', 'HS', 'Headset']].map(function (p) {
        return '<li><i style="background:' + (state.pads[p[0]] < 20 ? '#c0392b' : '#1f7a1f') + '">' + p[1] + '</i>' + p[2] + '<small>' + state.pads[p[0]] + ' %</small></li>';
      }).join('') + '</ul>' +
      '<p class="field-hint">Drei Ringe für die Controller. Unter 20 % wird der Ring rot. Die Werte hier sind Vorschau; auf dem TV kommen sie von den echten Geräten.</p>';
  }
  if (zone === 'keep') {
    return '<div class="zone-detail-hero"><span class="zd-ico">' + ic('play') + '</span><div><b>Weiterschauen</b><span>Widget keeprow · 1160 × 360 · links unten</span></div></div>' +
      '<ul class="zone-detail-list">' + KEEP_CARDS.map(function (c) {
        return '<li><i style="background:' + c.badge + '">' + c.name.charAt(0) + '</i>' + c.name + '<small>' + c.pct + ' % gesehen</small></li>';
      }).join('') + '</ul>' +
      '<p class="field-hint">Drei Karten mit Szenenbild und Fortschritt. Die Bilder in RoomDeck sind eigene Nachbildungen der Stimmung – keine Originalbilder.</p>';
  }
  return '<div class="zone-detail-hero"><span class="zd-ico">' + ic('apps') + '</span><div><b>App-Ordner</b><span>Widget folder · 560 × 360 · rechts unten</span></div></div>' +
    '<ul class="zone-detail-list">' + [['Twitch', '#9146ff', 'TW'], ['YouTube', '#ff0100', 'YT'], ['Crunchyroll', '#f47521', 'CR'], ['Netflix', '#e50914', 'NF'], ['Spotify', '#1ed760', 'SP'], ['Stremio', '#6c5ce7', 'ST']].map(function (a) {
      return '<li><i style="background:' + a[1] + '">' + a[2] + '</i>' + a[0] + '</li>';
    }).join('') + '</ul>' +
    '<p class="field-hint">Sechs Apps in drei Spalten. Die Symbole sind eigene, einfache Nachbildungen. In der Vorschau startet kein Stream.</p>';
}
function openZoneSheet(zone) {
  openSheet(
    '<div class="sheet-head"><div><h2>' + ZONE_NAMES[zone] + '</h2><p>Widget im Design „Gamers Room“</p></div><button class="icon-btn" type="button" data-close-sheet aria-label="Schließen">' + ic('close') + '</button></div>' +
    '<div class="sheet-scroll">' + zoneDetail(zone) + '</div>' +
    '<div class="sheet-foot"><button class="btn btn-primary" type="button" data-close-sheet>Schließen</button></div>', ZONE_NAMES[zone]);
  vibrate(8);
}

/* ---------- Seite: Info ---------- */
function renderInfo() {
  var native = isNativeApp();
  var info = { version: APP_VERSION };
  var raw = callNative('getAppInfo');
  if (typeof raw === 'string' && raw) { try { info = JSON.parse(raw); } catch (e) { /* Standard */ } }
  var main = qs('#main');
  main.innerHTML = '<section class="hero hero-info">' +
      '<span class="info-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><rect x="3" y="4" width="8" height="7" rx="2"/><rect x="13" y="4" width="8" height="4" rx="2"/><rect x="3" y="13" width="8" height="7" rx="2"/><rect x="13" y="10" width="8" height="10" rx="2"/></svg></span>' +
      '<div><p class="eyebrow">Über RoomDeck</p><h1>Dein TV. Dein Design. Dein Handy.</h1><p class="hero-sub">Gamers Room für Samsung – eingerichtet ohne PC.</p></div>' +
    '</section>' +
    '<section class="sheet-body">' +
      '<div class="info-block"><h2>Was RoomDeck kann</h2><ul class="info-list">' +
        '<li>' + ic('check') + '<span>Design „Gamers Room“ als bearbeitbare Live-Vorschau (1920 × 1080)</span></li>' +
        '<li>' + ic('check') + '<span>10 Schritte für Samsung, einzeln mit gespeichertem Fortschritt</span></li>' +
        '<li>' + ic('check') + '<span>Apps2Samsung-Helfer laden, per SHA-256 prüfen und öffnen</span></li>' +
        '<li>' + ic('check') + '<span>Design als Couch-TV-JSON speichern und teilen</span></li>' +
        '<li>' + ic('check') + '<span>Vorschau-Fernbedienung für die fünf Widgets</span></li>' +
      '</ul></div>' +
      '<div class="info-block"><h2>Was du brauchst</h2><ul class="info-list">' +
        '<li>' + ic('check') + '<span>Android 8 oder neuer, mit WLAN</span></li>' +
        '<li>' + ic('check') + '<span>Handy und Samsung-TV im selben WLAN</span></li>' +
        '<li>' + ic('check') + '<span>Samsung-TV ab 2018 – ältere (Tizen 4.0) sind laut Couch TV zu alt</span></li>' +
        '<li>' + ic('check') + '<span>Kostenloses Samsung-Konto und die Helfer-App Apps2Samsung</span></li>' +
      '</ul></div>' +
      '<div class="info-block"><h2>Ehrliche Grenzen</h2><ul class="info-list is-warn">' +
        '<li>' + ic('warn') + '<span><b>Ohne PC:</b> Die TV-Installation übernimmt Apps2Samsung. RoomDeck lädt den Helfer und öffnet ihn – Couch TV installiert es nicht selbst.</span></li>' +
        '<li>' + ic('warn') + '<span><b>Kein Autostart bei jedem Einschalten:</b> Ohne Computer zu Hause klappt nur Samsungs „Autorun Last App“.</span></li>' +
        '<li>' + ic('warn') + '<span><b>Fernbedienung = Vorschau:</b> Sie sendet keine Tasten an deinen Fernseher.</span></li>' +
        '<li>' + ic('warn') + '<span><b>Vorschau = Nachbildung:</b> Die Kacheln starten keine echten TV-Apps; die Szenenbilder sind eigene Motive.</span></li>' +
        '<li>' + ic('warn') + '<span><b>Nicht auf echtem Gerät getestet:</b> Build, Export und Oberfläche wurden im Browser und statisch geprüft – nicht auf einem Handy oder Samsung-TV.</span></li>' +
        '<li>' + ic('warn') + '<span><b>Kein Samsung-Passwort:</b> Die Anmeldung läuft auf Samsungs eigener Seite in Apps2Samsung.</span></li>' +
      '</ul></div>' +
      '<div class="info-block"><h2>Quellen &amp; Lizenzen</h2><ul class="info-list">' +
        '<li>' + ic('shield') + '<span><a href="https://github.com/Seagey/couch-tv" target="_blank" rel="noopener">Couch TV</a> von Joshua Seage (MIT) – Design-Daten, Schritte und Konverter.</span></li>' +
        '<li>' + ic('shield') + '<span><a href="https://github.com/Apps2Samsung/Apps2Samsung" target="_blank" rel="noopener">Apps2Samsung</a> (GPL-3.0) – nur als Download verlinkt und per Deep Link geöffnet, nicht eingebaut.</span></li>' +
        '<li>' + ic('shield') + '<span>Schriften Nunito und Inter unter SIL Open Font License 1.1.</span></li>' +
        '<li>' + ic('shield') + '<span>Eigener Code und eigene Grafiken: MIT-Lizenz. Details in THIRD_PARTY_NOTICES.md.</span></li>' +
      '</ul></div>' +
      '<div class="info-block"><h2>App-Info</h2>' +
        '<div class="info-kv"><span>Version</span><b>' + esc(info.version || APP_VERSION) + '</b></div>' +
        '<div class="info-kv"><span>Paket</span><b>' + esc(info.package || 'de.roomdeck.app') + '</b></div>' +
        '<div class="info-kv"><span>Modus</span><b>' + (native ? 'Android-App' + (info.sdk ? ' · API ' + esc(info.sdk) : '') : 'Browser-Vorschau') + '</b></div>' +
        '<div class="info-kv"><span>Design</span><b>Gamers Room · v1 · 5 Widgets</b></div>' +
      '</div>' +
      '<div class="info-links">' +
        '<a class="btn btn-soft" href="' + REPO_URL + '" target="_blank" rel="noopener"><span>' + ic('code') + ' Quellcode auf GitHub</span>' + ic('external') + '</a>' +
        '<a class="btn btn-soft" href="' + REVERSE_DOC_URL + '" target="_blank" rel="noopener"><span>' + ic('info') + ' Reverse Engineering &amp; Analyse</span>' + ic('external') + '</a>' +
      '</div>' +
      '<p class="info-foot">RoomDeck ist ein unabhängiges Projekt und steht in keiner Verbindung zu Couch TV, Samsung, Microsoft, NVIDIA, Valve, Twitch, YouTube, Crunchyroll, Netflix, Spotify oder Stremio. Alle Namen und Marken gehören ihren Inhabern.</p>' +
    '</section>';
  afterRender();
}

/* ---------- Toast ---------- */
var toastTimer = null;
function toast(msg) {
  var el = qs('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 3200);
}

/* ---------- Router + Tabbar + Events ---------- */
var TABS = [
  { route: '#/design', label: 'Design', icon: 'design' },
  { route: '#/setup', label: 'Einrichten', icon: 'setup' },
  { route: '#/remote', label: 'Fernbedienung', icon: 'remote' },
  { route: '#/info', label: 'Info', icon: 'info' }
];
function currentRoute() {
  var h = location.hash || '';
  if (h.indexOf('#/setup') === 0) return '#/setup';
  if (h.indexOf('#/remote') === 0) return '#/remote';
  if (h.indexOf('#/info') === 0) return '#/info';
  return '#/design';
}
function renderTabs() {
  var active = currentRoute();
  qs('#tabbar').innerHTML = TABS.map(function (t) {
    var on = t.route === active;
    return '<a class="tab' + (on ? ' is-active' : '') + '" href="' + t.route + '"' + (on ? ' aria-current="page"' : '') + '><span class="tab-ico">' + ic(t.icon) + '</span><span>' + t.label + '</span></a>';
  }).join('');
}
function afterRender() {
  applyTvVars();
  updateTvDynamic();
  fitTvStages();
  setTimeout(fitTvStages, 60);
}
function renderRoute() {
  var r = currentRoute();
  if (state.lastRoute !== r) { state.lastRoute = r; saveState(); }
  closeSheet();
  closeFullscreen();
  if (r === '#/setup') renderSetup();
  else if (r === '#/remote') renderRemote();
  else if (r === '#/info') renderInfo();
  else renderDesign();
  renderTabs();
  window.scrollTo(0, 0);
}

function onClick(ev) {
  var t = ev.target;
  if (!t || !t.closest) return;
  var el = t.closest('[data-action],[data-step],[data-remote],[data-zone-pick],[data-close-sheet],[data-accent],[data-clock-mode]');
  if (!el) return;
  if (el.hasAttribute('data-close-sheet')) { closeSheet(); return; }
  if (el.hasAttribute('data-step')) { stepGo(Number(el.getAttribute('data-step'))); return; }
  if (el.hasAttribute('data-accent')) { setAccent(el.getAttribute('data-accent')); return; }
  if (el.hasAttribute('data-clock-mode')) { setClockMode(el.getAttribute('data-clock-mode')); return; }
  if (el.hasAttribute('data-zone-pick')) { setRemoteFocus(el.getAttribute('data-zone-pick')); return; }
  if (el.hasAttribute('data-remote')) { remoteAction(el.getAttribute('data-remote')); return; }
  var action = el.getAttribute('data-action');
  if (!action) return;
  switch (action) {
    case 'fullscreen': openFullscreen(); break;
    case 'close-full': closeFullscreen(); break;
    case 'chip': toast('Ausgewählt: Samsung-TV · Design „Gamers Room“ (Game Room)'); break;
    case 'customize': openCustomizeSheet(); break;
    case 'export': openExportSheet(); break;
    case 'copy-ip': copyIp(); break;
    case 'refresh-ip': refreshIp(); break;
    case 'download-helper': startHelperDownload(); break;
    case 'open-helper': openHelper(); break;
    case 'refresh-helper': refreshHelperStatus(); break;
    case 'open-source': openSourceInHelper(); break;
    case 'copy-wgt': copyText(COUCHTV_WGT_URL, 'Couch-TV-Link kopiert.'); break;
    case 'save-design': doSaveDesign(); break;
    case 'share-design': doShareDesign(); break;
    case 'open-studio': openStudio(); break;
    case 'copy-json': copyText(designJson(), 'Design-JSON kopiert.'); break;
    case 'reset-design': resetDesignPreview(); break;
    case 'step-prev': if (state.step > 0) stepGo(state.step - 1); break;
    case 'step-next': stepNext(); break;
    case 'reset-progress': resetProgressClick(); break;
    case 'toggle-keepawake': toggleKeepAwake(); break;
    case 'help': openHelpSheet(); break;
    case 'done-design': closeSheet(); location.hash = '#/design'; break;
    case 'done-help': closeSheet(); openHelpSheet(); break;
  }
}

function onInput(ev) {
  var t = ev.target;
  if (!t || !t.getAttribute) return;
  var k = t.getAttribute('data-pad');
  if (k && Object.prototype.hasOwnProperty.call(state.pads, k)) {
    var v = Math.max(0, Math.min(100, Math.round(Number(t.value) || 0)));
    state.pads[k] = v;
    var out = qs('[data-pad-out="' + k + '"]');
    if (out) out.textContent = v + '%';
    updateTvDynamic();
    saveState();
  }
}

function trapFocus(ev) {
  if (ev.key !== 'Tab') return false;
  var full = qs('#tvFull');
  var layer = sheetState.open ? qs('#sheetLayer .sheet') : (full && !full.hidden ? full : null);
  if (!layer) return false;
  var items = qsa('a[href],button:not([disabled]),input:not([disabled]),summary,[tabindex]:not([tabindex="-1"])', layer)
    .filter(function (el) { return el.getClientRects().length > 0; });
  if (!items.length) return false;
  var first = items[0], last = items[items.length - 1];
  var active = document.activeElement;
  if (ev.shiftKey) {
    if (active === first || !layer.contains(active)) { last.focus(); ev.preventDefault(); return true; }
  } else if (active === last || !layer.contains(active)) {
    first.focus(); ev.preventDefault(); return true;
  }
  return false;
}

function onKeydown(ev) {
  var key = ev.key;
  if (trapFocus(ev)) return;
  if (key === 'Escape') {
    if (closeFullscreen()) { ev.preventDefault(); return; }
    if (closeSheet()) { ev.preventDefault(); return; }
    return;
  }
  if (sheetState.open || !qs('#tvFull').hidden) return;
  if (currentRoute() === '#/remote') {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var ae = document.activeElement;
    var interactive = ae && ae !== document.body && ae.closest && ae.closest('a,button,summary,input,select,textarea');
    if (key === 'ArrowUp') { moveRemote('up'); ev.preventDefault(); }
    else if (key === 'ArrowDown') { moveRemote('down'); ev.preventDefault(); }
    else if (key === 'ArrowLeft') { moveRemote('left'); ev.preventDefault(); }
    else if (key === 'ArrowRight') { moveRemote('right'); ev.preventDefault(); }
    else if (key === 'Enter' && !interactive) { openZoneSheet(remoteFocus); ev.preventDefault(); }
    else if (key === 'Backspace') { remoteAction('back'); ev.preventDefault(); }
    else if (key === 'Home') { remoteAction('home'); ev.preventDefault(); }
    else if (key.length === 1 && key >= '1' && key <= '5') { setRemoteFocus(ZONES[Number(key) - 1]); ev.preventDefault(); }
  }
}

/* Native Ereignisse aus MainActivity */
window.onNativeEvent = function (json) {
  var ev;
  try { ev = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { return; }
  if (!ev || typeof ev !== 'object') return;
  if (ev.type === 'helper_download') {
    var phase = String(ev.phase || 'progress');
    helperState.phase = phase;
    helperState.percent = Math.max(0, Math.min(100, Number(ev.percent) || 0));
    helperState.message = String(ev.message || '');
    helperState.received = Math.max(0, Number(ev.received) || 0);
    helperState.total = Math.max(0, Number(ev.total) || 0);
    updateHelperUI();
    if (phase === 'installer' || phase === 'ready') vibrate(12);
    if (phase === 'permission') toast('Bitte „Unbekannte Apps installieren“ für RoomDeck erlauben.');
    if (phase === 'error') toast(helperState.message || 'Download fehlgeschlagen.');
  } else if (ev.type === 'share_error') {
    toast(String(ev.message || 'Teilen konnte nicht geöffnet werden.'));
  }
};
window.onNativeResume = function () {
  // Nach der Rückkehr aus Installer/Einstellungen alten Status fallen lassen;
  // ein laufender Download (progress) bleibt erhalten.
  if (helperState.phase !== 'progress') helperState = { phase: 'idle', percent: 0, message: '', received: 0, total: 0 };
  applyKeepAwake();
  if (currentRoute() === '#/setup') renderSetup(true);
  else updateHelperUI();
};
window.roomdeckBack = function () {
  if (closeFullscreen()) return true;
  if (closeSheet()) return true;
  if (currentRoute() !== '#/design') { location.hash = '#/design'; return true; }
  return false;
};

function init() {
  applyKeepAwake();
  renderTabs();
  window.addEventListener('hashchange', renderRoute);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', function () { fitTvStages(); refreshFullscreenHint(); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { fitTvStages(); refreshFullscreenHint(); }, 150);
  });
  // Normalstart ohne Sprungziel: Wer beim Einrichten war, macht dort weiter.
  if (!location.hash && state.lastRoute === '#/setup') {
    try { history.replaceState(null, '', '#/setup'); } catch (e) { location.hash = '#/setup'; }
  }
  renderRoute();
  setInterval(function () { updateTvDynamic(); }, 1000);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
