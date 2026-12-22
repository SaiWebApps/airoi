// Plays several sessions at once and checks every screen it passes through.
const { chromium } = require('playwright');
const only = process.argv[2];
const check = () => {
  const bad = [], vis = e => e.offsetParent !== null || e.tagName === 'BODY';
  const t = document.body.innerText; const m = t.match(/.{0,30}(NaN|undefined|Infinity|\[object|null).{0,30}/); if (m) bad.push('text: ' + m[0]);
  document.querySelectorAll('.box,.tq,.btn,.card,.chain span:first-child,.fork button,.off div,.panel').forEach(e => { if (vis(e) && ((!e.classList.contains('tq') && e.scrollWidth > e.clientWidth + 2) || e.scrollHeight > e.clientHeight + 3) && getComputedStyle(e).display !== 'inline') bad.push('clip: ' + e.className + ' ' + e.innerText.slice(0, 40)); });
  const n = [...document.querySelectorAll('.node')].map(e => [e, e.getBoundingClientRect()]);
  if (!document.querySelector('#board').inert) for (let i = 0; i < n.length; i++) for (let k = i + 1; k < n.length; k++) { const a = n[i][1], b = n[k][1]; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) bad.push('overlap: ' + n[i][0].innerText.slice(0, 20) + ' / ' + n[k][0].innerText.slice(0, 20)); }
  const s = document.querySelector('#sheet'); if (!s.hidden && s.scrollWidth > s.clientWidth + 2) bad.push('sheet too wide ' + s.scrollWidth);
  if (!s.hidden) { const L = [...document.querySelectorAll('.lane p, .mv.move')].map(e => e.getBoundingClientRect()); for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) if (L[i].left < L[k].right - 2 && L[k].left < L[i].right - 2 && L[i].top < L[k].bottom - 2 && L[k].top < L[i].bottom - 2) bad.push('route labels overlap'); }
  return bad;
};
const RUN = {
  cash: { w: 1440, h: 900, start: 'statements', goal: 'cash', budget: 0, duel: [0, 'x', 0, 1] },
  growth: { w: 1280, h: 720, start: 'plan', goal: 'growth', budget: 4, duel: ['x', 'x', 'x', 'x'], own: 1, all: 1 },
  margin: { w: 1920, h: 1080, start: 'summary', goal: 'margin', budget: 8, risk: 'bold', teams: 3, build: 1, duel: [1, 1, 1, 1] },
  speed: { w: 1366, h: 768, start: 'statements', goal: 'speed', budget: 2, risk: 'careful', teams: 1, odd: 1, all: 1, duel: [0, 0, 'x', 0] },
  phone: { w: 390, h: 844, start: 'statements', goal: 'margin', budget: 0, duel: [0, 0, 0, 0] }
};
(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.entries(RUN).filter(([k]) => !only || only.split(',').includes(k)).map(async ([name, R]) => {
    const still = name !== 'cash', ctx = await b.newContext({ viewport: { width: R.w, height: R.h }, reducedMotion: still ? 'reduce' : 'no-preference' }), p = await ctx.newPage(), bad = new Set(); let n = 0, at = '';
    p.on('pageerror', e => bad.add('ERROR ' + at + ' ' + e.message)); p.on('console', m => m.type() === 'error' && bad.add('console ' + m.text()));
    const snap = async tag => { await p.waitForTimeout(still ? 60 : 480); (await p.evaluate(check)).forEach(x => bad.add(tag + ' > ' + x)); await p.screenshot({ path: `r-${name}-${String(n++).padStart(2, '0')}-${tag}.png` }); };
    const c = async a => { at = a; await p.locator(`[data-act="${a}"]:not([disabled])`).first().click({ timeout: 4000 }); await p.waitForTimeout(still ? 10 : 60); };
    const st = () => p.evaluate(() => ({ stage: S.stage, tip: TIP, hand: S.hand, left: S.left, active: S.active, guide: document.querySelector('#guide').innerText }));
    try {
      await p.goto('file:///home/user/work/proto/prototype.html'); await snap('start');
      await c('input:' + { statements: 'st', plan: 'pl', summary: 'su' }[R.start]); await snap('input');
      if (R.start === 'summary') { await p.fill('#nm', 'Brightwater Foods'); await p.fill('#sum', 'We make sauces. $1.2 billion in revenue, 3,000 employees, customers pay in 62 days.'); }
      await c('use:' + R.start); await snap('read'); await c('readok'); await snap('goal'); await c('goal:' + R.goal); await snap('tree');
      const log = []; let odd = 0;
      for (let i = 0; i < 40; i++) {
        const s = await st(); if (!s.tip || !R.all && /Nothing left is likely|as many as a year/.test(s.guide)) { log.push(s.guide); break; }
        const id = s.tip; await c('open:' + id);
        if (await p.evaluate(i => !!BRANCH[i], id)) {
          if (i < 4) await snap('ask-' + id);
          const pick = await p.evaluate(([i, o]) => { if (o) return 'x'; return BRANCH[i].pick.map((x, n) => [best(x[1]), n]).sort((a, z) => z[0] - a[0])[0][1]; }, [id, R.odd && odd++ % 3 === 1]);
          await c(`say:${id}:${pick}`); if (i < 4) await snap('split-' + id); log.push(id + '=' + pick);
        } else {
          if (log.length < 9) await snap('price-' + id);
          if (R.own) await p.locator('[data-p=vol]').first().fill('5,000');
          const ask = log.filter(x => x[0] === '*').length === 0; await c((ask ? 'askp:' : 'priced:') + id); if (log.length < 9) await snap('test-' + id);
          const ans = await p.evaluate(i => PROC[i].ans, id); for (let q = 0; q < ans.length; q++) await c(`t:${id}:${q}:${ans[q]}`);
          if (R.odd && log.length > 5) { await p.locator('[data-act^="catch:"]').last().click({ timeout: 800 }).catch(() => {}); await p.locator('.chain button').first().click({ timeout: 800 }).catch(() => {}); }
          await snap('result-' + id); const e = await p.evaluate(i => { const e = cost(i); return [e.kind, Math.round(e.net / 1e3), Math.round(e.payback), e.worth]; }, id);
          await c((e[3] ? 'take:' : 'leave:') + id); await snap('after-' + id); log.push('*' + id + ' ' + e.join(' '));
        }
      }
      await p.locator('[data-v=all]').click(); await snap('whole');
      await c('plan'); await snap('plan'); for (let i = 0; i < R.budget; i++) await c('bud:1'); if (R.risk) await c('risk:' + R.risk); if (R.teams) await c('teams:' + R.teams);
      const first = await p.evaluate(() => sched().items.filter(i => i.e.kind !== 'drop')[0].id); await c('sel:' + first); if (R.build) await c(`opt:${first}:build`); await snap('plan2');
      await c('duel'); for (let i = 0; i < 4; i++) { if (!(await p.locator('.foe').count())) break; await snap('duel' + i); await c('reply:' + R.duel[i]); } await snap('duel-end');
      await c('score'); await snap('score'); await c('unscore'); await c('steps'); await snap('steps'); await p.locator('#sheet').evaluate(e => { e.scrollTop = 1e5; }); await snap('steps-end'); const it = await p.evaluate(() => sched().items.map(i => i.id));
      const mk = p.locator('[data-mark]').first(), wasMark = await mk.inputValue(); await mk.fill('7'); await mk.press('Tab'); if (await p.locator('[data-mark]').first().inputValue() !== '7') bad.add('mark not kept'); await p.locator('[data-mark]').first().fill(wasMark); await p.locator('[data-mark]').first().press('Tab');
      for (let f = 0; f < 4; f++) { await c(`kit:${it[0]}:${f}`.replace(/:0$/, ':0')).catch(() => c(`kit:${it[0]}:${f}`)); await snap('kit' + f); }
      const dl = p.waitForEvent('download'); await c('zip:' + it[0]); await (await dl).saveAs(`kit-${name}.zip`); await c('tab:steps'); const d2 = p.waitForEvent('download'); await c('zipall'); await (await d2).saveAs(`kits-${name}.zip`);
      const S0 = await p.evaluate(() => roi()); await c('results'); await snap('results0'); await c(`try:${it[0]}:1`); const S1 = await p.evaluate(() => roi()); if (it[1]) await c(`try:${it[1]}:0`); const S2 = await p.evaluate(() => roi()); await snap('results'); for (const x of it) await c(`try:${x}:1`); const S3 = await p.evaluate(() => roi()); await c('score'); await snap('score-end'); await c('unscore'); if (it[1]) await c(`try:${it[1]}:0`);
      log.push('SCORE ' + [S0, S1, S2, S3].map(x => x.steps.join('>') + ' ' + x.proven + '/' + x.of + ' gain ' + Math.round(x.gain / 1e3)).join(' || ')); await c('page'); await snap('page');
      await p.locator('#sheet').evaluate(e => { e.scrollTop = 1e5; }); await snap('page-end');
      const f = await p.evaluate(() => { const r = sched(); return { spent: r.spent, net: Math.round(r.net), low: Math.round(r.low), back: r.back, items: r.items.map(i => i.id), off: r.off.map(o => o.id + ':' + o.why) }; });
      await p.reload(); const again = (await st()).stage; console.log(`\n== ${name}\n` + log.join(' | ') + '\n' + JSON.stringify(f) + ' reload:' + again);
    } catch (e) { bad.add('STOPPED at ' + at + ' ' + e.message.split('\n')[0]); await p.screenshot({ path: `r-${name}-stop.png` }); }
    console.log(`-- ${name}: ` + (bad.size ? '\n  ' + [...bad].join('\n  ') : 'clean'));
  }));
  await b.close();
})();
