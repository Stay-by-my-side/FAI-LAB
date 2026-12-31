# -*- coding: utf-8 -*-
"""Build assets/en-data.js — English data layer for FAI LAB."""
import json
from pathlib import Path

D = {}

D["factors"] = {
    "psi": {
        "label": "Field potential",
        "shortLabel": "Potential",
        "desc": "How far an industry is from equilibrium. 1 = paradigm window; 0 = fully saturated.",
        "question": "Does this market still have a window?",
        "sliderLabel": "Field potential Ψ"
    },
    "c": {
        "label": "Symbolic resonance",
        "shortLabel": "Resonance",
        "desc": "How strongly the name couples to a collective cultural motif.",
        "question": "Does the name stand on an existing motif?",
        "sliderLabel": "Symbolic resonance C"
    },
    "m": {
        "label": "Low-friction coefficient",
        "shortLabel": "Friction",
        "desc": "The inverse of decay per round of transmission.",
        "question": "Easy to say, remember and search?",
        "sliderLabel": "Low-friction M⁻¹"
    },
    "s": {
        "label": "Break × bridge",
        "shortLabel": "Break",
        "desc": "How far the name departs from industry naming conventions; B_edge is merged into S per the source.",
        "question": "Does it deviate from default industry naming?",
        "sliderLabel": "Break S"
    },
    "e": {
        "label": "Narrative consistency",
        "shortLabel": "Narrative",
        "desc": "How consistently founders and the company feed meaning into the name.",
        "question": "Will the company keep feeding this name?",
        "sliderLabel": "Narrative consistency E(t)"
    }
}

D["stages"] = [
    {"min": 0.8, "label": "Paradigm window", "note": "The industry is far from equilibrium; the era is redistributing attention."},
    {"min": 0.6, "label": "Emerging track · unsettled", "note": "A high-potential window is open, but it will not stay open forever."},
    {"min": 0.4, "label": "Growth category · room to reframe", "note": "Potential exists, but it needs a real category redefinition."},
    {"min": 0.25, "label": "Mature market · micro-innovation", "note": "Visible optimization space is shrinking and the ceiling is showing."},
    {"min": 0, "label": "Saturated / long-tail competition", "note": "The best answer inside the old frame may just be a more refined ceiling."}
]

D["paths"] = {
    "fast": {"label": "L4→L5 fast leap", "summary": "All factors arrive together; the structure for a fast leap is present.", "action": "Lock a scene before the window closes; do not swap the symbol asset at the peak."},
    "slow": {"label": "L6→L7 slow fermentation", "summary": "Instant structure is weak, but long-term E(t) can weld a small fluctuation into a new basin of attraction.", "action": "Design the narrative rhythm on a five-year scale; do not judge slow fermentation by fast-start metrics."},
    "broken": {"label": "L4→L5 failed leap", "summary": "The initial conditions may be good, but no consistent narrative feeds them; the leap stalls.", "action": "Fix the narrative before the name: check whether product, promise and communication contradict each other."},
    "ceiling": {"label": "Potential ceiling · reframe first", "summary": "The original category's ceiling locks the name's amplification space. Reframe the category before optimizing the name.", "action": "Pause name optimization; list three reframing candidates and estimate Ψ_eff = Ψ_industry × R."},
    "build": {"label": "Conditions pending · buy time with E(t)", "summary": "Structure is adequate but not a fast leap; it needs longer narrative input or stronger category reframing.", "action": "Break E(t) into executable actions and validate for three to five years, not one campaign."}
}

D["bands"] = {"teal": "strong", "blue": "medium", "amber": "weak", "coral": "very weak"}

D["confidence"] = {
    "高 · 原文校准": "High · source-calibrated",
    "中高 · 部分原文明示": "Medium-high · partial source",
    "中 · 启发式": "Medium · heuristic",
    "中 · 原文候选名": "Medium · source candidate",
    "中低 · 早期推演": "Medium-low · early-stage",
    "低 · 中性先验": "Low · neutral prior",
    "手动校准": "Manual calibration"
}

D["footnotes"] = {
    "calibration": "This tool does not ship company calibration cases; every factor is a heuristic estimate based on the current input, for directional comparison only — not a historical fit or a verdict on a company.",
    "alpha": "This tool uses a proxy α = C^0.7 / (1 + e^(−4(Ψ−0.45))) and β = 0.35. These are directional demonstration settings, not a historical fit.",
    "limit": "FAI is a fast-loop tool. It gives directional judgment and cannot precisely predict the success of a new brand; what it misses is the slow loop and the true L7.",
    "factors": "Factors are heuristic estimates. Use Advanced calibration to adjust them."
}

D["cases"] = {}

D["sourceOverrides"] = {}

D["priors"] = {}

D["priorAliases"] = {}

D["presets"] = []

D["rounds"] = [
    {"n": 1, "title": "A name is a field", "tag": "origin", "summary": "A name is an initial fluctuation amplified nonlinearly by the market. Zodiac and hexagram readings act as attractors; like attracts like is positive feedback; a name, once public, is an irreversible ratchet. Naming is an L7 decision; amplification belongs to the slow loop.", "insight": "Name = initial condition (fluctuation)", "source": "The original note on I Ching company naming"},
    {"n": 2, "title": "Product of five factors", "tag": "model", "summary": "FAI = Ψ × C × M⁻¹ × S × E. It is a product, not a sum: if any factor approaches zero, the whole effect approaches zero. Factor 1 is L7, factors 2–4 are L4–L5, factor 5 is L6.", "insight": "The name is a passive fluctuation; timing is an active choice of branching point.", "source": "Round 2: what raises the probability that a fluctuation is amplified?"},
    {"n": 3, "title": "Three flaws", "tag": "self-critique", "summary": "Ψ and S are not independent; E depends on time; a sixth factor (node position) is missing. The model uses fast-loop methods to describe slow-loop conditions; its flaws prove that the slow loop cannot be fully captured by the fast loop.", "insight": "The residual is the true L7.", "source": "Round 3: can it be quantified?"},
    {"n": 4, "title": "The sixth factor, B_edge", "tag": "revision", "summary": "Edge betweenness B_edge measures a name's ability to cross communities, but it is highly redundant with S. The tendency is to merge them as S×B^γ. Blind spot: some brands do not rely on cross-circle bridges; they take root inside a circle and seep outward.", "insight": "The model exposed its own blind spot.", "source": "Round 4: can betweenness centrality quantify it?"},
    {"n": 5, "title": "Three time paths", "tag": "paths", "summary": "Fast take-off: all factors arrive together. Failed leap: excellent initial conditions but insufficient narrative support. Super-slow fermentation: static FAI at naming is very low, then long-term narrative accumulates.", "insight": "The model explains fast starts, not slow fermentation.", "source": "Round 5: comparing three time paths."},
    {"n": 6, "title": "Time correction", "tag": "time", "summary": "FAI_dynamic = FAI_static × [1 + α(1 − e^(−βt))]. α is not a constant; it is a function of C and Ψ. With small historical samples it can only support directional judgment, not accurate prediction.", "insight": "An honest answer beats a pretty correlation.", "source": "Round 6: can α be fitted from historical data?"},
    {"n": 7, "title": "Reverse six steps", "tag": "method", "summary": "Assess Ψ → build the C-landscape → enumerate S×B_edge candidates → filter for M⁻¹≈1 → rank by the product → verify E(0). Use FAI to narrow one hundred candidates to three to five, then turn off the computer and choose by intuition.", "insight": "S and C pull against each other; the optimum sits at their intersection.", "source": "Round 7: can the model be run in reverse?"}
]

Path("assets/_en_part1.json").write_text(json.dumps(D, ensure_ascii=False), encoding="utf-8")
print("part1 written", len(json.dumps(D)))
