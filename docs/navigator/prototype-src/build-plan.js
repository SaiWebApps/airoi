// Builds Engineering_Plan.html from plan-data.js, plan.html and the prototype's own calculation.
const fs = require("fs"), vm = require("vm");
const { M, MAP, TOOLS, TESTKIT } = require("./plan-data.js");
const f = (p, w) => fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`).toString("base64");
const faces = [["Barlow", "barlow"], ["Barlow Semi Condensed", "barlow-semi-condensed"]].flatMap(([n, p]) => [500, 600].map(w => `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${f(p, w)}) format("woff2")}`)).join("\n");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const md = s => esc(s).replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');

// reference results
const box = { module: {} }; vm.createContext(box);
const ref = JSON.parse(vm.runInContext(fs.readFileSync("content.js", "utf8") + "\n" + fs.readFileSync("engine.js", "utf8") + `
;(() => { const plain = o => JSON.parse(JSON.stringify(o)), b = { ...SAMPLE }, procs = {}, results = {};
  for (const id in PROC) { const a = procs[id] = { ans: PROC[id].ans, catches: PROC[id].catches, keep: {} }, e = price(id, a, b);
    results[id] = { process: PROC[id].label, result: KIND[e.kind].name, costToday: Math.round(e.today), costWithAI: Math.round(e.withAI), runningCost: Math.round(e.run), setup: Math.round(e.setup), paybackMonths: Number.isFinite(e.payback) ? +e.payback.toFixed(1) : null, worthTaking: e.worth }; }
  const score = (r, bad, sure = true) => roiScore({ ...r, factor: {} }, bad ? [{ ...bad, factor: {} }] : [], {}, Object.fromEntries(Object.keys(PROC).map(i => [i, sure])));
  for (const id in PROC) { const r = schedule({ budget: 1e12, teams: 1, risk: "bold", order: [id], option: {}, mods: {} }, procs, b); results[id].score = score(r).score; results[id].scoreIfVolumeIsAnEstimate = score(r, null, false).score; }
  const settings = { budget: 400e3, teams: 2, risk: "balanced", order: ["forecast", "chase", "invoices"], option: {}, mods: {}, results: {} }, r = schedule(settings, procs, b), aiTest = [], risk = schedule({ ...settings, mods: { use: { invoices: .5 } }, locked: { ids: r.items.map(i => i.id), off: {} } }, procs, b), three = score(r, risk);
  for (let i = 0; i < 32; i++) { const a = [0, 1, 2, 3, 4].map(k => i >> k & 1); aiTest.push({ answers: a, result: KIND[verdict(a).kind].name }); }
  return JSON.stringify({ inputs: { company: plain(b), taxRate: TAX, processes: plain(PROC), kindsOfAI: plain(KIND), options: plain(OPTION), groundwork: plain(BASE), risk: plain(RISK), aiTestQuestions: plain(TEST), successMeasures: plain(MEASURE), scoreSettings: plain(SCORE), scoreBands: plain(BAND) },
    results: { returnOnCapital: +(profitAfterTax(b) / capital(b)).toFixed(4), processes: results, aiTest, threeMovePlan: { settings: { budget: settings.budget, teams: 2, risk: "balanced", order: settings.order }, moves: r.items.map(x => ({ id: x.id, team: x.lane + 1, startWeek: x.start, testWeek: x.test, liveWeek: x.live })), spent: Math.round(r.spent), lowestPoint: Math.round(r.low), lowestWeek: r.lowAt, backAboveZeroWeek: r.back, score: { ifAllGoesToPlan: three.steps[0], beforeAnyTest: three.steps[2], withOneUnansweredRisk: three.score, unansweredRisk: "Half the accounts payable team ignores the new tool" } }, measuredShare: { minutesToday: 15, minutesExpected: 9.8, minutesMeasured: 9.5, shareNewWay: 90, result: +outcome({ kind: "workflow", min: 15, minAfter: 9.8 }, { time: 9.8, use: 80, test: 4, guard: 6 }, { time: 9.5, use: 90, test: 4, guard: 6 }).factor.toFixed(3) } } }); })()`, box));

const road = M.map((m, i) => `<li><a href="#m${i + 1}" aria-label="Milestone ${i + 1}: ${m.name}">${i + 1}<span> ${m.name}</span></a></li>`).join("");
const map = n => `<div class="map"><h3>What exists after milestone ${n}</h3>${MAP.map(([name, boxes]) => `<div class="row"><p>${name}</p><div>${boxes.map(([b, first, more]) => { const c = first > n ? "later" : first === n ? "now" : more.includes(n) ? "more" : ""; const say = { later: "not built yet", now: "new", more: "improved", "": "built" }[c]; return `<span class="${c}" title="${say}">${b}</span>`; }).join("")}</div></div>`).join("")}
<div class="key"><span><i class="now"></i>New</span><span><i class="more"></i>Improved</span><span><i></i>Built</span><span><i class="later"></i>Not yet</span></div></div>`;
const tool = Object.fromEntries(TOOLS.map(t => [t[0], t]));
const phase = (p, id) => `<details id="p${id.replace(".", "-")}"><summary><span class="id">${id}</span><b>${p.name}</b><span class="c">${p.steps.length} steps</span><span class="b">${p.builds}</span></summary><div class="in">
<div class="cols"><span></span><span>Step</span><span>Unit test</span></div>
${p.steps.map(([s, t], i) => `<label><input type="checkbox" class="st" data-t="${id}.${i + 1}"><span>${esc(s)}</span><span>${esc(t)}</span></label>`).join("\n")}
<label class="gate"><input type="checkbox" data-t="${id}"><span><b>${p.kind || "Integration test"}</b>${esc(p.test)}</span></label>
${p.tool ? `<div class="tl"><b>Tools to consider:</b> ${p.tool.map(t => `<a href="#t-${t}">${tool[t][1][0].toLowerCase() + tool[t][1].slice(1)}</a>`).join(", ")}</div>` : ""}</div></details>`;
const miles = M.map((m, i) => `<section class="mile" id="m${i + 1}"><h2><i>${i + 1}</i>${m.name}</h2>${map(i + 1)}<div>
<p class="can">When this is done, an executive can ${m.can}</p><p class="ask"><b>Question it settles:</b> ${m.settles}</p>
${m.phases.map((p, j) => phase(p, `${i + 1}.${j + 1}`)).join("\n")}
<label class="accept"><input type="checkbox" data-t="${i + 1}"><span><b>Acceptance test</b>${esc(m.accept)}</span></label></div></section>`).join("\n");
const tools = TOOLS.map(([id, name, ph, opts, start]) => `<div class="tool" id="t-${id}"><h3>${name} <a href="#p${ph.replace(".", "-")}">phase ${ph}</a></h3><div class="scroll"><table><thead><tr><th>Option</th><th>Good for</th><th>Watch for</th></tr></thead><tbody>${opts.map(o => `<tr>${o.map(c => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p><b>Start with:</b> ${md(start)}</p></div>`).join("\n");
const usd = n => "$" + n.toLocaleString("en-US");
const refs = Object.values(ref.results.processes).map(r => `<tr><td>${r.process}</td><td>${r.result}</td>${[r.costToday, r.costWithAI, r.runningCost, r.setup].map(n => `<td class="num">${usd(n)}</td>`).join("")}<td class="num">${r.paybackMonths ?? "Never"}</td><td class="num">${r.score}</td><td>${r.worthTaking ? "Take it" : "Leave it alone"}</td></tr>`).join("");
const stairs = M.map((m, i) => `<li style="--n:${i + 1}"><a href="#m${i + 1}"><b>${m.name}</b><p>${m.adds}</p><i>${i + 1}</i></a></li>`).join("");
const words = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const parts = { "/*FACES*/": faces, "<!--ROAD-->": road, "<!--STAIRS-->": stairs, "<!--NM-->": words[M.length], "<!--MILES-->": miles, "<!--TOOLS-->": tools, "<!--KIT-->": TESTKIT.map(([a, b]) => `<tr><td>${md(a)}</td><td>${b}</td></tr>`).join(""), "<!--REF-->": refs, "<!--S0-->": ref.results.threeMovePlan.score.ifAllGoesToPlan, "<!--S1-->": ref.results.threeMovePlan.score.beforeAnyTest, "<!--S2-->": ref.results.threeMovePlan.score.withOneUnansweredRisk, "/*FIXTURE*/": JSON.stringify(ref, null, 1).replace(/</g, "\\u003c") };
fs.writeFileSync("Engineering_Plan.html", Object.entries(parts).reduce((s, [k, v]) => s.split(k).join(v), fs.readFileSync("plan.html", "utf8")));
