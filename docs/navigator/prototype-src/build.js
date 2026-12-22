const fs = require("fs"), f = (p, w) => fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`).toString("base64");
const faces = [["Barlow", "barlow", 500], ["Barlow", "barlow", 600], ["Barlow Semi Condensed", "barlow-semi-condensed", 500], ["Barlow Semi Condensed", "barlow-semi-condensed", 600]].map(([n, p, w]) => `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${f(p, w)}) format("woff2")}`).join("\n");
const r = p => fs.readFileSync(p, "utf8");
const proto = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI ROI Navigator</title>
<style>${faces}
${r("style.css")}</style></head><body>
<header id="top"><p id="guide" aria-live="polite"></p><nav id="tabs" aria-label="Parts of the session"></nav><button id="score" data-act="score" hidden></button></header>
<main><div id="board"><div id="world"><svg id="limbs" aria-hidden="true"></svg></div></div><div id="sheet" hidden></div></main>
<div id="view" hidden><button data-v="out" aria-label="Zoom out">−</button><button data-v="in" aria-label="Zoom in">+</button><button data-v="all">Whole tree</button></div>
<section id="hand" aria-label="Your moves" hidden></section><div id="toast" role="status" hidden></div>
<script>
${r("content.js")}
${r("engine.js").replace(/if \(typeof module.*\n?/, "")}
${r("kit.js")}
${r("app.js")}
</script></body></html>`;
fs.writeFileSync("prototype.html", proto);   // the prototype alone, for play.js
const steps = require("./steps.js"), html = steps.map(([name, what, build, done], i) => `<div class="step"><div class="n">${i + 1}</div><div><h3>${name}</h3><p>${what}</p><button data-step="${i + 1}" aria-label="See step ${i + 1}, ${name}, in the prototype">See it in the prototype</button></div><div class="work"><b>Build</b><ul>${build.map(x => `<li>${x}</li>`).join("")}</ul><p><b>Done when</b>${done}</p></div></div>`).join("\n");
const put = (s, k, v) => s.split(k).join(v);
let page = put(put(put(r("brief.html"), "/*FACES*/", faces), "<!--STEPS-->", html), "/*NAMES*/", JSON.stringify(steps.map(s => s[0])));
fs.writeFileSync("AI_ROI_Navigator.html", put(page, "/*PROTO*/", proto.replaceAll("</", "<\\/")));
