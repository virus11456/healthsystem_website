/* 安心居家評鑑資料系統｜官網互動
 * - 首屏文件整理影片（播一次停在結果）+ AI 草稿打字小卡；下方照護影片循環
 * - 使用流程：四步驟分頁，自動輪播，第 3 步打字示範、第 4 步分數
 * - 產品示意卡：使用者輸入 → AI 草稿打字循環
 * - 適用機構選擇器、預約表單驗證（原型：不會真的送出）
 */
(function () {
  'use strict';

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

  /* ---------------- 影片：首屏文件整理（播一次停在結果）、照護影片（循環） ---------------- */
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  $$('[data-video-wrap]').forEach(function (wrap) {
    var video = $('video', wrap);
    var btn = $('[data-video-toggle]', wrap);
    if (!video) return;
    var once = video.getAttribute('data-video') === 'once';
    var userPaused = reduce || saveData;
    var ended = false;

    function icons(state) { // 'playing' | 'paused' | 'ended'
      if (!btn) return;
      $('.ic-pause', btn).hidden = state !== 'playing';
      $('.ic-play', btn).hidden = state !== 'paused';
      $('.ic-replay', btn).hidden = state !== 'ended';
      btn.setAttribute('aria-label', state === 'playing' ? '暫停影片' : state === 'ended' ? '重播動畫' : '播放影片');
    }
    function play() {
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () { icons('paused'); });
      icons('playing');
    }
    function showEnd() { // 停在最後一格（整理好的狀態）
      var go = function () { try { video.currentTime = Math.max(0, video.duration - 0.05); } catch (e) {} };
      if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
      ended = true; icons('ended');
    }

    video.addEventListener('ended', function () { if (once) { ended = true; icons('ended'); } });

    if (userPaused) {
      if (once) showEnd(); else icons('paused');
    }

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!userPaused && !ended) play(); }
          else if (!video.paused) video.pause();
        });
      }, { threshold: 0.2 }).observe(wrap);
    } else if (!userPaused) play();

    if (btn) btn.addEventListener('click', function () {
      if (ended) { ended = false; userPaused = false; video.currentTime = 0; play(); return; }
      if (video.paused) { userPaused = false; play(); }
      else { userPaused = true; video.pause(); icons('paused'); }
    });
  });
})();
