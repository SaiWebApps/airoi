const pptxgen = require("pptxgenjs");
const fs = require("fs");
const { applyTheme } = require("/root/.claude/skills/synced/c555ba22-3c85-42bc-a99e-aafe461f2757_99cf19a7-984d-4624-b3a8-a2cafcbea522/pptx/scripts/apply_theme.js");

const THEME = {
  name: "AI ROI Navigator",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1D2433", lt1: "FFFFFF", dk2: "4A5263", lt2: "F3F1EC",
    accent1: "0F766E", accent2: "B45309", accent3: "B42318", accent4: "3B2F7A",
    accent5: "D8EEEA", accent6: "FBECD5", hlink: "0F766E", folHlink: "4A5263",
  },
};
const HEX = THEME.colors;
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "AI ROI Navigator: project overview";
const C = pres.SchemeColor;
const W = 13.333;

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.3, w: 11.5, h: 1.6, fontFace: THEME.headFontFace, fontSize: 48, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.1, w: 11.0, h: 1.6, fontSize: 20, color: C.accent5, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.8, y: 2.4, w: 11, h: 0.5, fontSize: 16, bold: true, color: C.accent5, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.95, w: 11.5, h: 1.6, fontFace: THEME.headFontFace, fontSize: 40, bold: true, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.3, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: C.text1, valign: "top", align: "left", margin: 0 }, text: "" } },
    { text: { text: "AI ROI Navigator · working title · all company figures illustrative", options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.text2, margin: 0 } } },
  ],
  slideNumber: { x: 12.3, y: 7.0, w: 0.45, h: 0.3, fontSize: 10, color: C.text2, align: "right" },
});

let sec = "";
function slide(master, title, notes) {
  const s = pres.addSlide({ masterName: master, sectionTitle: sec });
  if (title) s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
function section(title) { sec = title; pres.addSection({ title }); }
function txt(s, text, o) { s.addText(text, Object.assign({ isTextBox: true, fontSize: 14, color: C.text1, valign: "top", margin: 0 }, o)); }
function card(s, x, y, w, h, fill, name) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill || C.background2 }, line: { color: fill || C.background2 }, objectName: name });
}
function node(s, x, y, label, fill, color) { // the motif: a tree node
  s.addShape(pres.shapes.OVAL, { x, y, w: 0.46, h: 0.46, fill: { color: fill || C.accent1 }, line: { color: fill || C.accent1 } });
  s.addText(label, { isTextBox: true, x, y, w: 0.46, h: 0.46, fontSize: 13, bold: true, color: color || C.background1, align: "center", valign: "middle", margin: 0 });
}
function bullets(s, items, o) {
  s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })),
    Object.assign({ isTextBox: true, fontSize: 15, color: C.text1, valign: "top", paraSpaceAfter: 6, margin: 0 }, o));
}
function source(s, text) { txt(s, text, { x: 0.6, y: 6.55, w: 11.6, h: 0.35, fontSize: 10, color: C.text2, italic: true }); }

// ============ 1. Title ============
section("Overview");
{
  const s = slide("TITLE_DARK", "AI ROI Navigator",
    "Working title. This deck covers the project and goals, mockups of the app flow, and a summary of the engineering plan. The full engineering plan is a separate document for contractors.");
  s.addText("Finding where AI pays back in your business, process by process\nProject overview · mockups · build plan · December 2026", { placeholder: "body" });
  // motif: a small tree
  const pts = [[10.6, 0.9], [11.6, 0.5], [11.6, 1.3], [12.5, 0.25], [12.5, 0.75], [12.5, 1.55]];
  [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]].forEach(([a, b]) => s.addShape(pres.shapes.LINE, { x: pts[a][0] + 0.15, y: Math.min(pts[a][1], pts[b][1]) + 0.15, w: pts[b][0] - pts[a][0], h: Math.abs(pts[b][1] - pts[a][1]), flipV: pts[b][1] < pts[a][1], line: { color: HEX.dk2, width: 1.25 } }));
  pts.forEach(([x, y], i) => s.addShape(pres.shapes.OVAL, { x, y, w: 0.3, h: 0.3, fill: { color: i === 4 ? HEX.accent2 : HEX.accent1 }, line: { color: i === 4 ? HEX.accent2 : HEX.accent1 } }));
}

// ============ 2. Problem ============
{
  const s = slide("CONTENT", "Most AI money is spent before anyone knows where it pays back",
    "MIT NANDA's 2025 'GenAI Divide' report (150 interviews, 350-employee survey, 300 public deployments) found ~95% of enterprise GenAI pilots had little or no measurable P&L impact. McKinsey's State of AI 2026 (1,719 respondents, fielded May-June 2026) found only ~6% qualify as high performers (5%+ of EBIT attributable to AI), unchanged from the prior year. MIT also found more than half of GenAI budgets going to sales and marketing tools while the clearest returns came from back-office automation.");
  const stats = [
    ["~95%", "of enterprise GenAI pilots showed little or no measurable P&L impact", "MIT NANDA, The GenAI Divide, 2025"],
    ["~6%", "of companies attribute 5%+ of EBIT to AI, the same share as a year earlier", "McKinsey, The State of AI, 2026"],
    [">50%", "of GenAI budgets go to sales & marketing tools, while the clearest returns are in back-office work", "MIT NANDA, 2025"],
  ];
  stats.forEach(([n, d, src], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.7, 3.8, 4.4, C.background2, "stat" + i);
    txt(s, n, { x: x + 0.35, y: 2.0, w: 3.2, h: 1.2, fontFace: THEME.headFontFace, fontSize: 60, bold: true, color: i === 2 ? C.accent2 : C.accent1 });
    txt(s, d, { x: x + 0.35, y: 3.4, w: 3.15, h: 1.7, fontSize: 18 });
    txt(s, src, { x: x + 0.35, y: 5.45, w: 3.15, h: 0.4, fontSize: 11, color: C.text2, italic: true });
  });
}

// ============ 3. Insight ============
{
  const s = slide("CONTENT", "Winners start from the P&L and redesign the work",
    "McKinsey 2026: nearly three-quarters of AI high performers report fundamentally redesigning workflows, versus about a quarter of everyone else. Anthropic Economic Index (Jan 2026): API (enterprise) usage is about three-quarters automation, and office and administrative tasks rose to 13% of API traffic, consistent with back-office automation. Our product is built around this: start with where the money goes, then find the work, then fit the AI.");
  card(s, 0.6, 1.6, 5.9, 3.9, C.background2, "typical");
  txt(s, "How most companies pick AI projects", { x: 0.95, y: 1.85, w: 5.3, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
  bullets(s, ["Start from a tool or a vendor demo", "Pilot wherever an enthusiast volunteers", "Measure activity: users, prompts, licences", "Ask about ROI after the pilot", "One big bet, approved or killed as a whole"], { x: 0.95, y: 2.5, w: 5.3, h: 2.9, fontSize: 17, color: C.text2 });
  card(s, 6.85, 1.6, 5.9, 3.9, C.accent5, "ours");
  txt(s, "How the Navigator works", { x: 7.2, y: 1.85, w: 5.3, h: 0.5, fontSize: 18, bold: true, color: C.accent1 });
  bullets(s, ["Start from ROIC: where the return is made", "Break each line into processes and cost them", "Match each process to the simplest AI that fits", "Show today's cost next to AI's improvement, as ranges", "Stage the money: small bets, clear gates"], { x: 7.2, y: 2.5, w: 5.3, h: 2.9, fontSize: 17 });
  source(s, "~3/4 of AI high performers fundamentally redesign workflows vs ~1/4 of others (McKinsey, State of AI 2026). ~3/4 of enterprise API use of Claude is automation; office & admin tasks are 13% of API traffic (Anthropic Economic Index, Jan 2026).");
}

// ============ 4. What we're building ============
section("The product");
{
  const s = slide("CONTENT", "A guided map from your financials to a staged AI plan",
    "Inputs can be as rich as audited statements and product plans or as thin as a paragraph. The app works with the executive, asking questions where the map is most uncertain, until it can name processes, their current cost, and what AI could change.");
  txt(s, "A CFO or CEO brings statements, plans or just a short summary. The Navigator builds a tree of how the business makes its return, asks the questions that matter most, finds the processes where AI can help, prices today's cost against AI's improvement, and lays out a stage-gated plan with options and trade-offs.", { x: 0.6, y: 1.45, w: 12.1, h: 1.1, fontSize: 18, color: C.text2 });
  const steps = [
    ["1", "Map", "Turn documents into a ROIC value-driver tree. Fog marks what we don't know yet."],
    ["2", "Find", "Drill into functions and processes; cost them; match each to an AI pattern."],
    ["3", "Plan", "Weigh buy / configure / build, check readiness, and sequence moves behind gates."],
  ];
  steps.forEach(([n, h, d], i) => {
    const x = 0.6 + i * 4.15;
    card(s, x, 2.95, 3.85, 3.2, i === 1 ? C.accent5 : C.background2, "step" + n);
    node(s, x + 0.35, 3.25, n, i === 1 ? C.accent1 : C.text1);
    txt(s, h, { x: x + 0.35, y: 3.9, w: 3.2, h: 0.6, fontFace: THEME.headFontFace, fontSize: 28, bold: true });
    txt(s, d, { x: x + 0.35, y: 4.6, w: 3.2, h: 1.4, fontSize: 16, color: C.text2 });
    if (i < 2) s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: x + 3.9, y: 4.47, w: 0.22, h: 0.18, rotate: 90, fill: { color: C.text2 }, line: { color: C.text2 } });
  });
  txt(s, "Output: a one-page board brief, generated from the tree, with every figure traceable to a source or a stated assumption.", { x: 0.6, y: 6.3, w: 12.1, h: 0.4, fontSize: 14, bold: true, color: C.accent1 });
}

// ============ 5. Goals ============
{
  const s = slide("CONTENT", "Goals for this project, and how we'll know it's working",
    "Success metrics are proposed targets for Sairam to confirm, not benchmarks. They are written so contractors and early CFO testers can be held to them.");
  txt(s, "Project goals", { x: 0.6, y: 1.5, w: 5.8, h: 0.45, fontSize: 18, bold: true, color: C.accent1 });
  const goals = [
    "Validate the flow with 5 to 8 CFOs using the clickable mockup before any code is written",
    "Have contractors ship an MVP for one industry in about 14 weeks",
    "Reuse the Wharton four-layer framework (SCALE, ROIC, stage-gate, scorecard) as the evaluation engine",
    "Keep every number explainable: deterministic math, sources and ranges",
  ];
  goals.forEach((g, i) => { node(s, 0.6, 2.1 + i * 1.05, String(i + 1), C.text1); txt(s, g, { x: 1.25, y: 2.13 + i * 1.05, w: 5.2, h: 0.9, fontSize: 15 }); });
  card(s, 6.9, 1.5, 5.85, 4.85, C.background2, "metrics");
  txt(s, "Proposed success measures for the MVP", { x: 7.2, y: 1.75, w: 5.3, h: 0.45, fontSize: 18, bold: true, color: C.accent1 });
  const m = [["< 20 min", "from upload to first costed AI opportunity"], ["≥ 70%", "of test CFOs call the top-3 list right or close"], ["≥ 50%", "would forward the board brief unedited"], ["± 30%", "process cost estimates vs the client's own numbers on 3 pilots"]];
  m.forEach(([a, b], i) => {
    txt(s, a, { x: 7.2, y: 2.35 + i * 0.95, w: 1.9, h: 0.7, fontFace: THEME.headFontFace, fontSize: 26, bold: true, color: C.text1 });
    txt(s, b, { x: 9.15, y: 2.42 + i * 0.95, w: 3.4, h: 0.8, fontSize: 14, color: C.text2 });
  });
}

// ============ 6. Trees not dashboards ============
{
  const s = slide("CONTENT", "Why trees and questions instead of dashboards",
    "Pushback included on purpose: a pure tree interface will not survive contact with a board. The board brief is the single summary view, and it is generated from the tree, so it never disagrees with it.");
  const rows = [
    ["Dashboards", "Trees + questions"],
    ["Show what happened", "Explain why, and where to act"],
    ["Assume the data is complete", "Make gaps visible (fog) and close them"],
    ["Every metric looks equally important", "Size each branch by dollars and uncertainty"],
    ["The user hunts for the insight", "The next question is chosen for them"],
  ];
  s.addTable(rows.map((r, i) => r.map((c, j) => ({ text: c, options: { bold: i === 0, fontSize: i === 0 ? 16 : 15, color: i === 0 ? (j ? C.accent1 : C.text2) : (j ? C.text1 : C.text2), fill: { color: j ? C.accent5 : C.background2 } } }))),
    { x: 0.6, y: 1.55, w: 7.4, colW: [3.5, 3.9], rowH: 0.62, border: { type: "solid", pt: 2, color: HEX.lt1 }, margin: [0.08, 0.15, 0.08, 0.15], valign: "middle" });
  card(s, 8.4, 1.55, 4.35, 4.6, C.accent6, "pushback");
  txt(s, "Where I'd push back", { x: 8.7, y: 1.8, w: 3.8, h: 0.45, fontSize: 18, bold: true, color: C.accent2 });
  txt(s, "A CFO still needs one page to take to the board. Keep exactly one summary view, the board brief, and generate it from the tree so the two never disagree.\n\nAnd keep game mechanics quiet: progress, fog and gates, not points or badges. The audience is skeptical and short on time.", { x: 8.7, y: 2.35, w: 3.8, h: 3.6, fontSize: 15 });
}

// ============ 7. Frameworks ============
section("Frameworks");
{
  const s = slide("CONTENT", "The recommended framework stack: six proven tools, chained",
    "Each layer answers one question and hands a structured output to the next. ROIC tree: Koller et al., Valuation (McKinsey), and Layer 1 of the Wharton paper. APQC Process Classification Framework: cross-industry taxonomy with 13 categories and five levels (category, process group, process, activity, task). Time-driven activity-based costing: Kaplan & Anderson, HBR 2004; needs only two estimates per process, the cost per minute of capacity and the minutes per transaction. AI fit: Eloundou et al. 2023 task exposure rubric (E0/E1/E2) and Anthropic's 'Building effective agents' guidance to use the simplest pattern that works. Opportunity Solution Tree: Teresa Torres, Product Talk. SCALE (Prof. Gad Allon) and stage-gate (Cooper 1990): Layers 0 and 2 of the Wharton paper.");
  const L = [
    ["ROIC value-driver tree", "Where is the return made?", "Koller et al., Valuation; Wharton paper, Layer 1"],
    ["Standard process map (APQC PCF)", "Which processes sit behind each line?", "APQC Process Classification Framework"],
    ["Time-driven activity costing", "What does each process cost today?", "Kaplan & Anderson, HBR 2004"],
    ["AI fit + pattern ladder", "Can AI do it, and with what?", "Eloundou et al. 2023; Anthropic, Building effective agents"],
    ["Opportunity solution tree", "Which bets, and what to test first?", "Torres, Product Talk"],
    ["SCALE readiness + stage-gate", "Are we ready, and how do we stage the money?", "Allon (SCALE); Cooper 1990; Wharton paper, Layers 0 & 2"],
  ];
  L.forEach(([a, q, src], i) => {
    const y = 1.5 + i * 0.84;
    if (i < L.length - 1) s.addShape(pres.shapes.LINE, { x: 0.83, y: y + 0.46, w: 0, h: 0.38, line: { color: HEX.dk2, width: 1.5 } });
    node(s, 0.6, y, String(i + 1), i === 3 ? C.accent2 : C.accent1);
    txt(s, a, { x: 1.3, y: y + 0.06, w: 4.2, h: 0.4, fontSize: 17, bold: true });
    txt(s, q, { x: 5.6, y: y + 0.07, w: 3.6, h: 0.4, fontSize: 15, color: C.text2 });
    txt(s, src, { x: 9.3, y: y + 0.09, w: 3.45, h: 0.6, fontSize: 11, color: C.text2, italic: true });
  });
  txt(s, "New in this stack vs. the March spec: layers 2 to 5. They turn 'should we invest in this AI project?' into 'which AI projects should we be looking at?'", { x: 0.6, y: 6.55, w: 12.1, h: 0.4, fontSize: 13, bold: true, color: C.accent1 });
}

// ============ 8. Value map + what we dropped ============
{
  const s = slide("CONTENT", "\"Value map\" means two tools; we use both",
    "Value Proposition Canvas: Osterwalder et al., Strategyzer; its 'value map' side lists products, pain relievers and gain creators. Value stream mapping comes from Lean (Toyota) and maps steps and waits in a process. Considered and deferred: Wardley maps (strong for tech strategy but abstract for a CFO), Porter's value chain (APQC gives the same view at more useful depth), BCG growth-share matrix (portfolio-level, not process-level).");
  const cols = [
    ["Value stream map (Lean)", "Steps and waits inside one process", "Core. Used in every process drill-down to show which steps AI removes or speeds up.", C.accent5, C.accent1],
    ["Value Proposition Canvas (Strategyzer)", "Customer pains and gains vs. what you offer", "Optional lens on the 'Grow revenue' branch, where AI changes what customers get.", C.background2, C.text1],
    ["Considered, deferred", "Wardley maps · Porter value chain · BCG matrix", "Too abstract for this audience, or already covered at better depth by APQC and ROIC.", C.background2, C.text2],
  ];
  cols.forEach(([h, what, use, fill, col], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.6, 3.8, 4.6, fill, "vm" + i);
    txt(s, h, { x: x + 0.3, y: 1.85, w: 3.2, h: 0.9, fontSize: 18, bold: true, color: col });
    txt(s, what, { x: x + 0.3, y: 2.85, w: 3.2, h: 0.9, fontSize: 15, italic: true, color: C.text2 });
    txt(s, use, { x: x + 0.3, y: 3.9, w: 3.2, h: 2.0, fontSize: 15 });
  });
}

// ============ 9. Pattern ladder ============
{
  const s = slide("CONTENT", "The AI pattern ladder: use the lowest rung that works",
    "Anthropic's 'Building effective agents' recommends finding the simplest solution possible and only adding complexity when needed; workflows (predefined code paths) are more predictable than agents (model-directed). Agent Skills: packaged instructions and scripts Claude loads on demand (Anthropic, Oct 2025; published as an open standard Dec 2025). MIT NANDA 2025: purchased or partnered solutions succeeded about 67% of the time; internal builds about one-third as often. Classic ML is included because some of the best 'AI' opportunities (forecasting) aren't LLM problems at all, and the tool should say so.");
  const R = [
    ["Classic ML", "Forecasts, scoring", "Demand forecast"],
    ["Skills", "Packaged instructions + scripts", "Close checklists"],
    ["RAG", "Answers from your documents & data", "Order-status replies"],
    ["Workflow", "Fixed steps, AI inside some", "Invoice capture"],
    ["Agent", "AI chooses steps & tools", "Collections outreach"],
    ["Redesign", "Rebuild the process around AI", "Self-serve ordering"],
  ];
  R.forEach(([n, d, e], i) => {
    const x = 0.6 + i * 2.05, h = 1.6 + i * 0.5, y = 6.0 - h;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.9, h, rectRadius: 0.06, fill: { color: i === 0 ? HEX.lt2 : i < 3 ? HEX.accent5 : i < 5 ? HEX.accent6 : HEX.dk1 }, line: { color: i === 0 ? HEX.lt2 : i < 3 ? HEX.accent5 : i < 5 ? HEX.accent6 : HEX.dk1 } });
    const col = i === 5 ? C.background1 : C.text1;
    txt(s, n, { x: x + 0.15, y: y + 0.15, w: 1.65, h: 0.4, fontSize: 17, bold: true, color: col });
    txt(s, d, { x: x + 0.15, y: y + 0.58, w: 1.65, h: 0.75, fontSize: 12, color: col });
    txt(s, "e.g. " + e, { x: x + 0.15, y: y + h - 0.5, w: 1.65, h: 0.4, fontSize: 11, italic: true, color: col });
  });
  txt(s, "Cost, risk and time to value rise left to right", { x: 0.6, y: 6.1, w: 7, h: 0.35, fontSize: 13, bold: true, color: C.accent2 });
  source(s, "Anthropic, Building effective agents (2024): use the simplest pattern that works. MIT NANDA (2025): bought or partnered tools succeeded ~67% of the time; internal builds about a third as often.");
}

// ============ 10. Game mechanics ============
{
  const s = slide("CONTENT", "Game mechanics that suit a CFO: progress, discovery and choices",
    "Value of information is a standard decision-analysis concept (Howard, 1966): ask the question whose answer is most likely to change the decision. Here, a node's priority = its dollar size × its uncertainty × its likely AI fit. We deliberately avoid points, badges and leaderboards.");
  const M = [
    ["Fog of war", "Every number shows its confidence. Unknown branches are fogged until answered."],
    ["Best next question", "Questions are ranked by $ size × uncertainty × AI fit, so every answer moves the map."],
    ["Unlocks", "AI opportunities appear on the tree as the fog clears around them."],
    ["The draft", "Pick 3 opportunities to plan; the rest stay on the bench with reasons."],
    ["Trade-off cards", "Buy, configure or build, each with cost, speed, lock-in and risk."],
    ["Gates as levels", "Money for the next phase unlocks only when a gate's test is passed."],
  ];
  M.forEach(([h, d], i) => {
    const col = i % 3, row = Math.floor(i / 3), x = 0.6 + col * 4.1, y = 1.55 + row * 2.2;
    card(s, x, y, 3.8, 1.95, row === 0 ? C.background2 : C.accent5, "m" + i);
    node(s, x + 0.3, y + 0.3, String(i + 1), C.text1);
    txt(s, h, { x: x + 0.95, y: y + 0.33, w: 2.7, h: 0.45, fontSize: 18, bold: true });
    txt(s, d, { x: x + 0.3, y: y + 0.9, w: 3.25, h: 0.95, fontSize: 14, color: C.text2 });
  });
  txt(s, "Not doing: points, badges, leaderboards, or avatars. Wrong signal for this audience.", { x: 0.6, y: 6.15, w: 12.1, h: 0.4, fontSize: 14, bold: true, color: C.accent3 });
}

// ============ Mockups ============
section("The experience");
{
  const s = slide("SECTION_DARK", "Seven screens, one sitting: from documents to a board brief");
  s.addText("Mockups", { placeholder: "kicker" });
  txt(s, "Example company: Halden Supply Co., a fictional $420M industrial distributor. The clickable version is prototype.html.", { x: 0.8, y: 4.7, w: 11, h: 0.8, fontSize: 16, color: C.accent5 });
}
const SHOTS = [
  ["s0", "1 · Bring whatever you have", ["Upload statements and plans, paste a summary, or look up a public company", "Each extracted figure links to its page", "Gaps are labelled 'we'll ask', not guessed silently"]],
  ["s1", "2 · Map the business as a ROIC tree", ["Solid boxes are stated; dashed boxes are fog", "One question at a time, chosen by $ × uncertainty × AI fit", "'Why we're asking' builds trust"]],
  ["s2", "3 · Zoom into a process and cost it", ["Standard APQC processes under each function", "Cost = volume × minutes × cost per minute", "Value stream shows which steps AI removes", "Unexplained cost is shown, not hidden"]],
  ["s3", "4 · Reveal opportunities, then draft three", ["Opportunity tree hangs off the target outcome", "Each card: pattern, today's cost, range, confidence", "Honest flags: 'this is classic ML, not GenAI'"]],
  ["s4", "5 · Weigh buy, configure or build", ["Same opportunity, three bets side by side", "Where it sits on the AI ladder", "SCALE readiness check gives a go / not-yet"]],
  ["s5", "6 · Build the stage-gated game plan", ["Each pick becomes a lane of small bets", "Gates carry explicit pass criteria", "Shows money at risk before the first gate"]],
  ["s6", "7 · Generate the board brief", ["The only summary view in the product", "Leads with the decision and the money at risk", "Includes what would make us stop, and what we're not doing"]],
];
const sizeOf = f => { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
SHOTS.forEach(([f, title, pts]) => {
  const s = slide("CONTENT", title);
  const p = `shots/${f}.png`, { w, h } = sizeOf(p);
  const maxW = 8.9, maxH = 5.45; let iw = maxW, ih = iw * h / w; if (ih > maxH) { ih = maxH; iw = ih * w / h; }
  s.addImage({ path: p, x: 0.6, y: 1.35, w: iw, h: ih, altText: "Mockup screen: " + title, shadow: { type: "outer", blur: 6, offset: 2, angle: 90, color: "000000", opacity: 0.18 } });
  const x = 0.6 + iw + 0.4;
  pts.forEach((t, i) => { node(s, x, 1.5 + i * 1.15, String(i + 1), C.accent1); txt(s, t, { x: x + 0.6, y: 1.52 + i * 1.15, w: W - 0.6 - x - 0.6, h: 1.0, fontSize: 15 }); });
});

// ============ Build ============
section("The build");
{
  const s = slide("CONTENT", "Architecture: AI reads and explains, math stays deterministic",
    "Same principle as the March spec: scoring and arithmetic are pure functions, testable and repeatable. Claude is used for extraction (with citations), classification against the process taxonomy, question wording and narrative. Model choice: Claude Opus 5.5 ($4 / $20 per million input / output tokens) for extraction and reasoning; Claude Haiku 5.5 ($0.10 / $0.50) for bulk classification. Estimated model cost per full session: roughly $3 to $8, dominated by reading a long annual report once and then reusing it via prompt caching.");
  const B = [
    [0.6, 1.6, "Ingest", "PDF, XLSX, PPTX, text\nSEC XBRL for public cos", C.background2],
    [0.6, 3.55, "Extract", "Claude + citations →\ncanonical chart of accounts", C.background2],
    [4.0, 1.6, "Business graph", "Tree of drivers, functions,\nprocesses, opportunities", C.accent5],
    [4.0, 3.55, "Question engine", "Ranks next question by\n$ × uncertainty × AI fit", C.accent6],
    [7.4, 1.6, "Costing + scoring", "TDABC math, ranges,\nSCALE, risk, stage-gate", C.accent5],
    [7.4, 3.55, "Plan + brief", "Game plan, trade-offs,\nboard brief (PDF)", C.background2],
    [10.65, 2.55, "Knowledge base", "APQC processes, AI pattern\nlibrary, cost benchmarks", C.background2],
  ];
  B.forEach(([x, y, h, d, f], i) => {
    card(s, x, y, i === 6 ? 2.1 : 3.0, 1.55, f, "arch" + i);
    txt(s, h, { x: x + 0.2, y: y + 0.15, w: 2.6, h: 0.4, fontSize: 17, bold: true });
    txt(s, d, { x: x + 0.2, y: y + 0.6, w: (i === 6 ? 1.8 : 2.65), h: 0.9, fontSize: 13, color: C.text2 });
  });
  bullets(s, ["Web app: Next.js + React, tree drawn with React Flow or d3-hierarchy", "Postgres for the business graph; object storage for documents", "Claude Opus 5.5 for extraction and reasoning; Haiku 5.5 for bulk classification", "Est. model cost ≈ $3–8 per full session with prompt caching"], { x: 0.6, y: 5.35, w: 12.1, h: 1.2, fontSize: 14 });
}
{
  const s = slide("CONTENT", "Build plan: validate first, then an MVP for one industry",
    "Durations assume a small contract team: tech lead / full-stack, frontend engineer with data-visualisation experience, AI engineer, part-time product designer, and a part-time FP&A advisor. Sairam acts as product owner. Budget is a rough assumption at blended contractor rates of $100-175/hour, not a quote; get 2-3 bids against the engineering plan.");
  const P = [
    ["Phase 0", "Validate", "3 weeks", "Test this mockup with 5–8 CFOs; pick the first industry; lock the data model", C.background2],
    ["Phase 1", "MVP", "~12 weeks", "Ingest → tree → questions → process costing → opportunities → plan → brief, for one industry", C.accent5],
    ["Phase 2", "Evaluate", "~8 weeks", "Plug in SCALE, risk table and scorecard from the Wharton framework; collaboration; benchmarks", C.accent6],
    ["Phase 3", "Integrate", "ongoing", "Read-only ERP connectors (e.g. NetSuite, QuickBooks); SSO; SOC 2", C.background2],
  ];
  P.forEach(([p, n, d, desc, f], i) => {
    const x = 0.6 + i * 3.08;
    card(s, x, 1.6, 2.88, 3.2, f, "ph" + i);
    txt(s, p + " · " + d, { x: x + 0.25, y: 1.85, w: 2.45, h: 0.35, fontSize: 13, color: C.text2, bold: true });
    txt(s, n, { x: x + 0.25, y: 2.25, w: 2.45, h: 0.6, fontFace: THEME.headFontFace, fontSize: 26, bold: true });
    txt(s, desc, { x: x + 0.25, y: 3.0, w: 2.45, h: 2.2, fontSize: 14, color: C.text2 });
  });
  card(s, 0.6, 5.1, 12.15, 0.95, C.background2, "team");
  txt(s, "Team: tech lead · frontend (data viz) · AI engineer · part-time designer · part-time FP&A advisor.   Rough MVP budget: $200–340K (assumption: blended contractor rates, phases 0–1). Get 2–3 bids.", { x: 0.85, y: 5.27, w: 11.7, h: 0.7, fontSize: 14 });
}
{
  const s = slide("CONTENT", "Risks worth naming now",
    "These are the places I'd expect the project to struggle. Each has a design answer already in the mockup or the engineering plan.");
  const R = [
    ["Statements don't show processes", "P&L lines are not processes. The question engine and peer ratios bridge the gap; show ranges, not points."],
    ["Made-up numbers", "LLM extracts and explains; all arithmetic is deterministic; every figure cites a page or a stated assumption."],
    ["CFOs won't upload sensitive data", "Start with public filings and summaries; no training on customer data; encryption, SSO, SOC 2 on the roadmap."],
    ["Benchmarks are thin at launch", "Start with one industry and published cost data; let each engagement improve the library."],
    ["Taxonomy licensing", "Confirm APQC PCF terms for commercial use, or build an equivalent process library."],
    ["Feels like a toy", "Mechanics stay quiet; the output is a board-grade brief; test tone in Phase 0."],
  ];
  R.forEach(([h, d], i) => {
    const col = i % 2, row = Math.floor(i / 2), x = 0.6 + col * 6.15, y = 1.5 + row * 1.68;
    card(s, x, y, 5.95, 1.5, row === 0 && col === 0 ? C.accent6 : C.background2, "risk" + i);
    txt(s, h, { x: x + 0.3, y: y + 0.18, w: 5.4, h: 0.4, fontSize: 16, bold: true });
    txt(s, d, { x: x + 0.3, y: y + 0.62, w: 5.4, h: 0.8, fontSize: 14, color: C.text2 });
  });
}
{
  const s = slide("CONTENT", "Decisions I need from you before contractors start",
    "These change scope and cost. Recommended defaults are in the engineering plan.");
  const D = [
    ["First industry", "Recommend B2B distribution or business services: heavy back office, clear processes."],
    ["Relationship to the March spec", "Recommend: one product. Discovery (new) feeds the existing evaluation engine."],
    ["Go-to-market", "Self-serve vs. advisor-led through the executive-education channel; changes onboarding depth."],
    ["Data posture", "Cloud with strict no-training terms vs. customer-hosted; affects architecture and cost."],
    ["Name", "'AI ROI Navigator' is a working title only."],
  ];
  D.forEach(([h, d], i) => {
    const y = 1.5 + i * 1.0;
    node(s, 0.6, y, String(i + 1), C.accent2);
    txt(s, h, { x: 1.3, y: y + 0.05, w: 3.6, h: 0.5, fontSize: 17, bold: true });
    txt(s, d, { x: 5.0, y: y + 0.07, w: 7.7, h: 0.8, fontSize: 15, color: C.text2 });
  });
}
{
  const s = slide("CONTENT", "Sources");
  const S = [
    "MIT NANDA, The GenAI Divide: State of AI in Business 2025 (via Fortune, Aug 18 2025)",
    "McKinsey, The State of AI in 2026: On the road to ROI (Aug 2026; survey of 1,719, May–Jun 2026)",
    "Anthropic, Economic Index report, January 2026",
    "Anthropic, Building effective agents (Dec 2024); Introducing Agent Skills (Oct 2025)",
    "Eloundou, Manning, Mishkin & Rock, GPTs are GPTs, arXiv 2303.10130 (2023)",
    "Kaplan & Anderson, Time-Driven Activity-Based Costing, Harvard Business Review (Nov 2004)",
    "APQC, Process Classification Framework, cross-industry",
    "Torres, Opportunity Solution Trees, Product Talk",
    "Osterwalder et al., Value Proposition Design, Strategyzer",
    "Koller, Goedhart & Wessels, Valuation (McKinsey & Company)",
    "Krishnan, Gandhi & Hepp, A Multi-Layer Framework for Evaluating the ROI of AI Projects, Wharton (Mar 2026)",
    "SEC EDGAR APIs (XBRL company facts), sec.gov",
  ];
  bullets(s, S, { x: 0.6, y: 1.45, w: 12.1, h: 5.0, fontSize: 14, paraSpaceAfter: 4 });
}

(async () => {
  await pres.writeFile({ fileName: "AI_ROI_Navigator_Deck.pptx" });
  await applyTheme("AI_ROI_Navigator_Deck.pptx", THEME);
  console.log("ok");
})();
