/* ==========================================================================
   大肥鱼的占卜屋 · script.js
   - 所有页面上能看到的文案都来自 content.json；本文件只负责“怎么动”。
   - 无后端、无统计、无网络请求（除加载同目录的 content.json）。
   - 本地存储键统一以 dfy_ 开头，存的东西都可以在浏览器里一键清掉。
   ========================================================================== */
(function () {
  'use strict';

  var KEYS = {
    fortune: 'dfy_fortune_v1',
    wishes: 'dfy_wishes_v1',
    timer: 'dfy_slack_timer_v1'
  };
  var MAX_WISHES = 300;
  var TIMER_TICK_MS = 200;
  var TIMER_SAVE_MS = 5000;
  var TIMER_MILESTONE_MS = 30 * 60 * 1000;
  var CLEAR_ARM_MS = 4000;
  var FALLBACK_PALETTE = ['#fff6c2', '#ffd76a', '#ffd3df', '#cfe6f7', '#d9f5e8'];

  var state = {
    content: null,
    reducedMotion: false,
    today: '',
    daily: null,
    extra: null,
    drawing: false,
    againBusy: false,
    fortuneWarn: false,
    wishes: [],
    animatingWish: false,
    lastBlessing: -1,
    peekOpen: false,
    clearing: false,
    clearTimer: null,
    toastTimer: null,
    lastReason: '',
    lastQuip: -1,
    heroTapIndex: 0,
    lastWishReply: -1,
    reasonReply: -1,
    tickId: null,
    timer: { running: false, baseMs: 0, startedAt: 0, lastMilestone: 0, lastHour: 0, lastPersistAt: 0 },
    timerWarn: false
  };

  /* ------------------------------------------------------------------------
     小工具
     ------------------------------------------------------------------------ */
  function $(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* 把 "{name}" 占位符替换成 vars[name]；没给值的占位符原样保留，方便排查 */
  function fmt(template, vars) {
    return String(template == null ? '' : template).replace(/\{(\w+)\}/g, function (m, key) {
      return vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : m;
    });
  }

  function getPath(obj, path) {
    var parts = String(path).split('.');
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  function dateKey(d) {
    var date = d || new Date();
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function safeHex(hex) {
    return /^#[0-9a-fA-F]{3,8}$/.test(String(hex || '')) ? String(hex) : '#e5dcf8';
  }

  /* localStorage 在某些隐私模式/禁用 Cookie 时会直接抛错，这里全部兜住 */
  var store = {
    get: function (key) {
      try {
        return window.localStorage.getItem(key);
      } catch (err) {
        return null;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch (err) {
        return false;
      }
    },
    remove: function (key) {
      try {
        window.localStorage.removeItem(key);
        return true;
      } catch (err) {
        return false;
      }
    }
  };

  /* ------------------------------------------------------------------------
     吐司提示
     ------------------------------------------------------------------------ */
  function showToast(message, isWarn) {
    var el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-warn', !!isWarn);
    el.classList.add('is-show');
    window.clearTimeout(state.toastTimer);
    var linger = 2800 + Math.min(1600, String(message).length * 28);
    state.toastTimer = window.setTimeout(function () {
      el.classList.remove('is-show');
    }, linger);
  }

  /* ------------------------------------------------------------------------
     读取 content.json 并把静态文案填进页面
     ------------------------------------------------------------------------ */
  function validateContent(c) {
    if (!c || typeof c !== 'object') return false;
    if (!c.meta || !c.hero || !Array.isArray(c.hero.chips)) return false;
    var f = c.fortune;
    if (!f || !Array.isArray(f.tickets) || f.tickets.length === 0 || !f.tiers || !f.card) return false;
    var ticketsOk = f.tickets.every(function (t) {
      return t && typeof t.tier === 'string' && typeof t.poem === 'string' &&
        typeof t.note === 'string' && typeof t.good === 'string' &&
        typeof t.bad === 'string' && typeof t.color === 'string' && typeof t.hex === 'string';
    });
    if (!ticketsOk) return false;
    var w = c.wish;
    if (!w || !Array.isArray(w.blessings) || w.blessings.length === 0) return false;
    var s = c.slack;
    if (!s || !s.reason || !s.timer) return false;
    var r = s.reason;
    if (!Array.isArray(r.openers) || !r.openers.length || !Array.isArray(r.subjects) || !r.subjects.length ||
        !Array.isArray(r.actions) || !r.actions.length || !Array.isArray(r.endings) || !r.endings.length) return false;
    if (!Array.isArray(s.timer.quips) || !s.timer.quips.length) return false;
    var o = c.oracle;
    if (!o || !o.hero || !Array.isArray(o.hero.tapLines) || !o.hero.tapLines.length ||
        !o.fortune || !o.wish || !Array.isArray(o.wish.saved) || !o.reason ||
        !Array.isArray(o.reason.replies) || !o.timer) return false;
    if (!c.footer) return false;
    return true;
  }

  function fillStatic(c) {
    document.querySelectorAll('[data-text]').forEach(function (el) {
      var value = getPath(c, el.getAttribute('data-text'));
      if (value !== undefined && value !== null && typeof value !== 'object') {
        el.textContent = String(value);
      }
    });
    document.querySelectorAll('[data-attr-placeholder], [data-attr-aria-label], [data-attr-maxlength], [data-attr-title]').forEach(function (el) {
      Array.prototype.forEach.call(el.attributes, function (attr) {
        if (attr.name.indexOf('data-attr-') !== 0) return;
        var target = attr.name.slice('data-attr-'.length);
        var value = getPath(c, attr.value);
        if (value === undefined || value === null || typeof value === 'object') return;
        el.setAttribute(target, String(value));
      });
    });
    var chips = $('heroChips');
    chips.replaceChildren();
    c.hero.chips.forEach(function (text) {
      var li = document.createElement('li');
      li.className = 'hero__chip';
      li.textContent = String(text);
      chips.appendChild(li);
    });
  }

  function applyMeta(c) {
    if (c.meta.lang) document.documentElement.lang = c.meta.lang;
    document.title = c.meta.title;
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', c.meta.description);
    var theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute('content', c.meta.themeColor);
  }

  /* ------------------------------------------------------------------------
     ★ 0. 看板娘鲸鲸：共用一份模板，按 data-mood 换表情和台词
     ------------------------------------------------------------------------ */
  function mountWhales() {
    var tpl = $('whaleTemplate');
    if (!tpl || !tpl.content) return;
    document.querySelectorAll('[data-whale]').forEach(function (slot) {
      if (slot.getAttribute('data-whale-ready') === 'true') return;
      slot.appendChild(tpl.content.cloneNode(true));
      slot.setAttribute('data-whale-ready', 'true');
    });
  }

  function setWhaleBuddy(slot, mood, sayId, text) {
    if (!slot) return;
    var next = /^[a-z]+$/.test(String(mood || '')) ? String(mood) : 'happy';
    if (slot.getAttribute('data-mood') !== next) slot.setAttribute('data-mood', next);
    if (sayId && typeof text === 'string') {
      var say = $(sayId);
      if (say && say.textContent !== text) say.textContent = text;
    }
  }

  function initWhales() {
    mountWhales();
    var hero = $('heroWhale');
    if (!hero) return;
    hero.addEventListener('click', function () {
      if (!state.content || !state.content.oracle) return;
      var o = state.content.oracle.hero;
      var lines = o.tapLines || [];
      if (!lines.length) return;
      var line = lines[state.heroTapIndex % lines.length];
      state.heroTapIndex += 1;
      setWhaleBuddy(hero, line.mood || 'happy', 'heroSay', line.text || '');
      var bubble = $('heroSay');
      if (bubble && !state.reducedMotion && bubble.animate) {
        bubble.animate([
          { transform: 'translateY(3px)', opacity: 0.4 },
          { transform: 'translateY(-1px)', opacity: 1 },
          { transform: 'translateY(0)', opacity: 1 }
        ], { duration: 260, easing: 'ease-out' });
      }
    });
  }

  /* ------------------------------------------------------------------------
     ★ 1. 占卜屋：每日一签
     ------------------------------------------------------------------------ */
  function readDaily() {
    var raw = store.get(KEYS.fortune);
    if (!raw) return null;
    try {
      var obj = JSON.parse(raw);
      var total = state.content.fortune.tickets.length;
      if (obj && typeof obj.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.date) &&
          Number.isInteger(obj.index) && obj.index >= 0 && obj.index < total) {
        return { date: obj.date, index: obj.index };
      }
    } catch (err) { /* 坏数据当没有抽过 */ }
    return null;
  }

  function idleHTML() {
    var c = state.content.fortune;
    return '<div class="ticket-empty">' +
      '<span class="ticket-empty__star" aria-hidden="true">✦</span>' +
      '<p class="ticket-empty__title">' + esc(c.idleTitle) + '</p>' +
      '<p class="ticket-empty__text">' + esc(c.idleText) + '</p>' +
      '</div>';
  }

  function ticketHTML(ticket, index, isExtra) {
    var c = state.content.fortune;
    var tierInfo = c.tiers[ticket.tier] || {};
    var tone = /^[a-z]+$/.test(String(tierInfo.tone || '')) ? tierInfo.tone : 'gold';
    var icon = tierInfo.icon || '✦';
    var noText = fmt(isExtra ? c.card.extraNo : c.card.no, { no: pad2(index + 1) });
    var flagHTML = isExtra ? '<span class="ticket__flag">' + esc(c.card.extraBadge) + '</span>' : '';
    var sealHTML = isExtra ? '<span class="ticket__seal">' + esc(c.stamp) + '</span>' : '';
    var taglineHTML = tierInfo.tagline ? '<span class="ticket__tagline">' + esc(tierInfo.tagline) + '</span>' : '';
    return '<article class="ticket ticket--' + tone + (isExtra ? ' ticket--extra' : '') + '">' +
      flagHTML +
      '<div class="ticket__top">' +
        '<span class="ticket__badge"><span class="ticket__badge-icon" aria-hidden="true">' + esc(icon) + '</span>' + esc(ticket.tier) + '</span>' +
        taglineHTML +
        sealHTML +
        '<span class="ticket__no">' + esc(noText) + '</span>' +
      '</div>' +
      '<p class="ticket__poem">' + esc(ticket.poem) + '</p>' +
      '<div class="ticket__rows">' +
        '<div class="ticket__row ticket__row--good"><span class="ticket__key">' + esc(c.card.goodLabel) + '</span><span class="ticket__val">' + esc(ticket.good) + '</span></div>' +
        '<div class="ticket__row ticket__row--bad"><span class="ticket__key">' + esc(c.card.badLabel) + '</span><span class="ticket__val">' + esc(ticket.bad) + '</span></div>' +
        '<div class="ticket__row ticket__row--luck">' +
          '<span class="ticket__key">' + esc(c.card.colorLabel) + '</span>' +
          '<span class="ticket__swatch" role="img" aria-label="' + esc(c.card.colorAria + '：' + ticket.color) + '" style="background:' + safeHex(ticket.hex) + '"></span>' +
          '<span class="ticket__val">' + esc(ticket.color) + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="ticket__note"><span class="ticket__note-label">' + esc(c.card.noteLabel) + '</span>' + esc(ticket.note) + '</p>' +
      '</article>';
  }

  /* 跨天/被其他标签页改动后，把过期的正签和彩蛋签清掉 */
  function syncDailyValidity() {
    var today = dateKey();
    if (state.daily && state.daily.date !== today) {
      state.daily = null;
      state.extra = null;
      state.fortuneWarn = false;
      store.remove(KEYS.fortune);
    }
    if (!state.daily) state.extra = null;
  }

  function renderDailySlot() {
    var slot = $('ticketSlot');
    if (state.daily) {
      var t = state.content.fortune.tickets[state.daily.index];
      slot.innerHTML = ticketHTML(t, state.daily.index, false);
    } else {
      slot.innerHTML = idleHTML();
    }
  }

  function renderExtraSlot() {
    var slot = $('extraSlot');
    if (state.daily && state.extra) {
      var c = state.content.fortune;
      var t = c.tickets[state.extra.index];
      slot.innerHTML = '<p class="extra-label">' + esc(c.againButton) + '</p>' + ticketHTML(t, state.extra.index, true);
    } else {
      slot.innerHTML = '';
    }
  }

  function updateFortuneControls() {
    var c = state.content.fortune;
    var hasToday = !!state.daily;
    var drawBtn = $('drawBtn');
    var againBtn = $('againBtn');
    var stage = document.querySelector('.fortune__stage');

    drawBtn.disabled = state.drawing || hasToday;
    drawBtn.setAttribute('aria-busy', state.drawing ? 'true' : 'false');
    $('drawBtnLabel').textContent = state.drawing ? c.drawing : (hasToday ? c.drawnButton : c.drawButton);

    againBtn.hidden = !hasToday;
    againBtn.disabled = state.againBusy || state.drawing;
    $('againBtnLabel').textContent = state.againBusy ? c.againBusy : c.againButton;

    $('ticketSlot').setAttribute('aria-busy', state.drawing ? 'true' : 'false');
    if (stage) stage.classList.toggle('is-drawing', state.drawing || state.againBusy);

    var note;
    if (state.drawing) note = c.drawing;
    else if (state.againBusy) note = c.againBusy;
    else if (hasToday) note = state.extra ? c.againDone : c.drawnHint;
    else note = c.dailyNote;
    if (state.fortuneWarn && hasToday) note += ' ' + c.storageWarn;
    $('fortuneNote').textContent = note;
    updateFortuneBuddy();
  }

  function updateFortuneBuddy() {
    if (!state.content || !state.content.oracle) return;
    var o = state.content.oracle.fortune;
    var c = state.content.fortune;
    var slot = document.querySelector('.whale-slot--fortune');
    if (!slot || !o) return;
    var mood = 'happy';
    var say = o.idle;
    if (state.drawing || state.againBusy) {
      mood = 'alert';
      say = o.drawing;
    } else if (state.daily && state.fortuneWarn) {
      mood = 'worried';
      say = o.storage;
    } else if (state.daily && state.extra) {
      var extraTicket = c.tickets[state.extra.index];
      var extraInfo = (extraTicket && c.tiers[extraTicket.tier]) || {};
      mood = extraInfo.mood || 'happy';
      say = fmt(o.extra, { tier: extraTicket ? extraTicket.tier : '' });
    } else if (state.daily) {
      var dailyTicket = c.tickets[state.daily.index];
      var dailyInfo = (dailyTicket && c.tiers[dailyTicket.tier]) || {};
      mood = dailyInfo.mood || 'happy';
      say = dailyInfo.say || o.idle;
    }
    setWhaleBuddy(slot, mood, 'fortuneSay', say);
  }

  function renderFortune() {
    syncDailyValidity();
    renderDailySlot();
    renderExtraSlot();
    updateFortuneControls();
  }

  function handleDraw() {
    if (!state.content || state.drawing) return;
    var c = state.content.fortune;
    var today = dateKey();
    syncDailyValidity();
    if (state.daily) return; // 今天已经抽过正签
    var chosen = Math.floor(Math.random() * c.tickets.length);

    state.drawing = true;
    updateFortuneControls();
    var delay = state.reducedMotion ? 0 : 620;
    window.setTimeout(function () {
      state.drawing = false;
      state.extra = null;
      state.daily = { date: today, index: chosen };
      var saved = store.set(KEYS.fortune, JSON.stringify(state.daily));
      state.fortuneWarn = !saved;
      renderFortune();
    }, delay);
  }

  function handleAgain() {
    if (!state.content || state.againBusy || state.drawing) return;
    syncDailyValidity();
    if (!state.daily) {
      handleDraw();
      return;
    }
    var c = state.content.fortune;
    var total = c.tickets.length;
    var avoidDaily = state.daily.index;
    var avoidExtra = state.extra ? state.extra.index : -1;
    var idx = Math.floor(Math.random() * total);
    for (var i = 0; i < 30 && total > 2 && (idx === avoidDaily || idx === avoidExtra); i++) {
      idx = Math.floor(Math.random() * total);
    }

    state.againBusy = true;
    updateFortuneControls();
    var delay = state.reducedMotion ? 0 : 620;
    window.setTimeout(function () {
      state.againBusy = false;
      syncDailyValidity();
      if (!state.daily) {
        renderFortune();
        return;
      }
      state.extra = { index: idx };
      renderExtraSlot();
      updateFortuneControls();
    }, delay);
  }

  function initFortune() {
    state.today = dateKey();
    state.daily = readDaily();
    state.extra = null;
    state.drawing = false;
    state.againBusy = false;
    state.fortuneWarn = false;
    $('drawBtn').addEventListener('click', handleDraw);
    $('againBtn').addEventListener('click', handleAgain);
    renderFortune();
  }

  function checkDateRollover() {
    if (!state.content) return;
    var today = dateKey();
    if (today === state.today) return;
    state.today = today;
    if (state.daily && state.daily.date !== today) {
      state.daily = null;
      state.extra = null;
      state.fortuneWarn = false;
      store.remove(KEYS.fortune);
    }
    if (!state.drawing && !state.againBusy) renderFortune();
  }

  /* ------------------------------------------------------------------------
     ★ 2. 赛博许愿池
     ------------------------------------------------------------------------ */
  function readWishes() {
    var raw = store.get(KEYS.wishes);
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      var clean = [];
      arr.forEach(function (item) {
        if (item && typeof item.text === 'string' && item.text.trim()) {
          clean.push({ text: item.text, ts: Number.isFinite(Number(item.ts)) ? Number(item.ts) : Date.now() });
        }
      });
      return clean.slice(-MAX_WISHES);
    } catch (err) {
      return [];
    }
  }

  function updateWishCounter() {
    var c = state.content.wish;
    var input = $('wishInput');
    var max = Number(c.maxLength) || 40;
    var len = Array.from(input.value).length;
    var counter = $('wishCountChar');
    counter.textContent = fmt(c.counterTemplate, { current: len, max: max });
    counter.classList.toggle('is-full', len >= max);
  }

  function formatWishTime(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var base = pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    return d.getFullYear() === new Date().getFullYear() ? base : d.getFullYear() + '-' + base;
  }

  function renderPeek() {
    var c = state.content.wish;
    var list = $('peekList');
    var empty = $('peekEmpty');
    list.replaceChildren();
    if (!state.wishes.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    state.wishes.slice().reverse().forEach(function (w) {
      var li = document.createElement('li');
      li.className = 'peek__item';
      var time = document.createElement('span');
      time.className = 'peek__time';
      time.textContent = formatWishTime(w.ts);
      var wish = document.createElement('span');
      wish.className = 'peek__wish';
      wish.textContent = w.text;
      li.appendChild(time);
      li.appendChild(wish);
      list.appendChild(li);
    });
  }

  function resetClearArm() {
    state.clearing = false;
    window.clearTimeout(state.clearTimer);
    state.clearTimer = null;
    var btn = $('clearWishBtn');
    if (btn) {
      btn.classList.remove('is-armed');
      $('clearWishBtnLabel').textContent = state.content ? state.content.wish.clearButton : '';
    }
  }

  function renderWishUI() {
    var c = state.content.wish;
    $('wishCounter').innerHTML = fmt(c.countTemplate, { count: state.wishes.length });
    updateWishCounter();
    var clearBtn = $('clearWishBtn');
    if (!state.wishes.length) resetClearArm();
    clearBtn.hidden = state.wishes.length === 0;
    if (state.peekOpen) renderPeek();
  }

  function setPeekState(open) {
    var c = state.content.wish;
    state.peekOpen = !!open;
    $('peekPanel').hidden = !state.peekOpen;
    $('peekBtn').setAttribute('aria-expanded', String(state.peekOpen));
    var label = $('peekBtn').querySelector('span');
    if (label) label.textContent = state.peekOpen ? c.peekHide : c.peekButton;
    if (state.peekOpen) renderPeek();
  }

  function setWishBusy(busy) {
    var c = state.content.wish;
    $('wishBtn').disabled = busy;
    $('randomWishBtn').disabled = busy;
    $('wishBtnLabel').textContent = busy ? c.throwBusy : c.throwButton;
    $('wishInput').readOnly = busy;
    $('wishPool').setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function updateWishBuddy(mood, text) {
    if (!state.content || !state.content.oracle) return;
    setWhaleBuddy(document.querySelector('.whale-slot--wish'), mood, 'wishSay', text);
  }

  /* 鲸鲸只听键盘正在写的那些话；renderWishUI 刷新计数时不会覆盖她刚说的话 */
  function handleWishTyping() {
    if (!state.content || state.animatingWish) return;
    var o = state.content.oracle.wish;
    var hasText = !!String($('wishInput').value || '').trim();
    updateWishBuddy(hasText ? 'happy' : 'wink', hasText ? o.typing : o.idle);
  }

  /* 动画部分：硬币下落 → 涟漪 + 星光 → 许愿文字从左滚过水面。出错不致命，外面照样落盘。 */
  async function playWishAnimation(text) {
    var fx = $('wishFx');
    var ribbon = $('wishRibbon');
    var pool = $('wishPool');
    var rect = pool.getBoundingClientRect();
    var W = rect.width || 480;
    var H = rect.height || 232;
    var surfaceY = H * 0.52;
    var label = '「' + text + '」';

    if (state.reducedMotion) {
      /* 减少动效：不扔硬币不炸星星，文字静止居中亮一下 */
      ribbon.textContent = label;
      ribbon.style.left = '50%';
      ribbon.style.top = Math.max(10, surfaceY - 44) + 'px';
      ribbon.style.transform = 'translateX(-50%)';
      ribbon.style.maxWidth = '92%';
      ribbon.style.whiteSpace = 'normal';
      ribbon.style.textAlign = 'center';
      ribbon.style.opacity = '1';
      await wait(1100);
      ribbon.style.opacity = '0';
      return;
    }

    /* 1) 金币从上方落到水面 */
    var coin = document.createElement('span');
    coin.className = 'coin';
    coin.textContent = '鱼';
    coin.style.left = '50%';
    coin.style.top = surfaceY + 'px';
    fx.appendChild(coin);
    var drop = Math.max(64, surfaceY * 0.86);
    var fall = coin.animate([
      { transform: 'translate(-50%, calc(-50% - ' + drop + 'px)) rotate(-14deg) scale(1)', opacity: 1 },
      { transform: 'translate(-50%, -50%) rotate(12deg) scale(0.9)', opacity: 1, offset: 0.82 },
      { transform: 'translate(-50%, calc(-50% + 6px)) rotate(22deg) scale(0.72)', opacity: 0.1 }
    ], { duration: 560, easing: 'cubic-bezier(.5,.03,.86,.52)', fill: 'forwards' });
    await Promise.all([wait(575), fall.finished.catch(function () {})]);
    coin.remove();

    /* 2) 三圈涟漪 */
    for (var k = 0; k < 3; k++) {
      (function (idx) {
        var r = document.createElement('span');
        r.className = 'ripple';
        r.style.left = (W / 2) + 'px';
        r.style.top = surfaceY + 'px';
        r.style.width = (36 + idx * 14) + 'px';
        r.style.height = (12 + idx * 5) + 'px';
        r.style.animationDelay = (idx * 140) + 'ms';
        fx.appendChild(r);
        window.setTimeout(function () { r.remove(); }, 1500 + idx * 140);
      })(k);
    }

    /* 3) 九颗小星星向上炸开 */
    var scale = Math.max(0.72, Math.min(1.2, W / 480));
    for (var j = 0; j < 9; j++) {
      (function (idx) {
        var s = document.createElement('span');
        s.className = 'spark';
        var angle = (-160 + Math.random() * 140) * Math.PI / 180;
        var dist = (34 + Math.random() * 46) * scale;
        s.style.left = (W / 2 + (Math.random() - 0.5) * 18) + 'px';
        s.style.top = (surfaceY + (Math.random() * 6 - 3)) + 'px';
        s.style.color = FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
        var size = 6 + Math.round(Math.random() * 6);
        s.style.width = size + 'px';
        s.style.height = size + 'px';
        s.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
        s.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
        s.style.animationDelay = (30 + Math.round(Math.random() * 170)) + 'ms';
        fx.appendChild(s);
        window.setTimeout(function () { s.remove(); }, 1350);
      })(j);
    }

    pool.classList.remove('is-blessed');
    void pool.offsetWidth;
    pool.classList.add('is-blessed');
    window.setTimeout(function () { pool.classList.remove('is-blessed'); }, 950);

    /* 4) 许愿文字像字幕一样从左滚到右 */
    ribbon.textContent = label;
    ribbon.style.left = '0px';
    ribbon.style.maxWidth = 'none';
    ribbon.style.whiteSpace = 'nowrap';
    ribbon.style.textAlign = 'left';
    ribbon.style.top = Math.max(8, surfaceY - 46) + 'px';
    ribbon.style.opacity = '0';
    ribbon.style.transform = '';
    var rw = ribbon.offsetWidth;
    var startX = -rw - 24;
    var endX = W + 24;
    var anim = ribbon.animate([
      { transform: 'translateX(' + startX + 'px)', opacity: 0 },
      { transform: 'translateX(' + startX + 'px)', opacity: 1, offset: 0.05 },
      { transform: 'translateX(' + endX + 'px)', opacity: 1, offset: 0.95 },
      { transform: 'translateX(' + endX + 'px)', opacity: 0 }
    ], { duration: 2400, easing: 'linear', fill: 'both' });
    await anim.finished.catch(function () {});
    anim.cancel();
    ribbon.style.opacity = '0';
  }

  function resetRibbon() {
    var ribbon = $('wishRibbon');
    if (!ribbon) return;
    ribbon.style.opacity = '0';
  }

  async function throwWish(text) {
    if (!state.content || state.animatingWish) return;
    var c = state.content.wish;
    var o = state.content.oracle.wish;
    state.animatingWish = true;
    setWishBusy(true);
    updateWishBuddy('alert', o.busy);
    try {
      try {
        await playWishAnimation(text);
      } catch (animErr) {
        /* 动画失败不影响许愿本身 */
      }
      state.wishes.push({ text: text, ts: Date.now() });
      if (state.wishes.length > MAX_WISHES) state.wishes = state.wishes.slice(-MAX_WISHES);
      var saved = store.set(KEYS.wishes, JSON.stringify(state.wishes));
      renderWishUI();
      $('wishLive').textContent = saved ? fmt(c.savedLive, { wish: text }) : c.saveWarn;
      showToast(saved ? fmt(c.savedToast, { wish: text }) : c.saveWarn, !saved);
      if (saved) {
        var pickReply = null;
        if (Array.isArray(o.saved) && o.saved.length) {
          var replyIndex = Math.floor(Math.random() * o.saved.length);
          if (o.saved.length > 1 && replyIndex === state.lastWishReply) {
            replyIndex = (replyIndex + 1) % o.saved.length;
          }
          state.lastWishReply = replyIndex;
          pickReply = o.saved[replyIndex];
        }
        updateWishBuddy(pickReply ? pickReply.mood : 'happy', pickReply ? pickReply.text : o.idle);
      } else {
        updateWishBuddy('worried', o.storage);
      }
    } finally {
      state.animatingWish = false;
      resetRibbon();
      setWishBusy(false);
    }
  }

  function nudgeInput() {
    var input = $('wishInput');
    input.classList.remove('is-shaking');
    void input.offsetWidth;
    input.classList.add('is-shaking');
    window.setTimeout(function () { input.classList.remove('is-shaking'); }, 380);
    input.focus();
  }

  function handleWishSubmit(event) {
    if (event) event.preventDefault();
    if (!state.content || state.animatingWish) return;
    var c = state.content.wish;
    var input = $('wishInput');
    var text = String(input.value || '').trim().replace(/\s+/g, ' ');
    var len = Array.from(text).length;
    var max = Number(c.maxLength) || 40;
    if (!text) {
      showToast(c.emptyWarn, true);
      updateWishBuddy('worried', state.content.oracle.wish.empty);
      nudgeInput();
      return;
    }
    if (len > max) {
      showToast(fmt(c.tooLongWarn, { max: max }), true);
      updateWishBuddy('worried', state.content.oracle.wish.tooLong);
      nudgeInput();
      return;
    }
    input.value = '';
    updateWishCounter();
    throwWish(text);
  }

  function handleRandomWish() {
    if (!state.content || state.animatingWish) return;
    var list = state.content.wish.blessings;
    var idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === state.lastBlessing) idx = (idx + 1) % list.length;
    state.lastBlessing = idx;
    throwWish(String(list[idx]));
  }

  function handleClearWish() {
    if (!state.content || !state.wishes.length) return;
    var c = state.content.wish;
    if (!state.clearing) {
      state.clearing = true;
      $('clearWishBtn').classList.add('is-armed');
      $('clearWishBtnLabel').textContent = c.clearConfirm;
      window.clearTimeout(state.clearTimer);
      state.clearTimer = window.setTimeout(resetClearArm, CLEAR_ARM_MS);
      return;
    }
    resetClearArm();
    state.wishes = [];
    store.remove(KEYS.wishes);
    renderWishUI();
    $('wishLive').textContent = c.clearDone;
    showToast(c.clearDone, false);
    updateWishBuddy('wink', state.content.oracle.wish.cleared);
  }

  function initWish() {
    state.wishes = readWishes();
    state.animatingWish = false;
    state.peekOpen = false;
    state.lastBlessing = -1;
    $('wishForm').addEventListener('submit', handleWishSubmit);
    $('wishInput').addEventListener('input', function () {
      updateWishCounter();
      handleWishTyping();
    });
    $('randomWishBtn').addEventListener('click', handleRandomWish);
    $('clearWishBtn').addEventListener('click', handleClearWish);
    $('peekBtn').addEventListener('click', function () {
      setPeekState(!state.peekOpen);
    });
    setPeekState(false);
    $('peekPanel').hidden = true;
    setWishBusy(false);
    renderWishUI();
    updateWishBuddy('wink', state.content.oracle.wish.idle);
  }

  /* ------------------------------------------------------------------------
     ★ 3a. 摸鱼生成器：一键编理由
     ------------------------------------------------------------------------ */
  function generateReason() {
    if (!state.content) return;
    var r = state.content.slack.reason;
    var text = '';
    for (var i = 0; i < 12; i++) {
      text = fmt(r.template, {
        opener: pick(r.openers),
        subject: pick(r.subjects),
        action: pick(r.actions),
        ending: pick(r.endings)
      });
      if (text !== state.lastReason) break;
    }
    state.lastReason = text;
    $('reasonIdle').hidden = true;
    var out = $('reasonText');
    out.hidden = false;
    out.textContent = text;
    out.classList.remove('is-new');
    void out.offsetWidth;
    out.classList.add('is-new');
    var o = state.content.oracle && state.content.oracle.reason;
    if (o && Array.isArray(o.replies) && o.replies.length) {
      var replyIndex = Math.floor(Math.random() * o.replies.length);
      if (o.replies.length > 1 && replyIndex === state.reasonReply) {
        replyIndex = (replyIndex + 1) % o.replies.length;
      }
      state.reasonReply = replyIndex;
      var reply = o.replies[replyIndex];
      setWhaleBuddy(document.querySelector('.whale-slot--reason'), reply.mood || 'happy', 'reasonSay', reply.text || o.idle);
    }
  }

  function initReason() {
    var r = state.content.slack.reason;
    var vars = {
      openers: r.openers.length,
      subjects: r.subjects.length,
      actions: r.actions.length,
      endings: r.endings.length
    };
    vars.total = vars.openers * vars.subjects * vars.actions * vars.endings;
    $('reasonCount').textContent = fmt(r.poolCount, vars);
    $('reasonIdle').hidden = false;
    $('reasonText').hidden = true;
    $('reasonBtn').addEventListener('click', generateReason);
    if (state.content.oracle && state.content.oracle.reason) {
      setWhaleBuddy(document.querySelector('.whale-slot--reason'), 'smile', 'reasonSay', state.content.oracle.reason.idle);
    }
  }

  /* ------------------------------------------------------------------------
     ★ 3b. 摸鱼计时器
     ------------------------------------------------------------------------ */
  function freshTimer() {
    return {
      running: false,
      baseMs: 0,
      startedAt: 0,
      lastMilestone: 0,
      lastHour: new Date().getHours(),
      lastPersistAt: 0
    };
  }

  function elapsed(now) {
    var t = state.timer;
    var at = now || Date.now();
    return Math.max(0, t.baseMs + (t.running ? Math.max(0, at - t.startedAt) : 0));
  }

  function formatClock(ms) {
    var totalSec = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(totalSec / 60);
    var s = totalSec % 60;
    return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }

  function timerTool() {
    return $('timerToggle').closest('.tool');
  }

  function readTimer() {
    var raw = store.get(KEYS.timer);
    if (!raw) return null;
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return null;
      var baseMs = Number(o.baseMs);
      var startedAt = Number(o.startedAt);
      return {
        running: o.running === true,
        baseMs: Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 0,
        startedAt: Number.isFinite(startedAt) && startedAt > 0 ? startedAt : 0
      };
    } catch (err) {
      return null;
    }
  }

  function saveTimer() {
    if (!state.content) return false;
    var t = state.timer;
    var ok = store.set(KEYS.timer, JSON.stringify({
      v: 1,
      running: t.running,
      baseMs: Math.round(t.baseMs),
      startedAt: t.startedAt,
      lastMilestone: t.lastMilestone,
      lastHour: t.lastHour
    }));
    var warn = !ok;
    if (warn !== state.timerWarn) {
      state.timerWarn = warn;
      updateTimerUI();
    }
    return ok;
  }

  function updateTimerUI() {
    if (!state.content) return;
    var c = state.content.slack.timer;
    var t = state.timer;
    var ms = elapsed();
    var tool = timerTool();
    $('timerValue').textContent = formatClock(ms);
    $('timerToggleLabel').textContent = t.running ? c.pauseButton : c.startButton;
    if (tool) {
      tool.classList.toggle('is-running', t.running);
      tool.classList.toggle('is-paused', !t.running && ms > 0);
    }
    var note;
    if (state.timerWarn) note = c.storageWarn;
    else if (t.running) note = c.runningNote;
    else if (ms > 0) note = c.pausedNote;
    else note = c.idleNote;
    $('timerNote').textContent = note;
    updateTimerBuddy();
  }

  function updateTimerBuddy() {
    if (!state.content || !state.content.oracle) return;
    var o = state.content.oracle.timer;
    var slot = $('timerWhale');
    if (!slot || !o) return;
    var quipBox = $('timerQuip');
    var ms = elapsed();
    var mood = 'sleepy';
    var say = o.idle;
    if (quipBox && !quipBox.hidden) {
      mood = 'alert';
      say = o.alert;
    } else if (state.timerWarn) {
      mood = 'worried';
      say = o.storage;
    } else if (state.timer.running) {
      mood = 'cheer';
      say = o.running;
    } else if (ms > 0) {
      mood = 'calm';
      say = o.paused;
    }
    setWhaleBuddy(slot, mood, 'timerSay', say);
  }

  function hideQuip() {
    var box = $('timerQuip');
    if (box) box.hidden = true;
  }

  function showQuip(tag) {
    var c = state.content.slack.timer;
    var idx = Math.floor(Math.random() * c.quips.length);
    if (c.quips.length > 1 && idx === state.lastQuip) idx = (idx + 1) % c.quips.length;
    state.lastQuip = idx;
    var box = $('timerQuip');
    box.hidden = true;
    void box.offsetWidth;
    $('quipTag').textContent = tag;
    $('quipText').textContent = c.quips[idx];
    box.hidden = false;
    updateTimerBuddy();
  }

  function startTicker() {
    if (state.tickId !== null) return;
    state.tickId = window.setInterval(tickTimer, TIMER_TICK_MS);
  }

  function stopTicker() {
    if (state.tickId !== null) {
      window.clearInterval(state.tickId);
      state.tickId = null;
    }
  }

  function tickTimer() {
    if (!state.content) return;
    var t = state.timer;
    if (!t.running) return;
    var c = state.content.slack.timer;
    var now = Date.now();
    var ms = elapsed(now);
    $('timerValue').textContent = formatClock(ms);

    var milestone = Math.floor(ms / TIMER_MILESTONE_MS);
    var hourNow = new Date(now).getHours();
    var boundary = false;

    /* 整点与累计 30 分钟撞在同一拍时，整点吐槽优先 */
    if (hourNow !== t.lastHour) {
      t.lastHour = hourNow;
      boundary = true;
      showQuip(fmt(c.hourNote, {}));
    }
    if (milestone > t.lastMilestone) {
      t.lastMilestone = milestone;
      if (!boundary) {
        boundary = true;
        showQuip(fmt(c.milestoneNote, { minutes: milestone * 30 }));
      }
    }

    if (boundary) {
      t.lastPersistAt = now;
      saveTimer();
    } else if (now - t.lastPersistAt >= TIMER_SAVE_MS) {
      t.lastPersistAt = now;
      saveTimer();
    }
  }

  function pauseTimer() {
    var t = state.timer;
    if (!t.running) return;
    var now = Date.now();
    t.baseMs = elapsed(now);
    t.running = false;
    t.startedAt = 0;
    stopTicker();
    hideQuip();
    saveTimer();
    updateTimerUI();
  }

  function startTimer() {
    var t = state.timer;
    if (t.running) return;
    var now = Date.now();
    t.running = true;
    t.startedAt = now;
    t.lastMilestone = Math.floor(elapsed(now) / TIMER_MILESTONE_MS);
    t.lastHour = new Date(now).getHours();
    t.lastPersistAt = now;
    hideQuip();
    saveTimer();
    updateTimerUI();
    startTicker();
  }

  function resetTimer() {
    stopTicker();
    state.timer = freshTimer();
    state.timer.lastHour = new Date().getHours();
    hideQuip();
    saveTimer();
    updateTimerUI();
    if (state.content && state.content.oracle) {
      updateTimerBuddy();
      setWhaleBuddy($('timerWhale'), 'wink', 'timerSay', state.content.oracle.timer.reset);
    }
    showToast(state.content.slack.timer.resetDone, false);
  }

  /* 从 localStorage 或初始化读取结果恢复计时器；恢复时静默校准基准，不补弹旧的吐槽 */
  function applyTimer(saved) {
    stopTicker();
    hideQuip();
    state.timerWarn = false;
    if (!saved) {
      state.timer = freshTimer();
    } else {
      var t = saved;
      state.timer = {
        running: !!t.running,
        baseMs: t.baseMs > 0 ? t.baseMs : 0,
        startedAt: t.startedAt,
        lastMilestone: 0,
        lastHour: new Date().getHours(),
        lastPersistAt: Date.now()
      };
      if (state.timer.running && !state.timer.startedAt) state.timer.startedAt = Date.now();
    }
    var now = Date.now();
    state.timer.lastMilestone = Math.floor(elapsed(now) / TIMER_MILESTONE_MS);
    state.timer.lastHour = new Date(now).getHours();
    if (state.timer.running) startTicker();
    updateTimerUI();
  }

  function initTimer() {
    $('timerToggle').addEventListener('click', function () {
      if (state.timer.running) pauseTimer();
      else startTimer();
    });
    $('timerReset').addEventListener('click', resetTimer);
    applyTimer(readTimer());
  }

  /* ------------------------------------------------------------------------
     跨标签页同步 & 跨天检查
     ------------------------------------------------------------------------ */
  function onStorage(event) {
    if (!state.content) return;
    var area = null;
    try { area = window.localStorage; } catch (err) { area = null; }
    if (event.storageArea && area && event.storageArea !== area) return;

    if (event.key === null) {
      /* 别的页面调用了 localStorage.clear() */
      state.daily = null;
      state.extra = null;
      state.fortuneWarn = false;
      if (!state.drawing && !state.againBusy) renderFortune();
      state.wishes = [];
      renderWishUI();
      applyTimer(readTimer());
      return;
    }
    if (event.key === KEYS.fortune) {
      if (state.drawing || state.againBusy) return;
      state.daily = readDaily();
      state.extra = null;
      state.fortuneWarn = false;
      renderFortune();
    } else if (event.key === KEYS.wishes) {
      state.wishes = readWishes();
      renderWishUI();
    } else if (event.key === KEYS.timer) {
      applyTimer(readTimer());
    }
  }

  function bindGlobal() {
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', function () {
      if (!state.content) return;
      if (document.hidden) {
        if (state.timer.running || state.timer.baseMs > 0) saveTimer();
      } else {
        checkDateRollover();
        if (state.timer.running) tickTimer();
      }
    });
    window.addEventListener('pagehide', function () {
      if (state.content && (state.timer.running || state.timer.baseMs > 0)) saveTimer();
    });
    window.addEventListener('focus', checkDateRollover);
    window.setInterval(checkDateRollover, 30000);
  }

  /* ------------------------------------------------------------------------
     启动
     ------------------------------------------------------------------------ */
  function showLoadError(err) {
    if (window.console && console.error) console.error('[dafeiyu] 占卜屋开张失败：', err);
    document.body.classList.add('load-failed');
    var main = $('main');
    if (!main) return;
    main.replaceChildren();
    var box = document.createElement('section');
    box.className = 'card load-error';
    box.setAttribute('role', 'alert');
    var h2 = document.createElement('h2');
    h2.className = 'card__title';
    h2.textContent = '鱼把文案弄丢了';
    var p = document.createElement('p');
    p.className = 'card__sub';
    p.textContent = '占卜屋没拿到 content.json，暂时开不了张。本地预览请在网站文件夹里开一个本地服务器（例如 python -m http.server 8000）再打开；线上请稍后刷新重试。';
    box.appendChild(h2);
    box.appendChild(p);
    main.appendChild(box);
  }

  async function boot() {
    try {
      var res = await fetch('content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('content.json HTTP ' + res.status);
      var content = await res.json();
      if (!validateContent(content)) throw new Error('content.json 内容不完整');
      state.content = content;
      state.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mq.addEventListener) {
          mq.addEventListener('change', function (e) { state.reducedMotion = !!e.matches; });
        }
      }
      applyMeta(content);
      fillStatic(content);
      initWhales();
      initFortune();
      initWish();
      initReason();
      initTimer();
      bindGlobal();
      document.documentElement.classList.add('is-ready');
    } catch (err) {
      showLoadError(err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
