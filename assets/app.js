/* FAI LAB — interface, derivation rendering, filings and PDF export */
(function () {
  'use strict';

  var FAI = window.FAI;
  var E = FAI && FAI.engine;
  var EN = FAI && FAI.EN;
  var LANG = (function () {
    try {
      var q = new URLSearchParams(window.location.search).get('lang');
      var stored = null;
      try { stored = window.localStorage.getItem('fai-lang'); } catch (e) {}
      var lang = (q || stored || 'zh').toLowerCase();
      return lang === 'en' ? 'en' : 'zh';
    } catch (e) { return 'zh'; }
  })();
  var FACTORS = FAI ? FAI.FACTORS : [];
  var els = {};
  var state = {
    tab: 'diagnose',
    diag: {
      name: '青禾', industryId: 'consumer', years: 5,
      factors: null, meta: null, result: null, industry: null, dirty: false, lastRun: null
    },
    venture: {
      name: '青禾', industryText: '消费品牌 / 新消费',
      positioning: '面向都市家庭的日常茶饮品牌',
      years: 3, factors: null, meta: null, result: null, industry: null, dirty: false, lastRun: null
    },
    sandbox: { regimeId: null, caseId: null, years: 20, factors: null }
  };
  state.diagnose = state.diag;
  var sliderTimers = {};
  var toastTimer = null;
  var pdfBusy = false;

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function fmt(v, d) { return E.fmt(v, d == null ? 2 : d); }
  function safeFile(s) {
    return String(s == null ? '' : s).replace(/[\\/:*?"<>|\n\r]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 72) || 'report';
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function reduceMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function toneClass(tone) {
    var allowed = ['teal', 'violet', 'blue', 'pink', 'amber', 'coral', 'dim'];
    return allowed.indexOf(tone) !== -1 ? 'tone-' + tone : 'tone-dim';
  }

  function init() {
    if (!FAI || !E) {
      console.error('FAI data / engine failed to load');
      return;
    }
    applyLanguageDefaults();
    cacheDom();
    populateIndustries();
    initHero();
    initRoundLog();
    initForms();
    initPresets();
    initResultActions();
    initTabs();
    initSandbox();
    initLogTabs();
    initMobileMenu();
    initHeader();
    initReveal();
    initHeroCanvas();
    runDiagnose({ silent: true, initial: true });
    runVenture({ silent: true, initial: true });
    updateIndustryHint('diagnose');
    updateIndustryHint('venture');
    initLanguageSwitch();
    if (LANG === 'en' && EN) {
      EN.translateRoot(document.body);
    }
    restoreSession();
  }

  function isEnglish() { return LANG === 'en' && !!EN; }

  function applyLanguageDefaults() {
    document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN';
    if (LANG === 'en') {
      document.title = 'FAI LAB · Brand Fluctuation Lab | Naming as a simulatable fluctuation experiment';
      var meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', 'FAI LAB models brand naming with five factors: Ψ, C, M⁻¹, S and E(t). Diagnose an existing company or rehearse a startup name, with an English derivation, case log and A4 PDF.');
      state.diag.name = 'Qinghe';
      state.venture.name = 'Qinghe';
      state.venture.industryText = 'Consumer brands / new consumption';
      state.venture.positioning = 'Everyday tea brand for urban households';
      var dn = document.getElementById('diag-name');
      var vn = document.getElementById('venture-name');
      var vi = document.getElementById('venture-industry');
      var vp = document.getElementById('venture-position');
      if (dn) dn.value = 'Qinghe';
      if (vn) vn.value = 'Qinghe';
      if (vi) vi.value = state.venture.industryText;
      if (vp) vp.value = state.venture.positioning;
      var noscript = document.querySelector('.noscript');
      if (noscript) noscript.textContent = 'This page needs JavaScript to run the derivation tool. Please enable JavaScript and refresh.';
      var nav = document.querySelector('nav[aria-label="主导航"]');
      if (nav) nav.setAttribute('aria-label', 'Main navigation');
    }
    try { window.localStorage.setItem('fai-lang', LANG); } catch (e) {}
  }

  function displayResult(zh) {
    return isEnglish() ? EN.englishizeResult(zh) : zh;
  }

  function localize(root) {
    if (isEnglish() && EN) EN.translateRoot(root || document.body);
  }

  function initLanguageSwitch() {
    document.querySelectorAll('.lang-btn').forEach(function (button) {
      var active = button.getAttribute('data-lang') === LANG;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.addEventListener('click', function () {
        switchLanguage(button.getAttribute('data-lang'));
      });
    });
  }

  function switchLanguage(lang) {
    if (!lang || lang === LANG) return;
    saveSession(lang);
    try { window.localStorage.setItem('fai-lang', lang); } catch (e) {}
    var url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    window.location.href = url.toString();
  }

  function saveSession(targetLang) {
    try {
      var payload = {
        target: targetLang,
        tab: state.tab,
        scrollY: window.scrollY,
        diag: {
          name: els.diagName.value, industryId: els.diagIndustry.value, years: state.diag.years,
          factors: state.diag.factors, manual: !!(state.diag.result && state.diag.result.manual)
        },
        venture: {
          name: els.ventureName.value, industryText: els.ventureIndustry.value,
          positioning: els.venturePosition.value, years: state.venture.years,
          factors: state.venture.factors, manual: !!(state.venture.result && state.venture.result.manual)
        },
        sandbox: state.sandbox ? {
          regimeId: state.sandbox.regimeId, caseId: state.sandbox.caseId,
          years: state.sandbox.years, factors: state.sandbox.factors
        } : null
      };
      window.sessionStorage.setItem('fai-lab-session', JSON.stringify(payload));
    } catch (e) {}
  }

  function restoreSession() {
    var raw = null;
    try { raw = window.sessionStorage.getItem('fai-lab-session'); } catch (e) {}
    if (!raw) return;
    try {
      var snap = JSON.parse(raw);
      window.sessionStorage.removeItem('fai-lab-session');
      if (!snap || !snap.diag || !snap.venture) return;
      normalizeSnapshotLanguage(snap);
      els.diagName.value = snap.diag.name || '';
      els.diagIndustry.value = snap.diag.industryId || 'auto';
      els.ventureName.value = snap.venture.name || '';
      els.ventureIndustry.value = snap.venture.industryText || '';
      els.venturePosition.value = snap.venture.positioning || '';
      state.diag.years = snap.diag.years;
      state.venture.years = snap.venture.years;
      runDiagnose({ silent: true });
      runVenture({ silent: true });
      if (snap.diag.manual && snap.diag.factors) {
        state.diag.factors = snap.diag.factors;
        rebuildResultFromCalibration('diagnose');
      }
      if (snap.venture.manual && snap.venture.factors) {
        state.venture.factors = snap.venture.factors;
        rebuildResultFromCalibration('venture');
      }
      if (snap.sandbox) {
        state.sandbox.regimeId = snap.sandbox.regimeId || FAI.DEFAULT_SANDBOX_REGIME;
        state.sandbox.caseId = snap.sandbox.caseId || 'demo-a';
        state.sandbox.years = snap.sandbox.years || 20;
        state.sandbox.factors = snap.sandbox.factors || null;
        syncSandboxControls();
        renderSandbox();
      }
      if (snap.tab) setTab(snap.tab);
      window.scrollTo(0, snap.scrollY || 0);
    } catch (e) {}
  }

  function cacheDom() {
    els.diagForm = $('diag-form');
    els.diagName = $('diag-name');
    els.diagIndustry = $('diag-industry');
    els.diagIndustryHint = $('diag-industry-hint');
    els.diagCalibration = $('diag-calibration');
    els.diagCalFieldset = $('diag-cal-fieldset');
    els.diagCalSliders = $('diag-cal-sliders');
    els.diagCalState = $('diag-cal-state');
    els.diagResult = $('diag-result');
    els.diagHint = $('diag-hint');
    els.diagRun = $('diag-run');

    els.ventureForm = $('venture-form');
    els.ventureName = $('venture-name');
    els.ventureIndustry = $('venture-industry');
    els.ventureIndustryHint = $('venture-industry-hint');
    els.venturePosition = $('venture-position');
    els.ventureCalibration = $('venture-calibration');
    els.ventureCalFieldset = $('venture-cal-fieldset');
    els.ventureCalSliders = $('venture-cal-sliders');
    els.ventureCalState = $('venture-cal-state');
    els.ventureResult = $('venture-result');
    els.ventureHint = $('venture-hint');
    els.ventureRun = $('venture-run');
    els.sandboxGrid = $('sandbox-grid');

    els.industryOptions = $('industry-options');
    els.heroCanvas = $('hero-canvas');
    els.hero = $('hero');
    els.logTitle = $('log-title');
    els.logLead = $('log-lead');
    els.currentLog = $('current-log');
    els.logTabCurrent = $('log-tab-current');
    els.logTabSource = $('log-tab-source');
    els.logPanelCurrent = $('log-panel-current');
    els.logPanelSource = $('log-panel-source');
    els.pdfReport = $('pdf-report');
    els.overlay = $('pdf-overlay');
    els.overlayTitle = $('overlay-title');
    els.overlayText = $('overlay-text');
    els.toast = $('toast');
    els.menuToggle = $('menu-toggle');
    els.mobileMenu = $('mobile-menu');
  }

  function populateIndustries() {
    FAI.INDUSTRIES.forEach(function (ind) {
      var option = document.createElement('option');
      option.value = ind.id;
      option.textContent = isEnglish() ? EN.industryLabel(ind.id) : ind.label;
      els.diagIndustry.appendChild(option);
      var dataOption = document.createElement('option');
      dataOption.value = isEnglish() ? EN.industryLabel(ind.id) : ind.label;
      els.industryOptions.appendChild(dataOption);
    });
    els.diagIndustry.value = state.diag.industryId;
  }

  /* ---------- hero ---------- */

  function initHero() {
    var est = E.estimate({ mode: 'diagnose', rawName: isEnglish() ? 'Qinghe' : '青禾', industryId: 'consumer', years: 5 });
    var res = displayResult(E.buildResult(est));
    var score = res.score;

    var heroScore = $('hero-score');
    if (heroScore) {
      if (reduceMotion()) heroScore.textContent = fmt(score.dynamic);
      else animateNumber(heroScore, 0, score.dynamic, 900, 2);
    }
    var path = $('hero-path');
    if (path) {
      path.textContent = res.path.label;
      path.className = 'chip ' + toneClass(res.path.tone);
    }
    var ring = $('hero-ring-value');
    if (ring) {
      var circumference = 2 * Math.PI * 50;
      ring.style.strokeDasharray = circumference + ' ' + circumference;
      ring.style.strokeDashoffset = String(circumference * (1 - clamp(score.dynamic, 0, 1)));
    }
    var alphaEl = $('hero-alpha'); if (alphaEl) alphaEl.textContent = fmt(score.alpha);
    var yearsEl = $('hero-years'); if (yearsEl) yearsEl.textContent = '5';
    var staticEl = $('hero-static'); if (staticEl) staticEl.textContent = fmt(score.static);

    var factorHost = $('hero-factors');
    if (factorHost) {
      var names = isEnglish()
        ? { psi: 'potential', c: 'resonance', m: 'friction', s: 'break', e: 'narrative' }
        : { psi: '势能', c: '共振', m: '摩擦', s: '破缺', e: '叙事' };
      var rows = FACTORS.map(function (f) {
        var val = res.factors[f.key];
        return '<div class="signal-factor sf-' + f.key + '">' +
          '<span class="sf-symbol">' + esc(f.symbol) + '</span>' +
          '<span class="sf-name">' + esc(names[f.key]) + '</span>' +
          '<span class="sf-bar"><i data-width="' + (val * 100).toFixed(1) + '%"></i></span>' +
          '<span class="sf-val">' + fmt(val) + '</span>' +
          '</div>';
      });
      factorHost.innerHTML = rows.join('');
      var bars = factorHost.querySelectorAll('.sf-bar i');
      if (reduceMotion()) {
        bars.forEach(function (bar) { bar.style.width = bar.getAttribute('data-width'); });
      } else {
        window.requestAnimationFrame(function () {
          bars.forEach(function (bar, i) {
            window.setTimeout(function () { bar.style.width = bar.getAttribute('data-width'); }, 120 + i * 70);
          });
        });
      }
    }
    renderHeroSpark(score, 5);
    localize($('hero-factors'));
  }

  function renderHeroSpark(score, years) {
    var host = $('hero-spark');
    if (!host) return;
    var width = 340, height = 96, left = 18, right = 326, top = 14, bottom = 82;
    var maxT = 30;
    var maxVal = 1 + score.alpha * (1 - Math.exp(-score.beta * maxT));
    var points = [];
    for (var i = 0; i <= 60; i += 1) {
      var t = maxT * i / 60;
      var val = 1 + score.alpha * (1 - Math.exp(-score.beta * t));
      var x = left + (right - left) * (t / maxT);
      var y = bottom - (bottom - top) * ((val - 1) / (maxVal - 1));
      points.push([x, y]);
    }
    var line = points.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = line + ' L' + right + ' ' + bottom + ' L' + left + ' ' + bottom + ' Z';
    var ty = years > maxT ? maxT : years;
    var tval = 1 + score.alpha * (1 - Math.exp(-score.beta * ty));
    var tx = left + (right - left) * (ty / maxT);
    var tY = bottom - (bottom - top) * ((tval - 1) / (maxVal - 1));

    var markup = '<defs>' +
      '<linearGradient id="sparkLine" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#a594ff"/>' +
      '</linearGradient>' +
      '<linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#6ff2d5" stop-opacity=".22"/><stop offset="1" stop-color="#6ff2d5" stop-opacity="0"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<line class="spark-grid" x1="' + left + '" y1="' + top + '" x2="' + right + '" y2="' + top + '"/>' +
      '<line class="spark-grid" x1="' + left + '" y1="' + ((top + bottom) / 2) + '" x2="' + right + '" y2="' + ((top + bottom) / 2) + '"/>' +
      '<line class="spark-grid" x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '"/>' +
      '<path class="spark-area" d="' + area + '"/>' +
      '<path class="spark-line" d="' + line + '"/>' +
      '<line class="spark-dash" x1="' + tx.toFixed(1) + '" y1="' + top + '" x2="' + tx.toFixed(1) + '" y2="' + bottom + '"/>' +
      '<circle class="spark-halo" cx="' + tx.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="7"/>' +
      '<circle class="spark-dot" cx="' + tx.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="2.6"/>' +
      '<text class="spark-label" x="' + left + '" y="' + (bottom - 5) + '">1.00×</text>' +
      '<text class="spark-label" x="' + right + '" y="' + (top + 9) + '" text-anchor="end">' + maxVal.toFixed(2) + '×</text>' +
      '<text class="spark-label" x="' + tx.toFixed(1) + '" y="' + (top + 9) + '" text-anchor="middle">t=' + Math.round(ty) + '</text>';
    host.innerHTML = markup;
    var label = $('hero-chart-label');
    if (label) label.textContent = isEnglish() ? 't 0 → 30 · time integral' : 't 0 → 30 · 时间积分';
  }

  function animateNumber(el, from, to, duration, digits) {
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * eased, digits);
      if (p < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  /* ---------- static derived sections ---------- */

  function initRoundLog() {
    var host = $('round-log');
    if (!host) return;
    var rounds = isEnglish() ? EN.rounds : FAI.ROUNDS;
    host.innerHTML = rounds.map(function (round) {
      var open = round.n === 7 ? ' open' : '';
      return '<details class="round-item"' + open + '>' +
        '<summary>' +
          '<span class="round-num">R' + String(round.n).padStart(2, '0') + '</span>' +
          '<span class="round-title">' + esc(round.title) + '</span>' +
          '<span class="round-tag">' + esc(round.tag) + '</span>' +
        '</summary>' +
        '<div class="round-content">' +
          '<p>' + esc(round.summary) + '</p>' +
          '<p class="round-insight">' + esc(round.insight) + '</p>' +
          '<span class="round-source">' + esc(round.source) + '</span>' +
        '</div>' +
      '</details>';
    }).join('');
  }

  function buildCaseTrace(result) {
    var f = result.factors;
    var rat = result.meta.rationales || {};
    var steps = result.process || [];
    var trace = [];

    trace.push({
      title: '锁定起点', source: '贯穿全文',
      paragraphs: steps[0] ? steps[0].paragraphs : ['「' + result.rawName + '」是一个已经公开传播的符号。']
    });
    trace.push({
      title: '评估场势能 Ψ', source: '第2轮',
      paragraphs: steps[1] ? steps[1].paragraphs : ['Ψ = ' + fmt(f.psi) + '。']
    });
    trace.push({
      title: '符号母体 C', source: '第2轮',
      paragraphs: [
        'C = ' + fmt(f.c) + '。' + (rat.c || ''),
        'C 是名字与集体认知母体的耦合强度。名字不必生造一个全新的概念；更高的 C 往往来自“已经存在的词”。'
      ]
    });
    trace.push({
      title: '传播摩擦 M⁻¹', source: '第2轮',
      paragraphs: [
        'M⁻¹ = ' + fmt(f.m) + '。' + (rat.m || ''),
        '低摩擦是基础门槛，不是加分项。发音、拼写、输入与搜索，任何一次歧义都会让传播衰减。'
      ]
    });
    trace.push({
      title: '破缺 × 桥接 S', source: '第2轮 / 第4轮',
      paragraphs: [
        'S×B^γ = ' + fmt(f.s) + '。' + (rat.s || ''),
        'S 与 C 天然矛盾：太贴行业命名范式会缺乏破缺，太跳又会失去耦合。最优解在两者的交叉点。'
      ]
    });
    trace.push({
      title: '叙事 E(t)', source: '第2轮 / 第6轮',
      paragraphs: [
        'E(t) = ' + fmt(f.e) + '，按 ' + result.years + ' 年计。' + (rat.e || ''),
        'E 不是常数，而是随时间被行为喂养或消耗的变量；这也是 FAI 必须加入时间积分的原因。'
      ]
    });
    trace.push({
      title: '瞬时结构 FAI', source: '第3轮',
      paragraphs: steps[3] ? steps[3].paragraphs : ['FAI = ' + fmt(result.score.static) + '。']
    });
    trace.push({
      title: '时间积分 FAI(t)', source: '第5轮 / 第6轮',
      paragraphs: steps[4] ? steps[4].paragraphs : ['FAI(t) = ' + fmt(result.score.dynamic) + '。']
    });
    trace.push({
      title: '路径判定', source: '第5轮',
      paragraphs: steps[5] ? steps[5].paragraphs : [result.path.label + '：' + result.path.summary]
    });

    trace.push({
      title: '反向六步', source: '第7轮',
      paragraphs: [
        '如果今天要为它重新起名，反推会从 Ψ 开始：先看「' + result.industry.label + '」的 Ψ = ' +
          fmt(f.psi) + '，再决定要不要在旧赛道里继续优化。',
        '然后依次是：构建 C-landscape（当前 C = ' + fmt(f.c) + '）→ 枚举 S×B_edge（当前 S = ' +
          fmt(f.s) + '）→ 过滤 M⁻¹（当前 M⁻¹ = ' + fmt(f.m) + '）→ 排序 → 验证 E(0)（当前 E = ' +
          fmt(f.e) + '）。',
        '原文的诚实用法是：模型负责把候选从 100 个缩到 3–5 个，直觉负责终选。'
      ]
    });

    var firstReframe = result.industry.reframes && result.industry.reframes[0];
    trace.push({
      title: '品类重构 R', source: '模型口径',
      paragraphs: [
        'Ψ_eff = Ψ_industry × R。名字只能锁定新的吸引子，不能单独创造新的势能。',
        firstReframe
          ? ('当前行业的一条候选路径是「' + firstReframe.title + '」：' + firstReframe.desc + ' R 估算 ' +
              firstReframe.r[0].toFixed(1) + '–' + firstReframe.r[1].toFixed(1) + '。')
          : '当前行业没有可用的重构路径。',
        '如果 Ψ 低，正确的动作不是继续换名字，而是先换框架；如果 Ψ 高，别让内部的参数优化消耗掉窗口期。'
      ]
    });

    trace.push({
      title: '模型边界', source: '第3轮 / 贯穿全文',
      paragraphs: [
        'FAI 是快回路工具，只能给出方向性判断；它无法精准预测新品牌成败。',
        '残差就是真正的 L7。模型没有捕捉到的部分——时代、组织、执行与偶发事件——才是最终结果里最大的变量。'
      ]
    });
    return trace;
  }

  function renderCurrentLog() {
    var result = state.diag.result;
    if (!result) return;
    var trace = isEnglish() ? EN.buildCaseTrace(result) : buildCaseTrace(result);
    if (els.logTitle) els.logTitle.textContent = result.rawName + (isEnglish() ? ' case log.' : '推演日志。');
    if (els.logTabCurrent) els.logTabCurrent.innerHTML = esc(result.rawName) + (isEnglish() ? ' log' : '日志') + '<span>' + trace.length + '</span>';
    if (els.logLead) {
      els.logLead.textContent = isEnglish()
        ? 'Current object: ' + result.rawName + ' · ' + result.industry.label + '. The log unfolds the five factors, time integration and path judgment.'
        : '当前对象：' + result.rawName + ' · ' + result.industry.label + '。以推演日志展开五因子、时间积分与路径判定。';
    }
    if (!els.currentLog) return;
    var meta = '<div class="current-log-meta">' +
      '<div class="clm-main"><div><span class="mono-tag">CURRENT OBJECT</span>' +
        '<div class="clm-object"><b>' + esc(result.rawName) + '</b><em>' + esc(result.industry.label) + '</em></div>' +
      '</div></div>' +
      '<div class="clm-stats">' +
        '<div><span>FAI(t)</span><b>' + fmt(result.score.dynamic) + '</b></div>' +
        '<div><span>' + (isEnglish() ? 'Static FAI' : '静态 FAI') + '</span><b>' + fmt(result.score.static) + '</b></div>' +
        '<span class="chip ' + toneClass(result.path.tone) + '">' + esc(result.path.label) + '</span>' +
      '</div>' +
    '</div>';
    var steps = trace.map(function (step, index) {
      return '<details class="round-item"' + (index === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="round-num">' + String(index + 1).padStart(2, '0') + '</span>' +
          '<span class="round-title">' + esc(step.title) + '</span>' +
          '<span class="round-tag">' + esc(step.source) + '</span>' +
        '</summary>' +
        '<div class="round-content">' +
          step.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '</div>' +
      '</details>';
    }).join('');
    els.currentLog.innerHTML = meta + steps;
  }

  function setLogTab(tab) {
    var isSource = tab === 'source';
    [els.logTabCurrent, els.logTabSource].forEach(function (button) {
      if (!button) return;
      var active = (button === els.logTabSource) === isSource;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.setAttribute('tabindex', active ? '0' : '-1');
    });
    if (els.logPanelCurrent) els.logPanelCurrent.hidden = isSource;
    if (els.logPanelSource) els.logPanelSource.hidden = !isSource;
  }

  function initLogTabs() {
    var tabs = [els.logTabCurrent, els.logTabSource].filter(Boolean);
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { setLogTab(tab === els.logTabSource ? 'source' : 'current'); });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          next.focus();
          setLogTab(next === els.logTabSource ? 'source' : 'current');
        }
      });
    });
    setLogTab('current');
  }

  /* ---------- form handling ---------- */

  function initForms() {
    els.diagForm.addEventListener('submit', function (event) {
      event.preventDefault();
      runDiagnose({ user: true });
    });
    els.diagName.addEventListener('input', function () {
      state.diag.name = els.diagName.value;
      clearInvalid(els.diagName);
      evaluateDirty('diagnose');
      updateIndustryHint('diagnose');
    });
    els.diagIndustry.addEventListener('change', function () {
      state.diag.industryId = els.diagIndustry.value;
      evaluateDirty('diagnose');
      updateIndustryHint('diagnose');
    });

    els.ventureForm.addEventListener('submit', function (event) {
      event.preventDefault();
      runVenture({ user: true });
    });
    els.ventureName.addEventListener('input', function () {
      state.venture.name = els.ventureName.value;
      clearInvalid(els.ventureName);
      evaluateDirty('venture');
    });
    els.ventureIndustry.addEventListener('input', function () {
      state.venture.industryText = els.ventureIndustry.value;
      clearInvalid(els.ventureIndustry);
      evaluateDirty('venture');
      updateIndustryHint('venture');
    });
    els.venturePosition.addEventListener('input', function () {
      state.venture.positioning = els.venturePosition.value;
      evaluateDirty('venture');
    });

    if (els.diagCalSliders) {
      els.diagCalSliders.addEventListener('input', function (event) { onSliderInput('diagnose', event); });
    }
    if (els.ventureCalSliders) {
      els.ventureCalSliders.addEventListener('input', function (event) { onSliderInput('venture', event); });
    }
  }

  function initPresets() {}

  /* ---------- historical / transmission-regime sandbox ---------- */

  function sandboxCase() {
    return (FAI.SANDBOX_CASES || []).filter(function (c) { return c.id === state.sandbox.caseId; })[0] || (FAI.SANDBOX_CASES || [])[0];
  }

  function regimeById(id) {
    return (FAI.REGIMES || []).filter(function (r) { return r.id === id; })[0] || (FAI.REGIMES || [])[0];
  }

  function regimeLabel(regime) {
    return isEnglish() ? (regime.labelEn || regime.label) : regime.label;
  }

  function initSandbox() {
    var host = els.sandboxGrid;
    if (!host || !FAI.REGIMES || !FAI.SANDBOX_CASES || !E.computeRegimeScore) return;
    var c = FAI.SANDBOX_CASES[0];
    if (!state.sandbox || !state.sandbox.caseId) {
      state.sandbox = {
        regimeId: FAI.DEFAULT_SANDBOX_REGIME || FAI.REGIMES[0].id,
        caseId: c.id, years: c.years, factors: Object.assign({}, c.factors)
      };
    }
    state.sandbox.regimeId = state.sandbox.regimeId || FAI.DEFAULT_SANDBOX_REGIME || FAI.REGIMES[0].id;
    state.sandbox.caseId = state.sandbox.caseId || c.id;
    state.sandbox.years = state.sandbox.years || c.years;
    state.sandbox.factors = state.sandbox.factors || Object.assign({}, c.factors);

    var en = isEnglish();
    var t = {
      kicker: '03 / SANDBOX',
      chip: en ? 'Transmission regime' : '传播体制',
      title: en ? 'Same name, a different transmission regime.' : '同一个名字，换一种传播体制。',
      desc: en
        ? 'The default is social / recommendation transmission. Hold the name structure constant and switch regimes to test sensitivity; the main model keeps its current scope.'
        : '默认口径为社交 / 推荐传播。保持名字结构不变，切换传播体制做敏感性对照；主模型口径不变。',
      regime: en ? 'Transmission regime' : '传播体制',
      regimeHint: en ? 'τ = channel efficiency multiplier · ρ = effective rounds per year' : 'τ = 渠道效率乘数 · ρ = 每年有效传播轮次',
      case: en ? 'Stress-test case' : '压力测试案例',
      priors: en ? 'Editable demo priors · the numbers are one perspective' : '可编辑的演示先验 · 数值只提供一种视角',
      factors: en ? 'Factors (name structure held constant)' : '因子（保持名字结构不变）',
      time: en ? 'Time horizon' : '时间跨度',
      foot: en
        ? 'The numbers are one perspective. τ and ρ are directional priors, not a historical fit; this sandbox does not change the main model’s current scores.'
        : '数值只提供一种视角。τ、ρ 是方向性先验，不是历史拟合；沙箱不会改变主模型当前分数。',
      reset: en ? 'Reset current case' : '重置当前案例'
    };

    var regimeOptions = FAI.REGIMES.map(function (r) {
      var selected = r.id === state.sandbox.regimeId;
      return '<option value="' + esc(r.id) + '"' + (selected ? ' selected' : '') + '>' +
        esc(regimeLabel(r)) + (r.current ? ' · ' + (en ? 'current' : '当前') : '') + ' · ' + esc(en ? r.eraEn : r.era) +
        '</option>';
    }).join('');

    var factorSliders = FACTORS.map(function (f) {
      var key = f.key;
      var value = state.sandbox.factors[key];
      var min = key === 'm' ? 0.05 : 0;
      var label = en ? (EN.factors[key] || {}).label || f.label : f.label;
      return '<label class="slider-row" for="sandbox-slider-' + key + '">' +
        '<span class="slider-meta"><span class="sym">' + esc(f.symbol) + '</span><span>' + esc(label) + '</span><span class="level-tag">' + esc(f.level) + '</span></span>' +
        '<output class="slider-value" for="sandbox-slider-' + key + '">' + fmt(value) + '</output>' +
        '<input id="sandbox-slider-' + key + '" data-sandbox-factor="' + key + '" type="range" min="' + min + '" max="1" step="0.01" value="' + value + '" aria-label="' + esc(label) + '">' +
        '</label>';
    }).join('');

    var caseButtons = FAI.SANDBOX_CASES.map(function (x) {
      return '<button class="preset-chip' + (x.id === state.sandbox.caseId ? ' is-active' : '') + '" type="button" data-sandbox-case="' + esc(x.id) + '"><b>' +
        esc(en ? x.shortNameEn : x.shortName) + '</b><small>' + esc(en ? x.eraEn : x.era) + '</small></button>';
    }).join('');

    host.innerHTML = '<div class="input-card glass sandbox-input-card">' +
      '<div class="input-card-head"><span class="mono-tag">' + t.kicker + '</span><span class="chip tone-amber">' + t.chip + '</span></div>' +
      '<h3 class="input-title">' + t.title + '</h3>' +
      '<p class="input-desc">' + t.desc + '</p>' +
      '<div class="sandbox-block">' +
        '<label class="field sandbox-regime-field" for="sandbox-regime">' +
          '<span class="field-label"><span>' + t.regime + '</span><em>τ / ρ</em></span>' +
          '<select id="sandbox-regime" name="sandbox-regime">' + regimeOptions + '</select>' +
        '</label>' +
        '<p class="sandbox-regime-hint">' + t.regimeHint + '</p>' +
        '<p class="sandbox-regime-note" id="sandbox-regime-note"></p>' +
      '</div>' +
      '<div class="preset-row sandbox-case-row">' +
        '<span class="preset-label">' + t.case + '</span>' + caseButtons +
      '</div>' +
      '<p class="sandbox-priors-note">' + t.priors + '</p>' +
      '<div class="sandbox-block">' +
        '<div class="sandbox-block-head"><span>' + t.factors + '</span></div>' +
        '<div class="sandbox-sliders">' + factorSliders + '</div>' +
      '</div>' +
      '<div class="sandbox-block">' +
        '<div class="sandbox-block-head"><span>' + t.time + '</span></div>' +
        '<div class="sandbox-sliders">' +
          '<label class="slider-row years-row" for="sandbox-slider-years">' +
            '<span class="slider-meta"><span class="sym">t</span><span>' + (en ? 'Years' : '年数') + '</span></span>' +
            '<output class="slider-value" for="sandbox-slider-years">' + state.sandbox.years + (en ? ' yr' : ' 年') + '</output>' +
            '<input id="sandbox-slider-years" data-sandbox-years="true" type="range" min="1" max="40" step="1" value="' + state.sandbox.years + '" aria-label="' + (en ? 'Years' : '年数') + '">' +
          '</label>' +
        '</div>' +
      '</div>' +
      '<button class="btn btn-ghost btn-small sandbox-reset" type="button" data-sandbox-reset="true">' + t.reset + '</button>' +
      '<p class="form-foot">' + t.foot + '</p>' +
    '</div>' +
    '<div class="result-card glass sandbox-result" id="sandbox-result"></div>';

    var regimeSelect = $('sandbox-regime');
    if (regimeSelect) {
      regimeSelect.addEventListener('change', function () {
        state.sandbox.regimeId = regimeSelect.value;
        syncSandboxControls();
        renderSandbox();
      });
    }
    els.sandboxGrid.querySelectorAll('[data-sandbox-factor]').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = input.getAttribute('data-sandbox-factor');
        state.sandbox.factors[key] = parseFloat(input.value);
        var output = input.closest('.slider-row').querySelector('.slider-value');
        if (output) output.textContent = fmt(state.sandbox.factors[key]);
        renderSandbox();
      });
    });
    var yearsInput = els.sandboxGrid.querySelector('[data-sandbox-years]');
    if (yearsInput) {
      yearsInput.addEventListener('input', function () {
        state.sandbox.years = parseInt(yearsInput.value, 10) || 1;
        var output = yearsInput.closest('.slider-row').querySelector('.slider-value');
        if (output) output.textContent = state.sandbox.years + (en ? ' yr' : ' 年');
        renderSandbox();
      });
    }
    els.sandboxGrid.querySelectorAll('[data-sandbox-case]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectSandboxCase(button.getAttribute('data-sandbox-case'));
      });
    });
    var reset = els.sandboxGrid.querySelector('[data-sandbox-reset]');
    if (reset) {
      reset.addEventListener('click', function () {
        resetSandboxToCase();
      });
    }
    els.sandboxResult = $('sandbox-result');
    syncSandboxControls();
    renderSandbox();
  }

  function selectSandboxCase(id) {
    var c = (FAI.SANDBOX_CASES || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    state.sandbox.caseId = c.id;
    state.sandbox.factors = Object.assign({}, c.factors);
    state.sandbox.years = c.years;
    syncSandboxControls();
    renderSandbox();
  }

  function resetSandboxToCase() {
    var c = (FAI.SANDBOX_CASES || []).filter(function (x) { return x.id === (state.sandbox.caseId || 'demo-a'); })[0] || (FAI.SANDBOX_CASES || [])[0];
    if (!c) return;
    state.sandbox.caseId = c.id;
    state.sandbox.factors = Object.assign({}, c.factors);
    state.sandbox.years = c.years;
    state.sandbox.regimeId = FAI.DEFAULT_SANDBOX_REGIME || FAI.REGIMES[0].id;
    syncSandboxControls();
    renderSandbox();
  }

  function syncSandboxControls() {
    if (!els.sandboxGrid || !state.sandbox) return;
    var en = isEnglish();
    var regimeSelect = $('sandbox-regime');
    if (regimeSelect) regimeSelect.value = state.sandbox.regimeId;
    els.sandboxGrid.querySelectorAll('[data-sandbox-case]').forEach(function (button) {
      var active = button.getAttribute('data-sandbox-case') === state.sandbox.caseId;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    els.sandboxGrid.querySelectorAll('[data-sandbox-factor]').forEach(function (input) {
      var key = input.getAttribute('data-sandbox-factor');
      input.value = state.sandbox.factors[key];
      var output = input.closest('.slider-row').querySelector('.slider-value');
      if (output) output.textContent = fmt(state.sandbox.factors[key]);
    });
    var yearsInput = els.sandboxGrid.querySelector('[data-sandbox-years]');
    if (yearsInput) {
      yearsInput.value = state.sandbox.years;
      var yearsOutput = yearsInput.closest('.slider-row').querySelector('.slider-value');
      if (yearsOutput) yearsOutput.textContent = state.sandbox.years + (en ? ' yr' : ' 年');
    }
    var c = sandboxCase();
    var note = $('sandbox-regime-note');
    if (note && c) note.textContent = (en ? c.noteEn : c.note);
  }

  function renderSandbox() {
    if (!els.sandboxResult || !state.sandbox || !state.sandbox.factors) return;
    var en = isEnglish();
    var st = state.sandbox;
    var c = sandboxCase();
    var selected = regimeById(st.regimeId);
    var current = (FAI.REGIMES || []).filter(function (r) { return r.current; })[0] || selected;
    var score = E.computeRegimeScore(st.factors, st.years, selected);
    var currentScore = E.computeRegimeScore(st.factors, st.years, current);

    var tableRows = FAI.REGIMES.map(function (r) {
      var s = E.computeRegimeScore(st.factors, st.years, r);
      var delta = s.dynamic - currentScore.dynamic;
      var label = regimeLabel(r);
      return '<tr class="' + (r.id === selected.id ? 'is-selected' : '') + (r.current ? ' is-current' : '') + '">' +
        '<td><span class="regime-cell"><b>' + esc(label) + '</b>' + (r.current ? '<em>' + (en ? 'current' : '当前') + '</em>' : '') + '</span></td>' +
        '<td>' + fmt(s.mEff) + '</td>' +
        '<td>' + fmt(s.tEff, 1) + (en ? ' yr' : ' 年') + '</td>' +
        '<td>' + fmt(s.static) + '</td>' +
        '<td>' + fmt(s.dynamic) + '</td>' +
        '<td class="' + (delta > 0.0005 ? 'delta-up' : delta < -0.0005 ? 'delta-down' : 'delta-zero') + '">' +
          (Math.abs(delta) < 0.0005 ? '—' : (delta > 0 ? '+' : '') + fmt(delta)) + '</td>' +
        '</tr>';
    }).join('');

    var factorNote = en
      ? 'M_eff = M × τ; t_eff = t × ρ. Ψ, C, S and E are held at the case values; α uses the same proxy and β stays 0.35.'
      : 'M_eff = M × τ；t_eff = t × ρ。Ψ、C、S、E 保持该案例取值；α 仍用同一代理函数，β 固定为 0.35。';
    var scopeNote = en
      ? 'The main model today is scoped to social / recommendation transmission (τ=1.00, ρ=1.00). Cross-era FAI values are not directly comparable; compare ranks or sensitivity, not absolute levels.'
      : '主模型当前口径为社交 / 推荐传播（τ=1.00, ρ=1.00）。跨时代 FAI 不可直接比大小；请比较同体制内的相对位置或敏感性，而不是绝对数值。';
    var namelayer = en ? 'NAME LAYER ONLY' : '仅名字层';
    var priorsLabel = en ? 'DEMO PRIORS' : '演示先验';
    var currentLabel = en ? 'current' : '当前';

    els.sandboxResult.innerHTML =
      '<div class="res-head">' +
        '<div class="res-head-main">' +
          '<div class="res-kicker"><span>FAI SANDBOX</span><i>/</i><span>' + (en ? 'REGIME LAYER' : '传播体制层') + '</span></div>' +
          '<div class="res-title-row"><h3 class="res-title">' + esc(en ? c.nameEn : c.name) + '</h3>' +
            '<span class="chip ' + toneClass(selected.tone) + '">' + esc(regimeLabel(selected)) + '</span></div>' +
          '<div class="res-sub">' +
            '<span><i>' + (en ? 'case' : '案例') + '</i>' + esc(en ? c.subtitleEn : c.subtitle) + '</span>' +
            '<span><i>τ</i>' + fmt(selected.tau) + '</span>' +
            '<span><i>ρ</i>' + fmt(selected.rho) + '</span>' +
            '<span><i>t</i>' + st.years + (en ? ' yr' : ' 年') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="res-side"><span class="confidence-badge">' + namelayer + '</span><span class="res-stamp">REGIME LAYER / v3.1</span></div>' +
      '</div>' +
      '<div class="sandbox-callout">' +
        '<span class="mono-tag">' + (en ? 'CURRENT MAIN MODEL' : '当前主模型') + '</span>' +
        '<p>' + scopeNote + '</p>' +
      '</div>' +
      '<div class="sandbox-metrics">' +
        '<div class="sandbox-metric"><span>M_eff</span><b>' + fmt(score.mEff) + '</b><small>M × τ</small></div>' +
        '<div class="sandbox-metric"><span>t_eff</span><b>' + fmt(score.tEff, 1) + (en ? ' yr' : ' 年') + '</b><small>t × ρ</small></div>' +
        '<div class="sandbox-metric"><span>' + (en ? 'Static FAI' : '静态 FAI') + '</span><b>' + fmt(score.static) + '</b><small>' + (en ? 'name layer' : '名字层') + '</small></div>' +
        '<div class="sandbox-metric is-primary"><span>FAI(t)</span><b>' + fmt(score.dynamic) + '</b><small>' + (en ? 'regime-adjusted' : '体制修正后') + '</small></div>' +
      '</div>' +
      '<div class="block-head sandbox-block-head"><div><span class="mono-tag">REGIME COMPARISON</span><h4 class="block-title">' + (en ? 'Same name, all regimes' : '同一名字，四种传播体制') + '</h4></div><span class="block-sub">' + (en ? 'same factors and horizon' : '同一组因子与时间') + '</span></div>' +
      '<div class="sandbox-table-wrap">' +
        '<table class="sandbox-table">' +
          '<thead><tr><th>' + (en ? 'Regime' : '传播体制') + '</th><th>M_eff</th><th>t_eff</th><th>' + (en ? 'Static' : '静态') + '</th><th>FAI(t)</th><th>' + (en ? 'Δ vs current' : '较当前') + '</th></tr></thead>' +
          '<tbody>' + tableRows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<p class="sandbox-count-note">' + factorNote + '</p>' +
      '<div class="sandbox-notes">' +
        '<div class="sandbox-note"><span class="mono-tag">' + (en ? 'SELECTED REGIME' : '当前体制') + '</span><p>' + esc(en ? selected.noteEn : selected.note) + '</p></div>' +
        '<div class="sandbox-note is-warn"><span class="mono-tag">' + priorsLabel + '</span><p>' + esc(en ? c.noteEn : c.note) + '</p></div>' +
        '<div class="sandbox-note"><span class="mono-tag">' + (en ? 'READING' : '读法') + '</span><p>' + esc(en
          ? 'The numbers are one perspective, not a historical verdict. This is a name-layer sensitivity test, not a verdict on ' + c.nameEn + '. If it scores low, the likely reason is that product, organization and distribution carried the firm, not the name. Use the sliders to test that claim; do not tune the priors to make it win.'
          : '数值只提供一种视角，不是历史定论。这是名字层的敏感性测试，不是对「' + c.name + '」的判决。如果得分低，更可能说明产品、组织与渠道承担了这家公司，而不是名字。用滑杆去检验这个判断，不要把先验调成“赢”为止。') + '</p></div>' +
      '</div>';

    var note = $('sandbox-regime-note');
    if (note) note.textContent = en ? selected.noteEn : selected.note;
  }

  function clearInvalid(el) {
    if (el) el.removeAttribute('aria-invalid');
  }

  function setInvalid(el, message) {
    if (el) {
      el.setAttribute('aria-invalid', 'true');
      el.focus();
    }
    if (message) showToast(message);
  }

  function runDiagnose(opts) {
    opts = opts || {};
    var name = els.diagName.value.trim();
    if (!name) { setInvalid(els.diagName, isEnglish() ? 'Enter a company name' : '请输入公司名称'); return; }
    var industryId = els.diagIndustry.value;
    var est = E.estimate({
      mode: 'diagnose', rawName: name, industryId: industryId, years: state.diag.years
    });
    state.diag.name = name;
    state.diag.industryId = industryId;
    state.diag.years = est.years;
    state.diag.industry = est.industry;
    state.diag.factors = est.factors;
    state.diag.meta = est.meta;
    var diagZh = E.buildResult(est);
    state.diag.result = displayResult(diagZh);
    state.diag.lastRun = { name: name, industryId: industryId };
    state.diag.dirty = false;
    renderDiagnoseResult();
    renderCurrentLog();
    renderCalibration('diagnose');
    updateDirtyState('diagnose');
    updateIndustryHint('diagnose');
    if (opts.user && !opts.silent) showToast(isEnglish() ? 'Updated: ' + name : '推演已更新：' + name);
  }

  function runVenture(opts) {
    opts = opts || {};
    var name = els.ventureName.value.trim();
    var industryText = els.ventureIndustry.value.trim();
    if (!name) { setInvalid(els.ventureName, isEnglish() ? 'Enter a startup name' : '请输入想创业的公司名称'); return; }
    if (!industryText) { setInvalid(els.ventureIndustry, isEnglish() ? 'Enter an industry or category' : '请输入行业或赛道'); return; }
    var positioning = els.venturePosition.value.trim();
    var englishIndustry = null;
    if (isEnglish()) {
      englishIndustry = EN.matchIndustry(industryText).industry;
    }
    var est = E.estimate({
      mode: 'venture', rawName: name, industryText: industryText, positioning: positioning,
      years: state.venture.years, industry: englishIndustry || undefined
    });
    state.venture.name = name;
    state.venture.industryText = industryText;
    state.venture.positioning = positioning;
    state.venture.years = est.years;
    state.venture.industry = est.industry;
    state.venture.factors = est.factors;
    state.venture.meta = est.meta;
    var ventureZh = E.buildResult(est);
    state.venture.result = displayResult(ventureZh);
    state.venture.lastRun = { name: name, industryText: industryText, positioning: positioning };
    state.venture.dirty = false;
    renderVentureResult();
    renderCalibration('venture');
    updateDirtyState('venture');
    updateIndustryHint('venture');
    if (opts.user && !opts.silent) showToast(isEnglish() ? 'Updated: ' + name : '推演已更新：' + name);
  }

  function evaluateDirty(mode) {
    var st = state[mode];
    var dirty;
    if (mode === 'diagnose') {
      var name = els.diagName.value.trim();
      var industryId = els.diagIndustry.value;
      dirty = !st.lastRun || name !== st.lastRun.name || industryId !== st.lastRun.industryId;
    } else {
      var vName = els.ventureName.value.trim();
      var vIndustry = els.ventureIndustry.value.trim();
      var vPosition = els.venturePosition.value.trim();
      dirty = !st.lastRun || vName !== st.lastRun.name ||
        vIndustry !== st.lastRun.industryText || vPosition !== st.lastRun.positioning;
    }
    st.dirty = dirty;
    if (dirty) {
      window.clearTimeout(sliderTimers[mode]);
    } else if (st.result) {
      window.clearTimeout(sliderTimers[mode]);
      rebuildResultFromCalibration(mode);
      return;
    }
    updateDirtyState(mode);
  }

  function updateDirtyState(mode) {
    var st = state[mode];
    var fieldset = mode === 'diagnose' ? els.diagCalFieldset : els.ventureCalFieldset;
    var calState = mode === 'diagnose' ? els.diagCalState : els.ventureCalState;
    var resultCard = mode === 'diagnose' ? els.diagResult : els.ventureResult;
    var hint = mode === 'diagnose' ? els.diagHint : els.ventureHint;

    if (fieldset) fieldset.disabled = st.dirty || !st.result;
    if (calState) {
      calState.textContent = isEnglish()
        ? (st.dirty ? 'Input updated · run first' : (st.result ? (st.result.manual ? 'manual calibration' : 'drag to calibrate') : 'run to calibrate'))
        : (st.dirty ? '输入已更新 · 请先运行' : (st.result ? (st.result.manual ? '手动校准中' : '可拖动校准') : '运行后可拖动校准'));
    }
    if (resultCard) {
      resultCard.classList.toggle('is-stale', !!st.dirty);
      var actions = resultCard.querySelectorAll('[data-pdf], [data-md]');
      actions.forEach(function (btn) { btn.disabled = !!st.dirty || !st.result; });
    }
    if (hint) {
      hint.classList.remove('is-dirty', 'is-ok');
      if (st.dirty) {
        hint.classList.add('is-dirty');
        hint.textContent = isEnglish() ? 'Input updated · click Run to refresh' : '输入已更新 · 点击运行刷新结果';
      } else if (st.result) {
        if (st.result.manual) {
          hint.textContent = isEnglish() ? 'Manually calibrated · run again to restore auto factors' : '已手动校准 · 重新运行可恢复自动因子';
        } else {
          hint.classList.add('is-ok');
          hint.textContent = (isEnglish() ? 'Synced · ' : '结果已同步 · ') + st.result.rawName;
        }
      } else {
        hint.textContent = isEnglish() ? 'Fill in the form and click Run' : '填写后点击运行';
      }
    }
  }

  function renderCalibration(mode) {
    var st = state[mode];
    var host = mode === 'diagnose' ? els.diagCalSliders : els.ventureCalSliders;
    var fieldset = mode === 'diagnose' ? els.diagCalFieldset : els.ventureCalFieldset;
    if (!host) return;
    if (!st.result || !st.factors) { host.innerHTML = ''; if (fieldset) fieldset.disabled = true; return; }
    var prefix = mode === 'diagnose' ? 'diag' : 'venture';
    var yearsMax = mode === 'diagnose' ? 40 : 15;
    var yearsLabel = isEnglish()
      ? (mode === 'diagnose' ? 'Brand age' : 'Validation period')
      : (mode === 'diagnose' ? '存续年数' : '验证周期');
    var rows = FACTORS.map(function (f) {
      var key = f.key;
      var value = st.factors[key];
      var min = key === 'm' ? 0.05 : 0;
      var sym = mode === 'venture' && key === 'e' ? 'E₀' : f.symbol;
      var label = isEnglish()
        ? (mode === 'venture' && key === 'e' ? 'Narrative consistency E₀' : EN.factors[key].label)
        : (mode === 'venture' && key === 'e' ? '叙事一致性 E₀' : f.label);
      return '<label class="slider-row" for="' + prefix + '-slider-' + key + '">' +
        '<span class="slider-meta"><span class="sym">' + esc(sym) + '</span><span>' + esc(label) + '</span><span class="level-tag">' + esc(f.level) + '</span></span>' +
        '<output class="slider-value" for="' + prefix + '-slider-' + key + '">' + fmt(value) + '</output>' +
        '<input id="' + prefix + '-slider-' + key + '" data-key="' + key + '" type="range" min="' + min + '" max="1" step="0.01" value="' + value + '" aria-label="' + esc(f.label) + '">' +
        '</label>';
    }).join('');
    rows += '<label class="slider-row years-row" for="' + prefix + '-slider-years">' +
      '<span class="slider-meta"><span class="sym">t</span><span>' + yearsLabel + '</span></span>' +
      '<output class="slider-value" for="' + prefix + '-slider-years">' + st.years + (isEnglish() ? ' yr' : ' 年') + '</output>' +
      '<input id="' + prefix + '-slider-years" data-key="years" type="range" min="1" max="' + yearsMax + '" step="1" value="' + st.years + '" aria-label="' + yearsLabel + '">' +
      '</label>';
    host.innerHTML = rows;
    localize(host);
    if (fieldset) fieldset.disabled = st.dirty || !st.result;
  }

  function onSliderInput(mode, event) {
    var target = event.target;
    if (!target || target.type !== 'range') return;
    var st = state[mode];
    if (!st.result || st.dirty) return;
    var key = target.getAttribute('data-key');
    if (!key) return;
    if (key === 'years') {
      st.years = parseInt(target.value, 10);
    } else {
      st.factors[key] = parseFloat(target.value);
    }
    var row = target.closest('.slider-row');
    if (row) {
      var output = row.querySelector('.slider-value');
      if (output) output.textContent = key === 'years' ? st.years + (isEnglish() ? ' yr' : ' 年') : fmt(st.factors[key]);
    }
    window.clearTimeout(sliderTimers[mode]);
    sliderTimers[mode] = window.setTimeout(function () {
      if (!state[mode].result || state[mode].dirty) return;
      rebuildResultFromCalibration(mode);
    }, 70);
  }

  function rebuildResultFromCalibration(mode) {
    var st = state[mode];
    if (!st.result || !st.meta) return;
    var rebuilt = E.buildResult({
      mode: mode === 'venture' ? 'venture' : 'diagnose',
      rawName: st.name,
      brand: st.meta.brand,
      industry: st.industry,
      factors: st.factors,
      years: st.years,
      meta: st.meta
    });
    st.result = displayResult(rebuilt);
    if (mode === 'diagnose') {
      renderDiagnoseResult();
      renderCurrentLog();
    } else {
      renderVentureResult();
    }
    updateDirtyState(mode);
  }

  function updateIndustryHint(mode) {
    var host = mode === 'diagnose' ? els.diagIndustryHint : els.ventureIndustryHint;
    if (!host) return;
    host.classList.remove('is-strong', 'is-warn');
    if (mode === 'diagnose') {
      var name = els.diagName.value.trim();
      var selected = els.diagIndustry.value;
      var found = E.resolveDiagnoseIndustry(name, selected);
      var ind = found.industry;
      if (!name) {
        host.textContent = isEnglish() ? 'Enter a company name to auto-detect the industry, or choose one manually' : '输入公司名后自动识别行业 · 也可手动选择';
        host.classList.add('is-warn');
      } else if (selected === 'auto' && (found.source === 'fallback' || ind.id === 'generic')) {
        host.textContent = isEnglish() ? 'No industry matched · using neutral prior Ψ 0.50' : '未匹配到行业 · 按通用先验 Ψ 0.50 处理';
        host.classList.add('is-warn');
      } else {
        host.textContent = (isEnglish()
          ? (selected === 'auto' ? 'Auto-detected: ' : 'Manual industry: ') + EN.industryLabel(ind.id)
          : (selected === 'auto' ? '自动识别：' : '手动行业：') + ind.label) +
          ' · Ψ ' + fmt(ind.psi) + ' · ' + (isEnglish() ? EN.stages.filter(function (s) { return ind.psi >= s.min; })[0].label : E.stageForPsi(ind.psi).label);
        host.classList.add('is-strong');
      }
    } else {
      var text = els.ventureIndustry.value.trim();
      if (!text) {
        host.textContent = isEnglish() ? 'Enter an industry / category' : '请输入行业 / 赛道';
        host.classList.add('is-warn');
        return;
      }
      var match = isEnglish() ? EN.matchIndustry(text) : E.matchIndustryText(text);
      if (match.custom) {
        host.textContent = isEnglish() ? 'No built-in industry matched · using a custom neutral prior Ψ 0.50' : '未匹配内置行业 · 按自定义赛道中性先验 Ψ 0.50 处理';
        host.classList.add('is-warn');
      } else {
        host.textContent = (isEnglish() ? 'Ψ prior ' : 'Ψ 先验 ') + fmt(match.industry.psi) + ' · ' +
          (isEnglish() ? EN.stages.filter(function (s) { return match.industry.psi >= s.min; })[0].label : E.stageForPsi(match.industry.psi).label);
        host.classList.add('is-strong');
      }
    }
  }

  /* ---------- result rendering ---------- */

  function factorDisplay(f, mode) {
    if (isEnglish()) {
      if (mode === 'venture' && f.key === 'e') return { symbol: 'E₀', name: 'Narrative consistency' };
      return { symbol: f.symbol, name: EN.factors[f.key].label };
    }
    if (mode === 'venture' && f.key === 'e') {
      return { symbol: 'E₀', name: '叙事一致性' };
    }
    return { symbol: f.symbol, name: f.label };
  }

  function renderTags(tags) {
    var list = (tags || []).filter(Boolean);
    if (!list.length) return '';
    return '<div class="res-tags">' + list.map(function (t) {
      return '<span class="tag">' + esc(t) + '</span>';
    }).join('') + '</div>';
  }

  function renderSourceNote(result) {
    if (!result.meta.sourceNote) return '';
    var label = result.meta.caseName ? '原文校准' : (result.meta.sourceTags && result.meta.sourceTags.indexOf('原文候选名') !== -1 ? '原文候选' : '原文线索');
    return '<div class="res-source-note"><span>' + label + '</span><p>' + esc(result.meta.sourceNote) + '</p></div>';
  }

  function renderScoreRing(value, label) {
    var r = 56;
    var circumference = 2 * Math.PI * r;
    var offset = circumference * (1 - clamp(value, 0, 1));
    return '<div class="score-ring" aria-hidden="true">' +
      '<svg viewBox="0 0 140 140">' +
        '<circle class="score-ring-track" cx="70" cy="70" r="' + r + '"/>' +
        '<circle class="score-ring-value" cx="70" cy="70" r="' + r + '" style="stroke-dasharray:' + circumference.toFixed(2) + ' ' + circumference.toFixed(2) + ';stroke-dashoffset:' + offset.toFixed(2) + '"/>' +
      '</svg>' +
      '<div class="score-ring-center"><span>' + esc(label) + '</span><b>' + fmt(value) + '</b></div>' +
      '</div>';
  }

  function renderRadar(factors, mode) {
    var width = 300, height = 242, cx = 150, cy = 125, radius = 78;
    var angles = [-90, -18, 54, 126, 198];
    function pt(angle, r) {
      var a = angle * Math.PI / 180;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    function pointsFor(fraction) {
      return angles.map(function (angle) {
        var p = pt(angle, radius * fraction);
        return p[0].toFixed(1) + ',' + p[1].toFixed(1);
      }).join(' ');
    }
    var grid = '';
    [0.25, 0.5, 0.75, 1].forEach(function (fraction) {
      grid += '<polygon class="radar-grid" points="' + pointsFor(fraction) + '"/>';
    });
    var axes = angles.map(function (angle) {
      var p = pt(angle, radius);
      return '<line class="radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>';
    }).join('');
    var dataPoints = angles.map(function (angle, i) {
      var factor = FACTORS[i];
      return pt(angle, radius * factors[factor.key]);
    });
    var dataPolygon = dataPoints.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var dots = dataPoints.map(function (p) {
      return '<circle class="radar-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.2"/>';
    }).join('');
    var labels = angles.map(function (angle, i) {
      var factor = FACTORS[i];
      var display = factorDisplay(factor, mode);
      var lp = pt(angle, radius + 30);
      var anchor = 'middle';
      var labelY = lp[1] + 3;
      var valueY = lp[1] + 14;
      return '<text class="radar-label" x="' + lp[0].toFixed(1) + '" y="' + labelY.toFixed(1) + '">' + esc(display.symbol) + '</text>' +
        '<text class="radar-value" x="' + lp[0].toFixed(1) + '" y="' + valueY.toFixed(1) + '">' + fmt(factors[factor.key]) + '</text>';
    }).join('');
    var aria = FACTORS.map(function (f) {
      var display = factorDisplay(f, mode);
      return display.symbol + ' ' + fmt(factors[f.key]);
    }).join('，');
    return '<div class="radar-card">' +
      '<div class="radar-head"><span class="mono-tag">FIVE FACTORS</span><span>因子雷达</span></div>' +
      '<svg class="radar-svg" viewBox="0 0 300 242" role="img" aria-label="五因子雷达图：' + esc(aria) + '">' +
        grid + axes +
        '<polygon class="radar-area" points="' + dataPolygon + '"/>' +
        dots + labels +
      '</svg>' +
      '<div class="radar-note">B_edge 与 S 已合并 · S×B^γ</div>' +
      '</div>';
  }

  function renderFactorBars(factors, mode) {
    return '<div class="factor-bars">' + FACTORS.map(function (f) {
      var display = factorDisplay(f, mode);
      var val = factors[f.key];
      return '<div class="factor-row factor-' + f.key + '">' +
        '<span class="factor-row-symbol">' + esc(display.symbol) + '</span>' +
        '<div class="factor-row-main">' +
          '<div class="factor-row-top"><span class="factor-row-name">' + esc(display.name) + '</span><span class="factor-row-level">' + esc(f.level) + '</span><span class="factor-row-value">' + fmt(val) + '</span></div>' +
          '<div class="factor-row-bar"><i style="width:' + (val * 100).toFixed(1) + '%"></i></div>' +
        '</div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function renderProcess(process) {
    return '<div class="process">' + process.map(function (step, index) {
      return '<article class="process-step">' +
        '<div class="step-index">' + String(index + 1).padStart(2, '0') + '</div>' +
        '<div class="step-body">' +
          '<h4>' + esc(step.title) + '<span class="step-source">' + esc(step.source) + '</span></h4>' +
          step.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
  }

  function renderConclusion(result) {
    var conclusion = result.conclusion;
    var actions = conclusion.actions || [];
    return '<section class="conclusion-card">' +
      '<div class="conclusion-head">' +
        '<div><span class="mono-tag">CONCLUSION</span><h4>结论</h4></div>' +
        '<span class="chip ' + toneClass(result.path.tone) + '">' + esc(result.path.label) + '</span>' +
      '</div>' +
      '<h5 class="conclusion-title">' + esc(conclusion.title) + '</h5>' +
      '<div class="conclusion-body">' + conclusion.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="action-grid">' + actions.map(function (a) {
        return '<article class="action-card"><span class="action-tag">' + esc(a.tag) + '</span><b>' + esc(a.title) + '</b><p>' + esc(a.body) + '</p></article>';
      }).join('') + '</div>' +
      '<p class="caveat">' + esc(conclusion.caveat) + '</p>' +
      '</section>';
  }

  function renderReportActions(mode) {
    var isVenture = mode === 'venture';
    return '<div class="report-actions">' +
      '<button class="btn btn-primary" type="button" data-pdf="' + mode + '">' + (isVenture ? '生成建议 PDF' : '生成结论 PDF') + ' <span aria-hidden="true">↓</span></button>' +
      '<button class="btn btn-ghost btn-small" type="button" data-md="' + mode + '">导出过程 .md</button>' +
      '</div>' +
      '<p class="report-note">PDF 为 A4 排版，包含五因子数据、推演过程与结论。</p>';
  }

  function renderVerdict(result) {
    var v = result.verdict;
    return '<div class="verdict-card">' +
      '<span class="verdict-kicker">' + esc(v.kicker) + '</span>' +
      '<h4>' + esc(v.headline) + '</h4>' +
      '<p>' + esc(v.body) + '</p>' +
      '<div class="verdict-framework"><span>框架位置</span><p>' + esc(v.framework) + '</p></div>' +
      '<div class="verdict-chips">' + v.chips.map(function (c) {
        return '<span class="chip ' + toneClass(c.tone) + '">' + esc(c.label) + '</span>';
      }).join('') + '</div>' +
      '</div>';
  }

  function renderReframes(result) {
    var reframes = result.reframes || [];
    if (!reframes.length) return '';
    return '<div class="block-head">' +
        '<div><span class="mono-tag">REFRAMING SPACE</span><h4 class="block-title">品类重构候选</h4></div>' +
        '<span class="block-sub">Ψ 的变化来自品类重构，不是改名</span>' +
      '</div>' +
      '<div class="reframe-grid">' + reframes.map(function (r) {
        var tags = '';
        if (r.examples && r.examples.length) {
          tags += '<div class="reframe-examples"><b>原文候选名</b> · ' + esc(r.examples.join('、')) + '</div>';
        }
        if (r.reference) {
          tags += '<div class="reframe-reference"><b>原文依据</b> · ' + esc(r.reference) + '</div>';
        }
        if (r.requires) {
          tags += '<div class="reframe-requires"><b>前提</b> · ' + esc(r.requires) + '</div>';
        }
        return '<article class="reframe-card' + (r.isSource ? ' is-source' : '') + '">' +
          '<div class="reframe-top"><span class="reframe-index">R / ' + String(r.index).padStart(2, '0') + '</span><span class="chip ' + (r.isSource ? 'tone-violet' : 'tone-dim') + '">' + (r.isSource ? '原文路径' : '重构候选') + '</span></div>' +
          '<h5 class="reframe-title">' + esc(r.title) + '</h5>' +
          '<p class="reframe-desc">' + esc(r.desc) + '</p>' +
          '<div class="reframe-metrics">' +
            '<div class="reframe-metric"><span>R 估算</span><b>' + r.r[0].toFixed(1) + '–' + r.r[1].toFixed(1) + '</b></div>' +
            '<div class="reframe-metric"><span>Ψ_eff</span><b>' + fmt(r.psi[0]) + '–' + fmt(r.psi[1]) + '</b></div>' +
            '<div class="reframe-metric"><span>FAI(t)</span><b>' + fmt(r.fai[0]) + '–' + fmt(r.fai[1]) + '</b></div>' +
          '</div>' +
          tags +
          '</article>';
      }).join('') + '</div>' +
      '<p class="block-note">R 为方向性估算，不是拟合参数。Ψ_eff 需要真实品类重构来兑现；单纯改名 R≈1.1。</p>';
  }

  function renderDiagnoseHeader(result) {
    return '<div class="res-head">' +
      '<div class="res-head-main">' +
        '<div class="res-kicker"><span>FAI DIAGNOSTIC</span><i>/</i><span>企业诊断</span></div>' +
        '<div class="res-title-row"><h3 class="res-title">' + esc(result.rawName) + '</h3>' +
        '<span class="chip ' + toneClass(result.path.tone) + '">' + esc(result.path.label) + '</span></div>' +
        '<div class="res-sub">' +
          '<span><i>行业</i>' + esc(result.industry.label) + '</span>' +
          '<span><i>静态</i>' + fmt(result.score.static, 3) + '</span>' +
          '<span><i>t</i>' + result.years + (isEnglish() ? ' yr' : ' 年') + '</span>' +
          (result.manual ? '<span><i>校准</i>手动</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="res-side"><span class="confidence-badge">' + esc(result.confidence) + '</span><span class="res-stamp">SIMULATION / v3.0</span></div>' +
    '</div>';
  }

  function renderDiagnoseResult() {
    var st = state.diag;
    var result = st.result;
    if (!result) return;
    var html = renderDiagnoseHeader(result) +
      renderTags(result.tags) +
      renderSourceNote(result) +
      '<div class="score-strip">' +
        '<div class="score-card">' +
          renderScoreRing(result.score.dynamic, 'FAI(t)') +
          '<div class="score-copy">' +
            '<div class="score-label">FAI(t) · 时间修正</div>' +
            '<div class="score-number">' + fmt(result.score.dynamic) + '</div>' +
            '<div class="score-meta">静态 FAI <b>' + fmt(result.score.static) + '</b> · α <b>' + fmt(result.score.alpha) + '</b> · β <b>' + fmt(result.score.beta) + '</b></div>' +
            '<div class="score-band"><span class="chip ' + toneClass(result.scoreBand.tone) + '">' + (isEnglish() ? 'Structure signal · ' : '结构信号 · ') + esc(result.scoreBand.label) + '</span><span class="score-hint">t = ' + result.years + (isEnglish() ? ' yr' : ' 年') + '</span></div>' +
          '</div>' +
        '</div>' +
        renderRadar(result.factors, 'diagnose') +
      '</div>' +
      renderFactorBars(result.factors, 'diagnose') +
      '<div class="block-head"><div><span class="mono-tag">DERIVATION</span><h4 class="block-title">推演过程文档</h4></div><span class="block-sub">自动生成 · 可复核</span></div>' +
      renderProcess(result.process) +
      renderConclusion(result) +
      renderReportActions('diagnose');
    els.diagResult.innerHTML = html;
    localize(els.diagResult);
  }

  function renderVentureHeader(result) {
    return '<div class="res-head">' +
      '<div class="res-head-main">' +
        '<div class="res-kicker"><span>FAI VENTURE BRIEF</span><i>/</i><span>创业命名</span></div>' +
        '<div class="res-title-row"><h3 class="res-title">' + esc(result.rawName) + '</h3>' +
        '<span class="chip ' + toneClass(result.path.tone) + '">' + esc(result.path.label) + '</span></div>' +
        '<div class="res-sub">' +
          '<span><i>行业</i>' + esc(result.industry.label) + '</span>' +
          '<span><i>静态</i>' + fmt(result.score.static, 3) + '</span>' +
          '<span><i>E₀</i>' + fmt(result.factors.e) + '</span>' +
          '<span><i>t</i>' + result.years + (isEnglish() ? ' yr' : ' 年') + '</span>' +
          (result.manual ? '<span><i>校准</i>手动</span>' : '') +
        '</div>' +
        (result.meta.positioning ? '<div class="res-positioning"><span>定位</span>' + esc(result.meta.positioning) + '</div>' : '') +
      '</div>' +
      '<div class="res-side"><span class="confidence-badge">' + esc(result.confidence) + '</span><span class="res-stamp">SIMULATION / v3.0</span></div>' +
    '</div>';
  }

  function renderVentureResult() {
    var st = state.venture;
    var result = st.result;
    if (!result) return;
    var html = renderVentureHeader(result) +
      renderTags(result.tags) +
      renderSourceNote(result) +
      renderVerdict(result) +
      '<div class="score-strip">' +
        '<div class="score-card">' +
          renderScoreRing(result.score.dynamic, 'FAI(t)') +
          '<div class="score-copy">' +
            '<div class="score-label">FAI(t) · 情景推演</div>' +
            '<div class="score-number">' + fmt(result.score.dynamic) + '</div>' +
            '<div class="score-meta">静态 FAI <b>' + fmt(result.score.static) + '</b> · α <b>' + fmt(result.score.alpha) + '</b> · β <b>' + fmt(result.score.beta) + '</b></div>' +
            '<div class="score-band"><span class="chip ' + toneClass(result.scoreBand.tone) + '">' + (isEnglish() ? 'Structure signal · ' : '结构信号 · ') + esc(result.scoreBand.label) + '</span><span class="score-hint">' + (isEnglish() ? 'E₀ assumption · ' : 'E₀ 假设 · ') + result.years + (isEnglish() ? ' yr' : ' 年') + '</span></div>' +
          '</div>' +
        '</div>' +
        renderRadar(result.factors, 'venture') +
      '</div>' +
      renderFactorBars(result.factors, 'venture') +
      '<div class="block-head"><div><span class="mono-tag">REVERSE FLOW</span><h4 class="block-title">反推六步</h4></div><span class="block-sub">原文第7轮 · 100 → 3–5</span></div>' +
      renderProcess(result.process) +
      renderReframes(result) +
      renderConclusion(result) +
      renderReportActions('venture');
    els.ventureResult.innerHTML = html;
    localize(els.ventureResult);
  }

  /* ---------- tabs ---------- */

  function setTab(mode) {
    if (['diagnose', 'venture', 'sandbox'].indexOf(mode) === -1) mode = 'diagnose';
    state.tab = mode;
    document.querySelectorAll('.tab-bar [role="tab"]').forEach(function (tab) {
      var active = tab.getAttribute('data-mode') === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    ['diagnose', 'venture', 'sandbox'].forEach(function (key) {
      var panel = $('panel-' + key);
      if (panel) panel.hidden = mode !== key;
    });
  }

  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab-bar [role="tab"]'));
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { setTab(tab.getAttribute('data-mode')); });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          event.preventDefault();
          next.focus();
          setTab(next.getAttribute('data-mode'));
        }
      });
    });
    document.querySelectorAll('[data-open-mode]').forEach(function (link) {
      link.addEventListener('click', function () {
        setTab(link.getAttribute('data-open-mode'));
        closeMobileMenu();
      });
    });
  }

  /* ---------- header / mobile menu ---------- */

  function closeMobileMenu() {
    if (!els.mobileMenu || !els.menuToggle) return;
    els.mobileMenu.hidden = true;
    els.menuToggle.setAttribute('aria-expanded', 'false');
    els.menuToggle.setAttribute('aria-label', '打开菜单');
    if (document.activeElement === els.menuToggle) els.menuToggle.blur();
  }

  function normalizeSnapshotLanguage(snap) {
    var targetEn = isEnglish();
    var zhNames = { '青禾': 'Qinghe' };
    var enNames = { 'Qinghe': '青禾' };
    var zhPos = {
      '面向都市家庭的日常茶饮品牌': 'Everyday tea brand for urban households'
    };
    var enPos = {
      'Everyday tea brand for urban households': '面向都市家庭的日常茶饮品牌'
    };
    function mapName(name) {
      if (!name) return name;
      if (targetEn) return zhNames[name] || name;
      return enNames[name] || name;
    }
    function mapIndustry(text) {
      if (!text) return text;
      if (targetEn) {
        if (!/[\u4e00-\u9fff]/.test(text)) return text;
        var m = E.matchIndustryText(text);
        return (m && !m.custom) ? EN.industryLabel(m.industry.id) : text;
      }
      if (/[A-Za-z]/.test(text) && EN) {
        var em = EN.matchIndustry(text);
        return (em && !em.custom) ? em.industry.label : text;
      }
      return text;
    }
    snap.diag.name = mapName(snap.diag.name);
    snap.venture.name = mapName(snap.venture.name);
    snap.venture.industryText = mapIndustry(snap.venture.industryText);
    snap.venture.positioning = targetEn ? (zhPos[snap.venture.positioning] || snap.venture.positioning) : (enPos[snap.venture.positioning] || snap.venture.positioning);
    return snap;
  }

  function initMobileMenu() {
    if (!els.menuToggle || !els.mobileMenu) return;
    els.menuToggle.addEventListener('click', function () {
      var open = els.mobileMenu.hidden;
      els.mobileMenu.hidden = !open;
      els.menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      els.menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    });
    els.mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMobileMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1020) closeMobileMenu();
    });
    document.addEventListener('click', function (event) {
      if (els.mobileMenu.hidden) return;
      if (!event.target.closest('.site-header')) closeMobileMenu();
    });
  }

  function initHeader() {
    var header = document.querySelector('.site-header');
    var ticking = false;
    function update() {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 18);
      var pos = window.scrollY + 140;
      var current = null;
      ['model', 'lab', 'cases', 'framework', 'log'].forEach(function (id) {
        var section = $(id);
        if (section && section.getBoundingClientRect().top + window.scrollY <= pos) current = id;
      });
      document.querySelectorAll('.nav a').forEach(function (link) {
        link.classList.toggle('is-active', current && link.getAttribute('href') === '#' + current);
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        update();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
  }

  /* ---------- reveal ---------- */

  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion()) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }
    document.body.classList.add('reveal-ready');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (item) { observer.observe(item); });
  }

  /* ---------- hero canvas ---------- */

  function initHeroCanvas() {
    var canvas = els.heroCanvas;
    var hero = els.hero;
    if (!canvas || !hero) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduced = reduceMotion();
    var particles = [];
    var mouse = { x: -1000, y: -1000 };
    var w = 0, h = 0, dpr = 1, raf = null;

    function resize() {
      var rect = hero.getBoundingClientRect();
      w = Math.max(320, rect.width);
      h = Math.max(420, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduced) draw();
    }

    function seed() {
      var count = Math.max(26, Math.min(74, Math.round(w * h / 21000)));
      particles = [];
      for (var i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: 0.6 + Math.random() * 1.3,
          tone: Math.random() > 0.72 ? 'violet' : 'teal'
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];
        for (var j = i + 1; j < particles.length; j += 1) {
          var q = particles[j];
          var dx = p.x - q.x;
          var dy = p.y - q.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 128) {
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(120, 165, 225, ' + (0.085 * (1 - dist / 128)).toFixed(3) + ')';
            ctx.lineWidth = 0.8;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        var alpha = (p.tone === 'violet' ? 0.5 : 0.58) * (reduced ? 0.8 : 0.72 + 0.28 * Math.sin(p.x * 0.01 + p.y * 0.013));
        ctx.beginPath();
        ctx.fillStyle = p.tone === 'violet'
          ? 'rgba(165, 148, 255, ' + alpha.toFixed(3) + ')'
          : 'rgba(111, 242, 213, ' + alpha.toFixed(3) + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mouse.x > 0 && mouse.y > 0) {
        ctx.beginPath();
        var grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140);
        grad.addColorStop(0, 'rgba(111, 242, 213, 0.055)');
        grad.addColorStop(1, 'rgba(111, 242, 213, 0)');
        ctx.fillStyle = grad;
        ctx.arc(mouse.x, mouse.y, 140, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function tick() {
      for (var i = 0; i < particles.length; i += 1) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }
      draw();
      raf = window.requestAnimationFrame(tick);
    }

    hero.addEventListener('pointermove', function (event) {
      var rect = hero.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    });
    hero.addEventListener('pointerleave', function () { mouse.x = -1000; mouse.y = -1000; });

    resize();
    if (!reduced) {
      tick();
    }
    if ('ResizeObserver' in window) {
      var resizeTimer = null;
      new ResizeObserver(function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 140);
      }).observe(hero);
    } else {
      window.addEventListener('resize', function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 160);
      });
    }
  }

  /* ---------- toast / overlay ---------- */

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove('is-visible');
    }, 3000);
  }

  function showOverlay(title, text) {
    if (!els.overlay) return;
    els.overlayTitle.textContent = title || (isEnglish() ? 'Typesetting the report' : '正在排版报告');
    els.overlayText.textContent = text || (isEnglish() ? 'Setting the five factors, derivation and conclusion into an A4 PDF…' : '把五因子、推演过程与结论排成 A4 PDF…');
    els.overlay.hidden = false;
  }

  function hideOverlay() {
    if (els.overlay) els.overlay.hidden = true;
  }

  function nextFrame() {
    return new Promise(function (resolve) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { resolve(); });
      });
    });
  }

  function initResultActions() {
    [els.diagResult, els.ventureResult].forEach(function (container) {
      if (!container) return;
      container.addEventListener('click', function (event) {
        var button = event.target.closest('[data-pdf], [data-md]');
        if (!button) return;
        var mode = button.getAttribute('data-pdf') || button.getAttribute('data-md');
        var st = state[mode];
        if (!st || !st.result) { showToast(isEnglish() ? 'Run the derivation first' : '请先运行推演'); return; }
        if (st.dirty) { showToast(isEnglish() ? 'Input updated. Run again before exporting.' : '输入已更新，请先点击运行刷新结果'); return; }
        if (button.hasAttribute('data-pdf')) {
          generatePdf(mode);
        } else {
          downloadMarkdown(mode);
        }
      });
    });
  }

  /* ---------- files ---------- */

  function buildPdfReport(result) {
    var isVenture = result.mode === 'venture';
    var en = isEnglish();
    var foot = en ? EN.footnotes : FAI.FOOTNOTES;
    var date = E.formatDate(new Date());
    var reportNo = 'FAI-' + (isVenture ? 'V' : 'D') + '-' + date.replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 9000) + 1000);
    var title = isVenture ? '创业命名建议书' : '企业品牌诊断报告';
    var kicker = isVenture ? 'FAI VENTURE BRIEF' : 'FAI DIAGNOSTIC REPORT';
    var badge = isVenture ? '创业命名' : '现有企业';
    var paragraphs = [];
    var calloutTitle = '';
    var calloutClass = 'pdf-callout';
    var chips = '';

    if (isVenture) {
      calloutTitle = result.verdict.headline;
      paragraphs.push(result.verdict.body);
      paragraphs.push((en ? 'Framework position: ' : '框架位置：') + result.verdict.framework);
      calloutClass += ' verdict';
      chips = '<div class="pdf-chips">' + result.verdict.chips.map(function (c) {
        return '<span>' + esc(c.label) + '</span>';
      }).join('') + '</div>';
    } else {
      calloutTitle = result.conclusion.title;
      result.conclusion.paragraphs.forEach(function (p) { paragraphs.push(p); });
    }

    var metrics = '<table class="pdf-metrics"><tr>' +
      '<td><div class="pdf-metric-label">' + (en ? 'Static FAI' : '静态 FAI') + '</div><div class="pdf-metric-value">' + fmt(result.score.static) + '</div><div class="pdf-metric-sub">' + (en ? 'five-factor product · instant structure' : '五因子乘积 · 瞬时结构') + '</div></td>' +
      '<td><div class="pdf-metric-label">FAI(t)</div><div class="pdf-metric-value">' + fmt(result.score.dynamic) + '</div><div class="pdf-metric-sub">' + (en ? 'time correction · t = ' + result.years + ' yr · α = ' : '时间修正 · t = ' + result.years + ' 年 · α = ') + fmt(result.score.alpha) + '</div></td>' +
      '<td><div class="pdf-metric-label">' + (en ? 'Structure signal' : '结构信号') + '</div><div class="pdf-metric-value small">' + esc(result.scoreBand.label) + '</div><div class="pdf-metric-sub">' + esc(result.path.label) + '</div></td>' +
      '</tr></table>';

    var factorRows = FACTORS.map(function (f) {
      var display = factorDisplay(f, modeForFactors(result.mode));
      var val = result.factors[f.key];
      var color = f.key === 'psi' ? '#2dd4bf' : f.key === 'c' ? '#7c5cff' : f.key === 'm' ? '#3e8fe0' : f.key === 's' ? '#f06a9f' : '#e8a238';
      return '<tr>' +
        '<td>' + esc(display.symbol) + ' ' + esc(display.name) + '</td>' +
        '<td><div class="pdf-factor-value">' + fmt(val) + '</div><div class="pdf-factor-bar"><span style="width:' + (val * 100).toFixed(1) + '%;background:' + color + '"></span></div></td>' +
        '<td>' + esc(f.level) + '</td>' +
        '<td>' + esc(result.meta.rationales[f.key] || '') + '</td>' +
        '</tr>';
    }).join('');

    var processSteps = result.process.map(function (step, index) {
      return '<div class="pdf-step">' +
        '<div class="pdf-step-title">' + String(index + 1).padStart(2, '0') + ' · ' + esc(step.title) + '<span class="pdf-step-source">' + esc(step.source) + '</span></div>' +
        step.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '</div>';
    }).join('');

    var reframeMarkup = '';
    if (isVenture) {
      reframeMarkup = '<div class="pdf-section-title">品类重构候选</div>' +
        result.reframes.map(function (r) {
          var meta = 'R ' + r.r[0].toFixed(1) + '–' + r.r[1].toFixed(1) +
            ' · Ψ_eff ' + fmt(r.psi[0]) + '–' + fmt(r.psi[1]) +
            ' · FAI(t) ' + fmt(r.fai[0]) + '–' + fmt(r.fai[1]);
          return '<div class="pdf-reframe">' +
            '<span class="pdf-reframe-title">R' + r.index + ' · ' + esc(r.title) + '</span><span class="pdf-reframe-meta">' + esc(meta) + '</span>' +
            '<p>' + esc(r.desc) + '</p>' +
            (r.examples && r.examples.length ? '<p><b>原文候选名：</b>' + esc(r.examples.join(en ? ', ' : '、')) + '</p>' : '') +
            (r.reference ? '<p><b>依据：</b>' + esc(r.reference) + '</p>' : '') +
            (r.requires ? '<p><b>前提：</b>' + esc(r.requires) + '</p>' : '') +
            '</div>';
        }).join('') +
        '<p class="pdf-notes">R 为方向性估算，不是拟合参数。Ψ_eff 需要真实品类重构来兑现；单纯改名 R≈1.1。</p>';
    }

    var actions = result.conclusion.actions.map(function (a, index) {
      return '<div class="pdf-action"><span class="pdf-action-num">' + String(index + 1).padStart(2, '0') + '</span><b>' + esc(a.title) + '</b>' + (en ? ': ' : '：') + esc(a.body) + '</div>';
    }).join('');

    var sourceLabel = result.meta.caseName
      ? (en ? 'source-calibrated case' : '原文校准案例')
      : (result.meta.sourceTags && result.meta.sourceTags.indexOf('原文候选名') !== -1
        ? (en ? 'source candidate' : '原文候选')
        : (en ? 'source clue' : '原文线索'));
    var sourceLine = result.meta.sourceNote
      ? '<div class="pdf-source">' + sourceLabel + ' · ' + esc(result.meta.sourceNote) + '</div>'
      : '';

    return '<div class="pdf-doc">' +
      '<table class="pdf-top"><tr>' +
        '<td style="width:56%"><div class="pdf-logo">FAI <em>LAB</em></div><div class="pdf-logo-sub">' + (en ? 'Brand Fluctuation Lab / BRAND FLUCTUATION LAB' : '品牌涨落实验室 / BRAND FLUCTUATION LAB') + '</div></td>' +
        '<td class="pdf-meta"><div>' + (en ? 'Report no.: ' : '报告编号：') + esc(reportNo) + '</div><div>' + (en ? 'Date: ' : '生成日期：') + esc(date) + '</div><div>' + (en ? 'Basis: five factors + time correction' : '推演口径：五因子 + 时间修正') + '</div></td>' +
      '</tr></table>' +
      '<div class="pdf-kicker">' + kicker + '</div>' +
      '<h1 class="pdf-title">' + title + '</h1>' +
      '<div class="pdf-company"><span class="pdf-badge">' + badge + '</span>' + esc(result.rawName) + '</div>' +
      '<div class="pdf-subtitle">' + esc(result.industry.label) + ' · ' +
        (isVenture
          ? (en ? 'E₀ = ' + fmt(result.factors.e) + ' · validation ' + result.years + ' yr' : 'E₀ = ' + fmt(result.factors.e) + ' · 验证 ' + result.years + ' 年')
          : (en ? 't = ' + result.years + ' yr' : 't = ' + result.years + ' 年')) +
        ' · ' + (en ? 'confidence ' : '置信度 ') + esc(result.confidence) + '</div>' +
      (result.meta.positioning ? '<div class="pdf-positioning">' + (en ? 'Positioning: ' : '一句话定位：') + esc(result.meta.positioning) + '</div>' : '') +
      sourceLine +
      '<div class="pdf-rule"></div>' +
      metrics +
      '<div class="pdf-formula">FAI = Ψ × C × M⁻¹ × S × E(t)　·　FAI(t) = FAI × [1 + α(1 − e^(−βt))]　·　Ψ_eff = Ψ_industry × R</div>' +
      '<div class="pdf-section-title">结论摘要</div>' +
      '<div class="' + calloutClass + '">' +
        '<div class="pdf-callout-title">' + esc(calloutTitle) + '</div>' +
        paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        chips +
      '</div>' +
      '<div class="pdf-section-title">五因子数据</div>' +
      '<table class="pdf-table"><thead><tr><th style="width:22%">因子</th><th style="width:14%">数值</th><th style="width:10%">层级</th><th>判读</th></tr></thead><tbody>' + factorRows + '</tbody></table>' +
      reframeMarkup +
      '<div class="pdf-process-block" data-pdf-break="process"><div class="pdf-section-title">推演过程</div>' + processSteps + '</div>' +
      '<div class="pdf-section-title">' + (isVenture ? (en ? 'Priority actions' : '优先动作') : (en ? 'Next actions' : '下一步动作')) + '</div>' + actions +
      '<div class="pdf-section-title">' + (en ? 'Model boundaries and definitions' : '模型边界与口径') + '</div>' +
      '<p class="pdf-notes">' + esc(foot.limit) + ' ' + esc(foot.calibration) + '</p>' +
      '<p class="pdf-notes">' + esc(foot.alpha) + ' ' + esc(foot.factors) + '</p>' +
      '<div class="pdf-footer">' + (en
        ? 'Generated by FAI LAB · knowledge base: 7 rounds of Key Derivations · directional judgment only, not investment or business advice.<br>FAI LAB · Brand Fluctuation Lab'
        : '本报告由 FAI LAB 自动生成 · 知识内核为《关键推演》7 轮推演 · 仅作方向性判断，不构成投资或经营建议。<br>FAI LAB · 品牌涨落实验室') + '</div>' +
      '</div>';
  }

  function modeForFactors(mode) {
    return mode === 'venture' ? 'venture' : 'diagnose';
  }

  function applyPdfPageBreaks(doc) {
    var pageCssHeight = (282 / 25.4) * 96;
    var beforePages = Math.ceil(doc.scrollHeight / pageCssHeight);
    var block = doc.querySelector('[data-pdf-break="process"]');
    if (!block) return;
    var top = block.getBoundingClientRect().top - doc.getBoundingClientRect().top;
    var offset = top % pageCssHeight;
    if (offset < 60) return;
    var gap = pageCssHeight - offset;
    block.style.paddingTop = gap + 'px';
    var afterPages = Math.ceil(doc.scrollHeight / pageCssHeight);
    if (afterPages > beforePages) {
      block.style.paddingTop = '';
    }
  }

  function downloadPdfFromReport(result) {
    if (!window.html2canvas || !window.jspdf || !window.jspdf.jsPDF) {
      return Promise.reject(new Error('PDF libraries unavailable'));
    }
    var report = els.pdfReport;
    report.innerHTML = buildPdfReport(result);
    localize(report);
    var doc = report.querySelector('.pdf-doc');
    if (!doc) return Promise.reject(new Error('Report markup missing'));
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return fontsReady.then(nextFrame).then(function () {
      applyPdfPageBreaks(doc);
      return nextFrame();
    }).then(function () {
      return window.html2canvas(doc, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: 794,
        width: doc.scrollWidth,
        height: doc.scrollHeight
      });
    }).then(function (canvas) {
      var jsPDF = window.jspdf.jsPDF;
      var pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
      pdf.setProperties({
        title: (isEnglish()
          ? (result.mode === 'venture' ? 'FAI Startup Naming Brief - ' : 'FAI Company Brand Diagnostic Report - ')
          : (result.mode === 'venture' ? 'FAI 创业命名建议书 - ' : 'FAI 企业品牌诊断报告 - ')) + result.rawName,
        subject: isEnglish() ? 'FAI fluctuation-amplification model derivation' : 'FAI 品牌涨落放大指数推演',
        author: 'FAI LAB',
        creator: isEnglish() ? 'FAI LAB · Brand Fluctuation Lab' : 'FAI LAB · 品牌涨落实验室'
      });
      var pageWidth = 210;
      var pageHeight = 297;
      var contentHeight = 282;
      var pxPerMm = canvas.width / pageWidth;
      var contentPx = Math.floor(contentHeight * pxPerMm);
      var totalPages = Math.ceil(canvas.height / contentPx);
      for (var page = 0; page < totalPages; page += 1) {
        var slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = contentPx;
        var context = slice.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, slice.width, slice.height);
        context.drawImage(
          canvas,
          0, page * contentPx, canvas.width, Math.min(contentPx, canvas.height - page * contentPx),
          0, 0, canvas.width, Math.min(contentPx, canvas.height - page * contentPx)
        );
        if (page > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL('image/png'), 'PNG', 0, 0, pageWidth, contentHeight, undefined, 'FAST');
        pdf.setDrawColor(205, 211, 221);
        pdf.setLineWidth(0.2);
        pdf.line(14, 289, 196, 289);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.2);
        pdf.setTextColor(120, 128, 140);
        pdf.text('FAI LAB · BRAND FLUCTUATION LAB', 14, 293.5);
        pdf.text('GENERATED BY HEURISTIC MODEL · DIRECTIONAL ONLY', 105, 293.5, { align: 'center' });
        pdf.text('PAGE ' + String(page + 1).padStart(2, '0') + ' / ' + String(totalPages).padStart(2, '0'), 196, 293.5, { align: 'right' });
      }
      return pdf;
    });
  }

  function generatePdf(mode) {
    if (pdfBusy) return;
    var st = state[mode];
    if (!st || !st.result) { showToast(isEnglish() ? 'Run the derivation first' : '请先运行推演'); return; }
    if (st.dirty) { showToast(isEnglish() ? 'Input updated. Run again before exporting.' : '输入已更新，请先点击运行刷新结果'); return; }
    pdfBusy = true;
    document.body.style.cursor = 'progress';
    showOverlay(
      isEnglish() ? 'Typesetting the report' : '正在排版报告',
      isEnglish() ? 'Setting the five factors, derivation and conclusion into an A4 PDF…' : '把五因子、推演过程与结论排成 A4 PDF…'
    );
    window.setTimeout(function () {
      downloadPdfFromReport(st.result).then(function (pdf) {
        var date = E.formatDate(new Date());
        var label = isEnglish()
          ? (mode === 'venture' ? 'Startup-Naming-Advice' : 'Company-Brand-Diagnosis')
          : (mode === 'venture' ? '创业命名建议' : '企业品牌诊断');
        var filename = 'FAI-' + label + '-' + safeFile(st.result.rawName) + '-' + date + '.pdf';
        pdf.save(filename);
        hideOverlay();
        showToast((isEnglish() ? 'PDF generated · ' : 'PDF 已生成 · ') + filename);
      }).catch(function (error) {
        console.error(error);
        hideOverlay();
        showToast(isEnglish() ? 'PDF generation failed. Please retry (check pop-ups / download settings).' : 'PDF 生成失败，请重试（或检查浏览器弹窗 / 下载设置）');
      }).then(function () {
        pdfBusy = false;
        document.body.style.cursor = '';
      });
    }, 80);
  }

  function generateFilename(ext, mode) {
    var st = state[mode];
    var date = E.formatDate(new Date());
    var label = isEnglish()
      ? (mode === 'venture' ? 'Startup-Naming-Advice' : 'Company-Brand-Diagnosis')
      : (mode === 'venture' ? '创业命名建议' : '企业品牌诊断');
    return 'FAI-' + label + '-' + safeFile(st.result.rawName) + '-' + date + '.' + ext;
  }

  function downloadMarkdown(mode) {
    var st = state[mode];
    if (!st || !st.result) { showToast(isEnglish() ? 'Run the derivation first' : '请先运行推演'); return; }
    if (st.dirty) { showToast(isEnglish() ? 'Input updated. Run again before exporting.' : '输入已更新，请先点击运行刷新结果'); return; }
    try {
      var markdown = isEnglish() ? EN.buildMarkdown(st.result) : E.buildMarkdown(st.result);
      var blob = new Blob(['\uFEFF' + markdown], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = generateFilename('md', mode);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast((isEnglish() ? 'Process document exported: ' : '过程文档已导出：') + link.download);
    } catch (error) {
      console.error(error);
      showToast(isEnglish() ? 'Process document export failed. Please retry.' : '过程文档导出失败，请重试');
    }
  }

  /* ---------- start ---------- */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
