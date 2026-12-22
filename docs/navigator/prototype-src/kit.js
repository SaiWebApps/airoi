/* ---------- the start kit: files a team can use on day one ---------- */
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const amount = (v, u) => u === "$K" ? `$${v}K` : u === "%" ? `${v}%` : `${v} ${u}`;
const isDrop = it => it.e.kind === "drop";
const own = id => S.owner[id] || PROC[id].ask[0];
const firstOf = it => (it.base ? [BASE[it.base.id].label] : []).concat(isDrop(it) && it.id !== "pack" ? STOPPED.first : PROC[it.id].first);
const measureOf = it => isDrop(it) && it.id !== "pack" ? STOPPED : MEASURE[it.id];
const useOf = id => ((S.plan.mods || {}).use || {})[id] || 1;
const marksOf = it => ({ time: newWay(it.e, useOf(it.id)), use: USE, test: measureOf(it).test[1], guard: measureOf(it).guard[1], ...(S.marks[it.id] || {}) });
function measures(it) {   // the success measures for one move, ready to show or export
  const M = measureOf(it), m = marksOf(it), one = [];
  if (!isDrop(it)) one.push({ k: "time", name: "Minutes each", now: `${+it.e.min.toFixed(1)}`, mark: m.time, unit: "minutes", sign: "or less", from: "Time 20 of them, before and during the test" },
    { k: "use", name: "Share done the new way", now: "0%", mark: m.use, unit: "%", sign: "or more", from: "The tool’s own log" });
  one.push({ k: "test", name: M.test[0], now: "New", mark: m.test, unit: M.test[2], sign: "or more", from: `Counted by ${own(it.id).split(",")[0]}` },
    { k: "guard", name: M.guard[0], now: amount(M.guard[1], M.guard[2]), mark: m.guard, unit: M.guard[2], sign: "or fewer", from: "The records you already keep. This one must not get worse" });
  return one;
}
const mdTable = (head, rows) => [head, head.map(() => "---"), ...rows].map(r => `| ${r.join(" | ")} |`).join("\n");
const steps2 = it => PROC[it.id].steps.map((s, i) => ({ name: s[0], ai: !!it.e.byAI[i] }));

const BUILDFILE = {
  drop: it => ["stop-notice.md", `# We’re stopping the ${low(label(it.id))}\n\nFrom next Monday we’ll stop doing this for 30 days.\n\n**Why:** ${PROC[it.id].why[0] || "It costs more than it’s worth."}\n\n**If you need it:** tell ${own(it.id)} what you used it for. We’ll bring back only what people ask for.\n\n**What we’ll check after 30 days**\n\n${measures(it).map(m => `- ${m.name}: ${amount(m.mark, m.unit)} ${m.sign}`).join("\n")}\n`],
  rules: it => ["rules.md", `# Rules: ${label(it.id)}\n\nPlain software does this. No AI is involved.\n\n## What it does\n\n${steps2(it).map((s, i) => `${i + 1}. ${s.name}: ${s.ai ? "automatic" : "a person"}`).join("\n")}\n\n## Rules to agree before building\n\n${mdTable(["If", "Then", "Agreed by"], [["", "", own(it.id)], ["", "", own(it.id)], ["No rule fits", "Send it to a person", own(it.id)]])}\n\n## Check it\n\nRun last month’s work through the rules. Compare the results with what people decided, and explain every difference.\n`],
  skill: it => ["SKILL.md", `---\nname: ${slug(label(it.id))}\ndescription: ${label(it.id)} the way the ${PROC[it.id].role} does it. Use when someone asks for help with ${low(label(it.id))}.\n---\n\n# ${label(it.id)}\n\n## Steps\n\n${steps2(it).map((s, i) => `${i + 1}. ${s.name}.${s.ai ? "" : " A person does this. Stop and hand over."}`).join("\n")}\n\n## Rules\n\n- Use only the facts you are given. If one is missing, ask for it.\n- ${pr(it.id).catches ? "Mark anything you’re unsure about so a person can check it." : "Show the result to a person and wait for approval."}\n- Never invent a name, number or date.\n\n## Good examples\n\nAdd five real ones from your best person.\n\n## Bad examples\n\nAdd two, and say what is wrong with each.\n`],
  rag: it => ["sources-and-questions.md", `# Look-up assistant: ${label(it.id)}\n\n## Records it can read\n\n${mdTable(["Source", "Owner", "How often it changes", "Loaded"], [["", "", "", "No"], ["", "", "", "No"]])}\n\n## How it answers\n\n- Show the source beside every answer.\n- If the records don’t say, reply “I can’t find this” and name who to ask.\n- ${pr(it.id).catches ? "A person checks a sample each week." : "A person approves every answer."}\n\n## Test questions\n\nWrite 50 real questions with their right answers before loading anything. Include five that the records can’t answer.\n\n${mdTable(["Question", "Right answer", "Source"], [["", "", ""]])}\n`],
  workflow: it => ["workflow.md", `# Workflow: ${label(it.id)}\n\n${mdTable(["Step", "Who does it", "What to log"], steps2(it).map((s, i) => [`${i + 1}. ${s.name}`, s.ai ? "AI" : "A person", s.ai ? "Input, output and how sure it was" : "Decision and reason"]))}\n\n## Stop and ask a person when\n\n- something the step needs is missing\n- the AI isn’t sure\n- the case doesn’t match anything in the examples${pr(it.id).catches ? "" : "\n- a result is ready to go out, because every one needs approval"}\n\n## Before the test\n\nRun 50 past cases through it. Compare every result with what people did.\n`],
  agent: it => ["agent-limits.md", `# Agent limits: ${label(it.id)}\n\n**Goal:** ${label(it.id)}. Done when a person can approve the result without redoing the work.\n\n## It can open\n\n- The records needed to ${low(PROC[it.id].steps[1][0])}, read only\n\n## It can change\n\n- Nothing, until the test has passed\n\n## It must ask first\n\n- Before anything is sent, paid, credited or deleted\n- When two records disagree\n\n## It must stop\n\n- After 20 actions on one case\n- When the same action fails twice\n\n## Log\n\nEvery action, what it read, and why it chose the next step.\n\n## Before the test\n\nRun 30 past cases. A person marks each one right or wrong, and says where it went off track.\n`]
};
const vendorBrief = it => ["vendor-brief.md", `# What we need: ${label(it.id)}\n\nAbout ${vol(it.e.vol)} ${PROC[it.id].unit} a month. Today each takes ${mins(it.e.min)}.\n\n## It has to\n\n${steps2(it).filter(s => s.ai).map(s => `- ${s.name}`).join("\n")}\n\n## We’ll buy if the test shows\n\n${measures(it).map(m => `- ${m.name}: ${amount(m.mark, m.unit)} ${m.sign}`).join("\n")}\n\n## Ask every vendor\n\n1. What does it cost at our volume, and at twice our volume?\n2. How do we get our data and instructions out if we leave?\n3. Is our data used to train anything?\n4. Which customer like us can we call?\n5. Will you run the test above before we sign?\n`];

function tasks(it) {
  const n = firstOf(it), t0 = it.base ? it.base.start : it.start, wk = i => t0 + Math.max(1, Math.round((i + 1) * 4 / n.length)), M = measures(it), who = own(it.id);
  const T = n.map((x, i) => [x, `First 30 days, step ${i + 1} of ${n.length}.`, wk(i)]);
  if (!isDrop(it)) T.push(["Measure today’s numbers", M.filter(m => m.k !== "use" && m.k !== "test").map(m => `${m.name}: we think ${m.now}.`).join(" ") + " Write down the real figure before anything changes.", t0 + 1], [`${SETUP[it.e.kind]}`, `Use ${buildFile(it)[0]} from the start kit.`, Math.round(it.test)]);
  T.push([`Run the test and decide`, `It passes only if all of these are true. ${M.map(m => `${m.name}: ${amount(m.mark, m.unit)} ${m.sign}.`).join(" ")} If it misses: ${low(PROC[it.id].miss)}.`, Math.round(it.live)]);
  return T.sort((a, b) => a[2] - b[2]).map(([s, d, w]) => ({ s, d, w, who }));
}
const buildFile = it => it.opt === "buy" && !isDrop(it) ? vendorBrief(it) : BUILDFILE[it.e.kind](it);
const q = v => `"${String(v).replace(/"/g, '""')}"`;
const csv = rows => rows.map(r => r.map(q).join(",")).join("\r\n") + "\r\n";
const taskCsv = items => csv([["Summary", "Description", "Owner", "Due week", "Move"], ...items.flatMap(it => tasks(it).map(t => [t.s, t.d, t.who, t.w, label(it.id)]))]);
const scoreCsv = it => csv([["Measure", "Today", "Pass mark", "Where it comes from", "Week 1", "Week 2", "Week 3", "Week 4"], ...measures(it).map(m => [m.name, m.now, `${amount(m.mark, m.unit)} ${m.sign}`, m.from, "", "", "", ""])]);
const brief = it => ["brief.md", `# ${moveName(it.id)}\n\n**Owner:** ${own(it.id)}\n**Starts:** week ${(it.base ? it.base.start : it.start) + 1}\n**Test ends:** week ${Math.round(it.live)}\n**Costs today:** ${usd(it.e.today)} a year\n**Should save:** ${usd(it.e.net)} a year\n\n## First 30 days\n\n${firstOf(it).map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\n## What success looks like\n\n${mdTable(["Measure", "Today", "Pass mark", "Where it comes from"], measures(it).map(m => [m.name, m.now, `${amount(m.mark, m.unit)} ${m.sign}`, m.from]))}\n\nIt passes only if every mark is met.\n\n**If it passes:** ${isDrop(it) ? "leave it switched off" : "switch it on for everyone"}.\n**If it misses:** ${low(PROC[it.id].miss)}.\n`];
const kitFiles = it => [brief(it), buildFile(it), ["tasks.csv", taskCsv([it])], ["weekly-numbers.csv", scoreCsv(it)]];

/* a plain zip, no compression */
function zip(files) {
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const le = (n, s) => Array.from({ length: s }, (_, i) => n >>> 8 * i & 255), enc = new TextEncoder(), out = [], dir = []; let at = 0, size = 0;
  files.forEach(([name, text]) => { const n = enc.encode(name), d = enc.encode(text), h = [...le(20, 2), ...le(0x800, 2), ...le(0, 2), ...le(0, 2), ...le(0x21, 2), ...le(crc(d), 4), ...le(d.length, 4), ...le(d.length, 4), ...le(n.length, 2), ...le(0, 2)];
    const a = new Uint8Array([...le(0x04034b50, 4), ...h]), c = new Uint8Array([...le(0x02014b50, 4), ...le(20, 2), ...h, ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 4), ...le(at, 4)]); out.push(a, n, d); dir.push(c, n); at += a.length + n.length + d.length; size += c.length + n.length; });
  return new Blob([...out, ...dir, new Uint8Array([...le(0x06054b50, 4), ...le(0, 4), ...le(files.length, 2), ...le(files.length, 2), ...le(size, 4), ...le(at, 4), ...le(0, 2)])], { type: "application/zip" });
}
function give(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
