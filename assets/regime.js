/* FAI LAB — transmission-regime layer and historical sandbox (stress-test data) */
(function (global) {
  'use strict';

  var FAI = global.FAI;
  if (!FAI) return;

  FAI.CURRENT_REGIME = 'social';
  FAI.DEFAULT_SANDBOX_REGIME = 'social';

  FAI.REGIMES = [
    {
      id: 'oral',
      label: '口碑 / 印刷 / 经销',
      labelEn: 'Word of mouth / print / dealers',
      era: 'pre-1950',
      eraEn: 'pre-1950',
      tau: 0.88,
      rho: 0.55,
      tone: 'amber',
      note: '慢反馈、慢衰减；一轮传播的覆盖有限，但记忆会在组织和渠道中留存更久。这里的“一轮”更接近一次经销网络或口碑扩散。',
      noteEn: 'Slow feedback and slow decay. Each round has limited reach, but memory persists in organizations and dealer networks. A “round” here is closer to one dealer or word-of-mouth diffusion.'
    },
    {
      id: 'mass',
      label: '大众媒体 / 电视',
      labelEn: 'Mass media / broadcast',
      era: '1950–1995',
      eraEn: '1950–1995',
      tau: 0.94,
      rho: 0.75,
      tone: 'violet',
      note: '一对多的广播覆盖，重复曝光可以较快制造共识；反馈仍慢于社交网络，信任更集中在媒体与机构。',
      noteEn: 'One-to-many broadcast reach; repeated exposure can create consensus relatively quickly. Feedback is still slower than social networks, and trust concentrates in media and institutions.'
    },
    {
      id: 'search',
      label: '搜索 / 电商',
      labelEn: 'Search / e-commerce',
      era: '1995–2015',
      eraEn: '1995–2015',
      tau: 0.98,
      rho: 0.95,
      tone: 'blue',
      note: '“搜得到”进入摩擦；名字必须能被明确查询、比较与复述。意图更明确，但发现是用户主动完成的。',
      noteEn: '“Searchable” becomes part of friction; the name must be directly queryable, comparable and repeatable. Intent is explicit, but discovery is pull-driven.'
    },
    {
      id: 'social',
      label: '社交 / 推荐',
      labelEn: 'Social / recommendation',
      era: '2015–',
      eraEn: '2015–',
      tau: 1.00,
      rho: 1.00,
      tone: 'teal',
      current: true,
      note: '信息流与推荐：传播快、衰减也快；身份、可分享性和创始人内容更重要。主模型当前默认口径。',
      noteEn: 'Feeds and recommendation: fast spread, fast decay; identity, shareability and founder content matter more. This is the main model’s current default.'
    }
  ];

  FAI.SANDBOX_CASES = [
    {
      id: 'demo-a',
      name: '演示案例 A',
      nameEn: 'Demo Case A',
      shortName: '演示案例 A',
      shortNameEn: 'Demo Case A',
      era: '成熟制造期',
      eraEn: 'Mature manufacturing era',
      subtitle: '成熟制造期 · 压力测试',
      subtitleEn: 'Mature manufacturing era · stress test',
      years: 30,
      factors: { psi: 0.60, c: 0.60, m: 0.95, s: 0.65, e: 0.95 },
      note: '演示案例 A 是一个成熟制造类品牌的压力测试先验：优势在 M 与 E(t)（生产体系与长期叙事），而不是文化母体。因子是可编辑的演示先验，不是原文校准；数值只提供一种视角，不是历史定论。',
      noteEn: 'Demo Case A is a stress-test prior for a mature manufacturing brand: its advantage sits in M and E(t) (production system and long narrative), not a cultural motif. These are editable demo priors, not source calibration; the numbers are one perspective, not a historical verdict.',
      priorsNote: '可编辑的演示先验 · 数值只提供一种视角',
      priorsNoteEn: 'editable demo priors · the numbers are one perspective'
    },
    {
      id: 'demo-b',
      name: '演示案例 B',
      nameEn: 'Demo Case B',
      shortName: '演示案例 B',
      shortNameEn: 'Demo Case B',
      era: '早期制造期',
      eraEn: 'Early manufacturing era',
      subtitle: '早期制造期 · 压力测试',
      subtitleEn: 'Early manufacturing era · stress test',
      years: 20,
      factors: { psi: 0.90, c: 0.45, m: 0.90, s: 0.60, e: 0.80 },
      note: '演示案例 B 是早期制造类品牌的方向性先验，用于压力测试。它的成功更可能来自产品、生产组织与经销网络；名字层得分低不等于品牌失败，而是模型边界的提示。数值只提供一种视角。',
      noteEn: 'Demo Case B is a directional prior for an early manufacturing brand used as a stress test. Its success came mainly from product, production organization and dealer networks. A low name-layer score is not a failure verdict for the brand; it is a prompt about the model’s boundary. The numbers are one perspective.',
      priorsNote: '可编辑的演示先验 · 数值只提供一种视角',
      priorsNoteEn: 'editable demo priors · the numbers are one perspective'
    }
  ];
})(window);
