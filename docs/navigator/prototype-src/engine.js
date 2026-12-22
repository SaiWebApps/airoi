// All arithmetic lives here. Pure functions: same inputs, same outputs.
function profitAfterTax(b) { return (b.revenue - b.goods - b.overhead) * (1 - TAX); }
function capital(b) { return b.stock + recv(b) - b.owed + b.plant; }
function scaleOf(b) { return b.revenue / SAMPLE.revenue; }
function minutes(p) { return p.steps.reduce((a, s) => a + s[1], 0); }

// Which kind of AI the answers lead to. Returns {kind, at} or {kind:null, at:nextQuestion}.
function verdict(ans) {
  for (let i = 0; i < TEST.length; i++) {
    if (ans[i] === undefined) return { kind: null, at: i };
    if (ans[i] === TEST[i].exit) return { kind: TEST[i].to, at: i };
  }
  return { kind: TEST[4].other, at: 4 };
}

// Cost today and with AI for one process. s = what the executive has told us about it.
function price(id, s, b, opt = "config", mods = {}) {
  const p = PROC[id], k = p.fixed ? 1 : scaleOf(b);
  const vol = s.vol !== undefined ? s.vol : p.vol * k, rate = s.rate !== undefined ? s.rate : p.rate, mult = s.min !== undefined ? s.min / minutes(p) : 1;
  const perYear = vol * 12, leak = p.leak ? p.leak[1] * k : 0;
  const labour = perYear * minutes(p) * mult / 60 * rate, today = labour + leak;
  const v = verdict(s.ans || []), kind = v.kind;
  const out = { vol, rate, min: minutes(p) * mult, labour, leak, today, kind, hours: perYear * minutes(p) * mult / 60 };
  if (!kind) return out;
  const K = KIND[kind], O = kind === "drop" ? OPTION.config : OPTION[opt], use = mods.use === undefined ? 1 : mods.use;
  const approve = kind === "drop" || kind === "rules" || s.catches ? 1 : .7;   // a person approving everything eats part of the gain
  const cut = kind === "drop" ? 1 : p.fit[kind] * approve * O.gain * use;
  const canHelp = kind === "drop" ? p.steps.map(() => 1) : p.steps.map((st, i) => st[2] && !(s.keep || {})[i] ? 1 : 0);
  out.after = p.steps.map((st, i) => st[1] * mult * (1 - (canHelp[i] ? Math.min(cut, .95) + (kind === "drop" ? .05 : 0) : 0)));
  out.byAI = canHelp;
  const minAfter = out.after.reduce((a, x) => a + x, 0), share = 1 - minAfter / out.min;
  const best = 1 - p.steps.reduce((a, st) => a + st[1] * (st[2] ? 1 - Math.max(...Object.values(p.fit)) : 1), 0) / minutes(p);
  const rel = best > 0 ? Math.min(1, share / best) : 0;      // how much of the possible gain this set-up reaches
  out.minAfter = minAfter;
  out.hoursFreed = out.hours * share;
  out.labourSaved = labour * share * (mods.labour === undefined ? 1 : mods.labour);
  out.leakSaved = kind === "drop" ? leak : leak * (p.leak ? p.leak[2] : 0) * rel;
  out.run = kind === "drop" ? 0 : (perYear * K.unit + K.upkeep) * O.run * (mods.run || 1);
  out.setup = K.setup * p.size * O.setup + (mods.extra || 0);
  out.net = out.labourSaved + out.leakSaved - out.run;
  out.withAI = today - out.net;
  out.payback = out.net > 0 ? out.setup / out.net * 12 : Infinity;   // months
  out.cash = (p.cashDays ? p.cashDays * b.revenue / 365 : 0) * rel + (p.cashStock ? p.cashStock * b.stock : 0) * rel;
  out.weeks = Math.max(1, Math.round(K.weeks * O.weeks * (mods.weeks || 1)));
  out.risk = K.risk + (kind === "drop" ? 0 : O.risk);
  out.worth = out.net > 0 && out.payback <= 24;
  return out;
}

// Lay the chosen moves out over a year. Teams take the next move as soon as they are free.
function schedule(plan, procs, b) {
  const R = RISK[plan.risk], free = Array(plan.teams).fill(0), baseDone = {}, items = [], off = [];
  let spent = 0; const HORIZON = 52;
  const fixed = plan.locked;   // once the plan is being challenged, its moves stay put and overruns show up as extra cost
  plan.order.forEach(id => {
    const p = PROC[id], opt = plan.option[id] || "config", m = plan.mods || {};
    const e = price(id, procs[id], b, opt, { use: (m.use || {})[id], labour: m.labour, run: opt === "buy" ? m.vendor : 1, weeks: opt === "build" ? m.builder : 1, extra: (m.extra || {})[id] });
    const need = p.needs && e.kind !== "drop" && !(p.needs in baseDone) ? p.needs : null, bm = m.base || { cost: 1, weeks: 1 };
    const cost = e.setup + (need ? BASE[need].cost * bm.cost : 0);
    if (fixed && !fixed.ids.includes(id)) return off.push({ ...(fixed.off[id] || { why: "time" }), id, e });
    if (!fixed && e.risk > R.max) return off.push({ id, e, why: "risk" });
    if (!fixed && spent + cost > plan.budget) return off.push({ id, e, why: "budget", short: spent + cost - plan.budget });
    const lane = free.indexOf(Math.min(...free)); let start = free[lane], base = null;
    if (need) { const w = Math.round(BASE[need].weeks * bm.weeks); base = { id: need, start, weeks: w, cost: BASE[need].cost * bm.cost }; start += w; baseDone[need] = start; }
    else if (p.needs && e.kind !== "drop") start = Math.max(start, baseDone[p.needs]);
    const test = start + e.weeks, live = test + (e.kind === "drop" ? 2 : R.test) * (m.test || 1) + ((m.delay || {})[id] || 0);
    if (!fixed && test > HORIZON) return off.push({ id, e, why: "time" });
    free[lane] = test; spent += cost;                       // the team moves on once the test starts
    items.push({ id, e, opt, lane, start, test, live, base });
  });
  const got = id => (plan.factor || {})[id] === undefined ? 1 : plan.factor[id], line = [0]; let cum = 0;   // measured share of the expected saving
  for (let w = 0; w < 78; w++) {
    items.forEach(it => {
      if (it.base && w >= it.base.start && w < it.base.start + it.base.weeks) cum -= it.base.cost / it.base.weeks;
      if (w >= it.start && w < it.test) cum -= it.e.setup / (it.test - it.start);
      if (w >= it.live) cum += it.e.net * got(it.id) / 52 * Math.min(1, (w - it.live + 1) / 6);   // six weeks to reach full use
    });
    line.push(cum);
  }
  const low = Math.min(...line), lowAt = line.indexOf(low); let back = -1;
  for (let w = lowAt; w < line.length; w++) if (line[w] >= 0 && low < 0) { back = w; break; }
  const net = items.reduce((a, it) => a + it.e.net * got(it.id), 0), cash = items.reduce((a, it) => a + it.e.cash * got(it.id), 0);
  const roic0 = profitAfterTax(b) / capital(b), roic1 = (profitAfterTax(b) + net * (1 - TAX)) / (capital(b) - cash);
  return { items, off, spent, line, low, lowAt, back, net, cash, roic0, roic1, hours: items.reduce((a, it) => a + it.e.hoursFreed, 0) };
}

// Minutes each when the work goes the new way. The plan's average also counts people who don't use it.
function newWay(e, use = 1) { return Math.round((e.min - (e.min - e.minAfter) / (use || 1)) * 10) / 10; }

// Compare measured results with the pass marks. Every mark must be met.
function outcome(e, marks, got, use = 1) {
  const need = e.kind === "drop" ? ["test", "guard"] : ["time", "use", "test", "guard"], has = need.filter(k => got && got[k] !== undefined);
  const ok = k => k === "time" || k === "guard" ? got[k] <= marks[k] : got[k] >= marks[k], failed = has.filter(k => !ok(k));
  if (has.length < need.length) return { state: has.length ? "waiting" : "none", left: need.length - has.length, failed };
  if (failed.length) return { state: "miss", failed, factor: .35 };
  const target = newWay(e, use), ratio = e.kind === "drop" || e.min <= target ? 1 : Math.min(1.5, (e.min - got.time) / (e.min - target));
  return { state: "pass", failed, factor: e.kind === "drop" ? 1 : ratio * Math.min(100, got.use) / 100 / (use || 1) };
}

// Money in and money back over three years, in today's money. trust(id) = { back, cost }.
function threeYears(items, factor, trust) {
  let paid = 0, back = 0, alone = 0;
  for (let w = 0; w < SCORE.years * 52; w++) {
    const d = Math.pow(1 + SCORE.discount, -w / 52);
    items.forEach(it => {
      const t = trust(it.id), f = factor[it.id] === undefined ? 1 : factor[it.id];
      if (it.base && w >= it.base.start && w < it.base.start + it.base.weeks) paid += it.base.cost / it.base.weeks * t.cost * d;
      if (w >= it.start && w < it.test) paid += it.e.setup / (it.test - it.start) * t.cost * d;
      if (w >= it.live) { paid += it.e.run / 52 * t.cost * d; back += (it.e.labourSaved + it.e.leakSaved) * f * t.back / 52 * Math.min(1, (w - it.live + 1) / 6) * d; }
      alone += it.e.today / 52 * d;
    });
  }
  return { paid, back, alone };
}
// 100 means the money comes back and nothing more. ok = the plan as it stands, bads = the plan with each unanswered risk happening on its own.
function roiScore(ok, bads, state, sure) {
  const S = SCORE, sum = (r, trust) => threeYears(r.items, r.factor, trust), half = (a, all) => all.reduce((m, b) => ({ ...m, paid: m.paid + (b.paid - a.paid) / 2, back: Math.max(0, m.back - (a.back - b.back) / 2) }), a);
  const num = m => m.paid > 0 ? Math.min(S.top, Math.round(m.back / m.paid * 100)) : 0, passed = id => state[id] === "pass";
  const full = () => ({ back: 1, cost: 1 }), tested = id => passed(id) || state[id] === "miss" ? { back: 1, cost: passed(id) ? 1 : S.cost } : { back: S.checked, cost: S.cost };
  const careful = id => { const t = tested(id); return t.back < 1 && !sure[id] ? { back: S.guess, cost: S.cost } : t; };
  const last = half(sum(ok, careful), bads.map(b => sum(b, careful)));
  const steps = [num(sum(ok, full)), num(sum(ok, tested)), num(sum(ok, careful)), num(last)];
  return { score: steps[3], steps, paid: last.paid, back: last.back, gain: last.back - last.paid, alone: last.alone, proven: ok.items.filter(i => passed(i.id)).length, of: ok.items.length };
}
if (typeof module !== "undefined") module.exports = { price, schedule, verdict, outcome, threeYears, roiScore, newWay };
