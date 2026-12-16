/* ======================= app ======================= */
const $ = id => document.getElementById(id), STORE = "vaagdevi-studio";
const ui = { formatId:"ig-post", customW:1080, customH:1350, mode:"informative", palette:"purple", bgChoice:"auto", patternPref:"auto", seed:1 };
let design = null, sel = { type:"shape", i:0 }, editing = null, vars = [], guides = [], past = [], future = [];

const randSeed = () => 1 + Math.floor(Math.random()*999998);
const clone = o => JSON.parse(JSON.stringify(o));
function clampInt(v, a, b){ v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : a; }
function fmt(){
  const f = FORMATS.find(f => f.id === ui.formatId);
  return f.id === "custom" ? { ...f, w:clampInt(ui.customW,200,5000), h:clampInt(ui.customH,200,5000) } : f;
}
const unit = () => Math.min(design.W, design.H) / 1080;
const selText = () => sel.type === "text" ? design.texts.find(t => t.id === sel.id) : null;
const selLogo = () => sel.type === "logo" && design.logo ? design.logo : null;
const shapeIdx = () => sel.type === "shape" ? Math.min(sel.i, design.stacks.length-1) : 0;
function genOpts(seed){
  const f = fmt();
  return { W:f.w, H:f.h, formatId:f.id, mode:ui.mode, palette:ui.palette, bgChoice:ui.bgChoice, patternPref:ui.patternPref, seed, texts: design ? design.texts : [], logo: design ? design.logo : null, image: design ? design.image : null };
}
// Keep text in the same relative place when the canvas size changes
function refit(W, H){
  if (!design || (design.W === W && design.H === H)) return;
  const k = Math.min(W,H) / Math.min(design.W, design.H), T = [...design.texts].sort((a,b) => a.y - b.y);
  const at = v => Math.max(0, Math.min(1, v));
  // side to side all text moves as one group; up and down, blocks that sit close together stay together
  const x0 = Math.min(...T.map(t => t.x)), gw = Math.max(1, Math.max(...T.map(t => t.x+t.w)) - x0);
  const kx = Math.min(k, W*0.94/gw), left = at(x0/Math.max(1, design.W-gw)) * (W - gw*kx), groups = [];
  for (const t of T){
    const b = textBox(t), g = groups[groups.length-1];
    if (g && b.y - g.end < 100*unit()){ g.t.push(t); g.end = Math.max(g.end, b.y+b.h); } else groups.push({ t:[t], y:b.y, end:b.y+b.h });
  }
  for (const g of groups){
    const h = g.end - g.y, top = at(g.y/Math.max(1, design.H-h)) * Math.max(0, H - h*k);
    for (const t of g.t){ t.y = top + (t.y-g.y)*k; t.x = left + (t.x-x0)*kx; t.size *= k; t.w *= kx; }
  }
  // narrower text can wrap to more lines: push the next block down if it would overlap
  for (let i = 1; i < T.length; i++){
    const p = textBox(T[i-1]), q = T[i];
    if (q.y < p.y + p.h && q.x < p.x+p.w && q.x+q.w > p.x) q.y = p.y + p.h + T[i-1].size*0.48;
  }
  if (design.logo){
    const g = design.logo, r = logoRect(g), kk = Math.min(k, W*0.9/r.w);
    g.x = at(g.x/Math.max(1, design.W-r.w)) * (W - r.w*kk); g.y = at(g.y/Math.max(1, design.H-r.h)) * (H - r.h*kk); g.h *= kk;
  }
  design.W = W; design.H = H;
}
function regenerate(newVars = true){
  finishEdit(); if (design && design.art) artColoursToSteps(design);   // a new pattern replaces the Figma card's curves
  const f = fmt(); refit(f.w, f.h);
  design = generate(genOpts(ui.seed));
  if (sel.type === "shape") sel = { type:"shape", i:0 };
  renderAll(); commit(); if (newVars) makeVars();
}

/* ---------- history and autosave ---------- */
function commit(){
  const s = JSON.stringify({ ui, d: recipeOf(design) });
  if (past[past.length-1] !== s){ past.push(s); if (past.length > 80) past.shift(); future = []; }
  try { localStorage.setItem(STORE, s); } catch(e){}
  savePhoto(); histButtons();
}
function restore(s){
  const o = JSON.parse(s), d = sanitizeRecipe(o.d);
  for (const k in ui) if (k in o.ui) ui[k] = o.ui[k];
  if (!MODES[ui.mode]) ui.mode = d.mode;
  if (!BRAND.palettes[ui.palette]) ui.palette = d.palette;
  if (!PATTERNS[ui.patternPref]) ui.patternPref = "auto";
  if (!FORMATS.some(f => f.id === ui.formatId)) ui.formatId = d.formatId;
  if (ui.bgChoice !== "auto") ui.bgChoice = clampInt(ui.bgChoice, 0, 5);
  ui.seed = clampInt(ui.seed, 1, 999999);
  design = d; if ((sel.type === "text" && !selText()) || (sel.type === "logo" && !design.logo)) sel = { type:"shape", i:0 };
  renderAll();
}
let savedPhoto = null;
function savePhoto(){
  const id = design.image && design.image.id; if (id === savedPhoto) return;
  try {
    if (!id) localStorage.removeItem(STORE + "-photo");
    else { const P = IMGS[id]; localStorage.setItem(STORE + "-photo", JSON.stringify({ id, src:P.src, w:P.w, h:P.h })); }
    savedPhoto = id;
  } catch(e){ savedPhoto = id; toast("This image is too large to keep after a reload. Save the design to keep it."); }
}
function histButtons(){ $("bUndo").disabled = past.length < 2; $("bRedo").disabled = !future.length; }
function undo(){ finishEdit(); if (past.length < 2) return; future.push(past.pop()); restore(past[past.length-1]); histButtons(); makeVars(); }
function redo(){ finishEdit(); if (!future.length) return; const s = future.pop(); past.push(s); restore(s); histButtons(); makeVars(); }

/* ---------- rendering ---------- */
const svgIcon = d => `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICON = { auto: svgIcon("M12 4v4m0 8v4m8-8h-4M8 12H4m13.6-5.6-2.8 2.8m-5.6 5.6-2.8 2.8m11.2 0-2.8-2.8M9.2 9.2 6.4 6.4"),
               left: svgIcon("M5 7h14M5 12h8M5 17h11"), center: svgIcon("M5 7h14M8 12h8M6.5 17h11"), right: svgIcon("M5 7h14M11 12h8M8 17h11") };
function renderAll(){ renderLooks(); renderArt(); renderEdit(); renderStatus(); }
function renderLooks(){
  const tile = (attr, on, pic, name) => `<button class="tile ${on?"on":""}" ${attr} aria-pressed="${on}"><span class="pic">${pic}</span>${name}</button>`;
  $("modes").innerHTML = Object.entries(MODES).map(([k,m]) => tile(`data-m="${k}" title="${m.hint}"`, k === ui.mode, modePic(k), m.name)).join("");
  $("palettes").innerHTML = Object.entries(BRAND.palettes).map(([k,p]) =>
    `<button class="orb ${k===ui.palette?"on":""}" data-p="${k}" aria-pressed="${k===ui.palette}"><i style="background:linear-gradient(${p.steps.map((c,i)=>`${c} ${i*20}% ${i*20+20}%`).join(",")})"></i>${p.name}</button>`).join("");
  $("bgs").innerHTML = `<button class="s txt ${ui.bgChoice==="auto"?"on":""}" data-bg="auto">Auto</button>`
    + [BRAND.white, ...BRAND.palettes[ui.palette].steps].map((c,i) => `<button class="s ${ui.bgChoice===i?"on":""}" data-bg="${i}" style="background:${c}" aria-label="Background ${c}" title="${c}"></button>`).join("");
  const motif = p => shapeSvg({ palette:ui.palette }, { pattern:p, n:5, from:1, to:5 }, 60);
  $("patterns").innerHTML = Object.entries(PATTERNS).map(([k,n]) => tile(`data-pt="${k}"`, k === ui.patternPref, k === "auto" ? ICON.auto : motif(k), n)).join("");
  $("format").innerHTML = FORMATS.map(f => `<option value="${f.id}">${f.name}${f.id==="custom" ? " size" : ` · ${f.w}×${f.h}`}</option>`).join("");
  $("format").value = ui.formatId; $("customBox").hidden = ui.formatId !== "custom";
  $("customW").value = ui.customW; $("customH").value = ui.customH; $("seed").value = ui.seed;
}
const picCache = {};
function modePic(m){
  return picCache[m + ui.palette] ||= svgString(generate({ W:1200, H:1000, formatId:"custom", mode:m, palette:ui.palette, bgChoice:"auto", patternPref:"auto",
    seed:{ informative:11, reveal:5, immersive:8 }[m], texts:[] }), { meta:false, sized:false });
}
function fitArt(){
  const a = $("area"), s = Math.min(a.clientWidth/design.W, a.clientHeight/design.H);
  $("art").style.width = design.W*s + "px"; $("art").style.height = design.H*s + "px";
  if (editing) placeEditor();
}
function renderArt(){ $("artSvg").innerHTML = svgString(design, { meta:false, sized:false, hide:editing, preview:true }); fitArt(); renderOverlay(); }
function renderOverlay(){
  const { W, H } = design, sw = Math.max(W,H)/600; let s = "";
  $("overlay").setAttribute("viewBox", `0 0 ${W} ${H}`);
  if ($("guides").checked){
    const m = Math.round(Math.min(W,H)*0.046), f = FORMATS.find(f => f.id === design.formatId) || {};
    s += `<rect x="${m}" y="${m}" width="${W-2*m}" height="${H-2*m}" fill="none" stroke="#0d99ff" stroke-width="${sw}" stroke-dasharray="${sw*6} ${sw*4}"/>`;
    if (f.uiTop) s += `<path d="M0 0H${W}V${f.uiTop}H0ZM0 ${H-f.uiBottom}H${W}V${H}H0Z" fill="#0d99ff" opacity=".16"/>`;
  }
  for (const g of guides) s += `<path d="${g.x !== undefined ? `M${g.x} 0V${H}` : `M0 ${g.y}H${W}`}" stroke="#ff3d7f" stroke-width="${sw}"/>`;
  $("overlay").innerHTML = s;
  const t = selText(), g = selLogo(), layer = $("selLayer");
  if ((!t && !g) || editing){ layer.innerHTML = ""; return; }
  const kind = t ? "text" : "logo";
  if (!layer.firstChild || layer.firstChild.dataset.kind !== kind)
    layer.innerHTML = `<div class="selbox" data-kind="${kind}">${t ? `<i data-h="e" title="Drag to change width"></i>` : ""}<i data-h="se" title="Drag to resize"></i></div>`;
  const b = t ? textBox(t) : logoRect(g), p = t ? t.size*0.22 : g.h*0.08, ph = t ? p*2.4 : p*2;
  layer.firstChild.style.cssText = `left:${(b.x-p)/W*100}%;top:${(b.y-p)/H*100}%;width:${(b.w+2*p)/W*100}%;height:${(b.h+ph)/H*100}%`;
}
function renderStatus(){
  let v = [...textWarnings(design), ...logoWarnings(design), ...violations(design, analyze(design))], el = document.createElement("span");
  if (design.art) v = v.filter(m => / has no /.test(m));   // a Figma card is the brand's own layout: only flag letters the font can't draw
  v = [...teamWarnings(design), ...v];
  if (hasSlot(design) && !hasPhoto(design) && typeof design.slot !== "number") v.unshift("The gray area is for an image. Upload one, or pick a colour for it under Image.");
  el.textContent = v.length ? v[0] + (v.length > 1 ? ` (+${v.length-1} more)` : "") : "✓ On brand";
  el.className = v.length ? "warn" : ""; el.title = v.join("\n");
  $("chip").replaceChildren(el);
}

// The team's copy rules
function teamWarnings(design){
  const v = [], texts = (design.texts || []).filter(t => t.text.trim()), short = s => s.trim().split("\n")[0].slice(0, 24);
  const heads = texts.filter(t => t.kind === "heading");
  for (const t of heads) if (/[A-Z].*[A-Z]/.test(t.text) && t.text === t.text.toUpperCase()) v.push(`Write “${short(t.text)}” in sentence or title case. Headings are never all capitals.`);
  for (const t of texts) if (t.kind !== "body" && /\bvistar\b(?!\.| university)/i.test(t.text)) v.push("Outside body copy, VISTAR is shown as the logo, not typed.");
  for (const t of texts) if (/[^.]\.(\s|$)/.test(t.text)) v.push(`Remove the full stop in “${short(t.text)}”.`);
  const big = Math.max(0, ...heads.map(t => t.size));
  if (heads.length && texts.some(t => t.kind === "title" && t.size >= big*0.6)) v.push("Use one font for headers: the heading font only.");
  // one colour for copy: white, ink and highlighted words don't count
  const cols = [];   // colours a hair apart count as one
  for (const t of texts.filter(t => !t.hl)){
    const c = inkOf(design, t).hex.toLowerCase();
    if (["#ffffff", "#f6fcfd", INK.toLowerCase()].includes(c) || cols.some(k => contrast(k, c) < 1.15)) continue;
    cols.push(c);
  }
  if (cols.length > 1) v.push("Use one colour for copy. For hierarchy use an accent or lower the opacity.");
  // a highlight box has to stand out from what it sits on
  const prep = prepare(design), box = hlColour(design), at = (x, y) => design.art ? artSample(design, x, y) : colourAt(design, prep, x, y);
  if (texts.some(t => t.marks && markRects(t, hlPad(design)).some(r => contrast(at(r.x + r.w/2, r.y - 4), box) < 1.25 && contrast(at(r.x - 4, r.y + r.h/2), box) < 1.25)))
    v.push("The highlight box blends into the background. Pick another highlight colour.");
  return [...new Set(v)];
}
function logoWarnings(design){
  if (!design.logo) return [];
  const r = logoRect(design.logo), v = [];
  if (r.x < 0 || r.y < 0 || r.x + r.w > design.W || r.y + r.h > design.H) v.push("The logo runs off the canvas.");
  if (logoInk(design).worst < 3) v.push("The logo is hard to see here. Move it or change its colour.");
  return v;
}
const FMTV = { lgh:v=>Math.round(v)+" px", zoom:v=>Math.round(v)+"%", px:v=>Math.round(v), py:v=>Math.round(v), amt:v=>Math.round(v)+"%", tsize:v=>Math.round(v)+" px", tw:v=>Math.round(v)+" px", n:v=>v, size:v=>Math.round(v/Math.max(design.W,design.H)*100)+"%", rot:v=>Math.round(v)+"°", x:v=>Math.round(v), y:v=>Math.round(v) };
function slider(k, label, min, max, step, val){
  const p = Math.max(0, Math.min(1, (val-min)/(max-min)));
  return `<div class="row"><label for="r_${k}">${label}</label><div class="sl" style="--p:${p}"><b>${FMTV[k](val)}</b><input type="range" id="r_${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${val}"></div></div>`;
}
// Highlight: mark words of the text, the tool draws the box. One box colour for the whole design.
function hlControls(t, steps){
  const any = (design.texts || []).some(x => x.marks && x.marks.length), h = design.hl || {}, cur = h.color === undefined ? "auto" : h.color;
  const sw = [...(typeof cur === "string" && cur[0] === "#" ? [[cur, hex(design, cur)]] : []), ...steps.map((c, i) => [i+1, c])];
  return `<div class="lab">Highlight</div><div class="two"><button class="btn" data-act="markSel" title="Select words in the text box above, then press this">Highlight words</button>`
    + `<button class="btn" data-act="clearMarks" ${t.marks && t.marks.length ? "" : "disabled"}>Remove</button></div>`
    + (any ? `<div class="sws" style="margin-top:8px"><button class="s txt ${cur==="auto"?"on":""}" data-hc="auto" title="Picks a box colour for you">Auto</button>`
      + sw.map(([v, c]) => `<button class="s ${cur===v?"on":""}" data-hc="${v}" style="background:${c}" aria-label="Highlight colour ${c}" title="${c}"></button>`).join("") + `</div>`
      : `<p class="hint">Select words in the text box, then press Highlight words.</p>`);
}
function renderEdit(){
  const t = selText(), u = unit(), steps = BRAND.palettes[design.palette].steps;
  if (t){
    $("textCtl").innerHTML = `<textarea class="field" id="tText" aria-label="Text" rows="3"></textarea>`
      + slider("tsize", "Size", Math.round(16*u), Math.round(260*u), 1, Math.round(t.size))
      + slider("tw", "Width", Math.round(120*u), Math.round(design.W), 1, Math.round(t.w))
      + `<div class="row"><label>Align</label><div class="seg">${["left","center","right"].map(a => `<button data-al="${a}" class="${t.align===a?"on":""}" aria-label="Align ${a}">${ICON[a]}</button>`).join("")}</div></div>`
      + `<div class="lab">Colour</div><div class="sws"><button class="s txt ${t.color==="auto"?"on":""}" data-tc="auto" title="Picks the readable colour for you">Auto</button>`
      + [["ink",INK],[0,BRAND.white],...steps.map((c,i)=>[i+1,c])].map(([v,c]) => `<button class="s ${t.color===v?"on":""}" data-tc="${v}" style="background:${c}" aria-label="Text colour ${c}" title="${c}"></button>`).join("")
      + `</div>` + hlControls(t, steps)
      + `<button class="btn wide danger" data-act="delText">Delete text</button>`;
    $("tText").value = t.text;
  } else $("textCtl").innerHTML = `<p class="hint">${design.texts.length ? "Click text on the canvas to edit it." : "Add text, then drag it anywhere. Double-click it to type."}</p>`;

  const g = design.logo, sw = (attr, cur) => `<div class="sws"><button class="s txt ${cur==="auto"?"on":""}" data-${attr}="auto" title="Picks the readable colour for you">Auto</button>`
    + [["ink",INK],[0,BRAND.white],...steps.map((c,i)=>[i+1,c])].map(([v,c]) => `<button class="s ${cur===v?"on":""}" data-${attr}="${v}" style="background:${c}" aria-label="Colour ${c}" title="${c}"></button>`).join("") + `</div>`;
  $("logoCtl").innerHTML = !g ? `<div class="two"><button class="btn" data-act="addLockup">Full logo</button><button class="btn" data-act="addMark">Mark only</button></div>`
    : `<div class="row"><label>Version</label><div class="seg">${Object.entries(LOGO).map(([k,L]) => `<button data-lv="${k}" class="${g.variant===k?"on":""}">${L.name}</button>`).join("")}</div></div>`
      + slider("lgh", "Size", Math.round(24*u), Math.round(Math.min(design.H*0.6, design.W*0.9*LOGO[g.variant].h/LOGO[g.variant].w)), 1, Math.round(g.h))
      + `<div class="lab">Colour</div>` + sw("lc", g.color) + `<button class="btn wide danger" data-act="delLogo">Remove logo</button>`;

  const im = design.image;
  // a card with an image area and no image: keep the gray placeholder, or fill the area with a palette colour
  const slotSw = !im && hasSlot(design) ? `<div class="lab">Image area without an image</div><div class="sws"><button class="s txt ${typeof design.slot !== "number" ? "on" : ""}" data-slot="placeholder" title="Gray placeholder: shows where the image goes">Gray</button>`
    + steps.map((c, i) => `<button class="s ${design.slot === i+1 ? "on" : ""}" data-slot="${i+1}" style="background:${c}" aria-label="Fill the image area with ${c}" title="${c}"></button>`).join("") + `</div>` : "";
  $("photoCtl").innerHTML = !im ? `<button class="btn wide" data-act="pickPhoto"><svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="m4 16 4.5-4.5 4 4L15 13l5 5M15.5 9.5h.01"/></svg>Upload image</button><p class="hint">JPG, PNG or WebP. You can also drop an image on the canvas.</p>` + slotSw
    : (design.art ? "" : `<div class="row"><label>Show in</label><div class="seg"><button data-pp="background" class="${im.place!=="shape"?"on":""}">Background</button>${design.stacks.map((_,j) => `<button data-pp="${j}" class="${im.place==="shape"&&photoStack(design)===j?"on":""}" title="Show the image inside shape ${j+1}">Shape ${j+1}</button>`).join("")}</div></div>`)
      + `<div class="row"><label>Fit</label><div class="seg"><button data-pf="cover" class="${im.fit!=="contain"?"on":""}">Fill</button><button data-pf="contain" class="${im.fit==="contain"?"on":""}">Fit</button></div></div>`
      + slider("zoom", "Zoom", 100, 400, 1, Math.round(im.zoom*100)) + slider("px", "Left / right", -100, 100, 1, Math.round(im.x*100)) + slider("py", "Up / down", -100, 100, 1, Math.round(im.y*100))
      + `<div class="lab">Colour wash</div><div class="sws"><button class="s txt ${im.tint==="none"?"on":""}" data-pt2="none">None</button>`
      + [[0,BRAND.white],...steps.map((c,i)=>[i+1,c])].map(([v,c]) => `<button class="s ${im.tint===v?"on":""}" data-pt2="${v}" style="background:${c}" aria-label="Wash ${c}" title="${c}"></button>`).join("") + `</div>`
      + (im.tint !== "none" ? slider("amt", "Strength", 0, 90, 1, Math.round(im.amount*100)) : "")
      + `<div class="two" style="margin-top:8px"><button class="btn" data-act="pickPhoto">Replace</button><button class="btn danger" data-act="delPhoto">Remove</button></div>`;

  // a Figma card keeps its own curves: no shape or position controls
  $("shapeCtl").parentNode.hidden = $("posCtl").parentNode.hidden = !!design.art;
  if (design.art) return;
  const i = shapeIdx(), st = design.stacks[i], M = Math.max(design.W, design.H);
  const cols = k => `<div class="row"><label>${k==="from"?"First colour":"Last colour"}</label><div class="sws">${steps.map((c,j)=>`<button class="s ${st[k]===j+1?"on":""}" data-col="${k}" data-v="${j+1}" style="background:${c}" aria-label="${c}" title="${c}"></button>`).join("")}</div></div>`;
  $("shapeCtl").innerHTML = `<div class="seg" style="margin-bottom:8px">${design.stacks.map((_,j)=>`<button data-s="${j}" class="${j===i?"on":""}">Shape ${j+1}</button>`).join("")}${design.stacks.length<4?`<button data-act="addShape" title="Add a shape" aria-label="Add a shape">+</button>`:""}</div>`
    + `<div class="row"><label>Pattern</label><div class="seg">${["expanding","extended"].map(p=>`<button data-sp="${p}" class="${st.pattern===p?"on":""}">${PATTERNS[p]}</button>`).join("")}</div></div>`
    + slider("size", "Size", Math.round(.2*M), Math.round(5*M), 1, Math.round(st.size))
    + slider("rot", "Rotate", -180, 180, 1, Math.round(((st.rot+180)%360+360)%360-180))
    + (st.pattern === "expanding" ? slider("n", "Bands", 1, 14, 1, st.n) : "")
    + cols("from") + cols("to")
    + `<div class="two" style="margin-top:8px"><button class="btn" data-act="flip">Flip colours</button><button class="btn" data-act="mx">Mirror</button></div>`
    + (design.stacks.length > 1 ? `<button class="btn wide danger" data-act="delShape">Delete shape</button>` : "");
  $("posCtl").innerHTML = slider("x", "Left / right", Math.round(-design.W), Math.round(2*design.W), 1, Math.round(st.x))
    + slider("y", "Up / down", Math.round(-design.H), Math.round(2*design.H), 1, Math.round(st.y))
    + `<button class="btn wide" data-act="my">Mirror top to bottom</button>`;
}
function changed(panel = true){ renderArt(); if (panel) renderEdit(); renderStatus(); }
function shapeEdit(){ design.edited = true; changed(); commit(); }

/* ---------- variations ---------- */
let varRun = 0, varSeeds = [];
function makeVars(){
  const run = ++varRun, seeds = varSeeds = Array.from({ length:6 }, randSeed); vars = [];
  $("vars").innerHTML = seeds.map((_,i) => `<button class="vr" data-vr="${i}" aria-label="Variation ${i+1}"></button>`).join("");
  const step = i => { if (run !== varRun || i >= seeds.length) return; vars[i] = generate(genOpts(seeds[i])); drawVar(i); setTimeout(step, 0, i+1); };
  setTimeout(step, 30, 0);
}
function drawVar(i){
  const el = $("vars").children[i]; if (!el || !vars[i]) return;
  el.innerHTML = svgString({ ...vars[i], texts:design.texts, logo:design.logo, image:design.image }, { meta:false, sized:false, preview:true });
  const r = vars[i].W/vars[i].H, w = Math.min(94, 94*r); el.firstChild.style.cssText = `width:${w}px;height:${w/r}px`;
}
// Text moved or changed: refit the same six variations around it, one at a time
function redrawVars(){
  const run = ++varRun, seeds = varSeeds;
  const step = i => { if (run !== varRun || i >= seeds.length) return; vars[i] = generate(genOpts(seeds[i])); drawVar(i); setTimeout(step, 0, i+1); };
  setTimeout(step, 250, 0);
}

/* ---------- text ---------- */
function addText(kind){
  finishEdit();
  const T = TYPE[kind], u = unit(), { W, H } = design, size = T.size*u;
  const zone = design.mode === "informative" && design.textZone, above = design.texts.filter(t => t.kind !== kind).pop();
  const t = { id:"t"+Date.now().toString(36), kind, text: { heading:"Your heading here", title:"Your title here", body:"Add your body text here", label:"Label" }[kind],
              size, w:Math.min(T.width*u, W*0.84), x:98/1080*W, y:436/1350*H, align:"left", color:"auto" };
  if (zone && !design.texts.length){ t.x = Math.max(t.x, zone.x*W); t.y = (zone.y + 0.04)*H; t.w = Math.min(t.w, (zone.x+zone.w)*W - t.x); }
  if (above){
    const below = kind === "body" || kind === "label", b = textBox(above); t.x = above.x + (kind === "heading" ? -7*u : 7*u*(kind === "body")); t.w = above.w; t.align = above.align;
    t.y = below ? b.y + b.h + above.size*0.48 : Math.max(size*.4, b.y - size*1.2);
  }
  design.texts.push(t); startEdit(t, true);
}
function startEdit(t, all){
  finishEdit(); editing = t.id; sel = { type:"text", id:t.id };
  const ta = document.createElement("textarea");
  ta.id = "editor"; ta.value = t.text; ta.spellcheck = false; ta.setAttribute("aria-label", "Edit text"); $("art").append(ta);
  ta.oninput = () => { retext(t, ta.value); placeEditor(); const p = $("tText"); if (p) p.value = t.text; };
  ta.onblur = finishEdit;
  ta.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") finishEdit(); };
  changed(); ta.focus({ preventScroll:true }); if (all) ta.select();
}
function placeEditor(){
  const ta = $("editor"), t = design.texts.find(t => t.id === editing); if (!ta || !t) return;
  const s = $("art").clientWidth / design.W, T = TYPE[t.kind];
  hitCtx.font = `${T.weight} 100px ${T.family}`;
  const m = hitCtx.measureText("H"), as = m.fontBoundingBoxAscent/100, de = m.fontBoundingBoxDescent/100;
  const base = (lhOf(t) - as - de)/2 + as, cap = FONTS[t.kind].cap/FONTS[t.kind].upm;   // line up the typed baseline with the drawn one
  Object.assign(ta.style, { fontFamily:T.family, fontWeight:T.weight, textTransform:T.upper ? "uppercase" : "none", fontSize:t.size*s+"px", lineHeight:lhOf(t), letterSpacing:lsOf(t)+"em", textAlign:t.align, color:inkOf(design,t).hex,
    left:t.x*s+"px", top:(t.y + (cap-base)*t.size)*s+"px", width:t.w*s+1+"px", height:"0px" });
  ta.style.height = ta.scrollHeight + "px";
}
function finishEdit(){
  if (!editing) return;
  const t = design.texts.find(t => t.id === editing), ta = $("editor"); editing = null;
  if (ta){ ta.onblur = null; ta.remove(); }
  if (t && !t.text.trim()){ design.texts = design.texts.filter(x => x !== t); sel = { type:"shape", i:0 }; }
  changed(); commit(); redrawVars();
}
function logoAt(x, y){
  if (!design.logo) return false;
  const r = logoRect(design.logo), p = r.h*0.1; return x >= r.x-p && x <= r.x+r.w+p && y >= r.y-p && y <= r.y+r.h+p;
}
function textAt(x, y){
  return [...design.texts].reverse().find(t => { const b = textBox(t), p = t.size*.25; return x >= b.x-p && x <= b.x+b.w+p && y >= b.y-p && y <= b.y+b.h+p; });
}

/* ---------- canvas: select, move, resize ---------- */
(function(){
  const art = $("art"); let drag = null;
  const pt = e => { const r = art.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*design.W, (e.clientY-r.top)/r.height*design.H]; };
  art.addEventListener("pointerdown", e => {
    if (e.target.id === "editor" || e.button) return;
    const h = e.target.dataset && e.target.dataset.h, [x, y] = pt(e);
    finishEdit(); if (document.activeElement !== document.body) document.activeElement.blur();
    if (h){ const t = selText(), g = selLogo(); if (t) drag = { h, x, y, t, w:t.w, size:t.size }; else if (g) drag = { h, x, y, g, gh:g.h, w:logoRect(g).w }; }
    else {
      const t = textAt(x, y), lg = !t && logoAt(x, y), hit = !t && !lg && topmostAt(prepare(design), x, y);
      if (t){ sel = { type:"text", id:t.id }; drag = { x, y, o:t, ox:t.x, oy:t.y, text:true }; }
      else if (lg){ sel = { type:"logo" }; drag = { x, y, o:design.logo, ox:design.logo.x, oy:design.logo.y, text:true, logo:true }; }
      else { sel = { type:"shape", i: hit ? hit.si : shapeIdx() }; if (hit){ const s = design.stacks[hit.si]; drag = { x, y, o:s, ox:s.x, oy:s.y }; } }
      renderOverlay(); renderEdit();
    }
    if (drag) art.setPointerCapture(e.pointerId);
  });
  art.addEventListener("pointermove", e => {
    const [x, y] = pt(e);
    if (!drag){ art.style.cursor = textAt(x, y) || logoAt(x, y) ? "move" : topmostAt(prepare(design), x, y) ? "grab" : "default"; return; }
    const px = design.W / art.clientWidth;
    if (!drag.moved && Math.hypot(x-drag.x, y-drag.y) < 3*px) return;
    drag.moved = true;
    if (drag.h && drag.g){ drag.g.h = Math.max(16*unit(), drag.gh * Math.max(0.05, (drag.w + x - drag.x)/drag.w)); }
    else if (drag.h){
      const t = drag.t, w = Math.max(60*unit(), drag.w + x - drag.x);
      if (drag.h === "e") t.w = w;
      else { const k = Math.max(12*unit()/drag.size, w/drag.w); t.w = drag.w*k; t.size = drag.size*k; }
    } else {
      let nx = drag.ox + x - drag.x, ny = drag.oy + y - drag.y; guides = [];
      if (drag.text && !e.altKey){   // snap to margins, centre and other text (hold Alt to switch off)
        const b = drag.logo ? logoRect(drag.o) : textBox(drag.o), W = design.W, H = design.H, m = Math.round(Math.min(W,H)*.046);
        const snap = (v, c) => c.map(([at, off]) => ({ at, v:at-off, d:Math.abs(at-off-v) })).filter(a => a.d < 6*px).sort((a,b) => a.d-b.d)[0];
        const sx = snap(nx, [[m,0],[W/2,b.w/2],[W-m,b.w],...design.texts.filter(t => t !== drag.o).map(t => [t.x,0]), ...(design.logo && !drag.logo ? [[design.logo.x,0]] : [])]), sy = snap(ny, [[m,0],[H/2,b.h/2],[H-m,b.h]]);
        if (sx){ nx = sx.v; guides.push({ x:sx.at }); }
        if (sy){ ny = sy.v; guides.push({ y:sy.at }); }
      }
      drag.o.x = nx; drag.o.y = ny; if (!drag.text) design.edited = true;
    }
    renderArt();
  });
  const end = () => { if (!drag) return; const d = drag; drag = null; guides = []; if (d.moved){ changed(); commit(); redrawVars(); } };
  art.addEventListener("pointerup", end); art.addEventListener("pointercancel", end);
  art.addEventListener("dblclick", e => { if (e.target.id === "editor") return; const t = textAt(...pt(e)); if (t) startEdit(t, true); });
})();

/* ---------- export, open, save ---------- */
const fileBase = () => `vaagdevi_${design.formatId}_${design.mode}_${design.palette}_s${design.seed}${design.edited ? "-edited" : ""}`;
function download(blob, name){
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000); toast("Saved " + name);
}
async function doExport(kind){
  finishEdit();
  const P = design.image && IMGS[design.image.id];
  if (P && !P.ready) await P.el.decode().catch(() => {});
  const k = $("x2").checked ? 2 : 1, transparent = $("transparent").checked, sfx = k > 1 ? "@2x" : "", base = fileBase();
  if (kind === "svg") return download(new Blob([svgString(design, { transparent, scale:k })], { type:"image/svg+xml" }), base+sfx+".svg");
  if (kind === "png" || kind === "jpg"){
    const jpg = kind === "jpg", c = rasterize(design.W*k, design.H*k, (ctx, ss) => drawDesign(ctx, design, k*ss, transparent), jpg && transparent);
    return c.toBlob(b => download(b, base+sfx+"."+kind), jpg ? "image/jpeg" : "image/png", .95);
  }
  const i = shapeIdx(), st = design.stacks[i], w = 1080*k, name = `${base}_shape${i+1}${sfx}`;
  if (kind === "shape-svg") return download(new Blob([shapeSvg(design, st, w)], { type:"image/svg+xml" }), name+".svg");
  rasterize(w, w*stackHeight(st)/BRAND.W0, (ctx, ss) => drawShape(ctx, design, st, w/BRAND.W0*ss), false).toBlob(b => download(b, name+".png"), "image/png");
}
function loadRecipeText(text, name){
  let o;
  if (/\.svg$/i.test(name) || text.trim().startsWith("<")){
    const m = text.match(/<metadata[^>]*id="vaagdevi-recipe"[^>]*>([\s\S]*?)<\/metadata>/);
    if (!m) throw new Error("this SVG wasn't made with this tool");
    o = JSON.parse(m[1]);
    const p = text.match(/<image id="vaagdevi-photo"[^>]*href="(data:image\/[^"]+)"/);
    if (p && o.image) o.image.src = p[1];
  } else o = JSON.parse(text);
  finishEdit(); design = sanitizeRecipe(o);
  Object.assign(ui, { formatId:design.formatId, mode:design.mode, palette:design.palette, seed:design.seed });
  if (design.formatId === "custom"){ ui.customW = design.W; ui.customH = design.H; }
  sel = { type:"shape", i:0 }; renderAll(); commit(); makeVars(); toast("Opened " + name);
}
function sanitizeRecipe(o){
  if (!o || o.tool !== "vaagdevi-pattern-generator") throw new Error("Not a Vaagdevi recipe");
  const pal = BRAND.palettes[o.palette] ? o.palette : "purple";
  const fin = (v, d) => isFinite(+v) ? +v : d, st5 = v => Math.max(1, Math.min(5, Math.round(fin(v,1))));
  const W = clampInt(o.format && o.format.w, 200, 5000), H = clampInt(o.format && o.format.h, 200, 5000);
  const fid = FORMATS.some(f => f.id === (o.format && o.format.id)) ? o.format.id : "custom";
  const stacks = (Array.isArray(o.stacks) ? o.stacks : []).slice(0, 4).map(s => ({
    pattern: s.pattern === "extended" ? "extended" : "expanding", n: Math.max(1, Math.min(14, Math.round(fin(s.n,5)))),
    from: st5(s.from), to: st5(s.to), size: Math.max(10, fin(s.size, W)), rot: fin(s.rot, 0),
    x: fin(s.x, W/2), y: fin(s.y, H/2), mx: !!s.mx, my: !!s.my }));
  const art = typeof o.art === "string" && Object.hasOwn(ART.byId, o.art) ? o.art : null;
  if (!stacks.length && !art) throw new Error("Recipe has no shapes");
  const HEX = /^#[0-9a-f]{6}$/i, col = (v, list) => list.includes(v) || (typeof v === "string" && HEX.test(v)) ? v : "auto";
  const tz = o.textZone && ["x","y","w","h"].every(k => isFinite(+o.textZone[k])) ? { x:+o.textZone.x, y:+o.textZone.y, w:+o.textZone.w, h:+o.textZone.h } : null;
  return { W, H, formatId: fid, mode: MODES[o.mode] ? o.mode : "informative", palette: pal,
           bg: art && typeof o.bg === "string" && HEX.test(o.bg) ? o.bg : Math.max(0, Math.min(5, Math.round(fin(o.bg, 0)))), seed: clampInt(o.seed, 1, 999999), ...(art ? { art } : {}),
           edited: !!o.edited, textZone: tz, split: !!o.split, stacks,
           ...(o.hl && typeof o.hl === "object" ? { hl: { color: col(o.hl.color, ["auto",1,2,3,4,5]), ink: col(o.hl.ink, ["auto","ink",0,1,2,3,4,5]),
             ...(Array.isArray(o.hl.pad) && o.hl.pad.length === 3 && o.hl.pad.every(v => isFinite(v) && Math.abs(v) < 1) ? { pad: o.hl.pad.map(Number) } : {}) } } : {}),
           texts: (Array.isArray(o.texts) ? o.texts : []).slice(0, 12).filter(t => t && Object.hasOwn(TYPE, t.kind) && typeof t.text === "string").map((t, i) => ({
             id: /^t\w{1,20}$/.test(t.id) ? t.id : "t" + i, kind: t.kind, text: t.text.slice(0, 2000), x: fin(t.x, 0), y: fin(t.y, 0),
             w: Math.max(40, fin(t.w, W*0.7)), size: Math.max(8, Math.min(1500, fin(t.size, 60))),
             align: ["left","center","right"].includes(t.align) ? t.align : "left",
             color: col(t.color, ["ink",0,1,2,3,4,5]),
             ...(Array.isArray(t.marks) ? (m => m.length ? { marks: m } : {})(t.marks.filter(m => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger) && m[0] >= 0 && m[1] > m[0] && m[1] <= t.text.length).slice(0, 40).map(m => [m[0], m[1]])) : {}),
             ...(isFinite(t.lh) && t.lh !== null ? { lh: Math.max(0.6, Math.min(3, +t.lh)) } : {}), ...(isFinite(t.ls) && t.ls !== null ? { ls: Math.max(-0.2, Math.min(0.5, +t.ls)) } : {}) })),
           logo: o.logo && Object.hasOwn(LOGO, o.logo.variant) ? { variant: o.logo.variant, x: fin(o.logo.x, 80), y: fin(o.logo.y, 80), h: Math.max(10, Math.min(3000, fin(o.logo.h, 100))),
             color: col(o.logo.color, ["auto","ink",0,1,2,3,4,5]), ...(o.logo.shield !== undefined && col(o.logo.shield, [0,1,2,3,4,5]) !== "auto" ? { shield: o.logo.shield } : {}) } : null,
           ...(o.slot === "placeholder" || [1,2,3,4,5].includes(o.slot) ? { slot: o.slot } : {}),
           image: sanitizePhoto(o.image, fin) };
}
function sanitizePhoto(im, fin){
  if (!im || typeof im !== "object" || !/^p\w{1,20}$/.test(im.id)) return null;
  if (typeof im.src === "string" && PHOTO_SRC.test(im.src)) registerPhoto(im.id, im.src, Math.max(1, fin(im.iw, 1)), Math.max(1, fin(im.ih, 1)));
  if (!IMGS[im.id]) return null;
  const c = (v, a, b, d) => Math.max(a, Math.min(b, fin(v, d)));
  return { id: im.id, place: im.place === "shape" ? "shape" : "background", shape: Math.round(c(im.shape, 0, 3, 0)), fit: im.fit === "contain" ? "contain" : "cover",
           zoom: c(im.zoom, 1, 4, 1), x: c(im.x, -1, 1, 0), y: c(im.y, -1, 1, 0), tint: ["none",0,1,2,3,4,5].includes(im.tint) ? im.tint : "none", amount: c(im.amount, 0, 0.9, 0) };
}
function toast(m){ const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800); }

/* ---------- All cards: every template with the current pattern ---------- */
let galleryPanels = [], galleryCat = "all", galleryKey = "", galleryRun = 0, gallery = {};
function openGallery(){
  finishEdit(); const B = document.body.classList;
  if (!B.contains("gal")) galleryPanels = ["hideL","hideR"].filter(c => B.contains(c));
  B.add("gal", "hideL", "hideR"); $("gallery").hidden = false;
  const photo = design.image ? design.image.id : Object.keys(IMGS).pop() || null;
  const key = JSON.stringify([ui.mode, ui.palette, ui.bgChoice, ui.patternPref, ui.seed, photo]);
  if (key !== galleryKey){ galleryKey = key; gallery = {}; }
  renderGallery(photo);
}
function closeGallery(){ const B = document.body.classList; B.remove("gal", "hideL", "hideR"); galleryPanels.forEach(c => B.add(c)); $("gallery").hidden = true; ++galleryRun; fitArt(); }
// Only the Figma cards for now: the generated templates (src/templates.js) are kept but not listed
const ALL_CARDS = ART.cards.map(c => ({ id:"art-"+c.id, art:c, name:c.name, cat:"fig-"+c.cat, w:c.w, h:c.h, photo:c.items.some(it => it[0] === "I") }));
const CARD_CATS = Object.fromEntries(Object.entries(ART_CATS).map(([k,n]) => ["fig-"+k, n]));
function renderGallery(){
  const photo = design.image ? design.image.id : Object.keys(IMGS).pop() || null;
  const list = ALL_CARDS.filter(T => galleryCat === "all" || T.cat === galleryCat);
  $("gtabs").innerHTML = [["all","All"], ...Object.entries(CARD_CATS)].map(([k,n]) =>
    `<button role="tab" aria-selected="${galleryCat===k}" data-gcat="${k}" class="gtab${galleryCat===k?" on":""}">${n}<span>${k==="all" ? ALL_CARDS.length : ALL_CARDS.filter(T => T.cat === k).length}</span></button>`).join("");
  $("ggrid").innerHTML = list.map(T => `<button class="card${T.round?" round":""}" data-tpl="${T.id}" title="Use this template"><span class="cv"></span><b>${T.name}</b><small>${T.w} × ${T.h}${T.photo ? (photo ? " · your image" : " · image slot") : ""}</small></button>`).join("");
  const run = ++galleryRun, step = i => {
    if (run !== galleryRun || i >= list.length) return;
    const T = list[i]; gallery[T.id] ||= T.art ? artDesign(T.art, ui.palette, photo) : templateDesign(T, ui.seed, photo);
    const el = $("ggrid").children[i].firstChild, d = gallery[T.id], r = d.W/d.H, bw = 300, bh = 210;
    const w = r > bw/bh ? bw : bh*r;
    el.innerHTML = svgString(d, { meta:false, sized:false, preview:true });
    el.firstChild.style.cssText = `width:${w}px;height:${w/r}px`;
    setTimeout(step, 0, i+1);
  };
  setTimeout(step, 20, 0);
}
function useTemplate(id){
  const T = ALL_CARDS.find(T => T.id === id), d = gallery[id]; if (!T || !d) return;
  design = clone(d); design.texts = clone(d.texts); design.logo = d.logo && { ...d.logo }; design.image = d.image && { ...d.image };
  ui.formatId = design.formatId; ui.seed = design.seed; if (design.formatId === "custom"){ ui.customW = design.W; ui.customH = design.H; }
  sel = { type:"shape", i:0 }; closeGallery(); renderAll(); commit(); makeVars(); toast(T.name + " loaded. Edit anything.");
}

/* ---------- events ---------- */
const small = () => innerWidth <= 1000;
const ACT = {
  shuffle(){ ui.seed = randSeed(); regenerate(false); }, more:makeVars, undo, redo,
  toggleL(){ document.body.classList.toggle("hideL"); if (small()) document.body.classList.add("hideR"); },
  toggleR(){ document.body.classList.toggle("hideR"); if (small()) document.body.classList.add("hideL"); },
  save(){ finishEdit(); download(new Blob([JSON.stringify(recipeOf(design, true), null, 2)], { type:"application/json" }), fileBase()+".json"); },
  open(){ $("fileOpen").click(); },
  markSel(){
    const t = selText(), ta = $("tText"); if (!t || !ta) return;
    if (!toggleMark(t, ta.selectionStart, ta.selectionEnd)) return toast("Select one or more words in the text box first.");
    changed(); commit(); redrawVars();
  },
  clearMarks(){ const t = selText(); if (!t) return; delete t.marks; changed(); commit(); redrawVars(); },
  delText(){ finishEdit(); const t = selText(); if (!t) return; design.texts = design.texts.filter(x => x !== t); sel = { type:"shape", i:0 }; changed(); commit(); redrawVars(); },
  addShape(){ const s = design.stacks[shapeIdx()]; design.stacks.push({ ...s, x:s.x+design.W*.15, y:s.y+design.H*.1, rot:s.rot+90, mx:!s.mx }); sel = { type:"shape", i:design.stacks.length-1 }; shapeEdit(); },
  delShape(){ design.stacks.splice(shapeIdx(), 1); sel = { type:"shape", i:0 }; shapeEdit(); },
  flip(){ const s = design.stacks[shapeIdx()]; [s.from, s.to] = [s.to, s.from]; shapeEdit(); },
  mx(){ const s = design.stacks[shapeIdx()]; s.mx = !s.mx; shapeEdit(); },
  my(){ const s = design.stacks[shapeIdx()]; s.my = !s.my; shapeEdit(); },
  addLockup(){ addLogo("lockup"); }, addMark(){ addLogo("mark"); },
  delLogo(){ design.logo = null; sel = { type:"shape", i:0 }; changed(); commit(); redrawVars(); },
  pickPhoto(){ $("photoOpen").click(); },
  delPhoto(){ design.image = null; changed(); commit(); redrawVars(); },
  gallery: openGallery, closeGallery
};
function addLogo(variant){
  const u = unit(), h = variant === "lockup" ? 110*u : 120*u, m = Math.round(Math.min(design.W, design.H)*.08);
  design.logo = { variant, x:m, y:m, h, color:"auto" }; sel = { type:"logo" }; changed(); commit(); redrawVars();
}
async function usePhoto(file){
  if (!file) return;
  try {
    const p = await readPhoto(file); registerPhoto(p.id, p.src, p.w, p.h);
    const old = design.image;
    design.image = { id:p.id, place: old ? old.place : "background", shape: old ? old.shape : 0, fit:"cover", zoom:1, x:0, y:0, tint: old ? old.tint : "none", amount: old ? old.amount : 0.3 };
    changed(); commit(); redrawVars(); galleryKey = "";
  } catch(err){ toast("Couldn't use this image: " + err.message); }
}
onPhotoReady = () => { if (design){ changed(); } };
document.querySelectorAll(".sh").forEach(b => {
  const sec = b.parentNode, aria = () => b.setAttribute("aria-expanded", !sec.classList.contains("closed"));
  b.insertAdjacentHTML("afterbegin", svgIcon("m6 9 6 6 6-6")); aria();
  b.onclick = () => { sec.classList.toggle("closed"); aria(); };
});
document.addEventListener("click", e => {
  const b = e.target.closest("button"), d = b ? b.dataset : {};
  if (!e.target.closest(".menu") || d.export || d.act) document.querySelectorAll(".menu").forEach(m => { if (m.id !== d.menu) m.hidden = true; });
  if (!b) return;
  if (d.menu){ $(d.menu).hidden = !$(d.menu).hidden; return; }
  if (d.act) return ACT[d.act]();
  if (d.add) return addText(d.add);
  if (d.export) return doExport(d.export);
  if (d.m){ ui.mode = d.m; return regenerate(); }
  if (d.p){ ui.palette = d.p; if (design.art){ finishEdit(); design.palette = d.p; renderLooks(); changed(); commit(); return; } return regenerate(); }
  if (d.pt){ ui.patternPref = d.pt; return regenerate(); }
  if (d.bg !== undefined){ ui.bgChoice = d.bg === "auto" ? "auto" : +d.bg; return regenerate(); }
  if (d.vr !== undefined){
    if (!vars[d.vr]) return;
    finishEdit(); if (design.art) artColoursToSteps(design); design = { ...clone(vars[d.vr]), texts:design.texts, logo:design.logo, image:design.image }; ui.seed = design.seed; sel = { type:"shape", i:0 };
    renderAll(); commit(); return;
  }
  if (d.s !== undefined){ sel = { type:"shape", i:+d.s }; renderOverlay(); return renderEdit(); }
  if (d.tpl !== undefined) return useTemplate(d.tpl);
  if (d.gcat !== undefined){ galleryCat = d.gcat; return renderGallery(); }
  const t = selText(), s = design.stacks[shapeIdx()], im = design.image;
  if (d.lv && design.logo){ const g = design.logo, w = logoRect(g).w; g.variant = d.lv; g.h = Math.min(g.h, w * LOGO[d.lv].h / LOGO[d.lv].w * 1.6, design.H*0.6); }
  else if (d.lc !== undefined && design.logo) design.logo.color = d.lc === "auto" || d.lc === "ink" ? d.lc : +d.lc;
  else if (d.pp !== undefined && im){ if (d.pp === "background") im.place = "background"; else { im.place = "shape"; im.shape = +d.pp; } }
  else if (d.pf && im) im.fit = d.pf;
  else if (d.pt2 !== undefined && im){ im.tint = d.pt2 === "none" ? "none" : +d.pt2; if (im.tint !== "none" && !im.amount) im.amount = 0.3; }
  else if (d.al && t) t.align = d.al;
  else if (d.tc && t) t.color = d.tc === "auto" || d.tc === "ink" ? d.tc : +d.tc;
  else if (d.slot !== undefined) design.slot = d.slot === "placeholder" ? "placeholder" : +d.slot;
  else if (d.hc !== undefined){ const v = d.hc === "auto" || d.hc[0] === "#" ? d.hc : +d.hc; design.hl = { ...(design.hl || {}), color: v };
    if (v === "auto" || typeof v === "number") design.hl.ink = "auto"; }
  else if (d.sp){ s.pattern = d.sp; if (d.sp === "expanding") s.n = Math.min(s.n, 14); design.edited = true; }
  else if (d.col){ s[d.col] = +d.v; design.edited = true; }
  else return;
  changed(); commit(); redrawVars();
});
$("panelR").addEventListener("input", e => {
  const r = e.target, k = r.dataset.k, t = selText(), s = design.stacks[shapeIdx()];
  if (r.id === "tText" && t) retext(t, r.value);
  else if (k){
    const v = +r.value;
    const im = design.image;
    if (k === "tsize"){ t.w *= v/t.size; t.size = v; } else if (k === "tw") t.w = v;
    else if (k === "lgh") design.logo.h = v;
    else if (k === "zoom") im.zoom = v/100; else if (k === "px") im.x = v/100; else if (k === "py") im.y = v/100; else if (k === "amt") im.amount = v/100;
    else { s[k] = v; design.edited = true; }
    r.parentNode.style.setProperty("--p", (v-r.min)/(r.max-r.min)); r.previousSibling.textContent = FMTV[k](v);
  } else return;
  changed(false);
});
$("panelR").addEventListener("change", () => { const t = selText(); if (t && !t.text.trim()) return ACT.delText(); commit(); redrawVars(); });
$("format").onchange = e => { ui.formatId = e.target.value; regenerate(); };
$("customW").onchange = $("customH").onchange = () => { ui.customW = clampInt($("customW").value,200,4000); ui.customH = clampInt($("customH").value,200,4000); regenerate(); };
$("seed").onchange = () => { ui.seed = clampInt($("seed").value, 1, 999999); regenerate(false); };
$("guides").onchange = renderOverlay;
$("photoOpen").onchange = e => { const f = e.target.files[0]; e.target.value = ""; usePhoto(f); };
$("stage").addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("Files")){ e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
$("stage").addEventListener("drop", e => { const f = [...e.dataTransfer.files].find(f => f.type.startsWith("image/")); if (f){ e.preventDefault(); usePhoto(f); } });
$("fileOpen").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { loadRecipeText(await f.text(), f.name); } catch(err){ toast("Couldn't open: " + err.message); }
};
document.addEventListener("keydown", e => {
  const key = e.key.toLowerCase(), typing = e.target.matches("textarea, input[type=number], select");
  if (key === "escape") document.querySelectorAll(".menu").forEach(m => m.hidden = true);
  if ((e.ctrlKey || e.metaKey) && !typing && (key === "z" || key === "y")){ e.preventDefault(); return key === "y" || e.shiftKey ? redo() : undo(); }
  if (key === "escape" && document.body.classList.contains("gal")) return closeGallery();
  const t = selText() || selLogo(); if (!t || typing || e.target.matches("input, button")) return;
  const mv = { arrowleft:[-1,0], arrowright:[1,0], arrowup:[0,-1], arrowdown:[0,1] }[key], n = e.shiftKey ? 10 : 1;
  if (mv){ e.preventDefault(); t.x += mv[0]*n; t.y += mv[1]*n; changed(); commit(); }
  else if (key === "delete" || key === "backspace") selLogo() ? ACT.delLogo() : ACT.delText();
  else if (key === "enter" && selText()){ e.preventDefault(); startEdit(t); }
  else if (key === "escape"){ sel = { type:"shape", i:0 }; renderOverlay(); renderEdit(); }
});
new ResizeObserver(() => design && fitArt()).observe($("area"));
matchMedia("(max-width:1000px)").onchange = e => ["hideL","hideR"].forEach(c => document.body.classList.toggle(c, e.matches));

let saved = null; try { saved = localStorage.getItem(STORE); } catch(e){}
try { const p = JSON.parse(localStorage.getItem(STORE + "-photo")); if (p && /^p\w{1,20}$/.test(p.id) && PHOTO_SRC.test(p.src)){ registerPhoto(p.id, p.src, p.w, p.h); savedPhoto = p.id; } } catch(e){}
try { if (saved){ restore(saved); commit(); makeVars(); } } catch(e){ design = null; }
if (!design){ ui.seed = randSeed(); regenerate(); }
