/* RoomDeck Bridge – UI logic. All state comes from the native side (window.Android). */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Browser demo (no native bridge): lets the page be reviewed without the APK.
  var A = window.Android;
  if (!A) {
    var demo = {
      code: 'k7m2qx9w3t', topic: 'rdb-k7m2qx9w3t', tvIp: '192.168.1.50', tvName: 'Wohnzimmer-TV',
      tvModel: 'QE55Q60T', power: 'on', ws: 3, wsDetail: 'Verbunden', discovering: false,
      found: [{ ip: '192.168.1.50', name: 'Wohnzimmer-TV', model: 'QE55Q60T' }],
      relay: 1, relayMode: 'live', relayDetail: 'Live verbunden', battery: 0, cameraOn: 0, cameraPerm: 0,
      cameraMsg: '', testing: 0, selftest: '', service: 1, version: '1.0.3', log: ['10:42:10  TV verbunden (192.168.1.50)']
    };
    window.__demoKeys = [];
    A = {
      getState: function () { return JSON.stringify(demo); },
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
      newCode: function () { demo.code = 'p4x8nt2wq6'; demo.topic = 'rdb-' + demo.code; demo.log.unshift('10:42:13  Neuer Chat-Code erzeugt'); },
      askBattery: function () { demo.battery = 1; demo.log.unshift('10:42:14  Akku: nicht eingeschränkt'); },
      selfTest: function () {
        demo.selftest = 'Läuft …';
        setTimeout(function () { demo.selftest = 'Senden: OK (120 ms) | Abrufen: OK, 1 Nachricht(en) (140 ms) | Dienst: läuft | Kanal: live (Live verbunden) | Akku: frei'; }, 600);
      },
      mouseClick: function () { window.__demoKeys.push('mouse-click'); demo.log.unshift('10:42:15  Maus-Klick'); },
      openMouse: function () { window.__demoMouse = (window.__demoMouse || 0) + 1; },
      setCameraView: function (on) {
        demo.cameraOn = on ? 1 : 0; demo.cameraPerm = 1;
        demo.cameraMsg = on ? 'Kamera-Blick an: Fotos gehen in den Chat' : 'Kamera-Blick aus';
      },
      copy: function (t) { try { if (navigator.clipboard) navigator.clipboard.writeText(t); } catch (e) {} },
      getVersion: function () { return demo.version; }
    };
  }

  var lastFound = '', lastLog = '', lastCode = '', copiedTimer = 0;

  function state() {
    try { return JSON.parse(A.getState()); } catch (e) { return null; }
  }

  var CHIPS = [
    { cls: 'idle', text: 'Nicht verbunden' },
    { cls: 'wait', text: 'Verbinde …' },
    { cls: 'wait', text: 'Wartet auf Zulassen' },
    { cls: 'ok', text: 'TV verbunden' },
    { cls: 'err', text: 'Nicht verbunden' }
  ];

  function render(s) {
    if (!s) return;
    $('ver').textContent = s.version || '';
    $('ver2').textContent = s.version || '';

    // status chip
    var ws = Number(s.ws) || 0;
    var chip = CHIPS[ws] || CHIPS[0];
    var chipEl = $('chip');
    chipEl.className = 'chip ' + chip.cls;
    chipEl.textContent = chip.text;
    chipEl.title = s.wsDetail || '';

    // found TVs
    var found = s.found || [];
    var sig = JSON.stringify(found) + '|' + (s.discovering ? '1' : '0');
    if (sig !== lastFound) {
      lastFound = sig;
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
      else hint.textContent = 'Kein Fernseher gefunden? Dann IP von Hand eintippen. Die IP steht am TV unter Einstellungen → Allgemein → Netzwerk → Netzwerkstatus.';
      $('btn-find').disabled = !!s.discovering;
      $('btn-find').textContent = s.discovering ? 'Suche läuft …' : 'Fernseher suchen';
    }

    // connected TV box
    var box = $('tvbox');
    if (s.tvIp) {
      box.hidden = false;
      $('tvname').textContent = s.tvName || ('Fernseher ' + s.tvIp);
      var meta = [];
      if (s.tvModel) meta.push(s.tvModel);
      meta.push(s.tvIp);
      if (ws === 3) meta.push('verbunden');
      else if (s.wsDetail) meta.push(s.wsDetail);
      $('tvmeta').textContent = meta.join(' · ');
      box.className = 'tvbox' + (ws === 3 ? '' : (ws === 1 || ws === 2 ? ' warn' : ' bad'));
    } else {
      box.hidden = true;
    }

    // chat code
    if (s.code && s.code !== lastCode) {
      lastCode = s.code;
      $('code').textContent = s.code;
      var cb = $('btn-copy');
      cb.textContent = 'Kopieren';
      cb.classList.add('lime');
    }

    // relay hint
    var rh = $('relay-hint');
    if (!s.service) rh.textContent = 'Hintergrunddienst startet …';
    else if (s.relay === 1) rh.textContent = s.relayMode === 'poll'
      ? 'Chat-Kanal bereit (Abholung, Sofort-Kanal startet gleich). Schick den Code oben im Chat.'
      : 'Chat-Kanal ist bereit. Schick den Code oben im Chat.';
    else rh.textContent = 'Chat-Kanal wird geprüft … (Internet nötig)' + (s.relayDetail ? ' – ' + s.relayDetail : '');

    // self test + camera view
    $('selftest').textContent = s.selftest || '';
    $('btn-cam').textContent = s.cameraOn ? 'Kamera-Blick aus' : 'Kamera-Blick an';
    $('cam-hint').textContent = s.cameraMsg || (s.cameraPerm ? 'Kamera-Blick aus.' : 'Kamera-Blick braucht die Kamera-Erlaubnis.');

    // log
    var log = s.log || [];
    var lsig = JSON.stringify(log);
    if (lsig !== lastLog) {
      lastLog = lsig;
      var lu = $('log');
      lu.innerHTML = '';
      for (var j = 0; j < log.length && j < 6; j++) {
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

  function tick() {
    if (document.hidden) return;
    render(state());
  }

  function validIp(v) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return false;
    var p = v.split('.');
    for (var i = 0; i < 4; i++) if (Number(p[i]) > 255) return false;
    return true;
  }

  // --- events ---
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

  $('btn-ip').addEventListener('click', function () {
    var v = $('ip').value.trim();
    if (!validIp(v)) {
      $('find-hint').textContent = 'Bitte eine IP wie 192.168.1.50 eingeben (4 Zahlen mit Punkten).';
      $('ip').focus();
      return;
    }
    A.setIp(v);
    $('ip').blur();
    $('find-hint').textContent = 'Verbinde mit ' + v + ' … beim ersten Mal am TV auf Zulassen tippen.';
    tick();
    setTimeout(tick, 700);
  });

  $('ip').addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); $('btn-ip').click(); }
  });

  $('btn-disc').addEventListener('click', function () { A.disconnect(); tick(); });

  $('btn-copy').addEventListener('click', function () {
    var s = state();
    if (!s || !s.code) return;
    A.copy(s.code);
    var cb = $('btn-copy');
    cb.textContent = 'Kopiert';
    cb.classList.remove('lime');
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(function () {
      cb.textContent = 'Kopieren';
      cb.classList.add('lime');
    }, 1600);
  });

  $('btn-new').addEventListener('click', function () {
    if (!window.confirm('Neuen Code erzeugen? Der bisherige Code gilt dann nicht mehr.')) return;
    A.newCode();
    tick();
    setTimeout(tick, 500);
  });

  function keyPress(btn) {
    var k = btn.getAttribute('data-key');
    if (!k) return;
    A.sendKey(k);
    btn.classList.add('pressed');
    setTimeout(function () { btn.classList.remove('pressed'); }, 120);
    setTimeout(tick, 500);
  }
  var keyButtons = document.querySelectorAll('[data-key]');
  for (var i = 0; i < keyButtons.length; i++) {
    keyButtons[i].addEventListener('click', function () { keyPress(this); });
  }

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

  $('btn-mouse').addEventListener('click', function () {
    A.openMouse();
  });

  $('btn-mclick').addEventListener('click', function () {
    var b = this;
    A.mouseClick();
    b.classList.add('pressed');
    setTimeout(function () { b.classList.remove('pressed'); }, 120);
    setTimeout(tick, 600);
  });

  $('btn-cam').addEventListener('click', function () {
    var s = state();
    A.setCameraView(!(s && s.cameraOn));
    tick();
    setTimeout(tick, 800);
  });

  window.onNativeResume = function () { tick(); };
  tick();
  setInterval(tick, 800);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
})();
