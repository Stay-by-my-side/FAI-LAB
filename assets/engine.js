/* FAI LAB — estimation, scoring and derivation engine */
(function (global) {
  'use strict';

  var FAI = global.FAI;
  if (!FAI) throw new Error('FAI data must load before engine.js');

  var ENGINE = {};
  var FACTORS = FAI.FACTORS;
  var CASE_LIST = FAI.CASES;
  var SOURCE_KEYS = Object.keys(FAI.SOURCE_OVERRIDES);
  var PRIOR_KEYS = Object.keys(FAI.STARTUP_PRIORS);
  var INDUSTRY_BY_ID = {};
  var INDUSTRY_ALIASES = [];
  var NAME_KEYWORDS = [];

  FAI.INDUSTRIES.forEach(function (ind, i) {
    INDUSTRY_BY_ID[ind.id] = ind;
    if (ind.label) INDUSTRY_ALIASES.push({ key: normalizeKey(ind.label), industry: ind, order: i });
    (ind.aliases || []).forEach(function (a) { INDUSTRY_ALIASES.push({ key: normalizeKey(a), industry: ind, order: i }); });
    (ind.nameKeywords || []).forEach(function (k) { NAME_KEYWORDS.push({ key: normalizeKey(k), industry: ind, order: i }); });
  });
  INDUSTRY_ALIASES = INDUSTRY_ALIASES.filter(function (x) { return x.key.length >= 2; });
  INDUSTRY_ALIASES.sort(function (a, b) { return b.key.length - a.key.length || a.order - b.order; });
  NAME_KEYWORDS.sort(function (a, b) { return b.key.length - a.key.length || a.order - b.order; });

  function normalizeKey(s) {
    return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, '');
  }

  function clamp(v, min, max) {
    v = Number(v);
    if (!isFinite(v)) v = min;
    return Math.max(min, Math.min(max, v));
  }

  function fmt(v, digits) {
    digits = digits == null ? 2 : digits;
    return Number(v).toFixed(digits);
  }

  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (!seen[x]) { seen[x] = true; out.push(x); } });
    return out;
  }

  function cleanBrand(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/\s+/g, '');
    if (!s) return '';
    var suffixes = FAI.GENERIC_SUFFIXES.slice().sort(function (a, b) { return b.length - a.length; });
    var changed = true;
    var guard = 0;
    while (changed && guard < 12) {
      changed = false;
      guard += 1;
      for (var i = 0; i < suffixes.length; i += 1) {
        var suf = suffixes[i];
        if (s.length > suf.length && s.slice(-suf.length) === suf) {
          var rest = s.slice(0, -suf.length);
          if (rest.length >= 2) {
            s = rest;
            changed = true;
            break;
          }
        }
      }
    }
    return s || String(raw == null ? '' : raw).trim();
  }

  function entryAliases(entry, fallback) {
    var arr = [];
    if (entry && entry.name) arr.push(entry.name);
    if (entry && entry.displayName) arr.push(entry.displayName);
    if (entry && entry.aliases) arr = arr.concat(entry.aliases);
    if (fallback) arr.push(fallback);
    return uniq(arr.filter(Boolean));
  }

  function findEntry(raw, entries) {
    var rawKey = normalizeKey(raw);
    var brandKey = normalizeKey(cleanBrand(raw));
    var i, j, keys;
    // exact match first
    for (i = 0; i < entries.length; i += 1) {
      keys = entryAliases(entries[i]);
      for (j = 0; j < keys.length; j += 1) {
        var k = normalizeKey(keys[j]);
        if (k && (k === rawKey || k === brandKey)) return entries[i];
      }
    }
    // a company legal name often prefixes a city before the brand
    for (i = 0; i < entries.length; i += 1) {
      keys = entryAliases(entries[i]);
      for (j = 0; j < keys.length; j += 1) {
        var k2 = normalizeKey(keys[j]);
        if (k2 && brandKey.length > k2.length && brandKey.slice(-k2.length) === k2 && brandKey.length - k2.length <= 4) {
          return entries[i];
        }
      }
    }
    return null;
  }

  function findCase(raw) {
    return findEntry(raw, CASE_LIST);
  }

  function sourceEntries() {
    return SOURCE_KEYS.map(function (k) {
      var o = FAI.SOURCE_OVERRIDES[k];
      return { key: k, displayName: o.displayName || k, aliases: [o.displayName || k, k].concat(o.aliases || []), data: o };
    });
  }

  function findSource(raw) {
    var e = findEntry(raw, sourceEntries());
    return e ? e.data : null;
  }

  function findPrior(raw) {
    var entries = PRIOR_KEYS.map(function (k) {
      return { key: k, displayName: k, aliases: [k].concat(FAI.STARTUP_PRIORS[k].aliases || []), data: FAI.STARTUP_PRIORS[k], note: FAI.STARTUP_PRIORS[k].note };
    });
    var e = findEntry(raw, entries);
    return e ? e.data : null;
  }

  function stageForPsi(psi) {
    for (var i = 0; i < FAI.STAGES.length; i += 1) {
      if (psi >= FAI.STAGES[i].min) return FAI.STAGES[i];
    }
    return FAI.STAGES[FAI.STAGES.length - 1];
  }

  function genericIndustry() {
    return INDUSTRY_BY_ID.generic;
  }

  function customIndustry(text) {
    var generic = genericIndustry();
    return {
      id: 'custom', custom: true, label: String(text || '自定义行业').trim(),
      psi: 0.5, aliases: [], nameKeywords: [], context: '未匹配到内置行业，按中性先验 Ψ = 0.50 处理。请结合真实赛道手动校准。',
      conventions: generic.conventions.slice(),
      reframes: JSON.parse(JSON.stringify(generic.reframes))
    };
  }

  function matchIndustryText(text) {
    var key = normalizeKey(text);
    if (!key) return { industry: genericIndustry(), matched: null, exact: false, custom: false };
    var i, j;
    for (i = 0; i < FAI.INDUSTRIES.length; i += 1) {
      var ind = FAI.INDUSTRIES[i];
      var keys = [ind.label].concat(ind.aliases || []);
      for (j = 0; j < keys.length; j += 1) {
        if (normalizeKey(keys[j]) === key) {
          return { industry: ind, matched: keys[j], exact: true, custom: false };
        }
      }
    }
    for (i = 0; i < INDUSTRY_ALIASES.length; i += 1) {
      if (key.indexOf(INDUSTRY_ALIASES[i].key) !== -1) {
        return { industry: INDUSTRY_ALIASES[i].industry, matched: INDUSTRY_ALIASES[i].key, exact: false, custom: false };
      }
    }
    return { industry: customIndustry(text), matched: null, exact: false, custom: true };
  }

  function detectIndustryByName(raw) {
    var c = findCase(raw);
    if (c) return { industry: INDUSTRY_BY_ID[c.industryId] || genericIndustry(), matched: c.name, source: 'case' };
    var so = findSource(raw);
    if (so) return { industry: INDUSTRY_BY_ID[so.industryId] || genericIndustry(), matched: so.displayName, source: 'source' };
    var brandKey = normalizeKey(cleanBrand(raw));
    var rawKey = normalizeKey(raw);
    var i;
    for (i = 0; i < NAME_KEYWORDS.length; i += 1) {
      var k = NAME_KEYWORDS[i].key;
      if (k && (brandKey.indexOf(k) !== -1 || rawKey.indexOf(k) !== -1)) {
        return { industry: NAME_KEYWORDS[i].industry, matched: NAME_KEYWORDS[i].key, source: 'name' };
      }
    }
    return { industry: genericIndustry(), matched: null, source: 'fallback' };
  }

  function resolveDiagnoseIndustry(raw, industryId) {
    if (industryId && industryId !== 'auto') {
      return { industry: INDUSTRY_BY_ID[industryId] || genericIndustry(), matched: industryId, source: 'manual', custom: false };
    }
    var d = detectIndustryByName(raw);
    return { industry: d.industry, matched: d.matched, source: d.source, custom: d.industry.id === 'generic' };
  }

  function analyzeName(raw, industry) {
    var brand = cleanBrand(raw) || String(raw || '').trim();
    var cjk = brand.match(/[\u3400-\u9fff]/g) || [];
    var latin = brand.match(/[A-Za-z]/g) || [];
    var digits = brand.match(/\d/g) || [];
    var total = cjk.length + latin.length + digits.length;
    var latinOnly = cjk.length === 0 && latin.length > 0;
    var mixed = cjk.length > 0 && latin.length > 0;
    var motifSet = {};
    FAI.MOTIFS.forEach(function (m) { motifSet[m] = true; });
    var motifSeen = {}, motifs = [];
    brand.split('').forEach(function (ch) {
      if (motifSet[ch] && !motifSeen[ch]) { motifSeen[ch] = true; motifs.push(ch); }
    });
    var convSeen = {}, conventionHits = [];
    (industry.conventions || []).forEach(function (w) {
      if (w && brand.indexOf(w) !== -1 && !convSeen[w]) { convSeen[w] = true; conventionHits.push(w); }
    });
    var genSeen = {}, genericHits = [];
    FAI.GENERIC_WORDS.forEach(function (w) {
      if (w && brand.indexOf(w) !== -1 && !genSeen[w]) { genSeen[w] = true; genericHits.push(w); }
    });

    var c;
    if (latinOnly) {
      c = 0.36 + (total <= 6 ? 0.06 : 0.02);
    } else {
      c = 0.36 + Math.min(0.5, motifs.length * 0.12);
      if (total >= 2 && total <= 3) c += 0.04;
      else if (total === 4) c += 0.02;
      if (mixed || digits.length) c -= 0.04;
    }
    c = clamp(c, 0.25, 0.9);

    var s = 0.64;
    if (conventionHits.length) {
      s -= 0.18 + Math.min(0.1, (conventionHits.length - 1) * 0.03);
    } else if (total <= 3) {
      s += 0.06;
    }
    if (total >= 5) s -= 0.05;
    if (!conventionHits.length && genericHits.length) s -= 0.1;
    if (latinOnly) s += 0.02;
    if (mixed) s -= 0.02;
    if (!conventionHits.length && motifs.length) s += 0.03;
    s = clamp(s, 0.25, 0.92);

    var m;
    if (latinOnly) {
      if (total <= 4) m = 0.95;
      else if (total <= 6) m = 0.9;
      else if (total <= 8) m = 0.82;
      else m = 0.72;
      if (digits.length) m -= 0.04;
    } else {
      if (total <= 2) m = 0.96;
      else if (total === 3) m = 0.9;
      else if (total === 4) m = 0.83;
      else if (total === 5) m = 0.75;
      else m = 0.64;
      if (mixed) m -= 0.04;
      if (digits.length) m -= 0.04;
    }
    m = clamp(m, 0.4, 0.98);

    var lengthNote;
    if (latinOnly) {
      lengthNote = '拉丁字母名，在中文语境中多了一层转写摩擦' + (total <= 6 ? '，但短字母串仍可保持低摩擦。' : '，字母串越长，记忆与输入成本越高。');
    } else if (total <= 2) {
      lengthNote = '两字短词，发音与记忆路径短，传播摩擦低。';
    } else if (total === 3) {
      lengthNote = '三字名，记忆成本可接受，仍适合口头传播。';
    } else if (total === 4) {
      lengthNote = '四字名，识别路径变长，需要在节奏上做压缩。';
    } else {
      lengthNote = '五字及以上，跨轮传播衰减会明显加速。';
    }
    if (digits.length) lengthNote += ' 含数字，口头传播容易产生读法差异。';

    return {
      brand: brand, cjk: cjk.length, latin: latin.length, digits: digits.length, total: total,
      latinOnly: latinOnly, mixed: mixed, motifs: motifs,
      conventionHits: conventionHits, genericHits: genericHits,
      c: c, m: m, s: s, lengthNote: lengthNote
    };
  }

  function factorRationales(resultMeta, analysis, industry, factors, mode, caseP, override, prior) {
    var notes = { c: '', m: '', s: '', e: '' };
    if (caseP) {
      notes.c = caseP.cNote || caseP.insight || '';
      notes.m = caseP.mNote || '';
      notes.s = caseP.sNote || '';
      notes.e = caseP.eNote || caseP.summary || '';
    } else {
      if (prior) {
        if (prior.cNote) notes.c = prior.cNote;
        if (prior.sNote) notes.s = prior.sNote;
      }
      if (override) {
        if (override.factors.c) notes.c = override.note;
        if (override.factors.m) notes.m = override.note;
        if (override.factors.s) notes.s = override.note;
        if (override.factors.e) notes.e = override.note;
      }
    }

    var cText;
    if (notes.c) {
      cText = notes.c;
    } else if (analysis.latinOnly) {
      cText = '拉丁字母名在中文语境中缺少天然文化母体，C 受限于跨语境耦合；除非品牌已经在目标圈层中积累了认知资产。';
    } else if (analysis.motifs.length) {
      cText = '命中文化母体线索「' + analysis.motifs.join('、') + '」；它能否被放大，取决于这个词是否已经在大众叙事里被反复使用。';
    } else {
      cText = '没有命中常见文化母体词根，C 按中性偏低处理。自造概念可以很酷，但需要更多叙事成本才能让市场记住。';
    }

    var mText = notes.m || (analysis.lengthNote + ' 低摩擦是基础门槛，不是加分项。');
    var sText;
    if (notes.s) {
      sText = notes.s + ' B_edge 与 S 高度冗余，已按原文合并为 S×B^γ。';
    } else if (analysis.conventionHits.length) {
      sText = '命中行业常规命名词「' + analysis.conventionHits.join('、') + '」，与现有范式距离较近，破缺度受限。B_edge 与 S 已合并处理。';
    } else if (analysis.genericHits.length) {
      sText = '含通用行业后缀「' + analysis.genericHits.join('、') + '」，识别成本新、认知破缺少。B_edge 与 S 已合并处理。';
    } else {
      sText = '未命中「' + industry.label + '」的常见命名范式；短词结构让它具备更高的破缺度。B_edge 与 S 已合并处理。';
    }

    var eText;
    if (notes.e) {
      eText = notes.e;
    } else if (mode === 'venture') {
      eText = 'E₀ 是承诺度，不是事实；先取 0.80 作为情景假设，需用 6–12 个月的行动验证。';
    } else {
      eText = '信息不足，E(t) 先验取 0.60。建议按创始人 IP、品牌一致性、复购率与公开背书手动校准。';
    }

    var psiText = '行业「' + industry.label + '」：' + industry.context;
    if (mode === 'diagnose' && caseP) psiText += ' 原文把该案例放在同一行业势能下，校准点见原文件' + caseP.sourceRound + '。';
    if (caseP && mode === 'venture') psiText += '';

    return { psi: psiText, c: cText, m: mText, s: sText, e: eText };
  }

  function estimate(opts) {
    opts = opts || {};
    var mode = opts.mode === 'venture' ? 'venture' : 'diagnose';
    var rawName = String(opts.rawName || '').trim();
    var industry = opts.industry || null;
    var industryMeta = null;
    if (!industry) {
      if (mode === 'diagnose') {
        industryMeta = resolveDiagnoseIndustry(rawName, opts.industryId);
        industry = industryMeta.industry;
      } else {
        industryMeta = matchIndustryText(opts.industryText || '');
        industry = industryMeta.industry;
      }
    }
    var brand = cleanBrand(rawName) || rawName;
    var caseP = mode === 'diagnose' ? findCase(rawName) : null;
    var override = findSource(rawName);
    var prior = mode === 'venture' ? findPrior(rawName) : null;
    var analysis = analyzeName(rawName, industry);
    var years = opts.years != null && !isNaN(Number(opts.years)) ? Number(opts.years) : (caseP ? caseP.years : (mode === 'venture' ? 3 : 5));
    var factors = {
      psi: industry.psi,
      c: analysis.c,
      m: analysis.m,
      s: analysis.s,
      e: mode === 'venture' ? 0.8 : 0.6
    };
    var sourceTags = [];
    var confidence = '低 · 中性先验';
    var sourceNote = '';
    if (caseP) {
      factors.c = caseP.c; factors.m = caseP.m; factors.s = caseP.s; factors.e = caseP.e;
      confidence = '高 · 原文校准';
      sourceNote = '原文' + caseP.sourceRound + '：' + caseP.summary;
      sourceTags.push('原文校准案例');
      sourceTags.push(caseP.sourceRound || '第5轮');
    } else if (override) {
      ['c', 'm', 's', 'e'].forEach(function (key) {
        if (override.factors[key] != null) {
          if (mode === 'venture' && key === 'e') return;
          factors[key] = override.factors[key];
        }
      });
      confidence = '中高 · 部分原文明示';
      sourceNote = override.note;
      sourceTags.push('原文线索');
    } else if (prior) {
      factors.c = prior.c; factors.m = prior.m; factors.s = prior.s;
      confidence = '中 · 原文候选名';
      sourceNote = prior.note;
      sourceTags.push('原文候选名');
    } else if (mode === 'venture') {
      confidence = industry && industry.id !== 'generic' ? '中低 · 早期推演' : '低 · 中性先验';
      sourceTags.push('启发式估算');
    } else {
      confidence = industry && industry.id !== 'generic' && !industry.custom ? '中 · 启发式' : '低 · 中性先验';
      sourceTags.push('启发式估算');
    }
    if (analysis.motifs.length) sourceTags.push('母体：' + analysis.motifs.slice(0, 3).join('·'));
    if (analysis.conventionHits.length) sourceTags.push('行业词：' + analysis.conventionHits[0]);
    if (analysis.latinOnly) sourceTags.push('拉丁字母名');
    if (analysis.digits) sourceTags.push('含数字');

    var rationales = factorRationales({}, analysis, industry, factors, mode, caseP, override, prior);
    var meta = {
      brand: brand,
      analysis: analysis,
      rationales: rationales,
      caseId: caseP ? caseP.id : null,
      caseName: caseP ? caseP.name : null,
      sourceRound: caseP ? caseP.sourceRound : null,
      sourceNote: sourceNote,
      sourceTags: uniq(sourceTags),
      confidence: confidence,
      autoFactors: JSON.parse(JSON.stringify(factors)),
      autoYears: years,
      industryMeta: industryMeta,
      positioning: opts.positioning || '',
      manual: false
    };
    return {
      mode: mode, rawName: rawName, brand: brand, industry: industry, years: years,
      factors: factors, meta: meta
    };
  }

  function computeScore(factors, years) {
    var f = factors;
    var staticFai = f.psi * f.c * f.m * f.s * f.e;
    var alpha = Math.pow(f.c, 0.7) / (1 + Math.exp(-4 * (f.psi - 0.45)));
    var beta = 0.35;
    var t = Math.max(0, Number(years) || 0);
    var factor = 1 + alpha * (1 - Math.exp(-beta * t));
    var dynamic = staticFai * factor;
    return { static: staticFai, dynamic: dynamic, alpha: alpha, beta: beta, timeFactor: factor };
  }

  /* Transmission-regime layer: it re-scales friction and time, not the name structure. */
  function computeRegimeScore(factors, years, regime) {
    var f = factors || {};
    var tau = regime && isFinite(regime.tau) ? Number(regime.tau) : 1;
    var rho = regime && isFinite(regime.rho) ? Number(regime.rho) : 1;
    var mEff = Math.max(0.05, Math.min(1, Number(f.m) * tau));
    var tEff = Math.max(0, Number(years) || 0) * rho;
    var score = computeScore({ psi: f.psi, c: f.c, m: mEff, s: f.s, e: f.e }, tEff);
    return {
      static: score.static, dynamic: score.dynamic, alpha: score.alpha, beta: score.beta,
      timeFactor: score.timeFactor, mEff: mEff, tEff: tEff, tau: tau, rho: rho
    };
  }

  var PATHS = {
    fast: {
      id: 'fast', label: 'L4→L5 快速跃迁', tone: 'teal',
      summary: '因子同时到位，具备快速跃迁的结构条件。',
      action: '在势能窗口关闭前完成场景锁定，别在高峰期更换符号资产。'
    },
    slow: {
      id: 'slow', label: 'L6→L7 超慢发酵', tone: 'violet',
      summary: '瞬时结构不强，但长期 E(t) 可能把微小涨落焊进新的吸引子盆地。',
      action: '用 5 年以上的时间尺度设计叙事节奏；不要用快启动指标给慢发酵判死刑。'
    },
    broken: {
      id: 'broken', label: 'L4→L5 失败跃迁', tone: 'coral',
      summary: '初始条件可能不错，但后续叙事没有持续喂养，跃迁停在半路。',
      action: '先补叙事，再谈名字：检查产品、承诺与传播是否互相矛盾。'
    },
    ceiling: {
      id: 'ceiling', label: '势能受限 · 先重构品类', tone: 'amber',
      summary: '原赛道的势能上限锁死了名字的放大空间。优先重构品类，而不是继续优化名字。',
      action: '暂停名字优化，先列出 3 个品类重构候选，并估算 Ψ_eff = Ψ_industry × R。'
    },
    build: {
      id: 'build', label: '条件待续 · 用 E(t) 换时间', tone: 'blue',
      summary: '结构尚可，但不构成快速跃迁；需要更长的叙事输入，或者更强的品类重构。',
      action: '把 E(t) 拆成可执行动作，用 3–5 年持续验证，而不是用一次传播做判断。'
    }
  };

  function classifyPath(factors, years, score) {
    if (score.static >= 0.3) return PATHS.fast;
    if (factors.e >= 0.75 && years >= 8) return PATHS.slow;
    if (factors.e < 0.45) return PATHS.broken;
    if (factors.psi < 0.32) return PATHS.ceiling;
    return PATHS.build;
  }

  function weakestFactor(factors, includePsi) {
    var keys = includePsi === false ? ['c', 'm', 's', 'e'] : ['psi', 'c', 'm', 's', 'e'];
    var best = keys[0];
    for (var i = 1; i < keys.length; i += 1) {
      if (factors[keys[i]] < factors[best]) best = keys[i];
    }
    return best;
  }

  function factorInfo(key) {
    for (var i = 0; i < FACTORS.length; i += 1) if (FACTORS[i].key === key) return FACTORS[i];
    return null;
  }

  function factorAdvice(key) {
    var map = {
      psi: { title: '先动品类边界', body: '当前 Ψ 是结构天花板。在这个赛道里，即使其他四个因子全部拉满，静态 FAI 的上限也只有 Ψ。先做品类重构，再用名字锁定。' },
      c: { title: '找到文化母体', body: '不要只造新概念。为名字寻找一个已经存在于集体认知中的母体，并让名字的“跳出去”恰好踩在它上面。' },
      m: { title: '压缩传播摩擦', body: '更短、更口语、零转写误差。发音、拼写、输入与搜索，任何一次歧义都会让传播衰减。' },
      s: { title: '制造认知破缺', body: '制造一个可一眼识别的命名破缺，同时保持与熟悉母体的耦合。S 与 C 天然矛盾，最优解在交叉点。' },
      e: { title: '先验证 E(0)', body: '把名字承诺写成一个可执行动作，并从第一天起反复兑现。没有叙事输入，静态条件再好也会漏气。' }
    };
    return map[key] || map.e;
  }

  function scoreBand(staticScore) {
    if (staticScore >= 0.35) return { label: '强', tone: 'teal' };
    if (staticScore >= 0.18) return { label: '中', tone: 'blue' };
    if (staticScore >= 0.08) return { label: '弱', tone: 'amber' };
    return { label: '极弱', tone: 'coral' };
  }

  function buildTags(result) {
    var tags = (result.meta.sourceTags || []).slice();
    if (result.manual) tags.unshift('手动校准');
    return tags;
  }

  function buildDiagnoseActions(result) {
    var weak = weakestFactor(result.factors, true);
    var info = factorInfo(weak);
    var advice = factorAdvice(weak);
    var actions = [];
    if (weak === 'psi') {
      actions.push({
        title: '先换框架，再优化名字', tag: '战略',
        body: '当前 Ψ 是最大约束。先列出 3 个品类重构候选，估算 R 与 Ψ_eff；在旧框架里继续调名字，收益会被天花板吞掉。'
      });
    } else {
      actions.push({
        title: advice.title + '（' + info.symbol + '）', tag: '因子',
        body: '当前最弱因子是 ' + info.label + '（' + fmt(result.factors[weak]) + '）。' + advice.body
      });
    }
    actions.push({
      title: '沿着「' + result.path.label + '」行动', tag: '路径',
      body: result.path.action
    });
    actions.push({
      title: '6–12 个月后重新校准 E(t)', tag: '时间',
      body: '用创始人 IP、产品一致性、复购与公开叙事重新评估 E(t)。名字的意义不是一次性设计出来的，而是被持续喂养出来的。'
    });
    return actions;
  }

  function buildProcess(result) {
    var f = result.factors;
    var s = result.score;
    var stage = stageForPsi(f.psi);
    var rat = result.meta.rationales;
    var t = result.years;
    var steps = [];
    if (result.mode === 'diagnose') {
      steps.push({
        title: '锁定起点', source: '贯穿全文',
        paragraphs: [
          '「' + result.rawName + '」不是一份尚未选择的候选，而是一个已经公开传播的符号。名字选择属于 L7 决策：不可逆、具身代价、框架依赖。本工具只能诊断它已经进入的场，不能替它重选一次名字。',
          '所属行业：' + result.industry.label + '。' + (result.meta.caseName ? '该名称命中原文校准案例「' + result.meta.caseName + '」，因子数值以原文件第5轮为准。' : '品牌词识别为「' + result.brand + '」。')
        ]
      });
      steps.push({
        title: '评估场势能 Ψ', source: '第2轮',
        paragraphs: [
          'Ψ = ' + fmt(f.psi) + '，' + stage.label + '。',
          rat.psi,
          'Ψ 被原文视为权重最高、企业最难改变的因子。若 Ψ 低，名字的优化空间会被赛道天花板锁死；此时真正该动的是品类边界（Ψ_eff = Ψ_industry × R）。'
        ]
      });
      steps.push({
        title: '拆解符号结构', source: '第2轮 / 第4轮',
        paragraphs: [
          'C = ' + fmt(f.c) + '：' + rat.c,
          'M⁻¹ = ' + fmt(f.m) + '：' + rat.m,
          'S×B^γ = ' + fmt(f.s) + '：' + rat.s
        ]
      });
      steps.push({
        title: '计算瞬时结构', source: '第3轮',
        paragraphs: [
          '代入乘积：' + fmt(f.psi) + ' × ' + fmt(f.c) + ' × ' + fmt(f.m) + ' × ' + fmt(f.s) + ' × ' + fmt(f.e) + ' = ' + fmt(s.static) + '。',
          '乘积意味着任一因子趋近 0，整体效果都会归零。这是所有环节同时成立的约束：不是求平均，而是每一个环节都不能缺席。'
        ]
      });
      steps.push({
        title: '加入时间项', source: '第5轮 / 第6轮',
        paragraphs: [
          'E(t) = ' + fmt(f.e) + '，存续 ' + t + ' 年。按原文，FAI_dynamic = FAI_static × [1 + α(1 − e^(−βt))]；α 不是常数，而是 C 与 Ψ 的函数。本工具采用代理 α = C^0.7 / (1 + e^(−4(Ψ−0.45))) = ' + fmt(s.alpha) + '，β = 0.35。',
          'FAI(t) = ' + fmt(s.static) + ' × [1 + ' + fmt(s.alpha) + ' × (1 − e^(−0.35 × ' + t + '))] = ' + fmt(s.dynamic) + '。',
          '该参数设定仅用于方向性演示，不是历史拟合。原文也承认样本量太小，α 只能停留在贝叶斯校准的层次。'
        ]
      });
      steps.push({
        title: '判定路径', source: '第5轮 / 贯穿全文',
        paragraphs: [
          result.path.label + '：' + result.path.summary,
          (result.meta.caseName ? '原文对「' + result.meta.caseName + '」的判断：' + result.meta.sourceNote.replace(/^原文[^：]+：/, '') : '模型能解释快启动，难以解释慢发酵。低静态分不等于品牌失败；如果 E(t) 足够持久，时间积分仍在继续。'),
          '残差就是真正的 L7。模型看不到的部分，正是它试图用来解释的面。'
        ]
      });
    } else {
      steps.push({
        title: '评估 Ψ', source: '第7轮',
        paragraphs: [
          '「' + result.industry.label + '」的 Ψ 先验为 ' + fmt(f.psi) + '，处于「' + stage.label + '」。' + result.industry.context,
          '先回答一个问题：这个赛道的天花板，值不值得你在里面优化名字？如果 Ψ 低，答案通常是否定的。'
        ]
      });
      steps.push({
        title: '构建 C-landscape', source: '第7轮',
        paragraphs: [
          '当前名字「' + result.brand + '」的 C = ' + fmt(f.c) + '。' + rat.c,
          '先列出所有高耦合的文化母体，再谈候选名。最优解不是完全跳出去，而是跳出去的那一步恰好踩在一个已有的文化母体上。'
        ]
      });
      steps.push({
        title: '枚举 S×B_edge 候选', source: '第4轮 / 第7轮',
        paragraphs: [
          'S = ' + fmt(f.s) + '。' + rat.s,
          'S 和 C 天然矛盾：太贴行业命名范式会缺乏破缺，太跳又会失去耦合。你要找的是两者的交叉点。'
        ]
      });
      steps.push({
        title: '过滤 M⁻¹', source: '第7轮',
        paragraphs: [
          'M⁻¹ = ' + fmt(f.m) + '。' + rat.m,
          '发音、拼写、输入、搜索，任何一次转写误差都会让传播衰减。低摩擦是基础门槛，不是加分项。'
        ]
      });
      steps.push({
        title: '排序与收缩', source: '第7轮',
        paragraphs: [
          '当前名字「' + result.brand + '」的静态 FAI = ' + fmt(s.static) + '，FAI(t) = ' + fmt(s.dynamic) + '（E₀ = ' + fmt(f.e) + '，t = ' + t + ' 年）。',
          '原文的诚实用法是：用 FAI 把 100 个候选缩到 3–5 个，然后关掉电脑，用直觉做终选。模型负责排除，不负责拍板。'
        ]
      });
      steps.push({
        title: '验证 E(0)', source: '第7轮 / 第11轮',
        paragraphs: [
          'E₀ = ' + fmt(f.e) + ' 是假设，不是事实。' + rat.e,
          '从第一天起，创始人能否为这个名字持续提供叙事一致性？这决定名字是被市场噪声吞没，还是被锁进新的吸引子盆地。'
        ]
      });
    }
    return steps;
  }

  function buildReframes(result) {
    var paths = result.industry.reframes || [];
    var f = result.factors;
    var out = [];
    paths.forEach(function (p, i) {
      var psiLow = clamp(f.psi * p.r[0], 0, 0.95);
      var psiHigh = clamp(f.psi * p.r[1], 0, 0.95);
      var lowScore = computeScore({ psi: psiLow, c: f.c, m: f.m, s: f.s, e: f.e }, result.years);
      var highScore = computeScore({ psi: psiHigh, c: f.c, m: f.m, s: f.s, e: f.e }, result.years);
      out.push({
        index: i + 1, title: p.title, desc: p.desc, r: p.r,
        psi: [psiLow, psiHigh], fai: [lowScore.dynamic, highScore.dynamic],
        examples: p.examples || [], requires: p.requires || '', reference: p.reference || '',
        isSource: !!p.reference
      });
    });
    return out;
  }

  function positioningHasReframeHint(text) {
    if (!text) return false;
    var hints = ['青少年', '课堂', '教育', '体育', '跨学科', '社交推理', '拜占庭', '推理', '出海', '沉浸', '场景', 'Agent', '智能体'];
    return hints.some(function (h) { return String(text).indexOf(h) !== -1; });
  }

  function buildVerdict(result) {
    var f = result.factors;
    var psi = f.psi;
    var s = result.score;
    var positioning = result.meta.positioning || '';
    var framework;
    var kicker;
    var headline;
    var body;
    if (psi < 0.35) {
      kicker = 'FRAMEWORK FIRST';
      headline = '先换框架，再换名字。';
      framework = positioningHasReframeHint(positioning)
        ? '定位已在尝试 L4→L5 跃迁：从旧赛道换到新场景。接下来要验证真实场景，而不是继续换名字。'
        : '定位仍在旧框架内（L4）。先换框架，再换名字。';
      var threshold = 0.35 / psi;
      body = '在「' + result.industry.label + '」里，Ψ ≈ ' + fmt(psi) + '。即使 C、M⁻¹、S、E 全部拉满，静态 FAI 的上限也只有 ' + fmt(psi) + '；要把 Ψ_eff 抬到 0.35 以上，R 至少要到 ' + fmt(threshold) + '。原文的判断很直接：这类赛道里，名字的优化空间被天花板锁死。';
    } else if (psi >= 0.65) {
      kicker = 'WINDOW OPEN';
      headline = '势能窗口已开，别让叙事跟不上。';
      framework = '时机窗口已经打开（L7）；名字与叙事需要尽快锁定一个具体场景。';
      body = 'Ψ ≈ ' + fmt(psi) + '，窗口确实存在。窗口期会把 C、S、E 的差异迅速放大；当前名字的 FAI(t) 为 ' + fmt(s.dynamic) + '。接下来要验证的不是“名字够不够酷”，而是它能否被持续喂养。';
    } else if (positioningHasReframeHint(positioning)) {
      kicker = 'CATEGORY REFRAMED';
      headline = '品类已经重定义，接下来是锁定场景。';
      framework = '定位已指向 L4→L5 跃迁；下一步要验证真实场景与 E(0)，而不是继续换名字。';
      body = 'Ψ ≈ ' + fmt(psi) + '，新品类已经给出了一个更高的势能读数。但 R 不是口号：需要一个可验证的场景、一群愿意反复使用的人，以及能持续喂养名字的叙事。当前名字的 FAI(t) 为 ' + fmt(s.dynamic) + '。';
    } else {
      kicker = 'CATEGORY IN MOTION';
      headline = '有势能，但还没有站到清晰的品类上。';
      framework = '成长赛道（L4–L5）；品类重构仍是把 Ψ 再抬一格的主要手段。';
      body = 'Ψ ≈ ' + fmt(psi) + '，有重构空间，但还可以再抬一格。当前名字的 FAI(t) 为 ' + fmt(s.dynamic) + '；如果没有清晰的人群/场景，名字只会停留在 L4 的装饰层。';
    }
    var chips = [];
    chips.push({ label: 'Ψ ' + fmt(psi) + ' · ' + stageForPsi(psi).label, tone: psi < 0.35 ? 'coral' : psi >= 0.65 ? 'teal' : 'blue' });
    chips.push({ label: 'C ' + fmt(f.c) + ' · ' + (f.c < 0.55 ? '母体弱' : f.c < 0.75 ? '可耦合' : '强耦合'), tone: f.c < 0.55 ? 'amber' : 'violet' });
    chips.push({ label: 'S ' + fmt(f.s) + ' · ' + (f.s < 0.55 ? '贴近范式' : '有破缺'), tone: f.s < 0.55 ? 'amber' : 'pink' });
    if (f.m < 0.78) chips.push({ label: 'M⁻¹ ' + fmt(f.m) + ' · 摩擦偏高', tone: 'blue' });
    chips.push({ label: 'E₀ ' + fmt(f.e) + (f.e < 0.7 ? ' · 承诺待验证' : ' · 承诺假设'), tone: f.e < 0.7 ? 'amber' : 'amber' });
    return { kicker: kicker, headline: headline, body: body, framework: framework, chips: chips };
  }

  function buildPriorities(result) {
    var f = result.factors;
    var psi = f.psi;
    var out = [];
    if (psi < 0.35) {
      var first = result.industry.reframes && result.industry.reframes[0];
      if (first) {
        out.push({
          tag: '重设分岔点', title: '先验证「' + first.title + '」',
          body: '这是把 Ψ 抬出天花板的现实路径（R ' + first.r[0].toFixed(1) + '–' + first.r[1].toFixed(1) + '）。先做一个小规模场景验证，再决定名字；改名不能替代这一步。'
        });
      }
    } else {
      out.push({
        tag: '锁定场景', title: '先锁定一个高频场景',
        body: '原文第11轮的判断：真正瓶颈从来不是名字，而是场景选择。把名字放进一个具体的人群、场景与仪式里，再谈传播。'
      });
    }
    var weak = weakestFactor(f, false);
    var info = factorInfo(weak);
    var advice = factorAdvice(weak);
    out.push({ tag: '改写结构', title: advice.title + '（' + info.symbol + '）', body: '当前最弱的结构因子是 ' + info.label + '（' + fmt(f[weak]) + '）。' + advice.body });
    out.push({
      tag: '兑现承诺', title: '把 E(0) 变成可检查的动作',
      body: '你能否从第一天起持续用产品、内容和公开行为喂养这个名字？把 E(0) 从假设变成 6–12 个月可检查的动作，再决定是否加码传播。'
    });
    return out;
  }

  function buildConclusion(result) {
    var f = result.factors;
    var s = result.score;
    var paragraphs = [];
    var title = result.mode === 'venture' ? result.verdict.headline : result.path.label;
    if (result.mode === 'venture') {
      paragraphs.push('当前名字「' + result.brand + '」的静态 FAI = ' + fmt(s.static) + '，在 E₀ = ' + fmt(f.e) + '、t = ' + result.years + ' 年的情景下 FAI(t) = ' + fmt(s.dynamic) + '。' + result.path.summary);
      paragraphs.push(result.verdict.framework + ' ' + (f.psi < 0.35 ? '不要继续在旧框架里追求更精致的名字。' : '把品类、场景与名字放在同一张图上，再决定优先级。'));
    } else {
      paragraphs.push('按当前因子，' + result.rawName + ' 的静态 FAI = ' + fmt(s.static) + '，FAI(t) = ' + fmt(s.dynamic) + '（t = ' + result.years + ' 年）。' + result.path.summary);
      if (result.meta.caseName) {
        paragraphs.push('原文校准案例「' + result.meta.caseName + '」的判断：' + result.meta.sourceNote.replace(/^原文[^：]+：/, '') + ' 这条路径不是给所有品牌的价值判决，而是对“命名与时间结构”的诊断。');
      }
      if (result.path.id === 'slow') {
        paragraphs.push('注意：模型会系统性低估慢发酵品牌。低静态分不等于失败；当 E(t) 足够持久时，时间积分仍在继续。');
      } else if (result.path.id === 'broken') {
        paragraphs.push('这是一个“有结构、缺喂养”的样本：名字给过承诺，但 L6 没有接住。下一步的重点不是换一个更响亮的名字，而是补上叙事一致性。');
      } else if (result.path.id === 'ceiling') {
        paragraphs.push('名字不是第一矛盾。先动品类边界，再回来选名字；否则你只是在旧框架里找一个更精致的局部最优。');
      } else if (result.path.id === 'fast') {
        paragraphs.push('结构条件已经齐备。接下来的风险不是名字，而是高峰期换符号、承诺漂移，以及势能窗口关闭。');
      }
    }
    return {
      title: title, paragraphs: paragraphs,
      actions: result.mode === 'venture' ? result.priorities.map(function (p) { return { title: p.title, body: p.body, tag: p.tag }; }) : result.actions,
      caveat: FAI.FOOTNOTES.limit
    };
  }

  function buildResult(input) {
    input = input || {};
    var mode = input.mode === 'venture' ? 'venture' : 'diagnose';
    var meta = input.meta || {};
    var factors = input.factors || meta.autoFactors || { psi: 0.5, c: 0.5, m: 0.8, s: 0.6, e: 0.6 };
    var years = input.years != null ? Number(input.years) : (meta.autoYears != null ? meta.autoYears : (mode === 'venture' ? 3 : 5));
    var rawName = String(input.rawName || '').trim();
    var brand = input.brand || meta.brand || cleanBrand(rawName) || rawName;
    var industry = input.industry || (INDUSTRY_BY_ID[meta.industryId] || genericIndustry());
    var score = computeScore(factors, years);
    var path = classifyPath(factors, years, score);
    var result = {
      mode: mode, rawName: rawName, brand: brand, industry: industry, factors: factors, years: years,
      score: score, path: path, meta: meta
    };
    var auto = meta.autoFactors;
    var manual = false;
    if (auto) {
      FACTORS.forEach(function (fi) { if (Math.abs(Number(auto[fi.key]) - Number(factors[fi.key])) > 0.005) manual = true; });
    }
    if (meta.autoYears != null && Math.abs(Number(meta.autoYears) - Number(years)) > 0.001) manual = true;
    result.manual = manual;
    result.confidence = manual ? '手动校准' : (meta.confidence || '启发式估算');
    result.tags = buildTags(result);
    result.scoreBand = scoreBand(score.static);
    result.process = buildProcess(result);
    if (mode === 'venture') {
      result.verdict = buildVerdict(result);
      result.reframes = buildReframes(result);
      result.priorities = buildPriorities(result);
      result.actions = result.priorities.map(function (p) { return { title: p.title, body: p.body, tag: p.tag }; });
    } else {
      result.actions = buildDiagnoseActions(result);
    }
    result.conclusion = buildConclusion(result);
    return result;
  }

  function formatDate(d) {
    d = d || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function buildMarkdown(result) {
    var lines = [];
    var isVenture = result.mode === 'venture';
    lines.push('# FAI LAB · ' + (isVenture ? '创业命名建议书' : '企业品牌诊断报告'));
    lines.push('');
    lines.push('- 生成时间：' + formatDate(new Date()));
    lines.push('- 名称：' + result.rawName);
    lines.push('- 行业：' + result.industry.label);
    lines.push('- 模式：' + (isVenture ? '创业命名推演' : '现有企业诊断'));
    if (result.meta.positioning) lines.push('- 一句话定位：' + result.meta.positioning);
    lines.push('');
    lines.push('## 结论摘要');
    lines.push('');
    lines.push('- 静态 FAI：' + fmt(result.score.static));
    lines.push('- 时间修正 FAI(t)：' + fmt(result.score.dynamic) + '（t = ' + result.years + ' 年，α = ' + fmt(result.score.alpha) + '）');
    lines.push('- 路径：' + result.path.label + ' · ' + result.path.summary);
    lines.push('- 结构信号：' + result.scoreBand.label + '；评估置信度：' + result.confidence);
    lines.push('');
    lines.push('## 五因子数据');
    lines.push('');
    lines.push('| 因子 | 数值 | 原文定位 | 判断 |');
    lines.push('|---|---|---|---|');
    FACTORS.forEach(function (f) {
      lines.push('| ' + f.symbol + ' ' + f.label + ' | ' + fmt(result.factors[f.key]) + ' | ' + f.level + ' | ' + result.meta.rationales[f.key].replace(/\n/g, ' ') + ' |');
    });
    lines.push('');
    if (isVenture) {
      lines.push('## 关键判断');
      lines.push('');
      lines.push('**' + result.verdict.headline + '**');
      lines.push('');
      lines.push(result.verdict.body);
      lines.push('');
      lines.push('框架位置：' + result.verdict.framework);
      lines.push('');
      lines.push('## 品类重构候选');
      lines.push('');
      result.reframes.forEach(function (r) {
        lines.push('### R' + r.index + ' · ' + r.title);
        lines.push('');
        lines.push(r.desc);
        lines.push('');
        lines.push('- R 估算：' + r.r[0].toFixed(1) + '–' + r.r[1].toFixed(1));
        lines.push('- Ψ_eff：' + fmt(r.psi[0]) + '–' + fmt(r.psi[1]));
        lines.push('- FAI(t)：' + fmt(r.fai[0]) + '–' + fmt(r.fai[1]));
        if (r.examples && r.examples.length) lines.push('- 原文候选名：' + r.examples.join('、'));
        if (r.reference) lines.push('- 依据：' + r.reference);
        if (r.requires) lines.push('- 前提：' + r.requires);
        lines.push('');
      });
    }
    lines.push('## 推演过程');
    lines.push('');
    result.process.forEach(function (step, i) {
      lines.push('### ' + (i + 1) + '. ' + step.title + '（' + step.source + '）');
      lines.push('');
      step.paragraphs.forEach(function (p) { lines.push(p); lines.push(''); });
    });
    lines.push('## 结论');
    lines.push('');
    lines.push('**' + result.conclusion.title + '**');
    lines.push('');
    result.conclusion.paragraphs.forEach(function (p) { lines.push(p); lines.push(''); });
    lines.push('### 下一步动作');
    lines.push('');
    result.conclusion.actions.forEach(function (a, i) { lines.push((i + 1) + '. ' + a.title + '：' + a.body); });
    lines.push('');
    lines.push('> ' + FAI.FOOTNOTES.limit);
    lines.push('');
    lines.push('> ' + FAI.FOOTNOTES.calibration);
    lines.push('');
    lines.push('生成工具：FAI LAB · 品牌涨落实验室');
    return lines.join('\n');
  }

  // expose API
  ENGINE.clamp = clamp;
  ENGINE.fmt = fmt;
  ENGINE.normalizeKey = normalizeKey;
  ENGINE.cleanBrand = cleanBrand;
  ENGINE.factorInfo = factorInfo;
  ENGINE.stageForPsi = stageForPsi;
  ENGINE.matchIndustryText = matchIndustryText;
  ENGINE.resolveDiagnoseIndustry = resolveDiagnoseIndustry;
  ENGINE.detectIndustryByName = detectIndustryByName;
  ENGINE.findCase = findCase;
  ENGINE.findSource = findSource;
  ENGINE.findPrior = findPrior;
  ENGINE.analyzeName = analyzeName;
  ENGINE.estimate = estimate;
  ENGINE.computeScore = computeScore;
  ENGINE.computeRegimeScore = computeRegimeScore;
  ENGINE.buildResult = buildResult;
  ENGINE.buildMarkdown = buildMarkdown;
  ENGINE.weakestFactor = weakestFactor;
  ENGINE.factorAdvice = factorAdvice;
  ENGINE.scoreBand = scoreBand;
  ENGINE.formatDate = formatDate;
  ENGINE.INDUSTRY_BY_ID = INDUSTRY_BY_ID;
  ENGINE.PATHS = PATHS;
  FAI.engine = ENGINE;

})(window);
