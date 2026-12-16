/* =====================================================================
   BRAND DATA: the source of truth. Path data is copied verbatim from the
   Figma export (brand-source/purple_expanding.svg, "Vector" and "Vector_3").
   NEVER edit these strings. All variation is done with affine transforms.
   ===================================================================== */
const BRAND = {
  version: "1.0",
  W0: 212.785,                 // native band width
  STEP: 48.39275,              // native vertical step between stacked bands (Expanding Form)
  bands: {
    // Band A: sharp cusp. Native top edge at y=0.
    A: { top: 0, h: 137.054, cx: 106.983, cuspUp: 69.7461, cuspDown: 137.054,
         d: "M212.785 0C189.955 0.664952 168.085 5.09797 148.137 16.7716C128.705 28.0758 115.554 44.4779 108.387 65.7564C107.944 67.0124 107.501 68.2684 106.983 69.7461C104.545 63.9832 102.55 58.368 99.8906 53.0484C86.8871 27.3369 64.9437 12.8557 37.9023 5.24573C25.4898 1.77321 12.8557 0.221651 0 0C0 16.476 0 33.026 0 49.502C12.5602 49.7237 25.0465 51.2013 37.1634 54.7477C71.076 64.7959 94.0538 86.0005 103.733 120.504C105.21 125.75 105.875 131.143 106.983 137.054C107.131 135.576 107.279 134.616 107.427 133.655C112.081 99.8167 129.666 75.3613 160.549 60.6584C176.951 52.8268 194.683 50.0192 212.785 49.502C212.785 33.026 212.785 16.476 212.785 0Z" },
    // Band B: soft notch. Native top edge at y=48.3918 (it is translated up by this amount when placed).
    B: { top: 48.3918, h: 117.4752, cx: 106.91, cuspUp: 135.944 - 48.3918, cuspDown: 165.867 - 48.3918,
         d: "M212.785 48.3918C194.683 48.909 176.951 51.7166 160.475 59.5482C129.666 74.2511 112.008 98.7065 107.353 132.545C107.205 133.506 107.131 134.466 106.91 135.944C105.801 130.033 105.063 124.64 103.659 119.394C93.98 84.8903 71.0022 63.6857 37.0896 53.6375C25.0466 50.0911 12.5603 48.6135 4.25786e-05 48.3918C4.25786e-05 64.6462 4.25786e-05 80.9006 4.25786e-05 97.155C15.1462 96.5639 29.9229 99.2237 44.1824 103.952C66.7908 111.415 85.4095 124.27 97.3786 145.327C101.221 151.977 103.88 159.291 106.91 165.867C109.052 160.769 111.121 154.858 114.002 149.317C125.676 126.487 144.812 112.449 168.602 104.248C181.458 99.8148 194.757 97.5244 208.352 97.0072C209.829 96.9333 211.307 97.0811 212.785 97.155C212.785 80.9006 212.785 64.6462 212.785 48.3918Z" }
  },
  // Extended Pattern: exact layout from Figma (brand-source/purple_extended.svg), in its own
  // units (width 189.707). Converted to native units by a uniform factor. c = ramp step (1..5), in paint order.
  extended: { srcW: 189.707, layers: [
    {t:"A", y:208.811, c:5}, {t:"B", y:189.704, c:4}, {t:"A", y:72.4536, c:1}, {t:"A", y:0, c:1},
    {t:"A", y:30.2984, c:1}, {t:"B", y:115.602, c:2}, {t:"B", y:104.077, c:2}, {t:"A", y:158.745, c:3} ] },
  palettes: {
    purple: { name: "Purple", steps: ["#E0C4FF","#BC83FB","#8247E4","#551BB5","#1C1351"], tooLightOnWhite: [] },
    blue:   { name: "Blue",   steps: ["#F6FCFD","#C7ECFB","#8ACFEB","#50B7E1","#1B80A9"], tooLightOnWhite: [1] }
  },
  white: "#FFFFFF"
};

const FORMATS = [
  { id:"ig-post",   name:"Instagram post",   w:1080, h:1350 },
  { id:"ig-square", name:"Instagram square", w:1080, h:1080 },
  { id:"story",     name:"Story / Reel",     w:1080, h:1920, uiTop:250, uiBottom:340 },
  { id:"linkedin",  name:"LinkedIn post",    w:1200, h:1200 },
  { id:"banner",    name:"Web banner",       w:1920, h:1080 },
  { id:"custom",    name:"Custom",           w:1080, h:1350 }
];
const MODES = {
  informative: { name:"Informative", hint:"Large curves enter from one edge and leave a clear area for text." },
  reveal:      { name:"Reveal",      hint:"Two shapes cross or split, creating curved windows." },
  immersive:   { name:"Immersive",   hint:"Full-bleed pattern with the cusp points as the hero." }
};
const PATTERNS = { auto:"Auto", expanding:"Expanding", extended:"Extended" };

/* ======================= geometry helpers ======================= */
const EXT_K = BRAND.W0 / BRAND.extended.srcW;   // uniform factor (same in x and y)

function stepFor(from, to, i, count){
  if (count <= 1) return from;
  return Math.round(from + i * (to - from) / (count - 1));
}
// Bands of a stack in paint order: {t, y (native offset of the band top), step}
function bandsOf(st){
  if (st.pattern === "extended"){
    return BRAND.extended.layers.map(L => ({ t:L.t, y:L.y*EXT_K, step: stepFor(st.from, st.to, L.c-1, 5) }));
  }
  const out = [];
  for (let i = 0; i < st.n; i++) out.push({ t: i%2 ? "B" : "A", y: i*BRAND.STEP, step: stepFor(st.from, st.to, i, st.n) });
  return out;
}
// Seam fill. The original Figma bands leave hairline gaps (up to 0.85 native units) where a soft band
// meets the band below it. These gaps show as background lines once a pattern is scaled up.
// To hide them, copies of each band, nudged down by SEAM, are painted UNDER the whole stack.
// Real bands cover these copies everywhere except inside the gaps, so every visible edge is still
// an original curve. The lowest band gets no copy, so the stack's outer edge is unchanged.
const SEAM = 1.2;
function seamFills(st){
  const bands = bandsOf(st), lowest = Math.max(...bands.map(b => b.y));
  return bands.filter(b => b.y !== lowest);
}
function stackHeight(st){
  return Math.max(...bandsOf(st).map(b => b.y + BRAND.bands[b.t].h));
}
// One affine matrix per stack: translate(x,y) · rotate · uniform scale (± for mirror) · centre the motif
function stackMatrix(st){
  const k = st.size / BRAND.W0, H = stackHeight(st);
  const r = st.rot * Math.PI/180, cos = Math.cos(r), sin = Math.sin(r);
  const sx = (st.mx ? -1 : 1) * k, sy = (st.my ? -1 : 1) * k;   // same magnitude: no stretching possible
  const a = cos*sx, b = sin*sx, c = -sin*sy, d = cos*sy;
  const tx = -BRAND.W0/2, ty = -H/2;
  return { a, b, c, d, e: st.x + a*tx + c*ty, f: st.y + b*tx + d*ty, H };
}
function invert(m){
  const det = m.a*m.d - m.b*m.c;
  return { a: m.d/det, b: -m.b/det, c: -m.c/det, d: m.a/det,
           e: (m.c*m.f - m.d*m.e)/det, f: (m.b*m.e - m.a*m.f)/det };
}
const apply = (m, x, y) => [m.a*x + m.c*y + m.e, m.b*x + m.d*y + m.f];
const hex = (design, step) => typeof step === "string" ? artColour(design, step) : step === 0 ? BRAND.white : BRAND.palettes[design.palette].steps[step-1];   // "#hex": a Figma card colour
const num = v => +(+v).toFixed(4);

/* ======================= hit testing (exact geometry) ======================= */
const hitCtx = document.createElement("canvas").getContext("2d");
const PATH2D = { A: new Path2D(BRAND.bands.A.d), B: new Path2D(BRAND.bands.B.d) };

function prepare(design){
  return design.stacks.map(st => {
    const m = stackMatrix(st);
    return { st, m, inv: invert(m), H: m.H, bands: bandsOf(st).map(b => ({ ...b, dy: b.y - BRAND.bands[b.t].top })) };
  });
}
function topmostAt(prep, px, py){
  for (let si = prep.length-1; si >= 0; si--){
    const P = prep[si];
    const [lx, ly] = apply(P.inv, px, py);
    if (lx < -1 || lx > BRAND.W0+1 || ly < -1 || ly > P.H+1) continue;
    for (let bi = P.bands.length-1; bi >= 0; bi--){
      const b = P.bands[bi];
      if (hitCtx.isPointInPath(PATH2D[b.t], lx, ly - b.dy)) return { si, bi, step: b.step };
    }
  }
  return null;
}

/* ======================= brand checks (guardrails) ======================= */
function analyze(design){
  const { W, H } = design, prep = prepare(design);
  const gw = design.keep ? 48 : 30, gh = Math.max(design.keep ? 12 : 8, Math.round(gw * H / W));
  let covered = 0, total = gw*gh, tzTotal = 0, tzCovered = 0, bgMatch = 0;
  const colourCounts = {}, visibleSteps = new Set();
  const tz = design.textZone, keep = design.keep;   // keep: boxes around text and logo (pixels); else the side text zone
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++){
    const px = (i+0.5)/gw*W, py = (j+0.5)/gh*H;
    const hit = topmostAt(prep, px, py);
    const inTZ = keep ? keep.some(k => px >= k.x && px <= k.x+k.w && py >= k.y && py <= k.y+k.h)
                      : tz && px >= tz.x*W && px <= (tz.x+tz.w)*W && py >= tz.y*H && py <= (tz.y+tz.h)*H;
    if (inTZ) tzTotal++;
    if (hit){
      covered++; if (inTZ) tzCovered++;
      const key = hit.si + ":" + hit.step;
      colourCounts[key] = (colourCounts[key]||0) + 1;
      visibleSteps.add(hit.step);
      if (hit.step === design.bg) bgMatch++;
    }
  }
  // cusp points that are actually visible
  const tol = 0.025 * Math.min(W, H), inner = 0.06 * Math.min(W, H);
  let nearEdge = 0, cuspInside = 0, cuspDist = Infinity;
  prep.forEach((P, si) => P.bands.forEach((b, bi) => {
    const B = BRAND.bands[b.t];
    for (const [cy, probe] of [[B.cuspDown, -0.8], [B.cuspUp, 0.8]]){
      const [x, y] = apply(P.m, B.cx, b.y + cy);
      cuspDist = Math.min(cuspDist, Math.hypot(Math.max(0, -x, x-W), Math.max(0, -y, y-H)));
      const [qx, qy] = apply(P.m, B.cx, b.y + cy + probe);
      const top = topmostAt(prep, qx, qy);
      if (!top || top.si !== si || top.bi !== bi) continue;
      const inside = x >= 0 && x <= W && y >= 0 && y <= H;
      const dist = inside ? Math.min(x, W-x, y, H-y) : Math.hypot(Math.max(0, -x, x-W), Math.max(0, -y, y-H));
      if (dist < tol) nearEdge++;
      if (inside && dist >= inner) cuspInside++;
    }
  }));
  // straight cut ends of bands (the flat left/right sides) must not show, except in the split layout
  let sideEdges = 0;
  prep.forEach((P, si) => P.bands.forEach((b, bi) => {
    const sideLen = b.t === "A" ? 49.502 : 97.155 - 48.3918;
    for (const [sx, probe] of [[0, 0.6], [BRAND.W0, -0.6]]) for (let t = 0.05; t < 1; t += 0.1){
      const ly = b.y + t*sideLen, [x, y] = apply(P.m, sx, ly);
      if (x < 1 || x > W-1 || y < 1 || y > H-1) continue;
      const [qx, qy] = apply(P.m, sx + probe, ly), top = topmostAt(prep, qx, qy);
      if (top && top.si === si && top.bi === bi) sideEdges++;
    }
  }));
  const minSamples = Math.max(3, total * 0.005);
  const slivers = Object.values(colourCounts).filter(c => c < minSamples).length;
  return { coverage: covered/total, tzCoverage: tzTotal ? tzCovered/tzTotal : 0,
           nearEdge, cuspInside, slivers, colours: visibleSteps.size, bgMatch: bgMatch/total,
           cuspNear: cuspDist / Math.max(W, H), sideEdges };
}

function violations(design, a, strict){
  const v = [], mode = design.mode;
  if (design.art) return v;   // a Figma card is on brand as drawn
  if (a.nearEdge) v.push("A curve point is just touching the edge. Move it clearly inside or clearly off-canvas.");
  if (a.slivers) v.push("There are very thin slivers of colour. Adjust the size or position.");
  if (a.bgMatch > 0.01) v.push("A band is the same colour as the background, so it disappears.");
  if (a.sideEdges && !design.split) v.push("A band's straight cut end is visible. Bands should run off the canvas.");
  if (mode === "informative"){
    // text and logo count as content: the more of the canvas they take, the smaller the pattern may be (18% down to 8%)
    const min = Math.max(0.08, 0.18 - 0.3*keepArea(design));
    if (a.coverage < min) v.push(`Pattern too small for Informative (below ${Math.round(min*100)}% of the canvas).`);
    if (a.coverage > 0.5)  v.push("Pattern too large for Informative (above 50%), so there's too little space for text.");
    if (a.tzCoverage > 0.03 && (strict || !(design.texts || []).length)) v.push("The pattern covers the text area.");
    if (a.colours < 2) v.push("Only one colour shows. Informative needs at least 2 bands visible.");
    if (a.cuspNear > 0.25) v.push("The curve is zoomed in so far it looks straight. Bring a cusp point closer to the canvas.");
  } else if (mode === "reveal"){
    if (a.coverage < 0.55) v.push("Too much empty background for Reveal.");
    if (a.colours < 3) v.push("Reveal needs at least 3 visible colours.");
  } else if (mode === "immersive"){
    if (a.coverage < 0.85) v.push("Immersive should fill the canvas (85% or more).");
    if (!a.cuspInside) v.push("Immersive needs at least one cusp point clearly visible.");
    if (a.colours < 3) v.push("Immersive needs at least 3 visible colours.");
  }
  return v;
}

/* ======================= generator ======================= */
function mulberry32(seed){
  let s = seed >>> 0;
  return function(){ s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rr = (r, a, b) => a + r()*(b-a);
const ri = (r, a, b) => Math.floor(rr(r, a, b+1));
const pick = (r, arr) => arr[Math.floor(r()*arr.length)];
function weighted(r, pairs){ let t = r()*pairs.reduce((s,p)=>s+p[1],0); for (const [v,w] of pairs){ if ((t -= w) <= 0) return v; } return pairs[pairs.length-1][0]; }

function allowedSteps(palette, bg){
  return [1,2,3,4,5].filter(s => s !== bg && !(bg === 0 && BRAND.palettes[palette].tooLightOnWhite.includes(s)));
}
// Choose a colour range (from→to) whose mapped steps avoid the background. Order is always monotone.
function chooseRange(r, palette, bg, st, prefer){
  const allowed = allowedSteps(palette, bg), cands = [];
  for (const f of allowed) for (const t of allowed){
    if (f === t) continue;
    const steps = bandsOf({ ...st, from:f, to:t }).map(b => b.step);
    if (!steps.every(s => allowed.includes(s))) continue;
    let w = Math.abs(t-f) + 0.5;
    if (prefer === "dark" && Math.max(f,t) === Math.max(...allowed)) w *= 2;
    w *= (f < t) ? 3 : 1;                      // light→dark is the default reading; reversed is allowed
    cands.push([[f,t], w]);
  }
  if (!cands.length) return { from: allowed[0], to: allowed[allowed.length-1] };
  const [from, to] = weighted(r, cands);
  return { from, to };
}
function choosePattern(r, pref, pExt){ return pref === "auto" ? (r() < pExt ? "extended" : "expanding") : pref; }
function nToCover(size, needPx){
  const k = size / BRAND.W0;
  return Math.max(2, Math.min(14, Math.ceil((needPx/k - BRAND.bands.A.h) / BRAND.STEP) + 1));
}

function candidate(r, opt){
  const { W, H, mode, palette, bgChoice, patternPref } = opt, M = Math.max(W, H);
  const design = { W, H, mode, palette, bg: 0, stacks: [], textZone: null };
  const mk = (o) => ({ pattern:"expanding", n:5, from:1, to:5, size:M, rot:0, x:W/2, y:H/2, mx:false, my:false, ...o });

  if (mode === "informative"){
    design.bg = bgChoice === "auto" ? 0 : bgChoice;
    const pattern = choosePattern(r, patternPref, 0.25);
    const st = mk({ pattern, n: pattern === "expanding" ? ri(r, 2, 5) : 8, size: rr(r, 0.9, 2.2)*M, rot: rr(r, -180, 180), mx: r() < 0.5 });
    Object.assign(st, chooseRange(r, palette, design.bg, st, "dark"));
    const aspect = W/H;
    const side = weighted(r, aspect < 0.95 ? [["bottom",5],["top",2.5],["right",1],["left",1]]
                          : aspect > 1.05 ? [["right",4],["left",4],["bottom",1],["top",1]]
                          : [["bottom",3],["top",2],["right",2],["left",2]]);
    const ext = Math.max(st.size, stackHeight(st) * st.size / BRAND.W0) / 2;
    const push = rr(r, -0.1, 0.75) * ext;
    if (side === "bottom"){ st.x = rr(r,0,1)*W; st.y = H + push; design.textZone = {x:.08,y:.07,w:.84,h:.40}; }
    if (side === "top")   { st.x = rr(r,0,1)*W; st.y = -push;    design.textZone = {x:.08,y:.53,w:.84,h:.40}; }
    if (side === "right") { st.y = rr(r,0,1)*H; st.x = W + push; design.textZone = {x:.06,y:.08,w:.46,h:.84}; }
    if (side === "left")  { st.y = rr(r,0,1)*H; st.x = -push;    design.textZone = {x:.48,y:.08,w:.46,h:.84}; }
    design.stacks.push(st);
  }

  else if (mode === "reveal"){
    const split = r() < 0.4;
    if (split){
      design.bg = bgChoice === "auto" ? 5 : bgChoice;
      const rot = pick(r, [0, 180]), size = rr(r, 1.35, 1.9) * W;
      const n = nToCover(size, H * 1.5);
      const base = mk({ pattern:"expanding", n, size, rot, mx: r() < 0.5 });
      Object.assign(base, chooseRange(r, palette, design.bg, base));
      const hs = stackHeight(base) * size / BRAND.W0;
      const y1 = H/2 + rr(r, -0.15, 0.15) * Math.max(0, hs - H);
      const y2 = y1 + pick(r, [-1, 1]) * rr(r, 0.12, 0.32) * H;
      design.split = true;
      design.stacks.push({ ...base, x: W/2 + size/2, y: y1 });
      design.stacks.push({ ...base, x: W/2 - size/2, y: y2 });
    } else {
      design.bg = bgChoice === "auto" ? (r() < 0.65 ? 5 : 0) : bgChoice;
      const p1 = choosePattern(r, patternPref, 0.35), p2 = choosePattern(r, patternPref, 0.35);
      const s1 = mk({ pattern:p1, n: p1 === "expanding" ? ri(r,3,6) : 8, size: rr(r,1.0,2.2)*M, rot: rr(r,-180,180),
                      x: rr(r,.2,.8)*W, y: rr(r,.2,.8)*H, mx: r() < 0.5 });
      const s2 = mk({ pattern:p2, n: p2 === "expanding" ? ri(r,3,6) : 8, size: s1.size*rr(r,.7,1.2),
                      rot: s1.rot + pick(r,[-1,1])*rr(r,55,125), x: rr(r,.2,.8)*W, y: rr(r,.2,.8)*H, mx: !s1.mx });
      Object.assign(s1, chooseRange(r, palette, design.bg, s1));
      Object.assign(s2, chooseRange(r, palette, design.bg, s2));
      design.stacks.push(s1, s2);
    }
  }

  else { // immersive
    design.bg = bgChoice === "auto" ? 5 : bgChoice;
    if (r() < 0.55){
      const pattern = choosePattern(r, patternPref, 0.5);
      const size = rr(r, 1.02, 1.6) * W;
      const st = mk({ pattern, size, rot: pick(r, [0, 180]), mx: r() < 0.5,
                      n: pattern === "expanding" ? nToCover(size, H * rr(r, 1.0, 1.35)) : 8 });
      Object.assign(st, chooseRange(r, palette, design.bg, st));
      const hs = stackHeight(st) * size / BRAND.W0;
      st.y = H/2 + rr(r, -0.5, 0.5) * Math.max(0, hs - H) * 0.6;
      design.stacks.push(st);
    } else {
      const count = r() < 0.6 ? 1 : 2;
      for (let i = 0; i < count; i++){
        const pattern = choosePattern(r, patternPref, 0.4);
        const size = rr(r, 1.8, 3.4) * M;
        const st = mk({ pattern, size, rot: rr(r,-180,180), mx: r() < 0.5, x: rr(r,.2,.8)*W, y: rr(r,.2,.8)*H,
                        n: pattern === "expanding" ? nToCover(size, M * 1.2) : 8 });
        Object.assign(st, chooseRange(r, palette, design.bg, st));
        design.stacks.push(st);
      }
    }
  }
  return design;
}

function generate(opt){
  const r = mulberry32(opt.seed * 2654435761 % 4294967296 + 7), keep = keepOut(opt.texts, opt.logo);
  let best = null, bestScore = Infinity;
  for (let i = 0; i < (opt.tries || 1000) && bestScore > 0; i++){      // fixed number of tries: the same seed always gives the same design
    const d = candidate(r, opt); d.texts = opt.texts || []; d.logo = opt.logo || null; d.image = opt.image || null;
    if (keep && d.mode === "informative") d.keep = keep;
    const an = analyze(d), v = violations(d, an, true);
    let score = v.length;
    if (d.keep) score += an.tzCoverage * 10;    // with text and logo, less overlap is better even when some is unavoidable
    if (keep && score < bestScore){      // only worth checking when it could win
      const prep = prepare(d);
      for (const t of d.texts){      // readable first, then one clean colour behind the words
        if (inkOf(d, t, prep).worst < TYPE[t.kind].minContrast) score += 0.5;
        if (d.mode === "informative" && !clearAround(d, t, prep)) score += 0.1;
      }
      if (d.logo && logoInk(d, prep).worst < 3) score += 0.5;
    }
    if (score < bestScore){ best = d; bestScore = score; }
  }
  delete best.keep;
  best.seed = opt.seed; best.formatId = opt.formatId; best.edited = false;
  return best;
}
// What colour is seen at a point: a band, the photo, or the background
function colourAt(design, prep, x, y){
  if (design.art) return artSample(design, x, y);
  const hit = topmostAt(prep, x, y), im = design.image;
  if (im && IMGS[im.id]){
    const onPhoto = im.place === "shape" ? hit && hit.si === photoStack(design) : !hit;
    if (onPhoto){ const c = samplePhoto(design, x, y); if (c) return c; }
  }
  return hex(design, hit ? hit.step : design.bg);
}

/* ======================= output: SVG ======================= */
function recipeOf(design, embed){
  return { tool:"vaagdevi-pattern-generator", brandVersion: BRAND.version,
           format:{ id: design.formatId, w: design.W, h: design.H }, mode: design.mode, palette: design.palette,
           bg: design.bg, seed: design.seed, ...(design.art ? { art: design.art } : {}), edited: !!design.edited, textZone: design.textZone,
           texts: (design.texts || []).map(t => ({ id:t.id, kind:t.kind, text:t.text, x:num(t.x), y:num(t.y), w:num(t.w), size:num(t.size), align:t.align, color:t.color,
                                                   ...(isFinite(t.lh) ? { lh:num(t.lh) } : {}), ...(isFinite(t.ls) ? { ls:num(t.ls) } : {}),
                                                   ...(t.marks && t.marks.length ? { marks:t.marks.map(m => [...m]) } : {}) })), split: !!design.split,
           ...(design.hl ? { hl: { ...design.hl } } : {}),
           ...(design.slot !== undefined ? { slot: design.slot } : {}),
           logo: design.logo ? { variant:design.logo.variant, x:num(design.logo.x), y:num(design.logo.y), h:num(design.logo.h), color:design.logo.color, ...(design.logo.shield ? { shield:design.logo.shield } : {}) } : null,
           image: design.image ? { ...photoRecipe(design.image), ...(embed && IMGS[design.image.id] ? { src:IMGS[design.image.id].src, iw:IMGS[design.image.id].w, ih:IMGS[design.image.id].h } : {}) } : null,
           stacks: design.stacks.map(s => ({ pattern:s.pattern, n:s.n, from:s.from, to:s.to, size:num(s.size),
                                             rot:num(s.rot), x:num(s.x), y:num(s.y), mx:!!s.mx, my:!!s.my })) };
}
const safeJSON = o => JSON.stringify(o).replace(/&/g,"\\u0026").replace(/</g,"\\u003c").replace(/>/g,"\\u003e");

function bandPaths(design, st, fill){
  const p = (b, extra) => `<path transform="translate(0 ${num(b.y - BRAND.bands[b.t].top + extra)})" fill="${fill || hex(design, b.step)}" d="${BRAND.bands[b.t].d}"/>`;
  return seamFills(st).map(b => p(b, SEAM)).join("") + bandsOf(st).map(b => p(b, 0)).join("");
}
function svgString(design, { transparent = false, meta = true, sized = true, hide = null, scale = 1, preview = false } = {}){
  const { W, H } = design;
  let s = `<svg xmlns="http://www.w3.org/2000/svg"${sized ? ` width="${W*scale}" height="${H*scale}"` : ""} viewBox="0 0 ${W} ${H}">`;
  if (meta) s += `<title>Vaagdevi pattern</title><metadata id="vaagdevi-recipe">${safeJSON(recipeOf(design))}</metadata>`;
  const clipId = "vg-canvas-" + (++svgString.seq);   // unique: many SVGs share one page in the tool
  s += `<defs><clipPath id="${clipId}"><rect width="${W}" height="${H}"/></clipPath></defs>`;
  if (!transparent) s += `<rect width="${W}" height="${H}" fill="${hex(design, design.bg)}"/>`;
  s += `<g clip-path="url(#${clipId})">`;
  const photo = design.image && IMGS[design.image.id] && !design.art ? photoSvg(design, preview) : "", ps = photoStack(design);
  if (design.art) s += artSvg(design, preview, clipId);
  if (photo && design.image.place !== "shape") s += photo;
  design.stacks.forEach((st, i) => {
    const m = stackMatrix(st), mt = `matrix(${num(m.a)} ${num(m.b)} ${num(m.c)} ${num(m.d)} ${num(m.e)} ${num(m.f)})`;
    s += `<g transform="${mt}">` + bandPaths(design, st) + `</g>`;
    if (photo && design.image.place === "shape" && i === ps){
      const maskId = clipId + "-photo";
      s += `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g transform="${mt}">${bandPaths(design, st, "#FFFFFF")}</g></mask><g mask="url(#${maskId})">${photo}</g>`;
    }
  });
  const prep = prepare(design);
  for (const t of design.texts || []) if (t.id !== hide){
    if (!(t.marks && t.marks.length)){ s += `<path id="${t.kind}-${t.id}" fill="${inkOf(design, t, prep).hex}" d="${textPath(t)}"/>`; continue; }
    s += `<g id="${t.kind}-${t.id}">` + markRects(t, hlPad(design)).map(r => `<rect class="highlight" x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}" fill="${hlColour(design)}"/>`).join("")
       + `<path fill="${inkOf(design, t, prep).hex}" d="${textPath(t, "plain")}"/><path fill="${hlInk(design)}" d="${textPath(t, "mark")}"/></g>`;
  }
  if (design.logo) s += logoSvg(design, prep);
  return s + `</g></svg>`;
}
svgString.seq = 0;
// A single shape, unrotated, tightly cropped, transparent
function shapeSvg(design, st, widthPx){
  const H = stackHeight(st), W0 = BRAND.W0, hPx = num(widthPx * H / W0);
  const flip = `matrix(${st.mx?-1:1} 0 0 ${st.my?-1:1} ${st.mx?W0:0} ${st.my?num(H):0})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${num(widthPx)}" height="${hPx}" viewBox="0 0 ${W0} ${num(H)}">`
       + `<title>Vaagdevi shape</title><g transform="${flip}">${bandPaths(design, st)}</g></svg>`;
}

/* ======================= output: raster (same geometry via Path2D) ======================= */
function drawDesign(ctx, design, S, transparent){
  ctx.setTransform(1,0,0,1,0,0);
  if (!transparent){ ctx.fillStyle = hex(design, design.bg); ctx.fillRect(0, 0, design.W*S, design.H*S); }
  const photo = design.image && IMGS[design.image.id] && IMGS[design.image.id].ready && !design.art, ps = photoStack(design);
  if (design.art){ paintArt(ctx, design, S); ctx.setTransform(1,0,0,1,0,0); }
  if (photo && design.image.place !== "shape"){ ctx.setTransform(S,0,0,S,0,0); paintPhoto(ctx, design); }
  design.stacks.forEach((st, i) => {
    const m = stackMatrix(st), base = c => () => c.setTransform(S*m.a, S*m.b, S*m.c, S*m.d, S*m.e, S*m.f);
    paintStack(ctx, design, st, base(ctx));
    if (photo && design.image.place === "shape" && i === ps){   // photo inside the shape: mask a layer by the bands
      const layer = document.createElement("canvas"); layer.width = ctx.canvas.width; layer.height = ctx.canvas.height;
      const lc = layer.getContext("2d");
      paintStack(lc, design, st, base(lc), "#FFFFFF");
      lc.setTransform(S,0,0,S,0,0); paintPhoto(lc, design, true);
      ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(layer, 0, 0);
    }
  });
  ctx.setTransform(S,0,0,S,0,0);
  const prep = prepare(design);
  for (const t of design.texts || []){
    if (!(t.marks && t.marks.length)){ ctx.fillStyle = inkOf(design, t, prep).hex; ctx.fill(new Path2D(textPath(t))); continue; }
    ctx.fillStyle = hlColour(design); for (const r of markRects(t, hlPad(design))) ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = inkOf(design, t, prep).hex; ctx.fill(new Path2D(textPath(t, "plain")));
    ctx.fillStyle = hlInk(design); ctx.fill(new Path2D(textPath(t, "mark")));
  }
  if (design.logo) paintLogo(ctx, design, S, prep);
  ctx.setTransform(1,0,0,1,0,0);
}
function paintStack(ctx, design, st, base, fill){
  const one = (b, extra) => { base(); ctx.translate(0, b.y - BRAND.bands[b.t].top + extra);
                              ctx.fillStyle = fill || hex(design, b.step); ctx.fill(PATH2D[b.t]); };
  seamFills(st).forEach(b => one(b, SEAM));
  bandsOf(st).forEach(b => one(b, 0));
}
function drawShape(ctx, design, st, S){
  const H = stackHeight(st);
  paintStack(ctx, design, st, () => ctx.setTransform(S*(st.mx?-1:1), 0, 0, S*(st.my?-1:1), st.mx ? S*BRAND.W0 : 0, st.my ? S*H : 0));
  ctx.setTransform(1,0,0,1,0,0);
}
// Render at up to 2× then downscale: smoother curve edges, no seams
function rasterize(w, h, painter, whiteUnder){
  const ss = (w*2 <= 8192 && h*2 <= 8192) ? 2 : 1;
  const big = document.createElement("canvas"); big.width = Math.round(w*ss); big.height = Math.round(h*ss);
  painter(big.getContext("2d"), ss);
  const out = document.createElement("canvas"); out.width = Math.round(w); out.height = Math.round(h);
  const ctx = out.getContext("2d");
  if (whiteUnder){ ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, out.width, out.height); }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(big, 0, 0, out.width, out.height);
  return out;
}

