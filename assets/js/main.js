/* 安心居家評鑑資料系統｜官網互動
 * - 首屏 three.js：散落文件 → 依評鑑面向整理 → AI 掃描打勾（循環）
 * - 使用流程：四步驟分頁，自動輪播，第 3 步打字示範、第 4 步分數
 * - 產品示意卡：使用者輸入 → AI 草稿打字循環
 * - 適用機構選擇器、預約表單驗證（原型：不會真的送出）
 */
(function () {
  'use strict';

  var LABELS = ['評鑑文件散落各處', '依評鑑面向自動整理', 'AI 正在檢查完整度', '完整度檢查完成'];
  var DURS = [6500, 6500, 9500, 6500];
  var DRAFT = '本機構每月定期召開跨專業個案討論會，由護理人員、社工人員及照顧服務員共同參與，針對個案照護需求進行評估與計畫調整；會議均留存紀錄，並追蹤後續執行情形。';
  var MOCK_IN = '每個月開一次個案討論會，大家都會來，也有寫紀錄';
  var MOCK_OUT = '本機構每月召開跨專業個案討論會，由護理、社工及照服人員共同參與，會議留存紀錄並追蹤執行情形。';
  var TYPES = [['居家服務', 32, 4], ['日間照顧', 43, 4], ['住宿式機構', 75, 5], ['居家護理所', 8, 2], ['一般護理之家', 15, 4], ['產後護理之家', 17, 4], ['身障福利機構', 35, 6], ['醫院', 124, 15]];

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var mouse = { x: 0, y: 0 }, client = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function bind(key, value) { $$('[data-bind="' + key + '"]').forEach(function (el) { el.textContent = value; }); }
  function showIf(key, on) { $$('[data-if="' + key + '"]').forEach(function (el) { el.hidden = !on; }); }

  document.addEventListener('pointermove', function (e) {
    client = { x: e.clientX, y: e.clientY };
    mouse.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    mouse.y = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
  }, { passive: true });

  /* ---------------- 使用流程 ---------------- */
  var step = 0, stepTimer = null, typeTimer = null, scoreRaf = null, flowVisible = true;

  function restartBar(tab, ms) {
    var bar = $('[data-bar]', tab);
    if (!bar) return;
    var fill = bar.firstElementChild;
    var fresh = fill.cloneNode(true);
    fresh.style.animationDuration = (ms / 1000) + 's';
    bar.replaceChild(fresh, fill);
  }

  function renderStep(ms) {
    $$('[data-step]').forEach(function (tab) {
      var i = Number(tab.getAttribute('data-step'));
      var on = i === step;
      tab.classList.toggle('tab-on', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      var bar = $('[data-bar]', tab);
      if (bar) bar.hidden = !on;
      if (on) restartBar(tab, ms);
    });
    for (var i = 0; i < 4; i++) showIf('s' + i, i === step);
  }

  function startTyping() {
    clearInterval(typeTimer);
    var n = 0;
    bind('typed', '');
    typeTimer = setInterval(function () {
      n += 1;
      bind('typed', DRAFT.slice(0, n));
      if (n >= DRAFT.length) clearInterval(typeTimer);
    }, 55);
  }

  function setScore(v) {
    bind('score', String(v));
    var ring = $('[data-ring]');
    if (ring) ring.style.background = 'conic-gradient(#7FBFC4 0 ' + v + '%, #E3EAEA ' + v + '% 100%)';
  }

  function countScore() {
    var t0 = performance.now();
    (function f() {
      var k = Math.min(1, (performance.now() - t0) / 1200);
      setScore(Math.round(82 * (1 - Math.pow(1 - k, 3))));
      if (k < 1) scoreRaf = requestAnimationFrame(f);
    })();
  }

  function goStep(i, manual) {
    clearTimeout(stepTimer); clearInterval(typeTimer); cancelAnimationFrame(scoreRaf);
    step = i;
    var wait = DURS[i] * (manual ? 2 : 1);
    renderStep(wait);
    if (i === 2) { if (reduce) bind('typed', DRAFT); else startTyping(); }
    if (i === 3) { if (reduce) setScore(82); else { setScore(0); countScore(); } }
    var next = function () {
      if (!flowVisible) { stepTimer = setTimeout(next, 800); return; }
      goStep((i + 1) % 4, false);
    };
    stepTimer = setTimeout(next, wait);
  }

  $$('[data-step]').forEach(function (tab) {
    tab.addEventListener('click', function () { goStep(Number(tab.getAttribute('data-step')), true); });
  });
  var retypeBtn = $('[data-action="retype"]');
  if (retypeBtn) retypeBtn.addEventListener('click', function () { if (!reduce) startTyping(); });

  var flowEl = document.getElementById('workflow');
  if (flowEl && window.IntersectionObserver) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { flowVisible = e.isIntersecting; }); }, { threshold: 0.2 }).observe(flowEl);
  }
  if ($('[data-step]')) goStep(0, false);

  /* ---------------- 產品示意卡：輸入 → AI 草稿 ---------------- */
  var mockTimer = null, mockWait = null;
  function mockLoop() {
    clearInterval(mockTimer); clearTimeout(mockWait);
    if (reduce) { bind('mockIn', MOCK_IN); bind('mockOut', MOCK_OUT); showIf('mockTypingIn', false); showIf('mockTypingOut', false); return; }
    var n = 0;
    bind('mockIn', ''); bind('mockOut', '');
    showIf('mockTypingIn', true); showIf('mockTypingOut', false);
    mockTimer = setInterval(function () {
      n += 1;
      if (n <= MOCK_IN.length) { bind('mockIn', MOCK_IN.slice(0, n)); return; }
      var m = n - MOCK_IN.length - 12;
      if (m < 0) {
        if (m === -11) { showIf('mockTypingIn', false); showIf('mockTypingOut', true); bind('mockOut', '✦ AI 撰寫中…'); }
        return;
      }
      bind('mockOut', MOCK_OUT.slice(0, m + 1));
      if (m + 1 >= MOCK_OUT.length) {
        clearInterval(mockTimer);
        showIf('mockTypingOut', false);
        mockWait = setTimeout(mockLoop, 3500);
      }
    }, 70);
  }
  if ($('[data-bind="mockIn"]')) mockLoop();

  /* ---------------- 適用機構 ---------------- */
  var countRaf = null;
  function pickType(i) {
    var tpl = TYPES[i][1], tg = TYPES[i][2];
    $$('[data-type]').forEach(function (b) {
      var on = Number(b.getAttribute('data-type')) === i;
      b.classList.toggle('trow-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bind('selName', TYPES[i][0]);
    var fill = $('[data-if="showBar"] .bar-fill');
    if (fill) { var fresh = fill.cloneNode(true); fill.parentNode.replaceChild(fresh, fill); }
    cancelAnimationFrame(countRaf);
    if (reduce) { bind('tplNow', String(tpl)); bind('tagNow', String(tg)); return; }
    var t0 = performance.now();
    (function f() {
      var k = Math.min(1, (performance.now() - t0) / 800);
      var e = 1 - Math.pow(1 - k, 3);
      bind('tplNow', String(Math.round(tpl * e)));
      bind('tagNow', String(Math.round(tg * e)));
      if (k < 1) countRaf = requestAnimationFrame(f);
    })();
  }
  $$('[data-type]').forEach(function (b) {
    b.addEventListener('click', function () { pickType(Number(b.getAttribute('data-type'))); });
  });

  /* ---------------- 預約表單（原型：不會真的送出） ---------------- */
  var form = document.getElementById('booking-form');
  var FIELDS = { eOrg: 'f-org', eType: 'f-type', eName: 'f-name', ePhone: 'f-phone', eMail: 'f-mail' };
  function validate(fd) {
    var v = function (k) { return String(fd.get(k) || '').trim(); };
    var phone = v('phone').replace(/[\s-]/g, '');
    var mail = v('email');
    return {
      eOrg: !v('org'), eType: !v('type'), eName: !v('name'),
      ePhone: !/^0\d{8,9}$/.test(phone),
      eMail: !!mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)
    };
  }
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var err = validate(fd);
      var first = null;
      Object.keys(FIELDS).forEach(function (k) {
        showIf(k, err[k]);
        var input = document.getElementById(FIELDS[k]);
        if (input) input.setAttribute('aria-invalid', err[k] ? 'true' : 'false');
        if (err[k] && !first) first = input;
      });
      showIf('anyErr', !!first);
      if (first) { first.focus(); return; }
      // TODO: 正式上線時，把資料送到 Email / Google 試算表 / CRM
      bind('sentName', String(fd.get('name') || '').trim());
      showIf('notSent', false);
      showIf('sent', true);
    });
    var resetBtn = $('[data-action="reset"]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      form.reset();
      Object.keys(FIELDS).forEach(function (k) { showIf(k, false); });
      showIf('anyErr', false);
      showIf('sent', false);
      showIf('notSent', true);
    });
  }

  /* ---------------- 首屏 3D ---------------- */
  function initHero(canvas) {
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 18);
    var TAGS = [['A', '#2F7378'], ['B', '#5E9FA4'], ['C', '#B8704E'], ['D', '#6F7FA8']];
    function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function makeTex(tag, checked) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 336;
      var g = c.getContext('2d');
      rr(g, 4, 4, 248, 328, 22); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#D6DEDE'; g.stroke();
      rr(g, 24, 24, 54, 34, 10); g.fillStyle = tag[1]; g.fill();
      g.fillStyle = '#FFFFFF'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag[0], 51, 42);
      g.fillStyle = '#D9E1E1';
      [[84, 200], [110, 176], [136, 200], [162, 132], [200, 200], [226, 164]].forEach(function (r) { rr(g, 24, r[0], r[1], 10, 5); g.fill(); });
      if (checked) {
        g.beginPath(); g.arc(204, 282, 28, 0, Math.PI * 2); g.fillStyle = '#2F7378'; g.fill();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(191, 283); g.lineTo(201, 293); g.lineTo(219, 272); g.stroke();
      } else {
        rr(g, 24, 268, 96, 28, 14); g.fillStyle = '#F6E4DA'; g.fill();
      }
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
    }
    var texs = TAGS.map(function (t) { return [makeTex(t, false), makeTex(t, true)]; });
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var group = new T.Group(); scene.add(group);
    var geo = new T.PlaneGeometry(1.3, 1.7);
    var cards = [];
    for (var a = 0; a < 4; a++) {
      for (var k = 0; k < 8; k++) {
        var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: texs[a][0], transparent: true, side: T.DoubleSide }));
        var col = a % 2, row = Math.floor(a / 2);
        m.userData = {
          a: a, ph: rnd(0, 6.28), checked: false,
          ord: new T.Vector3(col * 3.2 + k * 0.07, 1.7 - row * 3.5 - k * 0.05, k * 0.04),
          sc: new T.Vector3(rnd(-4.5, 7.5), rnd(-4.3, 4.3), rnd(-4, 2)),
          rs: new T.Euler(rnd(-0.6, 0.6), rnd(-0.8, 0.8), rnd(-0.9, 0.9)),
          push: new T.Vector3()
        };
        group.add(m); cards.push(m);
      }
    }
    var scan = new T.Mesh(new T.PlaneGeometry(0.05, 8.2), new T.MeshBasicMaterial({ color: 0x2F7378, transparent: true, opacity: 0 }));
    var glow = new T.Mesh(new T.PlaneGeometry(1.0, 8.2), new T.MeshBasicMaterial({ color: 0x7FBFC4, transparent: true, opacity: 0, depthWrite: false }));
    scan.position.set(0, -0.2, 0.7); glow.position.set(0, -0.2, 0.65);
    group.add(glow); group.add(scan);

    var ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3(), ndc = new T.Vector2();
    var tmp = new T.Vector3(), tp = new T.Vector3(), lp = new T.Vector3();
    function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    var LOOP = 11, lastLabel = -1;

    function render(t) {
      var u = reduce ? 7 : t % LOOP;
      var p, scanS = -1, label;
      if (u < 1.8) { p = 0; label = 0; }
      else if (u < 4) { p = ease((u - 1.8) / 2.2); label = 1; }
      else if (u < 6.5) { p = 1; scanS = (u - 4) / 2.5; label = 2; }
      else if (u < 9.5) { p = 1; label = 3; }
      else { p = 1 - ease((u - 9.5) / 1.5); label = 0; }
      if (label !== lastLabel) { lastLabel = label; bind('heroLabel', LABELS[label]); }
      var scanX = -1.3 + Math.max(0, scanS) * 6.6;
      var sOp = scanS >= 0 ? Math.sin(Math.min(1, scanS) * Math.PI) : 0;
      scan.position.x = glow.position.x = scanX;
      scan.material.opacity = 0.9 * sOp; glow.material.opacity = 0.22 * sOp;
      var hasP = false;
      if (client) {
        var r = canvas.getBoundingClientRect();
        ndc.set(((client.x - r.left) / r.width) * 2 - 1, -((client.y - r.top) / r.height) * 2 + 1);
        if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) {
          ray.setFromCamera(ndc, camera);
          if (ray.ray.intersectPlane(plane, hit)) { lp.copy(hit); group.worldToLocal(lp); hasP = true; }
        }
      }
      for (var i = 0; i < cards.length; i++) {
        var mm = cards[i], d = mm.userData;
        tmp.copy(d.sc);
        tmp.x += Math.sin(t * 0.5 + d.ph) * 0.25; tmp.y += Math.cos(t * 0.4 + d.ph) * 0.25;
        tp.set(0, 0, 0);
        if (hasP) {
          var dx = tmp.x - lp.x, dy = tmp.y - lp.y, dist = Math.hypot(dx, dy) || 0.001;
          if (dist < 2.4) { var f = (2.4 - dist) / 2.4 * 1.6; tp.set(dx / dist * f, dy / dist * f, f * 0.4); }
        }
        d.push.lerp(tp, 0.1);
        tmp.addScaledVector(d.push, 1 - p);
        mm.position.lerpVectors(tmp, d.ord, p);
        var q = 1 - p;
        mm.rotation.set(d.rs.x * q + Math.sin(t * 0.3 + d.ph) * 0.06 * q, d.rs.y * q - 0.14 * p, d.rs.z * q);
        var want = (label === 2 && scanX > d.ord.x) || label === 3 || u >= 9.5;
        if (want !== d.checked) { d.checked = want; mm.material.map = texs[d.a][want ? 1 : 0]; mm.material.needsUpdate = true; }
      }
      group.rotation.y += (mouse.x * 0.14 - group.rotation.y) * 0.05;
      group.rotation.x += (mouse.y * 0.07 - group.rotation.x) * 0.05;
      renderer.render(scene, camera);
    }

    function fit() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      var vh = 2 * Math.tan(17.5 * Math.PI / 180) * 18, vw = vh * camera.aspect;
      var s;
      if (w >= 1025) { group.scale.setScalar(1); group.position.set(vw / 2 - 6.4, 0.3, 0); }
      else if (w >= 701) { s = 0.8; group.scale.setScalar(s); group.position.set(vw / 2 - 5.2 * s - 0.6, -vh / 2 + 3.6 * s + 0.4, 0); }
      else { s = Math.min(0.62, vw / 6.2); group.scale.setScalar(s); group.position.set(-1.6 * s, -vh / 2 + 3.4 * s + 0.4, 0); }
      if (reduce) render(7);
    }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas); else window.addEventListener('resize', fit);
    var visible = true;
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; }); }).observe(canvas);
    var t0 = performance.now();
    function loop() { if (visible) render((performance.now() - t0) / 1000); requestAnimationFrame(loop); }
    if (reduce) render(7); else loop();
  }

  var heroCanvas = document.getElementById('gl-hero');
  function webglOK() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; }
  }
  if (heroCanvas && window.THREE && webglOK()) {
    try { initHero(heroCanvas); } catch (e) { bind('heroLabel', LABELS[3]); }
  } else {
    bind('heroLabel', LABELS[3]);
  }
})();
