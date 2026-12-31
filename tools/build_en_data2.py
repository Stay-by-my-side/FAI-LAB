# -*- coding: utf-8 -*-
import json
from pathlib import Path

D = json.loads(Path("assets/_en_part1.json").read_text(encoding="utf-8"))

D["industryLabels"] = {
    "education": "Education / youth development",
    "sports": "Sports / mind sports",
    "gaming": "Games / interactive entertainment",
    "construction": "Construction / engineering",
    "tech": "Technology / consumer electronics",
    "ai": "AI / foundation-model applications",
    "enterprise": "Enterprise software / SaaS",
    "consumer": "Consumer brands / new consumption",
    "ecommerce": "E-commerce / retail",
    "food": "Food / restaurants",
    "auto": "Used cars / auto retail",
    "newenergy": "New energy / storage",
    "semiconductor": "Semiconductors / chips",
    "biotech": "Healthcare / biotech",
    "content": "Content / communities",
    "local": "Local services",
    "manufacturing": "Manufacturing / industry",
    "agriculture": "Agriculture / food tech",
    "finance": "Finance / insurance",
    "logistics": "Logistics / supply chain",
    "tourism": "Travel / experiences",
    "generic": "General / unspecified"
}

D["industryAliases"] = {
    "education": ["education", "edtech", "youth", "school", "classroom", "learning", "curriculum"],
    "sports": ["sports", "mind sport", "fitness", "tournament", "athletics"],
    "gaming": ["games", "gaming", "interactive entertainment", "esports"],
    "construction": ["construction", "engineering", "building", "architecture"],
    "tech": ["technology", "consumer electronics", "smartphone", "hardware", "internet", "device"],
    "ai": ["ai", "artificial intelligence", "llm", "agent", "foundation model", "generative"],
    "enterprise": ["enterprise", "saas", "software", "b2b", "cloud", "collaboration"],
    "consumer": ["consumer", "brand", "new consumption", "tea", "coffee", "beauty", "fashion"],
    "ecommerce": ["ecommerce", "e-commerce", "retail", "shop", "marketplace", "online store"],
    "food": ["food", "restaurant", "beverage", "snack", "condiment", "bakery"],
    "auto": ["used car", "car", "auto", "vehicle", "mobility", "automotive"],
    "newenergy": ["new energy", "storage", "solar", "battery", "charging"],
    "semiconductor": ["semiconductor", "chip", "wafer", "integrated circuit"],
    "biotech": ["healthcare", "health", "biotech", "medicine", "medical", "hospital"],
    "content": ["content", "community", "media", "video", "knowledge"],
    "local": ["local services", "local life", "delivery", "home service"],
    "manufacturing": ["manufacturing", "industry", "factory", "materials", "machinery"],
    "agriculture": ["agriculture", "farm", "crop", "food tech", "agritech"],
    "finance": ["finance", "insurance", "payment", "wealth", "bank"],
    "logistics": ["logistics", "supply chain", "delivery", "transport", "freight"],
    "tourism": ["travel", "tourism", "hotel", "resort", "destination"],
    "generic": ["general", "other", "unspecified"]
}

def ref(title, desc, r, requires="", reference="", examples=None):
    return {"title": title, "desc": desc, "r": r, "requires": requires, "reference": reference, "examples": examples or []}

D["industries"] = {
    "tech": {
        "context": "The paradigm is still shifting: phones, AI and hardware are redefining entry points. This track sits in a high-potential window.",
        "reframes": [
            ref("AI-native device", "Stop selling spec upgrades; make the device an entry point for models.", [1.1, 1.35], "real AI capability and a compelling use case"),
            ref("Scenario OS", "From selling devices to selling scenes, services and ecosystems.", [1.15, 1.4], "services and ecosystem partners"),
            ref("Cultural lifestyle brand", "Use a cultural motif to turn technology into a way of life.", [1.1, 1.3], "a credible lifestyle narrative")
        ]
    },
    "ai": {
        "context": "The paradigm window is open, but homogenization is accelerating; real potential comes from redefining who works in which scene.",
        "reframes": [
            ref("Vertical workflow agent", "Do not build a generic entry point; embed directly in one high-value workflow.", [1.15, 1.45]),
            ref("Outcome as a service", "Charge for delivered outcomes rather than tool seats.", [1.25, 1.55]),
            ref("Industry knowledge OS", "Package data, process and judgment as an industry collaborator.", [1.25, 1.6])
        ]
    },
    "enterprise": {
        "context": "Enterprise software is moving from selling tools to delivering outcomes; AI changes the unit of pricing and how work is done.",
        "reframes": [
            ref("Vertical workflow", "Go end-to-end in one industry instead of spreading features horizontally.", [1.15, 1.45]),
            ref("Outcome pricing", "Change the unit of charge from seats to results or saved cost.", [1.25, 1.55]),
            ref("Agent collaboration network", "Turn software into digital colleagues that act and collaborate.", [1.25, 1.6])
        ]
    },
    "consumer": {
        "context": "New consumption competes on cultural motif plus emotional value; traffic alone cannot buy a long-term name asset.",
        "reframes": [
            ref("Cultural motif × emotional value", "Parasitize a household motif while carrying gifting, social or self-expression emotion.", [1.25, 1.55]),
            ref("Gifting / social scene", "Move from daily use to relationships and ritual.", [1.15, 1.4]),
            ref("Health functionality", "Move from taste preference to a clear functional promise.", [1.15, 1.35])
        ]
    },
    "food": {
        "context": "A mature, low-price category. This track depends more on L6 long-term narrative than on instantaneous FAI at naming.",
        "reframes": [
            ref("Regional culture IP", "Turn terroir and story into a recognizable cultural symbol.", [1.25, 1.55]),
            ref("Social space", "From selling meals to selling relationships and scenes.", [1.15, 1.4]),
            ref("Retail product", "Compress the store experience into something portable and repeatable.", [1.1, 1.3])
        ]
    },
    "auto": {
        "context": "Used-car e-commerce is unsettled but has not seen a true category reframe. Excellent initial naming still needs L6 narrative.",
        "reframes": [
            ref("Trust infrastructure", "From matching listings to detection, pricing and fulfillment standards.", [1.15, 1.4]),
            ref("Content-led trade", "Use content and expert judgment to redo the car-buying entry point.", [1.15, 1.35]),
            ref("Export / new-energy used cars", "Turn China's supply chain and new-energy advantage into a new narrative.", [1.2, 1.45])
        ]
    },
    "education": {
        "context": "The new curriculum emphasizes contextual and interdisciplinary learning; sports-based cognition is an open intersection.",
        "reframes": [
            ref("Interdisciplinary embodied learning", "Turn abstract concepts into games the body can experience; from a teaching aid to a playable cognitive tool.", [1.2, 1.5], "curriculum design and teacher training"),
            ref("AI personal tutor", "From a course or tool to a long-term personalized companion whose narrative accumulates.", [1.3, 1.6], "real learning outcomes and a data loop"),
            ref("Family co-learning", "Extend the classroom into the home and rebuild parent-child co-learning.", [1.15, 1.4], "lightweight products and parental trust")
        ]
    },
    "sports": {
        "context": "The intersection of sport and mind sport is being redefined; tournaments, campuses and content all compete for 'learning through play'.",
        "reframes": [
            ref("Sports as entertainment", "Turn training into a game that can be watched and played.", [1.2, 1.45], "content design and safety"),
            ref("Campus / community tournaments", "Build identity and social ties through tournament organization.", [1.2, 1.5], "channels and organizing capability"),
            ref("Smart hardware + content", "Capture movement with devices, then build long-term relationships through content and services.", [1.2, 1.45], "hardware and data capability")
        ]
    },
    "gaming": {
        "context": "Gaming is fully competitive; new paradigm windows come mainly from recombining AI, UGC and social mechanics.",
        "reframes": [
            ref("Social deduction / social games", "Make information asymmetry the core mechanic, not an add-on.", [1.25, 1.55], "rules innovation and anti-cheating"),
            ref("UGC platform", "Shift from content consumption to creation and distribution.", [1.25, 1.55], "toolchains and a creator ecosystem"),
            ref("Gamified education / sports", "Move game mechanics into learning and physical activity.", [1.2, 1.5], "curriculum and scene validation")
        ]
    },
    "construction": {
        "context": "Construction and engineering depend on projects and qualifications; a name matters mainly in B2B reputation and tender trust.",
        "reframes": [
            ref("Low-carbon buildings / urban renewal", "Repackage engineering capability as a sustainable urban solution.", [1.15, 1.4], "certifications, standards and project cases"),
            ref("Design + supply chain", "Move from construction to integrated design, materials and delivery.", [1.15, 1.35]),
            ref("Overseas engineering brand", "Turn Chinese engineering capability into global trust.", [1.15, 1.4], "localization and risk capability")
        ]
    },
    "ecommerce": {
        "context": "E-commerce is moving from shelves to content and relationships; after platform dividends fade, a name must carry a vertical audience or a way of life.",
        "reframes": [
            ref("Content-driven retail", "Let content become the shelf and trust the conversion.", [1.25, 1.5]),
            ref("Vertical audience brand", "Serve only one audience and make the name an identity label.", [1.2, 1.45]),
            ref("Industry-belt white-label upgrade", "Move from low-price supply to branding and quality narrative.", [1.15, 1.35])
        ]
    },
    "newenergy": {
        "context": "New energy is still an emerging track, but competition is moving from technical parameters to scenes, brand and global narrative.",
        "reframes": [
            ref("Storage scene", "From selling equipment to selling certainty, safety and dispatch capability.", [1.15, 1.4]),
            ref("Overseas brand", "Use a global narrative to redefine Chinese manufacturing.", [1.15, 1.4]),
            ref("Energy operating system", "Combine hardware, data and trading into an energy network.", [1.2, 1.5])
        ]
    },
    "semiconductor": {
        "context": "Semiconductors sit in a long cycle of domestic substitution and global restructuring; potential is high, but a name matters far less than technology, capacity and ecosystem.",
        "reframes": [
            ref("Standard / ecosystem position", "Move from a chip to standards, toolchains and a developer ecosystem.", [1.15, 1.4]),
            ref("Scenario-specific chip", "Build a dedicated architecture for one high-growth scene.", [1.15, 1.35]),
            ref("Domestic-substitution narrative", "Turn supply-chain security into a brand promise.", [1.05, 1.25])
        ]
    },
    "biotech": {
        "context": "Demand in healthcare is certain, but trust barriers are high; a name must carry professionalism and safety, and E(t) often matters more than C.",
        "reframes": [
            ref("Outcome-based payment", "Move from products to verifiable health outcomes.", [1.2, 1.45]),
            ref("Consumer health", "Translate professional capability into daily health solutions.", [1.15, 1.4]),
            ref("Medical AI collaboration", "Bring AI into diagnosis, follow-up and operations.", [1.15, 1.4])
        ]
    },
    "content": {
        "context": "Attention is moving from platform distribution to community relationships; content potential remains, but name-content-identity consistency matters more.",
        "reframes": [
            ref("Community identity", "Serve one community and make the name an identity marker.", [1.15, 1.4]),
            ref("Tool-like content", "Turn content into reusable tools and decision support.", [1.15, 1.35]),
            ref("Offline events", "Build real-world relationships through events, communities and rituals.", [1.15, 1.35])
        ]
    },
    "local": {
        "context": "Local life is fiercely competitive and region-specific; a single-store name rarely crosses circles, and potential comes more from supply chain and scene.",
        "reframes": [
            ref("Community relationships", "Turn transactions into neighborhood/community relationships.", [1.15, 1.35]),
            ref("Subscription scene", "Turn one-off services into a stable lifestyle plan.", [1.15, 1.4]),
            ref("Content-led store visits", "Use content and experience to rebuild the reason to visit.", [1.15, 1.35])
        ]
    },
    "manufacturing": {
        "context": "Manufacturing potential comes more from chains and global restructuring; a name is often just an entry point for B2B trust.",
        "reframes": [
            ref("Branded exports", "Move from OEM to a global brand and standards.", [1.15, 1.4]),
            ref("Flexible supply chain", "Rebuild supply with small batches, fast response and data.", [1.15, 1.35]),
            ref("Industrial software / servitization", "Turn equipment experience into software and services.", [1.2, 1.45])
        ]
    },
    "agriculture": {
        "context": "Agriculture potential comes from branding, functionality and supply-chain efficiency; a name must be trusted and carry the story of origin.",
        "reframes": [
            ref("Origin brand", "Turn origin, variety and craft into a recognizable asset.", [1.15, 1.4]),
            ref("Health function", "Redo the category with a clear nutrition and health promise.", [1.15, 1.35]),
            ref("Agri-tourism", "Turn production sites into experience and education scenes.", [1.15, 1.4])
        ]
    },
    "finance": {
        "context": "Finance potential is constrained by heavy regulation and trust; naming has little break room, and C and E(t) weigh more.",
        "reframes": [
            ref("Scenario finance", "Embed into real transactions and life scenes.", [1.1, 1.3]),
            ref("Inclusive / microfinance", "Rebuild trust through accessibility and companionship.", [1.1, 1.3]),
            ref("AI advisory / risk", "Make professional judgment explainable as a service.", [1.15, 1.35])
        ]
    },
    "logistics": {
        "context": "Logistics is an efficiency business; a name rarely changes potential unless it redefines delivery certainty as a product.",
        "reframes": [
            ref("Supply-chain fulfillment brand", "Make on-time, reliable delivery a perceptible brand.", [1.1, 1.3]),
            ref("Green capacity", "Redo the transport network with a sustainability narrative.", [1.1, 1.3]),
            ref("Data network", "Move from transport to supply-chain decision systems.", [1.15, 1.35])
        ]
    },
    "tourism": {
        "context": "Tourism potential comes from sense of place, immersive experience and content spread; a name must be filmable and tellable.",
        "reframes": [
            ref("Cultural IP", "Turn a place's cultural motif into an experienceable IP.", [1.2, 1.45]),
            ref("Immersive experience", "Move from sightseeing to roles and story.", [1.15, 1.4]),
            ref("Local life", "Let visitors enter the daily life of locals.", [1.15, 1.35])
        ]
    },
    "generic": {
        "context": "No built-in industry matched; a neutral prior Ψ=0.50 is used. Calibrate it against the real category.",
        "reframes": [
            ref("Redefine the audience", "Narrow the brand to a specific, nameable group.", [1.1, 1.3]),
            ref("Redefine the scene", "Anchor the brand in a high-frequency scene.", [1.15, 1.4]),
            ref("Redefine the category", "Move from the old category to a larger, less crowded one.", [1.2, 1.5])
        ]
    }
}

D["genericContext"] = "The English edition uses a neutral category read for this industry; Ψ is the source prior. Any reframing must be validated in the real market."

D["industryLabels"] = D["industryLabels"]

# Display-name mappings and English aliases used for input matching.
D["displayNames"] = {
    "青禾": "Qinghe"
}
D["caseAliases"] = {}
D["sourceAliases"] = {}

D["static"] = {
    "跳到主要内容": "Skip to main content",
    "品牌涨落实验室": "Brand Fluctuation Lab",
    "模型内核": "Model core",
    "涨落工作台": "Workbench",
    "框架跃迁": "Framework leaps",
    "推演日志": "Deduction logs",
    "开始推演": "Start a run",
    "推演创业命名": "Run startup naming",
    "FAI · 品牌涨落放大指数": "FAI · Fluctuation Amplification Index",
    "名字是场，": "A name is a field,",
    "品类是势，": "Category is potential,",
    "叙事是时间。": "Narrative is time.",
    "用 Ψ、C、M⁻¹、S、E(t) 五个因子，推演一个名字被市场放大的条件。": "Use five factors — Ψ, C, M⁻¹, S, E(t) — to model the conditions under which a name gets amplified by a market.",
    "输入现有企业或创业名称，得到可解释的因子数据、推演过程与结论 PDF。": "Enter an existing company or a startup name to receive explainable factor data, a derivation process and a conclusion PDF.",
    "诊断现有企业": "Diagnose a company",
    "个因子": "factors",
    "轮推演": "rounds",
    "套嵌套双回路": "nested-loop framework",
    "FAI(t) · 长期放大指数": "FAI(t) · long-run amplification",
    "L4→L5 快速跃迁": "L4→L5 fast leap",
    "复算": "recomputed",
    "时间积分": "time integral",
    "t 0 → 30 · 时间积分": "t 0 → 30 · time integral",
    "静态": "static",
    "一个刻意保留缺陷的模型。": "A model that deliberately keeps its flaws.",
    "FAI 用快回路的方法，去刻画慢回路被激活的条件。它能给方向，不能给确定性；它最大的诚实，是承认自己测不到的部分。": "FAI uses fast-loop methods to describe the conditions that activate slow loops. It offers direction, not certainty; its honesty lies in admitting what it cannot measure.",
    "势能": "potential",
    "共振": "resonance",
    "摩擦": "friction",
    "破缺": "break",
    "叙事": "narrative",
    "任一因子趋近于 0，整体效果趋近于 0。乘积关系，不是加和关系。": "If any factor approaches 0, the whole effect approaches 0. It is a product, not a sum.",
    "五因子静态乘积": "five-factor static product",
    "加 B_edge、与 S 合并、补时间积分": "add B_edge, merge it with S, add time integration",
    "品类重构：Ψ_eff = Ψ_industry × R": "Category reframing: Ψ_eff = Ψ_industry × R",
    "单纯改名": "renaming alone",
    "场势能差": "Field potential",
    "行业远离平衡态的程度。1 = 范式转换窗口，0 = 完全饱和。": "How far an industry is from equilibrium. 1 = paradigm window; 0 = fully saturated.",
    "权重最高 · 最难改变": "highest weight · hardest to change",
    "符号共振系数": "Symbolic resonance",
    "名字与集体认知母体的耦合强度。": "How strongly the name couples to a collective cultural motif.",
    "寄生已有的文化母体": "parasitize an existing cultural motif",
    "低摩擦系数": "Low-friction coefficient",
    "每轮传播衰减的倒数。": "Inverse of decay per transmission round.",
    "念得顺 · 记得住 · 搜得到": "easy to say · remember · search",
    "破缺 × 桥接": "Break × bridge",
    "打破行业命名范式的程度；B_edge 已按原文并入 S。": "Distance from industry naming conventions; B_edge is merged into S per the source.",
    "跳出去，但踩在母体上": "leap out, but land on a motif",
    "叙事一致性": "Narrative consistency",
    "企业后续行为对名字意义的持续喂养强度。": "How consistently the company feeds meaning into the name.",
    "需要时间，需要具身代价": "needs time and embodied cost",
    "因子不独立": "Factors are not independent",
    "Ψ 与 S 有强正相关。它们不是五个独立旋钮，而是一组互相牵动的条件。": "Ψ and S are strongly correlated. They are not five independent knobs but a set of linked conditions.",
    "E 随时间漂移": "E drifts over time",
    "叙事不是常数。它需要被持续输入，也会在企业行为不一致时衰减。": "Narrative is not constant. It must be fed continuously and decays when behavior becomes inconsistent.",
    "遗漏节点位置": "Missing node position",
    "同样的涨落，从不同渠道注入系统，被放大的概率不同。B_edge 与 S 高度冗余，只能合并处理。": "The same fluctuation injected through different channels has a different chance of amplification. B_edge is redundant with S and can only be merged.",
    "残差就是真正的 L7。": "The residual is the true L7.",
    "— 《关键推演》第 3 轮": "— Key Derivations, Round 3",
    "输入": "Input",
    "五因子": "Five factors",
    "过程": "Process",
    "企业诊断": "Company diagnosis",
    "输入现有公司名": "Enter an existing company",
    "创业命名": "Startup naming",
    "输入创业名称 + 行业": "Enter a startup name + industry",
    "现有企业": "Existing company",
    "输入一个已经进入市场的名字。": "Enter a name that is already in the market.",
    "我们推演它已经进入的场，而不是替它重选一次名字。": "We diagnose the field it has already entered; we do not choose a new name for it.",
    "公司名称": "Company name",
    "必填": "required",
    "所属行业": "Industry",
    "用于估计场势能 Ψ": "used to estimate field potential Ψ",
    "自动识别：科技 / 消费电子 · Ψ 0.90 · 范式转换窗口期": "Auto-detected: Technology / Consumer electronics · Ψ 0.90 · Paradigm window",
    "高级校准": "Advanced calibration",
    "因子与时间": "factors & time",
    "可拖动校准": "drag to calibrate",
    "自动值为启发式估算。运行后可手动拖动；重新运行会重置为自动值。": "Auto values are heuristic estimates. After a run, drag to calibrate; running again resets factors to auto values.",
    "运行因子推演": "Run factor derivation",
    "因子为启发式估算 · 用于方向判断，不作精准预测": "Factors are heuristic estimates · for directional judgment, not precise prediction",
    "输入你想创业的名字，和你要进入的行业。": "Enter the name you want to start with and the industry you want to enter.",
    "先看势能，再看名字。原文说：真正瓶颈从来不是名字，而是场景选择。": "Read potential first, then the name. The source is blunt: the real bottleneck is never the name; it is the choice of scene.",
    "想创业的公司名称": "Startup name",
    "品类重构": "Category reframing",
    "行业 / 赛道": "Industry / category",
    "Ψ 先验 0.50 · 成长赛道 · 仍有重构空间": "Ψ prior 0.50 · growth category · room for reframing",
    "一句话定位": "One-line positioning",
    "选填 · 会改变建议": "optional · changes the advice",
    "因子与验证周期": "factors & validation period",
    "自动值为启发式估算。E₀ 是承诺度假设，请用你的真实投入意愿校准。": "Auto values are heuristic estimates. E₀ is a commitment assumption; calibrate it with your real willingness to invest.",
    "生成命名策略": "Generate naming strategy",
    "策略为方向性建议 · 最终判断请结合真实场景与直觉": "Advice is directional · combine with real scenes and intuition for the final call",
    "真正的跃迁，发生在框架层。": "Real leaps happen at the framework layer.",
    "慢回路的激活，不可能被快回路内部的方法触发。任何足够强的形式系统，都注定无法在自己的框架内回答：我是否完备。": "A slow loop cannot be activated by methods inside the fast loop. Any sufficiently strong formal system is destined to be unable to answer, from within its own framework: am I complete?",
    "不可逆决策": "Irreversible decision",
    "名字选择、品类方向、分岔点。一旦公开传播就留下棘轮，无法撤销。": "Name choice, category direction, the branching point. Once public, a ratchet remains and cannot be undone.",
    "持续输入": "Continuous input",
    "叙事一致性 E(t)：创始人 IP、产品一致性、复购、公开背书。": "Narrative consistency E(t): founder IP, product consistency, repeat purchase, public endorsement.",
    "重新定义品类、赛道与场景。Ψ 的变化来自这里，而不是名字本身。": "Redefine the category, track and scene. Ψ changes here, not in the name itself.",
    "快回路优化": "Fast-loop optimization",
    "在既有框架内改名字、改规则、调参数。容易做，也容易被天花板锁死。": "Change the name, rules or parameters inside the existing frame. Easy to do, easy to be trapped by the ceiling.",
    "慢回路": "slow loop",
    "快回路": "fast loop",
    "品类重构（L4→L5）的价值，远大于在原有框架内部调参优化。": "The value of category reframing (L4→L5) is far greater than parameter tuning inside the old frame.",
    "名字选择 = L7 决策": "Name choice = L7 decision",
    "FAI 模型 = 用快回路方法建模慢回路条件": "FAI model = fast-loop methods modeling slow-loop conditions",
    "模型的每个硬伤 = 证明慢回路的不可完全建模性": "Every flaw = proof that the slow loop cannot be fully modeled",
    "品类重构 > 命名优化": "category reframing > naming optimization",
    "模型源日志": "Model source log",
    "让下一次命名，": "Let the next name",
    "先被推演一次。": "be simulated first.",
    "诊断一个已经发生的结果，或预演一个尚未发生的名字。模型负责排除，直觉负责拍板。": "Diagnose an outcome that has already happened, or rehearse a name that has not yet. The model narrows; intuition decides.",
    "品牌涨落实验室 · 把命名变成可推演的涨落实验。": "Brand Fluctuation Lab · turning naming into a simulatable fluctuation experiment.",
    "© 2026 FAI LAB · 本工具输出为方向性判断，不构成投资或经营建议。": "© 2026 FAI LAB · Outputs are directional judgments, not investment or business advice.",
    "正在排版报告": "Typesetting the report",
    "把五因子、推演过程与结论排成 A4 PDF…": "Setting the five factors, derivation and conclusion into an A4 PDF…",
    "7 轮推演 · v3.0": "7 rounds · v3.0",
    "个行业": "industries",
    "青禾 · 消费品牌 / 新消费": "Qinghe · Consumer brands / new consumption",
    "知识内核：《关键推演》7 轮 · 《02-公司工具》总结": "Knowledge base: 7 rounds of Key Derivations · 02-Company Tools summary",
    "；真正的品类重构可以显著抬高势能。": "; real category reframing can lift potential significantly.",
    "— 模型口径": "— Model basis",
    "模型口径": "Model basis",
    "当前对象日志": "Current-object log",
    "当前对象会随企业诊断同步，以推演日志展开五因子、时间积分与路径判定。": "The current object follows company diagnosis; the log unfolds the five factors, time integration and path judgment.",
    "推演日志。": "Deduction log.",
    "当前对象日志会随企业诊断同步；模型源日志保留在第二个标签页。": "The current-object log follows company diagnosis; the model source log remains in the second tab.",
    "青禾": "Qinghe",
    "面向都市家庭的日常茶饮品牌": "Everyday tea brand for urban households",
    "模型源日志 7": "Model source log 7",
    "势能的变化不来自命名策略，而来自品类重构。单纯改名只有": "Potential shifts come from category reframing, not naming strategy. Renaming alone is only",
    "Ψ 先验 0.50 · 成长赛道": "Ψ prior 0.50 · growth track",
    "推演基于上次输入。": "Derivation is based on the last input.",
    "正在识别行业…": "Recognizing industry…",
    "等待一个名字": "Waiting for a name",
    "等待一个新名字": "Waiting for a new name",
    "输入公司名并点击「运行因子推演」，五因子读取、推演过程与结论会在这里展开。": "Enter a company name and click “Run factor derivation”; the five factors, derivation process and conclusion will unfold here.",
    "输入想创业的公司名与行业，得到势能判断、重构候选与反推流程。": "Enter a startup name and industry to get a potential read, reframing candidates and the reverse process.",
    "运行后可拖动校准": "Drag to calibrate after a run"
}

# Additional UI strings used by dynamically rendered results, logs, PDFs and toasts.
D["ui"] = {
    "FAI(t) · 时间修正": "FAI(t) · time-corrected",
    "FAI(t) · 情景推演": "FAI(t) · scenario",
    "结构信号": "Structure signal",
    "结构信号 ·": "structure signal ·",
    "推演过程文档": "Derivation document",
    "推演过程": "Derivation process",
    "自动生成 · 可复核": "auto-generated · auditable",
    "反推六步": "Reverse six steps",
    "结论": "Conclusion",
    "结论摘要": "Conclusion summary",
    "生成结论 PDF": "Generate conclusion PDF",
    "生成建议 PDF": "Generate advice PDF",
    "导出过程 .md": "Export process .md",
    "PDF 为 A4 排版，包含五因子数据、推演过程与结论。": "The PDF is A4 and includes factor data, the derivation process and the conclusion.",
    "CURRENT OBJECT": "CURRENT OBJECT",
    "静态 FAI": "Static FAI",
    "品类重构候选": "Category reframing candidates",
    "原文路径": "source path",
    "重构候选": "reframing candidate",
    "原文候选名": "source candidate names",
    "原文依据": "source reference",
    "前提": "Requires",
    "R 估算": "R estimate",
    "R 为方向性估算，不是拟合参数。Ψ_eff 需要真实品类重构来兑现；单纯改名 R≈1.1。": "R is a directional estimate, not a fitted parameter. Ψ_eff must be earned by real category reframing; renaming alone is R≈1.1.",
    "下一步动作": "Next actions",
    "优先动作": "Priority actions",
    "模型边界": "Model boundaries",
    "模型边界与口径": "Model boundaries and definitions",
    "五因子数据": "Five factors",
    "因子": "Factor",
    "数值": "Value",
    "层级": "Level",
    "判读": "Reading",
    "报告编号：": "Report no.:",
    "生成日期：": "Date:",
    "推演口径：": "Basis:",
    "一句话定位：": "Positioning:",
    "原文校准案例": "source-calibrated case",
    "原文线索": "source clue",
    "原文校准": "source calibration",
    "原文候选": "source candidate",
    "原文": "source",
    "第5轮": "Round 5",
    "FAI 瞬时": "FAI instant",
    "原文标定": "source calibration",
    "当前对象": "Current object",
    "模型源日志": "Model source log",
    "企业品牌诊断报告": "Company Brand Diagnostic Report",
    "创业命名建议书": "Startup Naming Brief",
    "企业品牌诊断": "Company Brand Diagnosis",
    "创业命名建议": "Startup Naming Advice",
    "企业品牌诊断报告 - ": "FAI Company Brand Diagnostic Report - ",
    "FAI 企业品牌诊断报告 - ": "FAI Company Brand Diagnostic Report - ",
    "FAI 创业命名建议书 - ": "FAI Startup Naming Brief - ",
    "报告编号": "Report no.",
    "生成日期": "Date",
    "推演口径": "Basis",
    "五因子 + 时间修正": "Five factors + time correction",
    "FAI LAB · 品牌涨落实验室": "FAI LAB · Brand Fluctuation Lab",
    "存续年数": "Brand age",
    "验证周期": "Validation period",
    "年": "yr",
    "手动校准": "manual calibration",
    "校准": "calibration",
    "当前对象日志": "Current-object log",
    "行业": "Industry",
    "静态": "static",
    "手动": "manual",
    "未匹配到行业 · 按通用先验 Ψ 0.50 处理": "No industry matched · using the neutral prior Ψ 0.50",
    "行业识别中…": "Recognizing industry…",
    "当前对象日志会随企业诊断同步": "The current-object log follows company diagnosis",
    "报告": "Report",
    "手动校准中": "manual calibration",
    "可拖动校准": "drag to calibrate",
    "输入已更新 · 请先运行": "Input updated · run first",
    "输入已更新 · 点击运行刷新结果": "Input updated · click Run to refresh",
    "结果已同步 · ": "Synced · ",
    "已手动校准 · 重新运行可恢复自动因子": "Manually calibrated · run again to restore auto factors",
    "填写后点击运行": "Fill in the form and click Run",
    "推演已更新：": "Updated: ",
    "请输入公司名称": "Enter a company name",
    "请输入想创业的公司名称": "Enter a startup name",
    "请输入行业或赛道": "Enter an industry or category",
    "PDF 已生成 · ": "PDF generated · ",
    "PDF 生成失败，请重试（或检查浏览器弹窗 / 下载设置）": "PDF generation failed. Please retry (check pop-ups / download settings).",
    "过程文档已导出：": "Process document exported: ",
    "过程文档导出失败，请重试": "Process document export failed. Please retry.",
    "请先运行推演": "Run the derivation first",
    "输入已更新，请先点击运行刷新结果": "Input updated. Run again before exporting.",
    "行业与场势能": "Industry and potential",
    "行业 / 赛道": "Industry / category",
    "自动判断": "Auto-detect",
    "两种推演，外加一个传播体制沙盒：名字结构不变，切换传播体制，观察摩擦与时间如何改变分数。主模型默认口径不变。": "Two derivations plus a transmission-regime sandbox: hold the name structure constant, switch regimes and see how friction and time change the score. The main model’s current scope is unchanged.",
    "历史沙盒": "Historical sandbox",
    "传播体制敏感性": "Transmission sensitivity",
    "当前主模型口径：社交 / 推荐传播（τ=1.00, ρ=1.00） · 跨时代不可直接比较": "Main model scope: social / recommendation transmission (τ=1.00, ρ=1.00) · cross-era comparisons are not valid",
    "打开历史沙盒 →": "Open historical sandbox →",
    "传播体制与时间尺度 → 历史沙盒": "Transmission regime and time scale → historical sandbox",
    "框架位置": "Framework position",
    "Ψ 的变化来自品类重构，不是改名": "Ψ changes through category reframing, not renaming",
    "原文第7轮 · 100 → 3–5": "Round 7 · 100 → 3–5",
    "因子雷达": "Factor radar",
    "B_edge 与 S 已合并 · S×B^γ": "B_edge merged into S · S×B^γ",
    "定位": "Positioning",
    "置信度": "Confidence",
    "推演口径：五因子 + 时间修正": "Basis: five factors + time correction",
    "报告编号：FAI-0000-0000": "Report no.: FAI-0000-0000",
    "原文候选名：": "source candidate names:",
    "依据：": "Basis:",
    "前提：": "Requires:",
    "五因子乘积 · 瞬时结构": "five-factor product · instant structure",
    "本报告由 FAI LAB 自动生成 · 知识内核为《关键推演》7 轮推演 · 仅作方向性判断，不构成投资或经营建议。": "Generated by FAI LAB · knowledge base: 7 rounds of Key Derivations · directional judgment only, not investment or business advice.",
    "模型口径": "Model basis"
}

# Extra alias maps for English input.
D["caseAliases"] = D["caseAliases"]
D["sourceAliases"] = D["sourceAliases"]

Path("assets/en-data.js").write_text("window.FAI_EN = " + json.dumps(D, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
print("written en-data.js", len(json.dumps(D)))
