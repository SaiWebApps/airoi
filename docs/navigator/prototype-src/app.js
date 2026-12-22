const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const low = t => t.charAt(0).toLowerCase() + t.slice(1);
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const int = n => Math.round(n).toLocaleString("en-US");
function usd(n) {
  const s = n < 0 ? "−" : "", a = Math.abs(n);
  if (a >= 99.5e6) return s + "$" + int(a / 1e6) + "M";
  if (a >= 9.95e6) return s + "$" + int(a / 1e6) + "M";
  if (a >= 0.995e6) return s + "$" + (a / 1e6).toFixed(1).replace(".0", "") + "M";
  if (a >= 1e5) return s + "$" + Math.round(a / 1e4) * 10 + "K";
  return s + "$" + Math.round(a / 1e3) + "K";
}
const vol = n => n >= 1000 ? int(Math.round(n / 100) * 100) : int(n);
const mins = m => m >= 90 ? (m / 60).toFixed(1).replace(".0", "") + " hours" : (Math.round(m * 10) / 10) + (m === 1 ? " minute" : " minutes");
const months = m => m === Infinity ? "never" : m < 1.5 ? "about a month" : Math.round(m) + " months";
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const count = n => COUNT[n] || String(n);

const LENS = {
  "ROIC tree": "This split follows a ROIC tree: every dollar is either profit or tied up in the business.",
  "Value map": "This split follows a value map: what customers want, and what gets in their way.",
  "Process map": "This split follows a process map: the repeated work behind the number."
};
const PARENT = {}; ["over", "cash", "cust", "deliv"].forEach(k => PARENT[k] = "root");
for (const k in BRANCH) BRANCH[k].kids.forEach(c => PARENT[c] = k);
const LIMBS = ["cust", "deliv", "over", "cash"];
const label = id => (BRANCH[id] || STOP[id] || PROC[id]).label;
const trail = id => { const t = []; while (PARENT[id] && PARENT[id] !== "root") { id = PARENT[id]; t.unshift(label(id)); } return t; };

const fresh = () => ({ stage: "start", input: null, b: { ...SAMPLE }, source: null, goal: null, open: {}, ans: {}, proc: {}, hand: [], left: [], seen: {}, active: null, waiting: [], plan: null, sel: null, duel: null, owner: {}, max: 0 });
let S = fresh(), toastTimer = null;
const KEY = "navigator-session-2";
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.stage) S = o; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const pr = id => S.proc[id] || (S.proc[id] = { phase: "price", ans: [], catches: PROC[id].catches, keep: {} });
const cost = (id, opt) => price(id, S.proc[id] || { ans: [] }, S.b, opt);
const hoped = id => price(id, { ...(S.proc[id] || {}), ans: PROC[id].ans, catches: PROC[id].catches, keep: {} }, S.b);
const moveName = id => { const k = cost(id).kind; return k === "drop" ? `Stop the ${low(label(id))}` : `${label(id)}: ${KIND[k].noun}`; };

/* ---------- where to dig next ---------- */
const leaves = id => PROC[id] ? [id] : STOP[id] ? [] : BRANCH[id].kids.flatMap(leaves);
const settled = id => S.hand.includes(id) || S.left.includes(id);
function score(id) { const e = hoped(id), g = PROC[id].goal[S.goal] || 0; return settled(id) || !e.worth ? 0 : (e.net + (S.goal === "cash" ? e.cash * .12 : 0)) * (.5 + g); }
const best = id => Math.max(0, ...leaves(id).map(score));
function nextUp() {   // the best node that is visible and not yet dug
  if (!Object.keys(S.open).length) return S.source === "plan" ? "cust" : GOALS[S.goal].first;   // the goal picks the first branch
  const seen = [];
  const walk = id => { if (PROC[id]) { if (!settled(id)) seen.push(id); return; } if (!BRANCH[id]) return; if (S.ans[id]) BRANCH[id].kids.forEach(walk); else seen.push(id); };
  LIMBS.forEach(walk);
  const inside = S.active && S.active !== "root" ? seen.filter(i => { let k = i; while (k && k !== "root") { if (k === S.active) return true; k = PARENT[k]; } return false; }) : [];
  const said = S.active && S.ans[S.active] && S.ans[S.active].child;
  if (said && PROC[said] && inside.includes(said) && hoped(said).worth) return said;
  if (said && BRANCH[said] && inside.includes(said)) return said;
  const top = a => a.slice().sort((x, y) => best(y) - best(x))[0];
  const a = top(inside), z = top(seen);
  if (a && best(a) > 0 && best(a) > best(z) * .35) return a;
  return z && best(z) > 0 ? z : null;
}
const restBest = () => Math.max(0, ...LIMBS.flatMap(leaves).filter(i => !settled(i)).map(i => { const e = hoped(i); return e.worth ? e.net : 0; }));

/* ---------- what each box on the board says ---------- */
const btn = (act, text, cls = "", more = "") => `<button class="btn ${cls}" data-act="${act}" ${more}>${text}</button>`;
const box = (act, text, sub = "", more = "") => act ? `<button class="box" data-act="${act}" ${more}>${text}${sub ? `<small class="num">${sub}</small>` : ""}</button>` : `<div class="box">${text}${sub ? `<small class="num">${sub}</small>` : ""}</div>`;

function inputs() {
  const pick = S.input;
  return [
    { id: "in-st", cls: "w-in in" + (pick === "st" ? " on" : ""), html: pick === "st" ? `<div class="panel"><h3>Financial statements</h3><p class="soft" id="fileNote" role="status">The prototype uses a sample company’s accounts.</p><div class="row">${btn("use:statements", "Use Halden Supply’s accounts", "main small")}</div></div>` : box("input:st", "Financial statements", "The clearest start for money and cost") },
    { id: "in-pl", cls: "w-in in" + (pick === "pl" ? " on" : ""), html: pick === "pl" ? `<div class="panel"><h3>A product plan</h3><p class="soft">Sample plan: quote faster, and help customers pick the right part. Costs will be estimates.</p><div class="row">${btn("use:plan", "Use Halden Supply’s plan", "main small")}</div></div>` : box("input:pl", "A product plan", "Starts from what customers pay you for") },
    { id: "in-su", cls: "w-in in" + (pick === "su" ? " on" : ""), html: pick === "su" ? `<div class="panel"><h3><label for="sum">A few sentences</label></h3><input class="field" id="nm" aria-label="Company name" placeholder="Company name" value="Halden Supply"><textarea id="sum">We sell industrial parts to factories. About $420M in revenue and 1,100 people. Customers take around 50 days to pay. Most orders still arrive by email.</textarea>${btn("use:summary", "Read this", "main small")}</div>` : box("input:su", "A few sentences", "Type what you know. We’ll ask for the rest") }
  ];
}
const SRC = { statements: "From your accounts", plan: "From your product plan", summary: "From what you wrote" };
function readBack() {
  const b = S.b, f = (k, v, w, l) => `<input data-b="${k}" value="${v}" aria-label="${l}" style="width:${w}ch" inputmode="decimal">`;
  const lead = S.source === "plan" ? `<p style="margin-bottom:8px">Your plan is about quoting faster and helping customers pick the right part. The money below is estimated from companies like yours.</p>` : S.source === "summary" ? `<p style="margin-bottom:8px">We used your sentences where we could, and companies like yours for the rest. The questions that follow are written for a parts distributor.</p>` : "";
  return `<div class="panel" style="width:min(800px,calc(100vw - 36px))">${lead}<p class="say">${esc(b.name)} sells <span class="nb">$${f("revenue", +(b.revenue / 1e6).toFixed(1), 6, "Revenue in millions")}M</span> of ${esc(b.what)} a year. Buying and delivering them costs <span class="nb">$${f("goods", +(b.goods / 1e6).toFixed(1), 6, "Cost of goods in millions")}M,</span> and overhead is <span class="nb">$${f("overhead", +(b.overhead / 1e6).toFixed(1), 6, "Overhead in millions")}M.</span> That leaves <b data-live="profit">${usd(b.revenue - b.goods - b.overhead)}</b> before tax. Customers take ${f("days", Math.round(b.days), 4, "Days to be paid")} days to pay, and stock ties up <span class="nb">$${f("stock", +(b.stock / 1e6).toFixed(1), 6, "Stock in millions")}M.</span></p>
  <p style="margin-top:10px">For every $100 in the business, it makes <b data-live="roic">$${(profitAfterTax(b) / capital(b) * 100).toFixed(0)}</b> a year after tax.</p><div class="row">${btn("readok", "Yes, that’s us", "main")}<span class="soft">Click any number to correct it.</span></div></div>`;
}
const worthOf = (id) => {
  const d = BRANCH[id] || STOP[id];
  if (d.say) return d.say; if (!d.val) return "";
  const guess = S.source !== "statements"; return (guess ? "about " : "") + usd(d.val(S.b)) + (d.unit ? " " + d.unit : "");
};
function money(id) { if (id === "root") return S.b.revenue; if (PROC[id]) return cost(id).today; const d = BRANCH[id] || STOP[id]; return d.val ? d.val(S.b) : 9e6; }

function branchNode(id) {
  const n = { id, v: money(id) };
  if (STOP[id]) {
    n.cls = "w-branch " + (S.seen[id] ? "shut" : "rest");
    n.html = S.seen[id] ? `<div class="box">${label(id)}${worthOf(id) ? `<small>${worthOf(id)}</small>` : ""}<small>${STOP[id].why}</small></div>` : box("stop:" + id, label(id), worthOf(id));
    if (S.seen[id]) n.cls = "w-opt shut"; return n;
  }
  const tip = TIP === id ? " tip" : "";
  if (PROC[id]) {
    const st = S.proc[id], e = cost(id), wait = S.waiting.some(w => w.id === id), sure = st && st.sure;
    const took = S.hand.includes(id), left = S.left.includes(id), act = S.active === id;
    n.cls = "w-proc " + (took ? "took" : left ? "shut" : act ? "on" : "rest") + (sure ? "" : " guess") + (act ? "" : tip);
    n.hot = took ? "ai" : act ? "go" : 0;
    n.html = box("open:" + id, label(id), took ? (e.kind === "drop" ? "Stopping saves " : "Saves ") + usd(e.net) + " a year" : left ? "Left alone" : (sure ? "" : "about ") + usd(e.today) + " a year" + (wait ? "<br>Waiting for an answer" : ""), act ? `aria-expanded="true"` : "");
    if (act) n.kids = [{ id: "work", cls: "", v: e.today, hot: "go", html: procPanel(id) }];
    return n;
  }
  const opened = S.open[id], act = S.active === id;
  n.cls = "w-branch " + (opened || act ? "on" : "rest") + (S.source === "statements" || opened ? "" : " guess") + tip; n.hot = opened ? "go" : 0;
  n.html = box("open:" + id, label(id), worthOf(id));
  if (!opened) return n;
  const B = BRANCH[id], a = S.ans[id], q = typeof B.q === "function" ? B.q(S.b) : B.q;
  if (!a) n.kids = [{ id: "ask-" + id, cls: "w-ask ask", v: n.v, hot: "go", html: `<h2 tabindex="-1">${q}</h2><p class="soft">${LENS[B.lens]}</p>`,
    kids: [...B.pick.map((p, i) => ({ id: `o-${id}-${i}`, cls: "w-opt", dash: 1, html: box(`say:${id}:${i}`, p[0]) })), { id: `o-${id}-x`, cls: "w-opt rest", dash: 1, html: box(`say:${id}:x`, "I don’t know") }] }];
  else n.kids = [{ id: "tr-" + id, cls: "", v: n.v, hot: "go", html: `<button class="trace" data-act="again:${id}" aria-label="Change your answer: ${esc(a.text)}">${a.child ? "You said: " : ""}${a.text}<br><u>Change</u></button>`, kids: B.kids.map(branchNode) }];
  return n;
}
let TIP = null;
function boardTree() {
  const b = S.b, root = { id: "root", cls: "w-root on", v: b.revenue, html: S.stage === "start" ? box("", "Your business") : box(S.stage === "map" ? "reread" : "", esc(b.name), (S.source === "statements" ? "" : "about ") + usd(b.revenue) + " a year" + (S.goal ? `<br>Goal: ${low(GOALS[S.goal].label)}` : "")) };
  if (S.stage === "read") root.kids = [{ id: "read", cls: "", v: b.revenue, hot: "go", html: readBack() }];
  if (S.stage === "goal") root.kids = [{ id: "ask-goal", cls: "w-ask ask", v: b.revenue, hot: "go", html: `<h2 tabindex="-1">What do you want to win?</h2><p class="soft">This decides where we dig first. You can still go anywhere.</p>`, kids: Object.entries(GOALS).map(([k, g]) => ({ id: "g-" + k, cls: "w-opt", dash: 1, html: box("goal:" + k, g.label) })) }];
  if (S.stage === "map") root.kids = LIMBS.map(branchNode);
  return root;
}

function chain(id, e, mode) {
  const p = PROC[id], st = pr(id), scale = e.min / minutes(p);
  return p.steps.map((s, i) => {
    const w = s[1] * scale / e.min * 100, m = Math.round(s[1] * scale * 10) / 10, who = s[2] && !st.keep[i];
    const inner = `<span>${s[0]}</span>`;
    if (mode === "plain") return `<div style="width:${w}%" title="${m} minutes">${inner}<span class="num">${m >= 60 ? mins(m) : m}</span></div>`;
    return s[2] ? `<button style="width:${w}%" class="${who ? "ai" : ""}" data-act="keep:${id}:${i}" aria-pressed="${!!who}" title="${who ? "AI helps. Click to keep it with people." : "People do this. Click to let AI help."}">${inner}<span>${who ? "AI" : "People"}</span></button>` : `<div style="width:${w}%" title="People do this">${inner}<span>People</span></div>`;
  }).join("");
}
function procPanel(id) {
  const p = PROC[id], st = pr(id), e = cost(id), v = verdict(st.ans);
  const head = `<header><h2 tabindex="-1">${p.label}</h2><button class="btn small" data-act="back">Back to the tree</button></header>`;
  const leak = p.leak ? ` That includes <span data-live="leak">${usd(e.leak)}</span> of ${low(p.leak[0])}.` : "";
  if (st.phase === "price") {
    const inp = (k, val, w, l) => `<input data-p="${k}" value="${val}" aria-label="${l}" style="width:${w}ch" inputmode="decimal">`;
    return `<div class="panel proc">${head}<p class="say">About ${inp("vol", vol(e.vol), 8, "How many a month")} ${p.unit} a month. Each takes ${inp("min", +e.min.toFixed(1), 5, "Minutes each")} minutes, from people who cost <span class="nb">$${inp("rate", Math.round(e.rate), 4, "Cost per hour")}</span> an hour.</p>
    <p class="lab">Where those minutes go</p><div class="chain">${chain(id, e, "plain")}</div>
    <p class="say" style="margin-top:14px">So it costs <b data-live="today">${usd(e.today)}</b> a year today.${leak} ${p.wait[0]}.</p>
    <div class="row">${btn("priced:" + id, "That’s about right", "main")}${p.ask ? btn("askp:" + id, `Ask ${p.ask[0]}`) : ""}<span class="soft">${st.sure ? "Confirmed." : "Estimated from companies your size. Click a number to correct it."}</span></div></div>`;
  }
  const qs = TEST.map((t, i) => {
    const a = st.ans[i], now = !v.kind && v.at === i, done = a !== undefined && (v.kind ? i <= v.at : i < v.at), sug = p.ans[i];
    const why = done || now ? (sug !== undefined && p.why[i] && (now || a === sug) ? p.why[i] : now ? "We have no view on this one. You decide." : "Your call, not ours.") : "";
    return `<div class="tq ${now ? "now" : done ? "done" : ""} ${done && !(v.kind && v.at === i) ? "thru" : ""}">${t.q}${why ? `<p>${why}</p>` : ""}${done || now ? `<div class="yn">${[1, 0].map(x => `<button data-act="t:${id}:${i}:${x}" aria-pressed="${a === x}">${x ? "Yes" : "No"}</button>`).join("")}</div>` : ""}</div>`;
  }).join("");
  const exits = TEST.map((t, i) => { const hit = v.kind && v.at === i, name = i === 4 ? (hit ? KIND[v.kind].name : "RAG, or a skill") : KIND[t.to].name; return `<div class="ex ${hit ? "hit" : ""}"><i></i><span>${name}</span></div>`; }).join("");
  let res = "";
  if (v.kind) {
    const K = KIND[v.kind], fitBest = Math.max(...Object.values(p.fit)), poor = v.kind !== "drop" && p.fit[v.kind] < fitBest * .62, noAI = !e.byAI.some(Boolean);
    const cash = e.cash > 1e5 ? ` It also frees about ${usd(e.cash)} of cash, once.` : "";
    const people = v.kind === "drop" || v.kind === "rules" ? "" : `<div style="margin-top:12px"><p class="lab" style="margin:0 0 6px">If it gets one wrong, will someone notice before it costs you?</p><div class="yn" style="max-width:420px"><button data-act="catch:${id}:1" aria-pressed="${!!st.catches}">Yes, check a sample</button><button data-act="catch:${id}:0" aria-pressed="${!st.catches}">No, approve each one</button></div></div>`;
    const yes = e.net > 0, verdictLine = !yes ? `It would cost more to run than it saves.` : e.payback > 24 ? `It would take ${months(e.payback)} to pay for itself. That’s too slow.` : v.kind === "drop" ? "It costs almost nothing to try." : `Setting it up costs about ${usd(e.setup)}, back in ${months(e.payback)}.`;
    const took = S.hand.includes(id), take = v.kind === "drop" ? "Take this move: stop it" : "Take this move";
    res = `<div class="res"><div><h3>${K.name}</h3><p>${K.say}${poor ? " <b>It’s a poor fit for this work, so the saving is small.</b>" : ""}</p>
      ${v.kind === "drop" ? "" : `<p class="lab">Today: ${mins(e.min)} each. Click a step to choose who does it.</p><div class="chain">${chain(id, e, "who")}</div>`}
      <p class="lab">After</p><div class="chain after">${e.after.map((m, i) => `<span class="${e.byAI[i] ? "ai" : ""}" style="width:${m / e.min * 100}%;padding:0;${m < .001 ? "display:none" : ""}"></span>`).join("")}<em>${e.minAfter < .05 ? "Nothing to do" : mins(e.minAfter)}</em></div>${people}</div>
      <div><p class="big num">Today ${usd(e.today)} a year<br>${v.kind === "drop" ? "Afterwards" : "With it"} ${usd(Math.max(0, e.withAI))} a year</p><p style="margin-top:6px">${e.run ? `Running it costs ${usd(e.run)} a year, already counted. ` : ""}${verdictLine}${cash}</p>
      <p style="margin-top:8px">${p.wait[0]}. ${yes && !noAI ? `Afterwards: ${low(p.wait[1])}.` : ""}</p>
      <div class="row">${e.worth ? (took ? btn("take:" + id, "Keep this move", "main") : btn("take:" + id, take, "main")) + btn("leave:" + id, "Leave it alone") : btn("leave:" + id, "Leave it alone", "main") + (yes ? btn("take:" + id, "Take it anyway") : "")}</div>
      <details><summary>Where these numbers come from</summary><p>${vol(e.vol)} ${p.unit} × 12 months × ${+e.min.toFixed(1)} minutes × $${Math.round(e.rate)} an hour = ${usd(e.labour)}${p.leak ? `, plus ${usd(e.leak)} of ${low(p.leak[0])}` : ""}. ${st.sure ? "You or a colleague confirmed the volume." : "The volume is an estimate."} ${v.kind === "drop" ? "" : `We assume this kind of AI removes ${Math.round(p.fit[v.kind] * 100)}% of the minutes in the steps it helps with${!st.catches && v.kind !== "rules" ? ", less 30% for the time people spend approving" : ""}.`} People’s time only becomes money if you use the hours. The plan tests that later.</p></details></div></div>`;
  }
  return `<div class="panel proc"><header><h2 tabindex="-1">${p.label} <span class="soft num" style="font-weight:500">${usd(e.today)} a year</span></h2><span><button class="btn small" data-act="reprice:${id}">Change the numbers</button> <button class="btn small" data-act="back">Back to the tree</button></span></header><div class="test">${qs}${exits}</div>${res}</div>`;
}

/* ---------- the one voice at the top ---------- */
function guide() {
  const go = id => btn("open:" + id, `Dig into ${low(label(id))}`, "main small");
  if (S.stage === "start") return "Find out where AI is worth paying for. What can you bring?";
  if (S.stage === "read") return "Here’s what we understood. Is it right?";
  if (S.stage === "goal") return "Good. Now pick what winning looks like.";
  if (S.stage === "map") {
    const a = S.active, n = S.hand.length;
    if (a && PROC[a]) { const st = pr(a), v = verdict(st.ans); return st.phase === "price" ? "This is real work with a real price. Check the numbers." : v.kind ? (cost(a).worth ? "Argue with it: change an answer or a step, and watch the numbers move." : "Not everything needs AI. You can leave this one alone.") : "Five questions decide which AI fits, if any."; }
    if (a && BRANCH[a] && !S.ans[a]) return "Pick the answer closest to the truth.";
    const t = TIP; if (!t) return n ? `You’ve dug everywhere worth digging. You’re holding ${n === 1 ? "one move" : low(count(n)) + " moves"}.` : "Nothing left here pays back. Change an answer, or leave AI alone for now.";
    const weak = n >= 3 && restBest() < Math.min(...S.hand.map(i => cost(i).net));
    if (weak) return `Nothing left is likely to beat what you’re holding. Build the plan, or keep digging. ` + btn("open:" + t, `Dig into ${low(label(t))}`, "small");
    if (n >= 5) return `You’re holding ${low(count(n))} moves, about as many as a year can take. Build the plan, or keep digging. ` + btn("open:" + t, `Dig into ${low(label(t))}`, "small");
    if (!n && !Object.keys(S.open).length) return (S.source === "plan" ? GOALS.growth.line : GOALS[S.goal].line) + " " + go(t);
    return (n ? `${count(n)} ${n === 1 ? "move" : "moves"} in hand. ` : "") + `The biggest likely win is in ${low(label(t))}. ` + go(t);
  }
  if (S.stage === "plan") { const r = sched(); return r.items.length ? `${r.items.length === S.plan.order.length ? (r.items.length === 1 ? "Your move fits." : `All ${low(count(r.items.length))} of your moves fit.`) : `${count(r.items.length)} of your ${low(count(S.plan.order.length))} moves fit${r.items.length === 1 ? "s" : ""}.`} ${r.back > 0 ? `You’re out ${usd(-r.low)} at the deepest point and back above zero in month ${mon(r.back)}.` : `You’re out ${usd(-r.low)} at the deepest point.`}` : "None of your moves fit this budget and mood. Loosen one of them."; }
  if (S.stage === "duel") return S.duel.i < S.duel.rounds.length ? `Challenge ${S.duel.i + 1} of ${S.duel.rounds.length}. How do you answer?` : `Your plan survived. ${afterDuel()}`;
  if (S.stage === "steps") return Object.keys(S.plan.results || {}).length ? `On these results, the plan is worth ${usd(sched().net)} a year.` : "This is how each move happens. When a test ends, click what happened.";
  return "One page for the board. Print it or save it as a PDF.";
}
const mon = w => Math.max(1, Math.ceil(w / 52 * 12));
const TABS = [["map", "Dig"], ["plan", "Plan"], ["duel", "Challenge"], ["steps", "Steps"], ["page", "Board page"]];

/* ---------- plan ---------- */
const sched = (mods) => schedule({ ...S.plan, mods: mods || S.plan.mods }, S.proc, S.b);
function makePlan() {
  const g = S.goal, val = i => { const e = cost(i); return ((e.net + (g === "cash" ? e.cash * .12 : 0)) / Math.max(e.setup, 5e3)) * (1 + (PROC[i].goal[g] || 0) * .3); };
  const order = S.hand.slice().sort((a, b) => val(b) - val(a)), old = S.plan;
  if (!old) S.plan = { budget: 400e3, teams: 2, risk: "balanced", order, option: {}, mods: {}, results: {} };
  else { old.order = old.order.filter(i => S.hand.includes(i)).concat(order.filter(i => !old.order.includes(i))); Object.keys(old.results).forEach(i => { if (!S.hand.includes(i)) delete old.results[i]; }); }
  S.sel = S.plan.order.includes(S.sel) ? S.sel : S.plan.order[0];
}
function routeMap(r, ghost) {
  const W = 78, pct = w => (w / W * 100).toFixed(2) + "%";
  const lanes = r.items.map((it, i) => {
    const name = `${esc(moveName(it.id))}`, right = Math.min(it.live, W) / W < .66, from = it.base ? it.base.start : it.start;
    return `<div class="lane">${it.base ? `<div class="mv base" style="left:${pct(it.base.start)};width:${pct(it.base.weeks)}" title="${BASE[it.base.id].label}, ${it.base.weeks} weeks, ${usd(it.base.cost)}"></div>` : ""}<button class="mv move ${S.sel === it.id && S.stage === "plan" ? "sel" : ""}" data-act="sel:${it.id}" style="left:${pct(it.start)};width:${pct(it.test - it.start)}" aria-label="${name}">${i + 1}</button><div class="mv trial" style="left:${pct(it.test)};width:${pct(Math.max(.6, Math.min(it.live, W) - it.test))}" title="Test"></div><p style="${right ? `left:calc(${pct(Math.min(it.live, W))} + 12px)` : `right:calc(100% - ${pct(from)} + 12px)`}">${name}<span>Team ${it.lane + 1}</span></p></div>`;
  }).join("");
  const all = r.line.concat(ghost ? ghost.line : []), hi = Math.max(...all, 5e4), lo = Math.min(...all, -5e4), H = 210, X = i => i / W * 1000, Y = v => 12 + (hi - v) / (hi - lo) * (H - 24);
  const pts = r.line.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" "), z = Y(0);
  const flags = r.items.filter(i => i.live < W).map(it => { const n = r.items.indexOf(it) + 1, i = Math.round(it.live); return `<div style="position:absolute;left:${pct(i)};top:${Y(r.line[i]) - 13}px;width:26px;height:26px;margin-left:-13px;border:2px solid #000;background:var(--ai);color:#fff;text-align:center;font:600 16px/22px var(--tight)" title="${esc(moveName(it.id))} switches on">${n}</div>`; }).join("");
  const end = r.line[W], tag = (i, v, t, c) => `<div class="num" style="position:absolute;${c};top:${Math.min(H - 26, Math.max(0, Y(v) + 6))}px;font:600 17px/1.2 var(--tight);background:#fff;padding:1px 6px;border:2px solid #000">${t}</div>`;
  return `<div class="route"><div class="months">${Array.from({ length: 18 }, (_, i) => `<span>${i ? i + 1 : innerWidth < 900 ? 1 : "Month 1"}</span>`).join("")}</div>${lanes}
  <div style="position:relative;height:${H}px;border-top:2px solid var(--rest)"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" width="100%" height="${H}" style="display:block" role="img" aria-label="Money out and back over 18 months. Lowest point ${usd(r.low)}. After 18 months ${usd(end)}.">
  <clipPath id="up"><rect x="0" y="0" width="1000" height="${z}"/></clipPath><clipPath id="dn"><rect x="0" y="${z}" width="1000" height="${H}"/></clipPath>
  <polygon points="0,${z} ${pts} 1000,${z}" fill="#ffd60a" clip-path="url(#up)"/><polygon points="0,${z} ${pts} 1000,${z}" fill="#000" clip-path="url(#dn)"/><line x1="0" x2="1000" y1="${z}" y2="${z}" stroke="#000" stroke-width="2" vector-effect="non-scaling-stroke"/>
  <polyline points="${pts}" fill="none" stroke="#000" stroke-width="3" vector-effect="non-scaling-stroke"/>${ghost ? `<polyline points="${ghost.line.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="#d9001b" stroke-width="6" vector-effect="non-scaling-stroke"/>` : ""}</svg>${flags}
  ${r.low < 0 ? tag(r.lowAt, r.low * .5, `${usd(r.low)} at the lowest`, `left:max(0px, calc(${pct(r.lowAt)} - 190px))`) : ""}${tag(W, end, `${usd(end)} after 18 months`, "right:0")}</div>
  <div class="key"><span style="--k:repeating-linear-gradient(135deg,#fff 0 4px,#cfcfcf 4px 7px)">Groundwork</span><span style="--k:#0a4dff">Set up</span><span style="--k:repeating-linear-gradient(135deg,#fff 0 4px,#0a4dff 4px 7px)">Test</span><span style="--k:#000">Money still out</span><span style="--k:#ffd60a">Money ahead</span>${ghost ? `<span style="--k:#d9001b">If the challenge comes true</span>` : ""}</div></div>`;
}
function planSheet() {
  const P = S.plan, r = sched(), id = S.sel, it = r.items.find(i => i.id === id), off = r.off.find(o => o.id === id);
  const seg = (act, o, cur) => `<span class="seg">${o.map(([k, t]) => `<button data-act="${act}:${k}" aria-pressed="${k == cur}">${t}</button>`).join("")}</span>`;
  const e0 = cost(id), role = PROC[id].role, shares = PROC[id].needs && e0.kind !== "drop" ? P.order.filter(o => o !== id && PROC[o].needs === PROC[id].needs) : [];
  const fork = e0.kind === "drop" ? `<p style="margin-top:8px">Nothing to buy or build. You just stop.</p>` : `<div class="fork">${Object.entries(OPTION).map(([k, o]) => { const e = cost(id, k); return `<button data-act="opt:${id}:${k}" aria-pressed="${(P.option[id] || "config") === k}"><h3>${o.name}</h3><p>${o.good}<br>${typeof o.bad === "function" ? o.bad(role) : o.bad}</p><p class="num"><b>${usd(e.setup)}</b> and ${e.weeks} weeks to set up. <b>${usd(e.run)}</b> a year to run. Saves <b>${usd(e.net)}</b> a year after that.</p></button>`; }).join("")}</div>`;
  const pos = P.order.indexOf(id);
  return `<div class="wrap"><p class="say">We can spend <span class="seg"><button data-act="bud:-1" aria-label="Spend less">−</button><output class="num">${usd(P.budget)}</output><button data-act="bud:1" aria-label="Spend more">+</button></span>, we have ${seg("teams", [[1, "one team"], [2, "two teams"], [3, "three teams"]], P.teams)} and we feel ${seg("risk", Object.entries(RISK).map(([k, v]) => [k, low(v.label)]), P.risk)}.</p>
  ${routeMap(r)}
  ${r.off.length ? `<div class="off">${r.off.map(o => `<div><b>${esc(moveName(o.id))}</b>${o.why === "budget" ? `Needs ${usd(o.short)} more.` : o.why === "risk" ? `Too risky for ${low(RISK[P.risk].label)}. Choose a bolder mood${o.e.kind !== "agent" ? " or a different option" : ""}.` : "Doesn’t fit in a year. Add a team or drop something."} <button data-act="sel:${o.id}" style="text-decoration:underline;text-underline-offset:3px">Look at it</button></div>`).join("")}</div>` : ""}
  <h2 class="sec">${label(id)}: how do you want to get it done?</h2>${fork}
  ${shares.length ? `<p style="margin-top:12px">${BASE[PROC[id].needs].label} first. Doing it once also unlocks ${list(shares.map(s => low(label(s))))}.</p>` : PROC[id].needs && e0.kind !== "drop" ? `<p style="margin-top:12px">${BASE[PROC[id].needs].label} comes first: ${usd(BASE[PROC[id].needs].cost)}, ${BASE[PROC[id].needs].weeks} weeks.</p>` : ""}
  <div class="row">${btn("mv:" + id + ":-1", "Do it sooner", "small", pos === 0 ? "disabled" : "")}${btn("mv:" + id + ":1", "Do it later", "small", pos === P.order.length - 1 ? "disabled" : "")}${btn("dropmove:" + id, "Take it out", "small")}<span style="flex:1"></span>${btn("duel", S.duel ? "Challenge the plan again" : "Challenge this plan", "main", r.items.length ? "" : "disabled")}</div></div>`;
}

/* ---------- the challenge round ---------- */
function rounds() {
  const r = sched({}), big = r.items.filter(i => i.e.kind !== "drop" && i.e.kind !== "rules").sort((a, b) => b.e.net - a.e.net)[0] || r.items[0], out = [];
  const p = PROC[big.id], train = Math.max(10e3, big.e.setup * .12), base = r.items.find(i => i.base), build = r.items.find(i => i.opt === "build" && i.e.kind !== "drop"), buy = r.items.find(i => i.opt === "buy" && i.e.kind !== "drop");
  if (big.e.kind !== "drop") out.push({ k: "use", say: `Half the ${p.role} ignore it.`, more: `They go back to the old way after a month, and ${low(p.label)} saves half as much.`, hurt: { use: { [big.id]: .5 } },
    a: [["Train them, and make two of them the experts", `Costs ${usd(train)} more. Most people stay with it.`, { use: { [big.id]: .9 }, extra: { [big.id]: train } }], ["Switch the old way off", "Costs nothing, but starts three weeks later. A few people grumble.", { use: { [big.id]: .85 }, delay: { [big.id]: 3 } }]] });
  const hrs = Math.round(r.hours / 1700);
  if (r.hours > 800) out.push({ k: "labour", say: `You free up ${hrs > 1 ? hrs + " people’s worth of hours" : "a lot of hours"}. Payroll stays the same.`, more: "Saved time isn’t saved money until you do something with it.", hurt: { labour: .3 },
    a: [["Don’t replace the next people who leave", "The money shows up as people move on. Nobody is let go.", { labour: .8 }], ["Move the hours to work that earns", "Give people named work, such as calling lapsed customers.", { labour: .7 }]] });
  if (base) out.push({ k: "base", say: base.base.id === "orders" ? "The order system won’t connect." : "The customer records are a mess.", more: `${BASE[base.base.id].label} takes twice as long and costs twice as much.`, hurt: { base: { cost: 2, weeks: 2 } },
    a: [["Fix only what the first move needs", "Slower and dearer than planned, but not by much.", { base: { cost: 1.3, weeks: 1.4 } }], ["Spend a week checking it before you commit", "Costs a week now and removes the surprise.", { base: { cost: 1.1, weeks: 1.3 } }]] });
  else out.push({ k: "test", say: "Nobody can agree whether the test passed.", more: "Every test runs twice as long while people argue about it.", hurt: { test: 2 }, a: [["Write down the pass mark today", "One number for each move, agreed before you start.", { test: 1 }], ["Let one person make the call", "Quicker, though the team may feel overruled.", { test: 1.2 }]] });
  if (build) out.push({ k: "builder", say: "The person building it quits.", more: `${cap(low(label(build.id)))} takes 60% longer while someone new learns it.`, hurt: { builder: 1.6 }, a: [["Have two people build it", `Costs ${usd(build.e.setup * .2)} more.`, { builder: 1.1, extra: { [build.id]: build.e.setup * .2 } }], ["Keep written notes from day one", "Costs a little time every week.", { builder: 1.25 }]] });
  else if (buy) out.push({ k: "vendor", say: "The vendor doubles its price.", more: "It happens at the first renewal, once your team depends on it.", hurt: { vendor: 2 }, a: [["Lock the price for three years", "You pay a little more from the start.", { vendor: 1.15 }], ["Keep your own copy of the data and instructions", "You could leave in a month, and the vendor knows it.", { vendor: 1.3 }]] });
  return out;
}
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = typeof b[k] === "object" && k !== "base" ? { ...(a[k] || {}), ...Object.fromEntries(Object.entries(b[k]).map(([i, v]) => [i, k === "extra" ? ((a[k] || {})[i] || 0) + v : v])) } : b[k]; return o; };
const when = r => r.back > 0 ? `back above zero in month ${mon(r.back)}` : "still not paid back after 18 months";
function duelSheet() {
  const D = S.duel, r = sched(), R = D.rounds[D.i];
  if (!R) return `<div class="wrap">${routeMap(r)}<h2 class="sec">How you answered</h2><div class="jobs" style="gap:14px;margin-top:10px">${D.rounds.map((x, i) => `<div class="box" style="max-width:900px;${D.pick[i] === "x" ? "border-color:var(--foe)" : ""}">${x.say}<small>${D.pick[i] === "x" ? "You accepted the risk. " + cap(D.hurt[i]) + "." : x.a[D.pick[i]][0] + "."}</small></div>`).join("")}</div>${r.spent > S.plan.budget ? `<p style="margin-top:14px">Your answers take spending to ${usd(r.spent)}, which is ${usd(r.spent - S.plan.budget)} over budget. Raise the budget or change the plan.</p>` : ""}<div class="row">${btn("steps", "Write the steps", "main")}${btn("tab:plan", "Change the plan")}${btn("duel", "Challenge it again")}</div></div>`;
  const bad = sched(merge(S.plan.mods, R.hurt));
  return `<div class="wrap">${routeMap(r, bad)}<div class="foe"><h2 tabindex="-1">${R.say}</h2><p>${R.more} ${bad.back > 0 ? `You’d be back above zero in month ${mon(bad.back)}` : "You still wouldn’t be paid back after 18 months"}, and the plan would be worth ${usd(bad.net)} a year instead of ${usd(r.net)}.</p><div class="fork">${R.a.map((a, i) => { const x = sched(merge(S.plan.mods, a[2])); return `<button data-act="reply:${i}"><h3>${a[0]}</h3><p>${a[1]}</p><p class="num">Worth ${usd(x.net)} a year, ${when(x)}.</p></button>`; }).join("")}<button data-act="reply:x"><h3>Accept the risk</h3><p>Change nothing. It goes on the board page as a risk you took with open eyes.</p><p class="num">Worth ${usd(r.net)} a year if it doesn’t happen.</p></button></div></div></div>`;
}
const afterDuel = () => { const n = S.duel.pick.filter(x => x === "x").length, r = sched(); return `It’s worth ${usd(r.net)} a year, ${when(r)}.${n ? ` You accepted ${n === 1 ? "one risk" : low(count(n)) + " risks"}.` : ""}`; };

/* ---------- steps and board page ---------- */
const SETUP = { drop: "Switch it off", rules: "Set the rules and connect them to your systems", skill: "Write the method as a skill: clear instructions, five good examples, two bad ones", rag: "Index the records, and show the source beside every answer", workflow: "Join the steps together, and log every hand-off", agent: "Set the harness: what it can open, what it can change, when it must stop and ask" };
const PEOPLE = [...new Set(Object.values(PROC).map(p => p.ask[0]))];
function stepsSheet() {
  const r = sched(), res = S.plan.results;
  return `<div class="wrap"><div class="jobs">${r.items.map((it, n) => { const p = PROC[it.id], own = S.owner[it.id] || p.ask[0], K = it.e.kind, t = it.live - it.test, un = r.items.filter(x => x !== it && PROC[x.id].needs && PROC[x.id].needs === (it.base || {}).id);
    return `<div class="job"><div class="on"><div class="box">${n + 1}. ${esc(moveName(it.id))}<small>Starts in month ${mon(it.base ? it.base.start + 1 : it.start + 1)}</small><label><small>Owner</small><select data-own="${it.id}">${PEOPLE.map(x => `<option ${x === own ? "selected" : ""}>${x}</option>`).join("")}</select></label></div></div>
    <div><div class="box">First 30 days<ol>${(it.base ? [BASE[it.base.id].label] : []).concat(p.first).map(x => `<li>${x}</li>`).join("")}</ol></div></div>
    <div><div class="box">Set up, ${it.e.weeks} ${it.e.weeks === 1 ? "week" : "weeks"}<p>${SETUP[K]}.${!pr(it.id).catches && ["agent", "workflow", "rag", "skill"].includes(K) ? " A person approves each one." : ""}</p><small class="num">${usd(it.e.setup)}</small></div></div>
    <div><div class="box">Test, ${Math.round(t)} weeks<p>${p.test}.</p></div></div>
    <div class="ends"><button class="box" data-act="res:${it.id}:pass" aria-pressed="${res[it.id] === "pass"}">It passed<p>${K === "drop" ? "Leave it switched off." : "Switch it on for everyone."}${un.length ? ` The groundwork is ready for ${list(un.map(u => low(label(u.id))))}.` : ""}</p></button><button class="box miss" data-act="res:${it.id}:miss" aria-pressed="${res[it.id] === "miss"}">It missed<p>${p.miss}.</p></button></div></div>`; }).join("")}</div><div class="row" style="margin-top:30px">${btn("page", "Write the board page", "main")}</div></div>`;
}
function pageSheet() {
  const r = sched(), b = S.b, D = S.duel, risks = D ? D.rounds.map((x, i) => D.pick[i] === "x" ? [x, D.hurt[i]] : null).filter(Boolean) : [], guess = r.items.filter(i => !pr(i.id).sure), res = S.plan.results, done = Object.keys(res).filter(k => r.items.some(i => i.id === k));
  const first = r.items[0], gate = first ? Math.min(...r.items.map(i => i.live)) : 0, atGate = first ? -Math.min(...r.line.slice(0, Math.round(gate) + 1)) : 0;
  return `<div class="wrap"><div class="memo"><p class="soft">${esc(b.name)}, for the board</p><h1>We should put ${usd(r.spent)} into ${low(count(r.items.length))} ${r.items.length === 1 ? "change" : "changes"} worth ${usd(r.net)} a year</h1>
  <p>${r.back > 0 ? `The money is back by month ${mon(r.back)}.` : `The money is not back within 18 months.`} We are never out more than ${usd(-r.low)}, and ${usd(atGate)} of that is spent before the first test tells us whether this works.${r.cash > 1e5 ? ` It also frees about ${usd(r.cash)} of cash, once.` : ""} Return on capital goes from ${(r.roic0 * 100).toFixed(1)}% to ${(r.roic1 * 100).toFixed(1)}%.</p>
  <h2>What we’ll do</h2><ol>${r.items.map(it => { const p = PROC[it.id], e = it.e; return `<li><b>${label(it.id)}.</b> ${e.kind === "drop" ? "We stop doing it." : `${KIND[e.kind].name}, ${{ buy: "bought from a vendor", config: "set up on systems we own", build: "built by us" }[it.opt]}.`} It costs ${usd(e.today)} a year today and ${e.withAI < 500 ? "nothing" : usd(e.withAI)} afterwards. ${esc((S.owner[it.id] || p.ask[0]).split(",")[0])} owns it. Test: ${low(p.test)}.${res[it.id] ? ` <b>${res[it.id] === "pass" ? "Passed." : "Missed. " + p.miss + "."}</b>` : ""} <span class="soft">Found under: ${trail(it.id).join(", ")}.</span></li>`; }).join("")}</ol>
  ${risks.length ? `<h2>Risks we’re accepting</h2><ul>${risks.map(([x, h]) => `<li>${x.say} ${cap(h)}.</li>`).join("")}</ul>` : ""}
  ${S.left.length || r.off.length ? `<h2>What we’re not doing</h2><ul>${S.left.map(i => `<li><b>${label(i)}.</b> We looked and left it alone${verdict(pr(i).ans).kind && !cost(i).worth ? ", because it doesn’t pay back" : ""}.</li>`).join("")}${r.off.map(o => `<li><b>${label(o.id)}.</b> ${o.why === "budget" ? "Worth doing, but not inside this budget." : o.why === "risk" ? "Riskier than we want this year." : "Doesn’t fit in the first year."}</li>`).join("")}</ul>` : ""}
  <h2>What we’re assuming</h2><p>${guess.length ? `The volumes for ${list(guess.map(i => low(label(i.id))))} are estimates and need checking.` : "Every volume has been confirmed by finance or by the team that does the work."} Hours saved only count once we use them. ${done.length ? "" : "No test has run yet."}</p>
  <p class="soft">Sample company, sample figures.</p><div class="row noprint">${btn("print", "Print or save as PDF", "main")}${btn("tab:steps", "Back to the steps")}</div></div></div>`;
}

/* ---------- drawing the board ---------- */
const els = new Map(); let cam = { x: 0, y: 0, z: 1 }, camTo = null, anim = 0, edges = [], manual = false;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const thick = v => Math.max(4, Math.min(44, Math.sqrt((v || 0) / 420e6) * 44));
function draw(refit = true) {
  const onBoard = ["start", "read", "goal", "map"].includes(S.stage);
  TIP = S.stage === "map" && !(S.active && (PROC[S.active] || (BRANCH[S.active] && !S.ans[S.active]))) ? nextUp() : null;
  $("#guide").innerHTML = guide();
  $("#tabs").innerHTML = S.goal ? TABS.map(([k, t], i) => `<button data-act="tab:${k}" aria-current="${S.stage === k}" ${i <= S.max ? "" : "disabled"}>${t}</button>`).join("") + `<button data-act="reset">Start over</button>` : "";
  $("#hand").hidden = !(S.stage === "map" && S.hand.length);
  $("#hand").innerHTML = S.hand.map(i => `<button class="card" data-act="open:${i}">${esc(moveName(i))}<small class="num">${usd(cost(i).net)} a year</small></button>`).join("") + btn("plan", `Build a plan with ${S.hand.length === 1 ? "this move" : "these moves"}`, "main");
  $("#view").hidden = !onBoard || S.stage === "start" || !!(S.stage === "map" && PROC[S.active]); $("#view").style.bottom = ($("#hand").hidden ? 18 : $("#hand").offsetHeight + 14) + "px";
  const sh = $("#sheet"); sh.hidden = onBoard; $("#board").inert = !onBoard; sh.style.top = $("#top").offsetHeight + "px";
  if (!onBoard) { const y = sh.scrollTop; sh.innerHTML = { plan: planSheet, duel: duelSheet, steps: stepsSheet, page: pageSheet }[S.stage](); sh.scrollTop = refit === "top" ? 0 : y; save(); return; }
  const root = boardTree(), flat = [];
  const visit = (n, par) => { n.par = par; flat.push(n); (n.kids || []).forEach(k => visit(k, n)); };
  visit(root, null);
  if (S.stage === "start") inputs().forEach(n => { n.par = null; n.into = root; flat.push(n); });
  else flat.push({ id: "src", cls: "w-src rest", html: box("reset", SRC[S.source] || "", "Start again"), into: root, par: null });
  const keep = new Set(flat.map(n => n.id));
  for (const [id, o] of els) if (!keep.has(id)) { o.el.remove(); els.delete(id); }
  flat.forEach(n => {
    let o = els.get(n.id);
    if (!o) { const el = document.createElement("div"); $("#world").append(el); const from = n.par && els.get(n.par.id); o = { el, x: from ? from.x + from.w : null, y: from ? from.y + from.h / 2 : null, a: calm ? 1 : 0 }; els.set(n.id, o); }
    if (o.html !== n.html) { o.el.innerHTML = o.html = n.html; } o.el.className = "node " + n.cls; o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; n.o = o;
  });
  const GX = 74, GY = 18;
  const narrow = innerWidth < 760, under = n => narrow && n.id.startsWith("ask-");   // on a phone, answers sit below the question
  const span = n => n.sp = under(n) ? n.kids.reduce((a, k) => a + span(k) + 12, n.o.h + 14) : Math.max(n.o.h, (n.kids || []).reduce((a, k) => a + span(k) + GY, -GY));
  const place = (n, x, y) => { if (under(n)) { n.o.tx = x; n.o.ty = y; let ky = y + n.o.h + 14; n.kids.forEach(k => { place(k, x + 46, ky); ky += k.sp + 12; }); return; } n.o.tx = x; n.o.ty = y + n.sp / 2 - n.o.h / 2; let ky = y + (n.sp - (n.kids || []).reduce((a, k) => a + k.sp + GY, -GY)) / 2; (n.kids || []).forEach(k => { place(k, x + n.o.w + GX, ky); ky += k.sp + GY; }); };
  span(root); place(root, 0, 0);
  if (S.stage === "start") { const ins = flat.filter(n => n.into); let t = 0; ins.forEach(n => { n.o.tx = 0; n.o.ty = t; t += n.o.h + 26; }); root.o.tx = narrow ? 0 : ins[0].o.w + 150; root.o.ty = narrow ? t + 30 : (t - 26) / 2 - root.o.h / 2; }
  else { const s = flat.find(n => n.id === "src").o; s.tx = -s.w - 60; s.ty = root.o.ty + root.o.h / 2 - s.h / 2; }
  flat.forEach(n => { const o = n.o; if (o.x === null || calm) { o.x = o.tx; o.y = o.ty; } o.sx = o.x; o.sy = o.y; o.sa = o.a; });
  edges = flat.filter(n => n.par || n.into).map(n => n.into ? { a: n.o, b: n.into.o, w: 12, hot: "go", down: narrow && S.stage === "start" ? 1 : 0 } : { a: n.par.o, b: n.o, w: n.dash ? 5 : thick(n.v), hot: n.hot, down: under(n.par) ? 2 : 0 });
  edges.sort((p, q) => (p.hot ? 1 : 0) - (q.hot ? 1 : 0));
  if (refit) { manual = false; aim(flat); }
  const t0 = performance.now(), c0 = { ...cam }; cancelAnimationFrame(anim);
  const step = now => { const t = calm ? 1 : Math.min(1, (now - t0) / 420), k = 1 - Math.pow(1 - t, 3); els.forEach(o => { o.x = o.sx + (o.tx - o.sx) * k; o.y = o.sy + (o.ty - o.sy) * k; o.a = o.sa + (1 - o.sa) * k; }); if (camTo && !manual) { cam.x = c0.x + (camTo.x - c0.x) * k; cam.y = c0.y + (camTo.y - c0.y) * k; cam.z = c0.z + (camTo.z - c0.z) * k; } paint(); if (t < 1) anim = requestAnimationFrame(step); };
  step(performance.now()); save();
}
function paint() {
  els.forEach(o => { o.el.style.transform = `translate(${o.x}px,${o.y}px)`; o.el.style.opacity = o.a; });
  const P = e => { if (e.down === 1) return `M${e.a.x + 40},${e.a.y + e.a.h - 2}V${e.b.y + 2}`; if (e.down) return `M${e.a.x + 24},${e.a.y + e.a.h}V${e.b.y + e.b.h / 2}H${e.b.x + 2}`; const x1 = e.a.x + e.a.w - 2, y1 = e.a.y + e.a.h / 2, x2 = e.b.x + 2, y2 = e.b.y + e.b.h / 2, m = (x1 + x2) / 2; return `M${x1},${y1}C${m},${y1} ${m},${y2} ${x2},${y2}`; };
  $("#limbs").innerHTML = edges.map(e => { const d = P(e), o = e.b.a; return e.hot ? `<path d="${d}" fill="none" stroke="#000" stroke-width="${e.w + 4}" opacity="${o}"/><path d="${d}" fill="none" stroke="${e.hot === "ai" ? "#0a4dff" : "#ffd60a"}" stroke-width="${e.w}" opacity="${o}"/>` : `<path d="${d}" fill="none" stroke="#dadada" stroke-width="${e.w}" opacity="${o}"/>`; }).join("");
  $("#world").style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;
}
const room = () => { const t = $("#top").offsetHeight, b = $("#hand").hidden ? 0 : $("#hand").offsetHeight; return { x: 0, y: t, w: innerWidth, h: innerHeight - t - b }; };
function fit(os, min, max = 1, lead) {
  const R = room(), pad = innerWidth < 760 ? 14 : 34, x0 = Math.min(...os.map(o => o.tx)), y0 = Math.min(...os.map(o => o.ty)), x1 = Math.max(...os.map(o => o.tx + o.w)), y1 = Math.max(...os.map(o => o.ty + o.h));
  let z = Math.min(max, (R.w - pad * 2) / (x1 - x0), (R.h - pad * 2) / (y1 - y0));
  if (z < min && lead) return fit([lead], min, max); z = Math.max(min, z);
  const w = (x1 - x0) * z, h = (y1 - y0) * z;
  camTo = { z, x: w > R.w - pad ? pad - x0 * z : R.x + (R.w - w) / 2 - x0 * z, y: h > R.h - 8 ? R.y + 14 - y0 * z : R.y + (R.h - h) / 2 - y0 * z };
}
function aim(flat) {
  const get = id => { const n = flat.find(k => k.id === id); return n && n.o; }, some = ids => ids.map(get).filter(Boolean);
  if (S.stage === "start") return fit(flat.map(n => n.o), .7, 1.15, get("in-" + (S.input || "st")));
  if (S.stage === "read") return fit(some(["src", "root", "read"]), .8, 1.1, get("read"));
  if (S.stage === "goal") return fit(innerWidth < 760 ? flat.filter(n => n.id === "ask-goal" || n.dash).map(n => n.o) : flat.map(n => n.o), .8, 1.1, get("ask-goal"));
  const a = S.active;
  if (a && PROC[a]) return fit(some([a, "work"]), .72, 1, get("work"));
  if (a && BRANCH[a]) { const me = flat.find(n => n.id === a), under = [me.o]; const w = n => (n.kids || []).forEach(k => { under.push(k.o); if (!BRANCH[k.id]) w(k); }); w(me); if (innerWidth < 760 && !S.ans[a]) under.shift(); return fit(under, .75, 1, S.ans[a] ? null : get("ask-" + a)); }
  fit(flat.filter(n => n.id !== "src").map(n => n.o), .55, 1);
}
const whole = () => { manual = false; fit([...els.values()], .2, 1); glide(); };
function glide() { const c0 = { ...cam }, t0 = performance.now(); cancelAnimationFrame(anim); const s = n => { const t = calm ? 1 : Math.min(1, (n - t0) / 300), k = 1 - Math.pow(1 - t, 3); els.forEach(o => { o.x = o.tx; o.y = o.ty; o.a = 1; }); cam = { x: c0.x + (camTo.x - c0.x) * k, y: c0.y + (camTo.y - c0.y) * k, z: c0.z + (camTo.z - c0.z) * k }; paint(); if (t < 1) anim = requestAnimationFrame(s); }; s(performance.now()); }
function zoom(f, cx = innerWidth / 2, cy = innerHeight / 2) { const z = Math.max(.2, Math.min(1.6, cam.z * f)), k = z / cam.z; camTo = { z, x: cx - (cx - cam.x) * k, y: cy - (cy - cam.y) * k }; manual = false; }

/* ---------- what clicks do ---------- */
function toast(t) { $("#toast").innerHTML = `<span>${t}</span><button data-act="hush">OK</button>`; $("#toast").hidden = false; $("#toast").style.bottom = "86px"; clearTimeout(toastTimer); toastTimer = setTimeout(() => $("#toast").hidden = true, 9000); }
function tick() {   // colleagues answer after a couple of moves
  S.waiting.forEach(w => w.turns--); const w = S.waiting.find(x => x.turns <= 0); if (!w) return;
  S.waiting = S.waiting.filter(x => x !== w); const p = PROC[w.id], st = pr(w.id), old = cost(w.id), who = p.ask[0].split(",")[0]; st.vol = old.vol * p.ask[1]; st.sure = true; const now = cost(w.id);
  toast(p.ask[1] === 1 ? `${who} confirmed ${vol(st.vol)} ${p.unit} a month.` : `${who} answered: ${vol(st.vol)} ${p.unit} a month, not ${vol(old.vol)}. That makes it ${usd(now.today)} a year.`);
}
const stageUp = (s, i) => { S.stage = s; S.max = Math.max(S.max, i); };
const focusHead = () => setTimeout(() => { const h = $("#world h2[tabindex]") || $("#sheet h2[tabindex]"); if (h) h.focus({ preventScroll: true }); }, 30);
const ACT = {
  input: k => { S.input = S.input === k ? null : k; },
  use: k => {
    S.b = { ...SAMPLE };
    if (k === "summary") {
      const t = $("#sum").value, nm = $("#nm").value.trim(), money = t.match(/\$?\s*([\d.,]+)\s*(billion|bn|b|million|mn|m)\b/i), days = t.match(/(\d+)\s*days/i), ppl = t.match(/([\d,]+)\s*(people|employees|staff)/i);
      if (nm) S.b.name = nm; if (!/industrial parts/i.test(t)) S.b.what = "goods"; if (money) { const r = parseFloat(money[1].replace(/,/g, "")) * (/^b/i.test(money[2]) ? 1e9 : 1e6), f = r / SAMPLE.revenue; if (r > 0) ["revenue", "goods", "overhead", "stock", "owed", "plant"].forEach(x => S.b[x] = SAMPLE[x] * f); }
      if (days) S.b.days = +days[1]; if (ppl) S.b.people = +ppl[1].replace(/,/g, "");
    }
    if (k === "plan") ["quotes", "discounts", "advice", "pages"].forEach(i => pr(i).sure = true);
    S.source = k; S.stage = "read";
  },
  readok: () => { if (S.goal) { S.stage = "map"; S.active = null; } else S.stage = "goal"; },
  reread: () => { S.stage = "read"; },
  goal: k => { S.goal = k; stageUp("map", 0); S.active = null; },
  open: id => { S.stage = "map"; S.active = id; if (BRANCH[id]) S.open[id] = 1; else { let k = PARENT[id]; while (k && k !== "root") { S.open[k] = 1; S.ans[k] = S.ans[k] || { text: "Opened by you" }; k = PARENT[k]; } pr(id); } },
  say: (id, i) => { const B = BRANCH[id]; S.ans[id] = i === "x" ? { text: "You weren’t sure" } : { text: B.pick[i][0], child: B.pick[i][1] }; const c = S.ans[id].child; if (c && STOP[c]) S.seen[c] = 1; tick(); },
  again: id => { delete S.ans[id]; S.active = id; },
  stop: id => { S.seen[id] = 1; },
  back: () => { S.active = PARENT[S.active] || null; },
  priced: id => { const st = pr(id); st.phase = "test"; if (!S.waiting.some(w => w.id === id)) st.sure = true; },
  askp: id => { pr(id).phase = "test"; S.waiting.push({ id, turns: 2 }); toast(`Sent to ${PROC[id].ask[0]}. Carry on with the estimate, and it will update when they answer.`); },
  reprice: id => { pr(id).phase = "price"; },
  t: (id, i, x) => { const st = pr(id); i = +i; x = +x; st.ans = st.ans.slice(0, i); st.ans[i] = x; const p = PROC[id]; },
  keep: (id, i) => { const k = pr(id).keep; k[i] = !k[i]; return "still"; },
  catch: (id, x) => { pr(id).catches = +x; return "still"; },
  take: id => { S.left = S.left.filter(x => x !== id); if (!S.hand.includes(id)) S.hand.push(id); S.active = PARENT[id]; if (S.plan) { makePlan(); stale(); } tick(); },
  leave: id => { S.hand = S.hand.filter(x => x !== id); if (!S.left.includes(id)) S.left.push(id); S.active = PARENT[id]; if (S.plan && S.hand.length) { makePlan(); stale(); } if (!S.hand.length) S.max = 0; tick(); },
  plan: () => { makePlan(); stageUp("plan", 1); return "top"; },
  tab: k => { if (k !== "map" && !S.hand.length) return; if (k === "plan") makePlan(); if (k === "map") S.active = null; S.stage = k; return "top"; },
  sel: id => { S.sel = id; if (S.stage !== "plan") S.stage = "plan"; },
  bud: d => { S.plan.budget = Math.max(50e3, S.plan.budget + 50e3 * d); stale(); },
  teams: n => { S.plan.teams = +n; stale(); }, risk: k => { S.plan.risk = k; stale(); }, opt: (id, k) => { S.plan.option[id] = k; stale(); },
  mv: (id, d) => { const o = S.plan.order, i = o.indexOf(id), j = i + +d; if (o[j]) { [o[i], o[j]] = [o[j], o[i]]; stale(); } },
  dropmove: id => { S.hand = S.hand.filter(x => x !== id); if (!S.hand.length) { S.stage = "map"; S.active = null; S.plan = null; S.max = 0; return; } makePlan(); S.plan.order = S.plan.order.filter(x => x !== id); S.sel = S.plan.order[0]; stale(); },
  duel: () => { S.plan.mods = {}; S.plan.results = {}; delete S.plan.locked; const r0 = sched(); S.plan.locked = { ids: r0.items.map(i => i.id), off: Object.fromEntries(r0.off.map(o => [o.id, { why: o.why, short: o.short }])) }; S.duel = { rounds: rounds(), i: 0, pick: [], hurt: [] }; stageUp("duel", 2); return "top"; },
  reply: i => { const D = S.duel, R = D.rounds[D.i], bad = sched(merge(S.plan.mods, R.hurt)); D.hurt.push(`if it happens, the plan is worth ${usd(bad.net)} a year and is ${when(bad)}`); D.pick.push(i); if (i !== "x") S.plan.mods = merge(S.plan.mods, R.a[i][2]); D.i++; return "top"; },
  steps: () => { stageUp("steps", 3); return "top"; }, page: () => { stageUp("page", 4); return "top"; },
  res: (id, k) => { const r = S.plan.results; if (r[id] === k) delete r[id]; else r[id] = k; },
  print: () => { window.print(); return "none"; }, reset: () => { const again = S.stage !== "start"; if (again && S.hand.length && !confirmReset()) return "none"; S = fresh(); },
  hush: () => { $("#toast").hidden = true; return "none"; }
};
let armed = 0; function confirmReset() { if (Date.now() - armed < 6000) return true; armed = Date.now(); toast("This clears your tree and your moves. Press Start over again to do it."); return false; }
function stale() { delete S.plan.locked; if (S.duel) { S.duel = null; S.plan.mods = {}; S.plan.results = {}; S.max = Math.min(S.max, 1); } }
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || b.disabled) return; const [k, ...a] = b.dataset.act.split(":"), r = ACT[k](...a); if (r === "none") return;
  const act = b.dataset.act; draw(r === "still" ? false : r || true);
  const same = [...document.querySelectorAll(`[data-act="${act}"]`)].find(x => x.offsetParent !== null); if (r === "still" || ["bud", "teams", "risk", "opt", "mv", "sel", "res", "t"].includes(k)) { if (same) same.focus({ preventScroll: true }); } else focusHead();
});
document.addEventListener("change", ev => { const o = ev.target.dataset.own; if (o) { S.owner[o] = ev.target.value; save(); } });
document.addEventListener("input", ev => {
  const t = ev.target, n = parseFloat(t.value.replace(/[^\d.]/g, "")); if (!(n > 0)) return;
  if (t.dataset.b) { S.b[t.dataset.b] = t.dataset.b === "days" ? n : n * 1e6; const b = S.b, set = (k, v) => $(`[data-live=${k}]`).textContent = v; set("profit", usd(b.revenue - b.goods - b.overhead)); set("roic", "$" + (profitAfterTax(b) / capital(b) * 100).toFixed(0)); save(); }
  if (t.dataset.p) { const st = pr(S.active); st[t.dataset.p] = n; st.sure = true; const e = cost(S.active); $("[data-live=today]").textContent = usd(e.today); const s = els.get(S.active).el.querySelector("small"); s.textContent = usd(e.today) + " a year"; save(); }
});
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.matches("input[data-b]")) $("[data-act=readok]").click(); if (ev.key === "Enter" && ev.target.matches("input[data-p]")) $("[data-act^=priced]").click(); if (ev.key === "Escape" && S.stage === "map" && S.active) { ACT.back(); draw(); } });

const bd = $("#board"); let drag = null; const touches = new Map(); let pinch = 0;
bd.addEventListener("pointerdown", e => { if (e.target.closest("button,input,textarea,select,summary,label")) return; touches.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; bd.setPointerCapture(e.pointerId); bd.classList.add("drag"); });
bd.addEventListener("pointermove", e => { if (!drag || !touches.has(e.pointerId)) return; touches.set(e.pointerId, e); manual = true; if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) { zoom(d / pinch, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); cam = { ...camTo }; paint(); } pinch = d; return; } cam.x = drag.cx + e.clientX - drag.x; cam.y = drag.cy + e.clientY - drag.y; paint(); });
["pointerup", "pointercancel"].forEach(k => bd.addEventListener(k, e => { touches.delete(e.pointerId); pinch = 0; if (!touches.size) { drag = null; bd.classList.remove("drag"); } }));
bd.addEventListener("wheel", e => { if (e.target.closest("textarea")) return; e.preventDefault(); manual = true; if (e.ctrlKey || e.metaKey) { zoom(Math.exp(-e.deltaY * .01), e.clientX, e.clientY); cam = { ...camTo }; } else { cam.x -= e.deltaX; cam.y -= e.deltaY; } manual = true; paint(); }, { passive: false });
bd.addEventListener("scroll", () => { bd.scrollTop = bd.scrollLeft = 0; });
document.addEventListener("dragover", e => e.preventDefault());
document.addEventListener("drop", e => { e.preventDefault(); if (S.stage === "start") { S.input = "st"; draw(); toast("The prototype uses sample accounts. You can also type a few sentences."); } });
$("#view").addEventListener("click", e => { const k = e.target.dataset.v; if (k === "all") whole(); else if (k) { zoom(k === "in" ? 1.25 : .8); glide(); } });
addEventListener("resize", () => draw());
document.fonts.ready.then(() => { draw(); if (parent !== window) parent.postMessage("ready", "*"); });

/* the brief opens the prototype at a given step */
const ROUTE = [[], ["input:st", "use:statements", "readok"], ["goal:cash", "open:cash", "say:cash:0", "open:recv"], ["say:recv:0", "open:chase"],
  ["priced:chase", "t:chase:0:1", "t:chase:1:0", "t:chase:2:0", "t:chase:3:1"],
  ["take:chase", "open:stock", "say:stock:0", "open:forecast", "priced:forecast", "t:forecast:0:1", "t:forecast:1:1", "take:forecast", "open:over", "say:over:1", "open:fin", "say:fin:0", "open:invoices", "priced:invoices", "t:invoices:0:1", "t:invoices:1:0", "t:invoices:2:0", "t:invoices:3:1", "take:invoices"],
  ["plan"], ["duel"], ["steps"]];
addEventListener("message", e => {
  if (e.source !== parent || !e.data || !(e.data.step >= 1 && e.data.step <= ROUTE.length)) return;
  S = fresh(); $("#toast").hidden = true;
  ROUTE.slice(0, e.data.step).flat().forEach(x => { const [k, ...a] = x.split(":"); ACT[k](...a); });
  if (e.data.step === 6) S.active = null;
  draw("top");
});
