/* ======================= text: brand type, drawn as outlines ======================= */
// Sizes, line height, tracking and position come from the Figma example (frame 1732:2436, 1080 px wide).
// Text is laid out from embedded glyph outlines, so preview, PNG, JPG and SVG are identical everywhere.
const FONTS = JSON.parse(document.getElementById("font-data").textContent);
for (const f of Object.values(FONTS)){
  f.kern = new Map();
  for (const [v, s] of Object.entries(f.k)){ const c = [...s]; for (let i = 0; i < c.length; i += 2) f.kern.set(c[i]+c[i+1], +v); }
}
const TYPE = {
  heading: { name:"Heading", family:"Marcellus", weight:400, size:94.769, width:758, lh:0.9,  ls:-0.03, minContrast:3 },
  title:   { name:"Title",   family:"Onest",     weight:500, size:100,    width:880, lh:1.0,  ls:-0.03, minContrast:3 },
  body:    { name:"Body",    family:"Onest",     weight:400, size:40.597, width:758, lh:1.25, ls:-0.02, minContrast:4 },
  label:   { name:"Label",   family:"Onest",     weight:700, size:22,     width:440, lh:1.3,  ls:0.11,  minContrast:4, upper:true }
};
// A block may override the line height and letter spacing of its kind (templates use this)
const lhOf = t => isFinite(t.lh) ? t.lh : TYPE[t.kind].lh, lsOf = t => isFinite(t.ls) ? t.ls : TYPE[t.kind].ls;
const shown = t => TYPE[t.kind].upper ? t.text.toUpperCase() : t.text;
const INK = "#151515";

const glyphOf = (f, ch) => f.g[ch] || f.g[" "];
function lineWidth(t, str){
  const f = FONTS[t.kind], c = [...str]; let w = 0;
  c.forEach((ch, i) => { w += glyphOf(f, ch)[0] + (i ? f.kern.get(c[i-1]+ch) || 0 : 0); });
  return w * t.size / f.upm + Math.max(0, c.length - 1) * lsOf(t) * t.size;
}
function layoutText(t){
  const f = FONTS[t.kind], lines = [], src = shown(t);
  let p = 0;   // each line keeps the offset of its first character in the text, for highlights
  for (const para of src.split("\n")){
    let cur = "", o = p, q = p;
    for (const word of para.split(" ")){
      const next = cur === "" ? word : cur + " " + word;
      if (cur !== "" && lineWidth(t, next) > t.w){ lines.push([cur, o]); cur = word; o = q; } else { if (cur === "") o = q; cur = next; }
      q += word.length + 1;
    }
    lines.push([cur, o]); p += para.length + 1;
  }
  const cap = f.cap / f.upm * t.size, lh = lhOf(t) * t.size;
  const out = lines.map(([s, o], i) => {
    const w = lineWidth(t, s);
    return { s, o, w, x: t.x + (t.align === "center" ? (t.w - w)/2 : t.align === "right" ? t.w - w : 0), base: t.y + cap + i*lh };
  });
  return { lines: out, cap, h: cap + (lines.length - 1) * lh };
}
// Where each character of a line starts and how far it advances
function lineGlyphs(t, L){
  const f = FONTS[t.kind], k = t.size / f.upm, ls = lsOf(t) * t.size, out = [];
  let x = L.x, prev = "";
  for (const ch of [...L.s]){
    if (prev) x += (f.kern.get(prev+ch) || 0) * k + ls;
    const g = glyphOf(f, ch); out.push({ ch, x, adv: g[0]*k, g }); x += g[0]*k; prev = ch;
  }
  return out;
}
// One compound path per text block; part "plain" or "mark" keeps only unhighlighted or highlighted characters
function textPath(t, part){
  const f = FONTS[t.kind], k = t.size / f.upm, n = v => +v.toFixed(2);
  let d = "";
  for (const L of layoutText(t).lines) lineGlyphs(t, L).forEach(({ x, g }, i) => {
    if (part && (part === "mark") !== marked(t, L.o + i)) return;
    let cmd = "", j = 0;
    for (const tok of g[1].match(/[A-Z]|-?\d+/g) || []){
      if (/[A-Z]/.test(tok)){ cmd = tok; j = 0; d += tok; continue; }
      const isX = cmd === "H" || (cmd !== "V" && j % 2 === 0);
      d += (j ? " " : "") + n(isX ? x + tok*k : L.base + tok*k); j++;
    }
  });
  return d;
}

/* ---------- highlights: words of a text block set on a box ----------
   t.marks = [[start, end], ...] in t.text. The colour is one per design (design.hl), so highlights never use two colours. */
const marked = (t, i) => (t.marks || []).some(([a, b]) => i >= a && i < b);
const HL = { padX: 0.05, top: 0, bottom: 0.19 };   // the box beyond the words, in font sizes (from the Figma swan banner): sides, above the capitals, below the baseline
// pad: [sides, above the capitals, below the baseline] in font sizes, when a design sets its own (design.hl.pad)
function markRects(t, pad){
  if (!t.marks || !t.marks.length) return [];
  const [px, top, bottom] = pad || [HL.padX, HL.top, HL.bottom], L = layoutText(t), out = [], p = px*t.size;
  for (const l of L.lines){
    const runs = []; let run = null;
    lineGlyphs(t, l).forEach((g, i) => {
      if (!marked(t, l.o + i)){ run = null; return; }
      if (g.ch === " ") return;   // spaces inside a phrase keep the box going, spaces at its ends don't widen it
      if (!run) runs.push(run = { x0: g.x, x1: g.x + g.adv }); else run.x1 = g.x + g.adv;
    });
    for (const r of runs) out.push({ x: r.x0 - p, w: r.x1 - r.x0 + 2*p, y: l.base - L.cap - top*t.size, h: L.cap + (top + bottom)*t.size });
  }
  return out;
}
const hlPad = design => design.hl && Array.isArray(design.hl.pad) ? design.hl.pad : null;
function hlColour(design){
  const c = design.hl && design.hl.color;
  if (typeof c === "string" && c[0] === "#"){
    // a Figma card's box moved into the other palette: if it turned near white, use the next step so it still shows
    const h = hex(design, c), steps = BRAND.palettes[design.palette].steps;
    return contrast(h, BRAND.white) < 1.15 ? steps[1] : h;
  }
  if (c !== undefined && c !== "auto") return hex(design, c);
  return hex(design, typeof design.bg === "number" && design.bg >= 4 ? 2 : 4);
}
function hlInk(design){
  const k = design.hl && design.hl.ink, box = hlColour(design);
  if (k === "ink") return INK;
  if (k !== undefined && k !== "auto") return hex(design, k);
  const dark = hex(design, 5);
  return contrast(BRAND.white, box) >= contrast(dark, box) ? BRAND.white : dark;
}
// Keep marks on the same words while the text is edited: shift them by what changed between the old and the new text
function retext(t, text){
  if (t.marks && t.marks.length && text !== t.text){
    const a = t.text; let p = 0; while (p < a.length && p < text.length && a[p] === text[p]) p++;
    let s = 0; while (s < a.length - p && s < text.length - p && a[a.length-1-s] === text[text.length-1-s]) s++;
    const endOld = a.length - s, d = text.length - a.length, mv = i => i <= p ? i : i >= endOld ? i + d : p;
    t.marks = t.marks.map(([x, y]) => [mv(x), mv(y)]).filter(([x, y]) => y > x);
    if (!t.marks.length) delete t.marks;
  }
  t.text = text;
}
// Mark the whole words a selection touches, or unmark them when they are all marked already
function toggleMark(t, a, b){
  const w = c => /\S/.test(c || "");
  while (a > 0 && w(t.text[a-1])) a--; while (b < t.text.length && w(t.text[b])) b++;
  while (a < b && !w(t.text[a])) a++; while (b > a && !w(t.text[b-1])) b--;
  if (b <= a) return false;
  const all = [...Array(b - a).keys()].every(i => !w(t.text[a+i]) || marked(t, a+i));
  const on = new Set(); for (const [x, y] of t.marks || []) for (let i = x; i < y; i++) on.add(i);
  for (let i = a; i < b; i++) all ? on.delete(i) : on.add(i);
  const ms = []; [...on].sort((x, y) => x - y).forEach(i => { const m = ms[ms.length-1]; if (m && m[1] === i) m[1]++; else ms.push([i, i+1]); });
  const joined = []; for (const m of ms){ const l = joined[joined.length-1]; if (l && !/\S/.test(t.text.slice(l[1], m[0]))) l[1] = m[1]; else joined.push(m); }
  if (joined.length) t.marks = joined; else delete t.marks;
  return true;
}
function textBox(t){ const L = layoutText(t); return { x:t.x, y:t.y, w:t.w, h:L.h, lines:L.lines }; }

/* ---------- colour and readability ---------- */
function lum(h){
  const c = [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255).map(v => v <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*c[0] + .7152*c[1] + .0722*c[2];
}
function contrast(a, b){ const x = lum(a), y = lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
// Colours lying under the inked part of each line
function coloursUnder(design, t, prep){
  const found = new Set(), L = layoutText(t);
  for (const l of L.lines) if (l.s || L.lines.length === 1) for (let i = 0; i <= 12; i++) for (const fy of [0.05, 0.5, 0.95]){
    found.add(colourAt(design, prep, l.x + l.w*i/12, l.base - L.cap*fy));
  }
  return found.size ? [...found] : [hex(design, design.bg)];
}
function inkOf(design, t, prep = prepare(design)){
  const under = coloursUnder(design, t, prep), worst = c => Math.min(...under.map(u => contrast(c, u)));
  if (t.color === "ink") return { hex: INK, worst: worst(INK) };
  if (t.color !== "auto"){ const c = hex(design, t.color); return { hex: c, worst: worst(c) }; }
  const dark = t.kind === "heading" || t.kind === "title" ? hex(design, 5) : INK, wd = worst(dark), wl = worst(BRAND.white);
  return wd >= TYPE[t.kind].minContrast || wd >= wl ? { hex: dark, worst: wd } : { hex: BRAND.white, worst: wl };
}
function textWarnings(design, prep = prepare(design)){
  const v = [];
  for (const t of design.texts || []){
    const T = TYPE[t.kind], b = textBox(t);
    const miss = [...new Set([...shown(t)].filter(c => c !== "\n" && !FONTS[t.kind].g[c]))];
    if (miss.length) v.push(`${T.family} has no “${miss.join(" ")}” character.${miss.includes("₹") ? " Write Rs. instead." : ""}`);
    if (b.lines.some(l => l.s && (l.x < 0 || l.x + l.w > design.W)) || b.y < 0 || b.y + b.h > design.H) v.push(`${T.name} runs off the canvas.`);
    if (t.text.trim() && inkOf(design, t, prep).worst < T.minContrast) v.push(`${T.name} is hard to read here. Move it or change its colour.`);
  }
  // each line's inked band: from the top of the capitals to the tails of g, p, y
  const bs = (design.texts || []).filter(t => t.text.trim()).map(t => { const L = layoutText(t); return L.lines.filter(l => l.s).map(l => ({ x:l.x, w:l.w, y:l.base - L.cap, h:L.cap + t.size*0.2 })); });
  const hits = (a, b) => a.some(l => b.some(m => l.x < m.x+m.w && m.x < l.x+l.w && l.y < m.y+m.h && m.y < l.y+l.h));
  if (bs.some((a, i) => bs.some((b, j) => j > i && hits(a, b)))) v.push("Text blocks overlap.");
  return v;
}
// True when one single colour sits behind every line, with breathing room
function clearAround(design, t, prep){
  const L = layoutText(t), p = t.size*0.5, at = (x, y) => { const h = topmostAt(prep, x, y); return h ? h.step : design.bg; };
  const first = at(t.x, L.lines[0].base);
  return L.lines.every(l => { for (let i = 0; i <= 10; i++) for (const y of [l.base-L.cap-p, l.base+p]) if (at(l.x-p + (l.w+2*p)*i/10, y) !== first) return false; return true; });
}
// Area the generator keeps clear when there is text
// Areas the generator keeps clear: one box per text block, plus the logo (canvas pixels)
function keepOut(texts, logo){
  const boxes = [];
  for (const t of texts || []){
    if (!t.text.trim()) continue;
    const b = textBox(t), pad = t.size*0.35, ls = b.lines.filter(l => l.s);
    if (!ls.length) continue;
    const x0 = Math.min(...ls.map(l => l.x)), x1 = Math.max(...ls.map(l => l.x + l.w));
    boxes.push({ x:x0-pad, y:b.y-pad, w:x1-x0+2*pad, h:b.h+t.size*0.2+2*pad });
  }
  if (logo){ const r = logoRect(logo), p = r.h*0.25; boxes.push({ x:r.x-p, y:r.y-p, w:r.w+2*p, h:r.h+2*p }); }
  return boxes.length ? boxes : null;
}
function keepArea(design){
  const k = keepOut(design.texts, design.logo); if (!k) return 0;
  return Math.min(1, k.reduce((s, b) => s + b.w*b.h, 0) / (design.W*design.H));
}

