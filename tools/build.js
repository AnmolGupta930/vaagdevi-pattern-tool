// Builds vaagdevi-pattern-tool.html from src/. Run: node tools/build.js
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const R = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8").replace(/\r\n/g, "\n");
const LOGO = / d="([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "brand-source/logo-mark.svg"), "utf8"))[1];
const LOCKUP = [...fs.readFileSync(path.join(ROOT, "brand-source/logo-lockup.svg"), "utf8").matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join("");
const byId = (file, ids) => ids.map(id => new RegExp(`id="${id}"[^>]* d="([^"]+)"`).exec(fs.readFileSync(path.join(ROOT, "brand-source", file), "utf8"))[1]).join("");
const WORD = byId("logo-lockup.svg", ["VISTAR", "DEEMED TO BE UNIVERSITY"]);
const CREST = byId("logo-crest.svg", ["VISTAR", "Union_2", "DEEMED TO BE UNIVERSITY"]), SHIELD = byId("logo-crest.svg", ["Union"]);
const icon = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-29.449 -26.345 190 190"><rect x="-29.449" y="-26.345" width="190" height="190" rx="44" fill="#111321"/><path fill="#F6F2FC" d="${LOGO}"/></svg>`);
const js = ["engine.js", "text.js", "image.js", "logo.js", "art.js", "templates.js", "ui.js"].filter(f => fs.existsSync(path.join(ROOT, "src", f))).map(R).join("")
  .replace('"__LOGO_MARK__"', () => JSON.stringify(LOGO)).replace('"__LOGO_LOCKUP__"', () => JSON.stringify(LOCKUP))
  .replace('"__LOGO_WORD__"', () => JSON.stringify(WORD)).replace('"__LOGO_CREST__"', () => JSON.stringify(CREST)).replace('"__LOGO_SHIELD__"', () => JSON.stringify(SHIELD));
new Function(js); // syntax check
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vaagdevi Pattern Studio</title>
<link rel="icon" href="data:image/svg+xml,${icon}">
<style>
${R("ui.css")}</style>
<!-- Embedded fonts: Marcellus and Onest, SIL Open Font License 1.1 (see fonts/) -->
<style>
${R("fonts.css")}</style>
</head>
<body>
${R("ui.html").replace(/\n$/, "").replace("__LOGO__", () => LOGO)}
<script type="application/json" id="font-data">${R("fontdata.json").trim()}</script>
<script type="application/json" id="art-data">${R("figma_art.json").trim().replace(/</g, "\\u003c")}</script>
<script>
"use strict";
${js}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, "vaagdevi-pattern-tool.html"), html);
console.log("built", Math.round(html.length / 1024) + " KB");
