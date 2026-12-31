/* FAI LAB — English data layer, result englishization, and UI translation helpers */
(function (global) {
  'use strict';

  var FAI = global.FAI;
  var E = FAI && FAI.engine;
  var T = global.FAI_EN;
  if (!FAI || !E || !T) return;

  var EN = FAI.EN = T;
  var FACTORS = FAI.FACTORS;

  EN.attrs = {
    '例如：青禾 / 星禾 / 远山': 'e.g. Qinghe / Xinghe / Yuanshan',
    '例如：青禾 / 禾木 / 星禾': 'e.g. Qinghe / Hemu / Xinghe',
    '例如：AI 应用 / 教育 / 消费品牌': 'e.g. AI applications / education / consumer brands',
    '例如：面向都市家庭的日常茶饮品牌': 'e.g. an everyday tea brand for urban households'
  };

  function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function fmt(v, d) { return E.fmt(v, d == null ? 2 : d); }

  /* English aliases for the mixed Chinese data layer. */
  FAI.CASES.forEach(function (c) {
    var en = T.cases[c.id];
    if (!en) return;
    (en.aliases || []).forEach(function (alias) {
      if ((c.aliases || []).indexOf(alias) === -1) (c.aliases = c.aliases || []).push(alias);
    });
  });
  Object.keys(T.sourceAliases).forEach(function (enName) {
    var zh = T.sourceAliases[enName];
    var c = FAI.SOURCE_OVERRIDES[zh];
    if (c) (c.aliases = c.aliases || []).push(enName);
  });
  Object.keys(T.priorAliases).forEach(function (enName) {
    var zh = T.priorAliases[enName];
    var p = FAI.STARTUP_PRIORS[zh];
    if (p) (p.aliases = p.aliases || []).push(enName);
  });

  function priorKey(raw) {
    var key = norm(raw);
    if (!key) return null;
    var english = T.priorAliases[key];
    if (english) return english;
    if (FAI.STARTUP_PRIORS[raw]) return raw;
    // display name (e.g. "Qinghe") → Chinese key
    var found = Object.keys(T.priors).filter(function (zh) { return norm(T.priors[zh].name) === key; })[0];
    return found || null;
  }
  function sourceKey(raw) {
    var key = norm(raw);
    if (T.sourceAliases[raw]) return T.sourceAliases[raw];
    var english = T.sourceAliases[Object.keys(T.sourceAliases).filter(function (en) { return norm(en) === key; })[0]];
    if (english) return english;
    if (FAI.SOURCE_OVERRIDES[raw]) return raw;
    return null;
  }
  function caseKey(raw) {
    var key = norm(raw);
    if (T.caseAliases[raw]) return T.caseAliases[raw];
    if (FAI.CASES.filter(function (c) { return c.id === key || norm(c.name) === key || (c.aliases || []).some(function (a) { return norm(a) === key; }); })[0]) {
      var c = FAI.CASES.filter(function (x) { return x.id === key || norm(x.name) === key || (x.aliases || []).some(function (a) { return norm(a) === key; }); })[0];
      return c.id;
    }
    return null;
  }

  EN.displayName = function (raw, meta) {
    meta = meta || {};
    if (meta.caseId && T.cases[meta.caseId]) return T.cases[meta.caseId].name;
    var pk = priorKey(raw);
    if (pk && T.priors[pk]) return T.priors[pk].name;
    var sk = sourceKey(raw);
    if (sk && T.sourceOverrides[sk]) return T.sourceOverrides[sk].displayName;
    if (T.displayNames[raw]) return T.displayNames[raw];
    return raw;
  };

  EN.industryFor = function (zhIndustry) {
    var id = zhIndustry && zhIndustry.id;
    var core = id && T.industries[id];
    var label = T.industryLabels[id] || (zhIndustry && zhIndustry.label) || T.industryLabels.generic;
    var context = core ? core.context : T.genericContext;
    var reframes = (core ? core.reframes : T.industries.generic.reframes).map(function (r, i) {
      return {
        title: r.title, desc: r.desc, r: r.r, requires: r.requires || '', reference: r.reference || '',
        examples: r.examples || [], isSource: !!r.reference, index: i + 1
      };
    });
    return {
      id: id, label: label, psi: zhIndustry && zhIndustry.psi, custom: zhIndustry && zhIndustry.custom,
      context: context, reframes: reframes
    };
  };

  EN.matchIndustry = function (text) {
    var key = norm(text);
    if (!key) return { industry: FAI.INDUSTRIES.filter(function (i) { return i.id === 'generic'; })[0], matched: null, custom: false };
    var best = null;
    Object.keys(T.industryLabels).forEach(function (id) {
      var candidates = [T.industryLabels[id]].concat(T.industryAliases[id] || []);
      candidates.forEach(function (candidate) {
        var ck = norm(candidate);
        if (!ck) return;
        if (key === ck || key.indexOf(ck) !== -1) {
          if (!best || ck.length > best.key.length) best = { id: id, key: ck, matched: candidate };
        }
      });
    });
    if (best) {
      var zh = FAI.INDUSTRIES.filter(function (i) { return i.id === best.id; })[0];
      return { industry: zh, matched: best.matched, custom: false };
    }
    var generic = FAI.INDUSTRIES.filter(function (i) { return i.id === 'generic'; })[0];
    var custom = {
      id: 'custom-en', custom: true, label: String(text || 'Custom category').trim(), psi: 0.5,
      aliases: [], nameKeywords: [], context: T.genericContext, conventions: generic.conventions,
      reframes: T.industries.generic.reframes
    };
    return { industry: custom, matched: null, custom: true };
  };

  EN.industryLabel = function (id) { return T.industryLabels[id] || (FAI.INDUSTRIES.filter(function (i) { return i.id === id; })[0] || {}).label || id; };

  function caseEn(zh) { return zh.meta.caseId ? T.cases[zh.meta.caseId] : null; }
  function priorEn(zh) {
    var pk = priorKey(zh.rawName);
    return pk ? T.priors[pk] : null;
  }
  function sourceEn(zh) {
    var sk = sourceKey(zh.rawName);
    return sk ? T.sourceOverrides[sk] : null;
  }

  function sourceNoteEn(zh) {
    var c = caseEn(zh); if (c && c.sourceNote) return c.sourceNote;
    var p = priorEn(zh); if (p && p.note) return p.note;
    var s = sourceEn(zh); if (s && s.note) return s.note;
    return '';
  }

  function rationalesEn(zh) {
    var f = zh.factors, a = zh.meta.analysis || {};
    var ind = EN.industryFor(zh.industry);
    var c = caseEn(zh), p = priorEn(zh), o = sourceEn(zh);
    var cText, mText, sText, eText;
    var motifs = a.motifs || [];
    var conventions = a.conventionHits || [];
    var genericHits = a.genericHits || [];
    if (c) {
      cText = c.cNote; mText = c.mNote; sText = c.sNote; eText = c.eNote;
    } else {
      var oNotes = o && o.factorNotes || {};
      cText = oNotes.c || (p && p.cNote) || (a.latinOnly
        ? 'A Latin-letter name has no natural cultural motif in a Chinese context; its C depends on cross-context coupling, unless it has already accumulated recognition inside the target circle.'
        : (motifs.length
          ? 'It hits cultural motifs: ' + motifs.join(', ') + '. Whether they amplify depends on how often those words already circulate in public narrative.'
          : 'No common cultural motif was detected; C is treated as low-neutral. An invented concept can be cool, but it needs more narrative cost to be remembered.'));
      if (oNotes.m) {
        mText = oNotes.m;
      } else {
        var mBase;
        if (a.latinOnly) mBase = 'A Latin-letter name adds transliteration friction in Chinese; a short string can still keep friction low.';
        else if (a.total <= 2) mBase = 'A two-character word has a short pronunciation and memory path; transmission friction is low.';
        else if (a.total === 3) mBase = 'A three-character name has acceptable memory cost and travels well in speech.';
        else if (a.total === 4) mBase = 'A four-character name lengthens recognition; rhythm needs compression.';
        else mBase = 'Five characters or more accelerate decay across rounds of transmission.';
        mText = mBase + (a.digits ? ' Digits invite divergent spoken readings.' : '');
      }
      sText = oNotes.s || (p && p.sNote) || (conventions.length
        ? 'It uses convention words from the industry (' + conventions.join(', ') + '); distance from the default paradigm is small, so the break is limited.'
        : (genericHits.length
          ? 'It contains a generic industry suffix (' + genericHits.join(', ') + '); recognition is fast but the cognitive break is small.'
          : 'It does not hit the common naming conventions of ' + ind.label + '; the short form gives it a higher break.'));
      eText = oNotes.e || (zh.mode === 'venture'
        ? 'E₀ is a commitment, not a fact; 0.80 is a scenario assumption that must be validated in 6–12 months.'
        : 'Data is insufficient; E(t) is set to a neutral prior. Calibrate it with founder IP, brand consistency, repeat purchase and public endorsement.');
    }
    var psiText = 'Industry "' + ind.label + '": ' + ind.context;
    return { psi: psiText, c: cText, m: mText, s: sText, e: eText };
  }

  function computeProcess(zh, result) {
    var f = zh.factors, s = zh.score, ind = result.industry, rat = result.meta.rationales;
    var stage = stageFor(f.psi);
    var t = zh.years;
    var steps = [];
    if (zh.mode === 'diagnose') {
      steps.push({
        title: 'Locking the starting point', source: 'Throughout',
        paragraphs: [
          '“' + result.rawName + '” is not an unselected candidate; it is a symbol that has already become public. Name choice is an L7 decision: irreversible, embodied and framework-dependent. This tool can diagnose the field it has entered, not choose a new name for it.',
          'Industry: ' + ind.label + '. ' + (result.meta.caseName ? 'This name maps to the source-calibrated case “' + result.meta.caseName + '”; factor values come from Round 5.' : 'The brand word is read as “' + result.brand + '”.')
        ]
      });
      steps.push({
        title: 'Assessing field potential Ψ', source: 'Round 2',
        paragraphs: [
          'Ψ = ' + fmt(f.psi) + ', ' + stage.label + '.',
          rat.psi,
          'The source treats Ψ as the highest-weight factor and the one a company can least change. If Ψ is low, a name’s optimization space is locked by the category ceiling; the real lever is the category boundary (Ψ_eff = Ψ_industry × R).'
        ]
      });
      steps.push({
        title: 'Breaking down the symbol', source: 'Rounds 2 / 4',
        paragraphs: [
          'C = ' + fmt(f.c) + ': ' + rat.c,
          'M⁻¹ = ' + fmt(f.m) + ': ' + rat.m,
          'S×B^γ = ' + fmt(f.s) + ': ' + rat.s
        ]
      });
      steps.push({
        title: 'Instant structure', source: 'Round 3',
        paragraphs: [
          'Substitute the product: ' + fmt(f.psi) + ' × ' + fmt(f.c) + ' × ' + fmt(f.m) + ' × ' + fmt(f.s) + ' × ' + fmt(f.e) + ' = ' + fmt(s.static) + '.',
          'A product means any factor approaching zero collapses the whole effect. It is not an average; every link must hold at once.'
        ]
      });
      steps.push({
        title: 'Adding the time term', source: 'Rounds 5 / 6',
        paragraphs: [
          'E(t) = ' + fmt(f.e) + ', over ' + t + ' years. In the source, FAI_dynamic = FAI_static × [1 + α(1 − e^(−βt))]; α is not a constant but a function of C and Ψ. This tool uses the proxy α = C^0.7 / (1 + e^(−4(Ψ−0.45))) = ' + fmt(s.alpha) + ', β = 0.35.',
          'FAI(t) = ' + fmt(s.static) + ' × [1 + ' + fmt(s.alpha) + ' × (1 − e^(−0.35 × ' + t + '))] = ' + fmt(s.dynamic) + '.',
          'These parameters are directional demonstration settings, not a historical fit. The source itself admits the sample is too small for α to be more than a Bayesian calibration.'
        ]
      });
      steps.push({
        title: 'Path judgment', source: 'Round 5 / throughout',
        paragraphs: [
          result.path.label + ': ' + result.path.summary,
          result.meta.sourceNote ? 'The source note on “' + result.meta.caseName + '”: ' + result.meta.sourceNote : 'The model explains fast starts better than slow fermentation. A low static score is not a verdict of failure; if E(t) persists, time integration is still running.',
          'The residual is the true L7. What the model cannot see is the very surface it tries to explain.'
        ]
      });
    } else {
      steps.push({
        title: 'Assess Ψ', source: 'Round 7',
        paragraphs: [
          '"' + ind.label + '" has a prior Ψ of ' + fmt(f.psi) + ', in the stage "' + stage.label + '". ' + ind.context,
          'First question: is this ceiling worth optimizing a name inside? If Ψ is low, the usual answer is no.'
        ]
      });
      steps.push({
        title: 'Build the C-landscape', source: 'Round 7',
        paragraphs: [
          'The current name "' + result.brand + '" has C = ' + fmt(f.c) + '. ' + rat.c,
          'List every high-coupling cultural motif before naming candidates. The optimum is not to jump out completely, but to jump out exactly onto an existing motif.'
        ]
      });
      steps.push({
        title: 'Enumerate S×B_edge candidates', source: 'Rounds 4 / 7',
        paragraphs: [
          'S = ' + fmt(f.s) + '. ' + rat.s,
          'S and C pull against each other: too close to convention gives no break, too far loses coupling. The answer is the crossover.'
        ]
      });
      steps.push({
        title: 'Filter M⁻¹', source: 'Round 7',
        paragraphs: [
          'M⁻¹ = ' + fmt(f.m) + '. ' + rat.m,
          'Pronunciation, spelling, input and search: any ambiguity raises decay. Low friction is a threshold, not a bonus.'
        ]
      });
      steps.push({
        title: 'Rank and compress', source: 'Round 7',
        paragraphs: [
          'The current name "' + result.brand + '" has static FAI = ' + fmt(s.static) + ' and FAI(t) = ' + fmt(s.dynamic) + ' (E₀ = ' + fmt(f.e) + ', t = ' + t + ' years).',
          'The source’s honest method: use FAI to narrow one hundred candidates to three to five, then turn off the computer and choose by intuition. The model filters; it does not decide.'
        ]
      });
      steps.push({
        title: 'Verify E(0)', source: 'Rounds 7 / 11',
        paragraphs: [
          'E₀ = ' + fmt(f.e) + ' is a hypothesis, not a fact. ' + rat.e,
          'Can the founder feed this name consistently from day one? That determines whether it is swallowed by market noise or locked into a new basin of attraction.'
        ]
      });
    }
    return steps;
  }

  function stageFor(psi) {
    for (var i = 0; i < T.stages.length; i += 1) if (psi >= T.stages[i].min) return T.stages[i];
    return T.stages[T.stages.length - 1];
  }

  function factorLabel(key) { return (T.factors[key] || {}).label || key; }

  function weakest(f, includePsi) {
    var keys = includePsi === false ? ['c', 'm', 's', 'e'] : ['psi', 'c', 'm', 's', 'e'];
    return keys.reduce(function (a, k) { return f[k] < f[a] ? k : a; }, keys[0]);
  }

  function factorAdvice(key) {
    return {
      psi: { title: 'Change the category boundary first', body: 'Ψ is the structural ceiling. Even if the other four factors were perfect, static FAI could not exceed Ψ. Reframe the category before you lock a name.' },
      c: { title: 'Find a cultural motif', body: 'Do not invent a concept in isolation. Find a motif already in collective cognition, and let the leap land exactly on it.' },
      m: { title: 'Compress transmission friction', body: 'Shorter, more colloquial, zero transliteration error. Pronunciation, spelling, input and search are all points of decay.' },
      s: { title: 'Create a cognitive break', body: 'Create a break recognizable at a glance while staying coupled to a familiar motif. S and C pull against each other; the optimum is their intersection.' },
      e: { title: 'Validate E(0) first', body: 'Turn the name’s promise into an executable action and repeat it from day one. Without narrative input, good static conditions leak.' }
    }[key];
  }

  function verdictEn(zh, result) {
    var f = zh.factors, s = zh.score, pos = result.meta.positioning || '';
    var hint = /youth|classroom|education|sport|cross-discipl|social deduction|byzantine|reasoning|tabletop|agent|scene|overseas|immersive/i.test(pos);
    var kicker, headline, framework, body;
    if (f.psi < 0.35) {
      kicker = 'FRAMEWORK FIRST';
      headline = 'Reframe first; then rename.';
      framework = hint ? 'The positioning already points to an L4→L5 leap; next validate the scene and E(0).' : 'The positioning is still inside the old frame (L4). Change the frame before the name.';
      body = 'In "' + result.industry.label + '", Ψ ≈ ' + fmt(f.psi) + '. Even if C, M⁻¹, S and E were all maxed out, static FAI could not exceed ' + fmt(f.psi) + '. Lifting Ψ_eff above 0.35 needs R of at least ' + fmt(0.35 / f.psi) + '. The source is blunt: here the name’s optimization space is locked by the ceiling.';
    } else if (f.psi >= 0.65) {
      kicker = 'WINDOW OPEN';
      headline = 'The window is open; do not let the narrative lag.';
      framework = 'The timing window is open (L7); the name and narrative must lock a concrete scene quickly.';
      body = 'Ψ ≈ ' + fmt(f.psi) + ' — the window is real. It will amplify differences in C, S and E quickly; the current name’s FAI(t) is ' + fmt(s.dynamic) + '. The question is not whether the name is cool, but whether it can be fed consistently.';
    } else if (hint) {
      kicker = 'CATEGORY REFRAMED';
      headline = 'The category is already reframed; now lock the scene.';
      framework = 'Positioning points to an L4→L5 leap; validate the real scene and E(0) before changing the name again.';
      body = 'Ψ ≈ ' + fmt(f.psi) + ' gives the new category a higher potential reading. But R is not a slogan: it needs a testable scene, people who will use it repeatedly, and a narrative that keeps feeding the name. The current name’s FAI(t) is ' + fmt(s.dynamic) + '.';
    } else {
      kicker = 'CATEGORY IN MOTION';
      headline = 'There is potential, but not yet a clear category.';
      framework = 'Growth category (L4–L5); reframing remains the main way to lift Ψ another step.';
      body = 'Ψ ≈ ' + fmt(f.psi) + ' leaves room to reframe, but not enough to relax. The current name’s FAI(t) is ' + fmt(s.dynamic) + '. Without a clear audience and scene, the name remains an L4 decoration.';
    }
    var chips = [
      { label: 'Ψ ' + fmt(f.psi) + ' · ' + stageFor(f.psi).label, tone: f.psi < 0.35 ? 'coral' : f.psi >= 0.65 ? 'teal' : 'blue' },
      { label: 'C ' + fmt(f.c) + ' · ' + (f.c < 0.55 ? 'weak motif' : f.c < 0.75 ? 'couplable' : 'strong coupling'), tone: f.c < 0.55 ? 'amber' : 'violet' },
      { label: 'S ' + fmt(f.s) + ' · ' + (f.s < 0.55 ? 'near convention' : 'has a break'), tone: f.s < 0.55 ? 'amber' : 'pink' },
      { label: 'E₀ ' + fmt(f.e) + (f.e < 0.7 ? ' · promise to verify' : ' · commitment assumed'), tone: 'amber' }
    ];
    if (f.m < 0.78) chips.push({ label: 'M⁻¹ ' + fmt(f.m) + ' · friction high', tone: 'blue' });
    return { kicker: kicker, headline: headline, body: body, framework: framework, chips: chips };
  }

  function reframesEn(zh, result) {
    var zhRefs = zh.reframes || [];
    var enIndustry = result.industry;
    var enRefs = enIndustry.reframes || T.industries.generic.reframes;
    return zhRefs.map(function (zr, i) {
      var er = enRefs[i] || enRefs[enRefs.length - 1] || T.industries.generic.reframes[0];
      return {
        index: i + 1, title: er.title, desc: er.desc, r: zr.r, psi: zr.psi, fai: zr.fai,
        examples: er.examples || [], requires: er.requires || '', reference: er.reference || '',
        isSource: !!er.reference
      };
    });
  }

  function prioritiesEn(zh, result, verdict) {
    var f = zh.factors, out = [];
    if (f.psi < 0.35) {
      var first = result.industry.reframes && result.industry.reframes[0];
      if (first) out.push({ tag: 'Reset the branching point', title: 'Validate "' + first.title + '" first', body: 'This is a realistic path to lift Ψ above the ceiling (R ' + first.r[0].toFixed(1) + '–' + first.r[1].toFixed(1) + '). Run a small scene test before deciding on the name; renaming cannot replace this step.' });
    } else {
      out.push({ tag: 'Lock a scene', title: 'Lock one high-frequency scene first', body: 'The source (Round 11): the real bottleneck is never the name; it is the choice of scene. Put the name inside a concrete audience, scene and ritual before talking about reach.' });
    }
    var weak = weakest(f, false);
    var adv = factorAdvice(weak);
    out.push({ tag: 'Rewrite structure', title: adv.title + ' (' + (T.factors[weak] || {}).shortLabel + ')', body: 'The weakest structure factor is ' + factorLabel(weak) + ' (' + fmt(f[weak]) + '). ' + adv.body });
    out.push({ tag: 'Deliver the promise', title: 'Turn E(0) into checkable action', body: 'Can you feed this name from day one with product, content and public behavior? Turn E(0) from a hypothesis into actions checkable in 6–12 months before scaling reach.' });
    return out;
  }

  function actionsEn(zh, result) {
    var f = zh.factors, out = [];
    var weak = weakest(f, true), adv = factorAdvice(weak);
    var weakSymbol = (FACTORS.filter(function (x) { return x.key === weak; })[0] || {}).symbol || '';
    out.push({ title: adv.title + ' (' + weakSymbol + ')', tag: 'Factor', body: 'The weakest factor is ' + factorLabel(weak) + ' (' + fmt(f[weak]) + '). ' + adv.body });
    out.push({ title: 'Follow the "' + result.path.label + '" path', tag: 'Path', body: result.path.action });
    out.push({ title: 'Re-calibrate E(t) in 6–12 months', tag: 'Time', body: 'Re-assess E(t) with founder IP, product consistency, repeat purchase and public narrative. A name’s meaning is not designed once; it is fed over time.' });
    return out;
  }

  function conclusionEn(zh, result) {
    var f = zh.factors, s = zh.score, ps = [];
    var title = zh.mode === 'venture' ? result.verdict.headline : result.path.label;
    if (zh.mode === 'venture') {
      ps.push('The current name “' + result.brand + '” has static FAI = ' + fmt(s.static) + ' and, under E₀ = ' + fmt(f.e) + ' and t = ' + zh.years + ' years, FAI(t) = ' + fmt(s.dynamic) + '. ' + result.path.summary);
      ps.push(result.verdict.framework + ' ' + (f.psi < 0.35 ? 'Do not keep polishing a name inside the old frame.' : 'Put category, scene and name on the same map before setting priorities.'));
    } else {
      ps.push('With the current factors, ' + result.rawName + ' has static FAI = ' + fmt(s.static) + ' and FAI(t) = ' + fmt(s.dynamic) + ' (t = ' + zh.years + ' years). ' + result.path.summary);
      if (result.meta.caseName) {
        ps.push('The source-calibrated case “' + result.meta.caseName + '”: ' + (result.meta.sourceNote || '') + ' This path is not a verdict on every brand; it is a diagnosis of the name and its time structure.');
      }
      if (result.path.id === 'slow') ps.push('The model systematically underestimates slow-fermentation brands. A low static score is not failure; while E(t) persists, time integration keeps running.');
      else if (result.path.id === 'broken') ps.push('This is a “structure without feeding” sample: the name made a promise and L6 did not catch it. The next move is not a louder name; it is narrative consistency.');
      else if (result.path.id === 'ceiling') ps.push('The name is not the first contradiction. Move the category boundary first, then return to the name; otherwise you are only finding a more refined local optimum.');
      else if (result.path.id === 'fast') ps.push('The structural conditions are all present. The risk is no longer the name but swapping the symbol, drifting from the promise, or missing the closing window.');
    }
    return {
      title: title, paragraphs: ps,
      actions: zh.mode === 'venture' ? result.priorities.map(function (p) { return { title: p.title, body: p.body, tag: p.tag }; }) : result.actions,
      caveat: T.footnotes.limit
    };
  }

  function tagsEn(zh, result) {
    var tags = [], c = caseEn(zh), p = priorEn(zh), o = sourceEn(zh);
    if (zh.manual) tags.push('manual calibration');
    if (c) { tags.push('source-calibrated case'); if (c.sourceRound) tags.push(c.sourceRound); }
    else if (p) tags.push('source candidate');
    else if (o) tags.push('source clue');
    else tags.push('heuristic estimate');
    var a = zh.meta.analysis || {};
    if (a.motifs && a.motifs.length) tags.push('motif: ' + a.motifs.slice(0, 3).join(' · '));
    if (a.conventionHits && a.conventionHits.length) tags.push('industry term: ' + a.conventionHits[0]);
    if (a.latinOnly) tags.push('Latin name');
    if (a.digits && a.digits.length) tags.push('contains digits');
    return tags.filter(function (x, i) { return tags.indexOf(x) === i; });
  }

  EN.englishizeResult = function (zh) {
    var result = {
      mode: zh.mode, rawName: EN.displayName(zh.rawName, zh.meta), brand: EN.displayName(zh.brand, zh.meta),
      industry: EN.industryFor(zh.industry), factors: zh.factors, years: zh.years, score: zh.score,
      path: Object.assign({}, T.paths[zh.path.id], { id: zh.path.id, tone: zh.path.tone }),
      meta: Object.assign({}, zh.meta), manual: zh.manual
    };
    result.meta.caseName = zh.meta.caseId && T.cases[zh.meta.caseId] ? T.cases[zh.meta.caseId].name : '';
    result.meta.sourceRound = zh.meta.caseId && T.cases[zh.meta.caseId] ? T.cases[zh.meta.caseId].sourceRound : '';
    result.meta.sourceNote = sourceNoteEn(zh);
    result.meta.rationales = rationalesEn(zh);
    result.confidence = zh.manual ? 'Manual calibration' : (T.confidence[zh.confidence] || zh.confidence);
    result.scoreBand = { label: T.bands[zh.scoreBand.tone] || zh.scoreBand.label, tone: zh.scoreBand.tone };
    result.tags = tagsEn(zh, result);
    result.actions = actionsEn(zh, result);
    result.process = computeProcess(zh, result);
    if (zh.mode === 'venture') {
      result.verdict = verdictEn(zh, result);
      result.reframes = reframesEn(zh, result);
      result.priorities = prioritiesEn(zh, result, result.verdict);
      result.actions = result.priorities.map(function (p) { return { title: p.title, body: p.body, tag: p.tag }; });
    }
    result.conclusion = conclusionEn(zh, result);
    return result;
  };

  EN.buildCaseTrace = function (result) {
    var f = result.factors, rat = result.meta.rationales || {}, steps = result.process || [];
    var trace = [];
    trace.push({ title: 'Locking the starting point', source: 'Throughout', paragraphs: steps[0] ? steps[0].paragraphs : ['“' + result.rawName + '” is already a public symbol.'] });
    trace.push({ title: 'Field potential Ψ', source: 'Round 2', paragraphs: steps[1] ? steps[1].paragraphs : ['Ψ = ' + fmt(f.psi) + '.'] });
    trace.push({ title: 'Cultural motif C', source: 'Round 2', paragraphs: ['C = ' + fmt(f.c) + '. ' + (rat.c || ''), 'C is the coupling between the name and a collective cultural motif. A higher C often comes from a word that already exists.'] });
    trace.push({ title: 'Transmission friction M⁻¹', source: 'Round 2', paragraphs: ['M⁻¹ = ' + fmt(f.m) + '. ' + (rat.m || ''), 'Low friction is a threshold, not a bonus.'] });
    trace.push({ title: 'Break × bridge S', source: 'Rounds 2 / 4', paragraphs: ['S×B^γ = ' + fmt(f.s) + '. ' + (rat.s || ''), 'S and C pull against each other; the optimum is at their intersection.'] });
    trace.push({ title: 'Narrative E(t)', source: 'Rounds 2 / 6', paragraphs: ['E(t) = ' + fmt(f.e) + ', over ' + result.years + ' years. ' + (rat.e || ''), 'E is not a constant; it is fed or consumed by behavior over time.'] });
    trace.push({ title: 'Instant FAI', source: 'Round 3', paragraphs: steps[3] ? steps[3].paragraphs : ['FAI = ' + fmt(result.score.static) + '.'] });
    trace.push({ title: 'Time integral FAI(t)', source: 'Rounds 5 / 6', paragraphs: steps[4] ? steps[4].paragraphs : ['FAI(t) = ' + fmt(result.score.dynamic) + '.'] });
    trace.push({ title: 'Path judgment', source: 'Round 5', paragraphs: steps[5] ? steps[5].paragraphs : [result.path.label + ': ' + result.path.summary] });
    trace.push({
      title: 'Reverse six steps', source: 'Round 7',
      paragraphs: [
        'If it had to be named again today, reverse reasoning starts with Ψ: first look at “' + result.industry.label + '” (Ψ = ' + fmt(f.psi) + '), then decide whether to keep optimizing inside the old track.',
        'Then: build the C-landscape (C = ' + fmt(f.c) + ') → enumerate S×B_edge (S = ' + fmt(f.s) + ') → filter M⁻¹ (M⁻¹ = ' + fmt(f.m) + ') → rank → verify E(0) (E = ' + fmt(f.e) + ').',
        'The source’s honest method: the model narrows 100 candidates to 3–5; intuition makes the final call.'
      ]
    });
    var firstReframe = (result.industry.reframes || [])[0];
    trace.push({
      title: 'Category reframing R', source: 'Model basis',
      paragraphs: [
        'Ψ_eff = Ψ_industry × R. The name can only lock a new attractor; it cannot create new potential alone.',
        firstReframe ? ('One candidate path for this industry is “' + firstReframe.title + '”: ' + firstReframe.desc + ' R estimated ' + firstReframe.r[0].toFixed(1) + '–' + firstReframe.r[1].toFixed(1) + '.') : 'No reframing path is available for this industry.',
        'If Ψ is low, the right move is a new frame, not another name; if Ψ is high, do not let internal parameter tuning consume the window.'
      ]
    });
    trace.push({
      title: 'Model boundaries', source: 'Round 3 / throughout',
      paragraphs: [
        'FAI is a fast-loop tool. It gives directional judgment and cannot precisely predict a new brand’s success.',
        'The residual is the true L7. Timing, organization, execution and accidents are the largest variables the model cannot capture.'
      ]
    });
    return trace;
  };

  EN.buildMarkdown = function (result) {
    var lines = [], isV = result.mode === 'venture';
    lines.push('# FAI LAB · ' + (isV ? 'Startup Naming Brief' : 'Company Brand Diagnostic Report'));
    lines.push('');
    lines.push('- Generated: ' + E.formatDate(new Date()));
    lines.push('- Name: ' + result.rawName);
    lines.push('- Industry: ' + result.industry.label);
    lines.push('- Mode: ' + (isV ? 'Startup naming' : 'Existing company diagnosis'));
    if (result.meta.positioning) lines.push('- Positioning: ' + result.meta.positioning);
    lines.push('');
    lines.push('## Summary');
    lines.push('');
    lines.push('- Static FAI: ' + fmt(result.score.static));
    lines.push('- Time-corrected FAI(t): ' + fmt(result.score.dynamic) + ' (t = ' + result.years + ' years, α = ' + fmt(result.score.alpha) + ')');
    lines.push('- Path: ' + result.path.label + ' · ' + result.path.summary);
    lines.push('- Structure signal: ' + result.scoreBand.label + '; confidence: ' + result.confidence);
    lines.push('');
    lines.push('## Five factors');
    lines.push('');
    lines.push('| Factor | Value | Level | Reading |');
    lines.push('|---|---|---|---|');
    FACTORS.forEach(function (f) {
      lines.push('| ' + f.symbol + ' ' + factorLabel(f.key) + ' | ' + fmt(result.factors[f.key]) + ' | ' + f.level + ' | ' + String(result.meta.rationales[f.key] || '').replace(/\n/g, ' ') + ' |');
    });
    lines.push('');
    if (isV) {
      lines.push('## Verdict');
      lines.push('');
      lines.push('**' + result.verdict.headline + '**');
      lines.push('');
      lines.push(result.verdict.body);
      lines.push('');
      lines.push('Framework: ' + result.verdict.framework);
      lines.push('');
      lines.push('## Category reframing candidates');
      lines.push('');
      result.reframes.forEach(function (r) {
        lines.push('### R' + r.index + ' · ' + r.title);
        lines.push('');
        lines.push(r.desc);
        lines.push('');
        lines.push('- R estimate: ' + r.r[0].toFixed(1) + '–' + r.r[1].toFixed(1));
        lines.push('- Ψ_eff: ' + fmt(r.psi[0]) + '–' + fmt(r.psi[1]));
        lines.push('- FAI(t): ' + fmt(r.fai[0]) + '–' + fmt(r.fai[1]));
        if (r.examples && r.examples.length) lines.push('- Source candidates: ' + r.examples.join(', '));
        if (r.reference) lines.push('- Source: ' + r.reference);
        if (r.requires) lines.push('- Requires: ' + r.requires);
        lines.push('');
      });
    }
    lines.push('## Derivation');
    lines.push('');
    result.process.forEach(function (step, i) {
      lines.push('### ' + (i + 1) + '. ' + step.title + ' (' + step.source + ')');
      lines.push('');
      step.paragraphs.forEach(function (p) { lines.push(p); lines.push(''); });
    });
    lines.push('## Conclusion');
    lines.push('');
    lines.push('**' + result.conclusion.title + '**');
    lines.push('');
    result.conclusion.paragraphs.forEach(function (p) { lines.push(p); lines.push(''); });
    lines.push('### Next actions');
    lines.push('');
    result.conclusion.actions.forEach(function (a, i) { lines.push((i + 1) + '. ' + a.title + ': ' + a.body); });
    lines.push('');
    lines.push('> ' + T.footnotes.limit);
    lines.push('');
    lines.push('> ' + T.footnotes.calibration);
    lines.push('');
    lines.push('Generated by FAI LAB · Brand Fluctuation Lab');
    return lines.join('\n');
  };

  /* Translate static and dynamically generated Chinese UI labels whose English exists. */
  EN.translateRoot = function (root) {
    if (!root) return;
    var map = {};
    Object.keys(T.static).forEach(function (k) { map[k] = T.static[k]; });
    Object.keys(T.ui).forEach(function (k) { if (!map[k]) map[k] = T.ui[k]; });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.parentNode && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.nodeName)) continue;
      nodes.push(n);
    }
    nodes.forEach(function (node) {
      var raw = node.nodeValue;
      var trimmed = raw.trim();
      if (!trimmed) return;
      var en = map[trimmed];
      if (en) node.nodeValue = raw.replace(trimmed, en);
    });
    Array.prototype.forEach.call(root.querySelectorAll('input[placeholder], textarea[placeholder]'), function (el) {
      var p = el.getAttribute('placeholder');
      if (T.attrs[p]) el.setAttribute('placeholder', T.attrs[p]);
    });
  };

  EN.translateString = function (s) { return T.static[s] || T.ui[s] || s; };
})(window);
