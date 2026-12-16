
/* ======================= Figma cards: exact layouts ======================= */
// Instagram grid and banner designs copied from the Figma file Dev-Canvas, section 1827:1345, by tools/figma_cards.py.
// Every curve, clip and photo spot is the Figma vector as it is. Only the colours follow the palette picked.
// design.art = card id. Items: ["S", path, matrix, hex, opacity, clip, blend?] shape · ["I", path, matrix, opacity, clip, box] photo spot
// · ["G", variant, x, y, h, hex, shieldHex] extra logo. clips: [path, matrix, parent clip].
const ART = (() => {
  const el = document.getElementById("art-data"), A = el ? JSON.parse(el.textContent) : { paths: [], cards: [] };
  A.byId = Object.fromEntries(A.cards.map(c => [c.id, c]));
  return A;
})();
const ART_CATS = { insta: "Instagram grid", banners: "Brand banners", covers: "Social covers" };
const ART2D = {}, artPath2D = i => ART2D[i] ||= new Path2D(ART.paths[i]);
const NEUTRAL = new Set(["#ffffff", "#151515", "#f6fcfd"]);
const artCard = design => design && design.art ? ART.byId[design.art] : null;

function nearestStep(h, steps){
  const c = h => [1, 3, 5].map(i => parseInt(h.slice(i, i+2), 16));
  const a = c(h); let best = 1, bd = Infinity;
  steps.forEach((s, i) => { const b = c(s.toLowerCase()), d = (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2; if (d < bd){ bd = d; best = i+1; } });
  return best;
}
// A colour from the Figma file: exact in the card's own palette, the same step of the ramp in the other one
function artColour(design, h){
  if (h[0] === "=") return h.slice(1);   // a colour that never changes (Saraswati)
  h = h.toLowerCase();
  const card = artCard(design);
  if (!card || card.pal === design.palette || NEUTRAL.has(h)) return h;
  return BRAND.palettes[design.palette].steps[(card.map[h] || nearestStep(h, BRAND.palettes[card.pal].steps)) - 1];
}
// Leaving a card (new pattern): keep each text and logo colour as the matching step of the current palette
function artColoursToSteps(design){
  const fix = c => typeof c === "string" && c[0] === "#" ? (NEUTRAL.has(c) && c !== "#f6fcfd" ? (c === "#151515" ? "ink" : 0) : nearestStep(artColour(design, c), BRAND.palettes[design.palette].steps)) : c;
  for (const t of design.texts || []) t.color = fix(t.color);
  if (design.logo){ design.logo.color = fix(design.logo.color); if (design.logo.shield) design.logo.shield = fix(design.logo.shield); }
}

const clipChain = (card, c) => { const out = []; while (c !== null && c !== undefined && c >= 0){ out.unshift(card.clips[c]); c = card.clips[c][2]; } return out; };
const mStr = m => `matrix(${m.map(num).join(" ")})`;
// Fill the photo spot with the photo: cover its box, then the zoom and pan sliders
function slotPhotoRect(design, box){
  const im = design.image, P = IMGS[im.id], [bx, by, bw, bh] = box;
  const s = (im.fit === "contain" ? Math.min(bw/P.w, bh/P.h) : Math.max(bw/P.w, bh/P.h)) * im.zoom, w = P.w*s, h = P.h*s;
  return { x: bx + (bw-w)/2 + im.x*Math.abs(bw-w)/2, y: by + (bh-h)/2 + im.y*Math.abs(bh-h)/2, w, h };
}
// An empty photo spot: a gray striped placeholder with a picture icon, or a palette colour if the user picks one (design.slot = step)
const hasSlot = design => !!artCard(design) && artCard(design).items.some(it => it[0] === "I");
const slotColour = design => typeof design.slot === "number" ? hex(design, design.slot) : null;
const SLOT = { bg: "#e7e8ec", stripe: "#dcdee3", ink: "#a4a9b3" };
const pathBox = (() => { const memo = {}; return d => memo[d] ||= (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cmd = "", i = 0;
  for (const tok of d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) || []){
    if (/[A-Za-z]/.test(tok)){ cmd = tok; i = 0; continue; }
    const v = +tok;
    if (cmd === "H"){ x0 = Math.min(x0, v); x1 = Math.max(x1, v); continue; }
    if (cmd === "V"){ y0 = Math.min(y0, v); y1 = Math.max(y1, v); continue; }
    if (i++ % 2 === 0){ x0 = Math.min(x0, v); x1 = Math.max(x1, v); } else { y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
  }
  return [x0, y0, x1, y1];
})(); })();
// The visible part of a spot: its box, inside its shape and inside the canvas
function slotView(design, it){
  const [bx, by, bw, bh] = it[5], [px0, py0, px1, py1] = pathBox(ART.paths[it[1]]), m = it[2];
  const xs = [px0, px1].flatMap(x => [py0, py1].map(y => m[0]*x + m[2]*y + m[4])), ys = [px0, px1].flatMap(x => [py0, py1].map(y => m[1]*x + m[3]*y + m[5]));
  const x0 = Math.max(0, bx, Math.min(...xs)), y0 = Math.max(0, by, Math.min(...ys)), x1 = Math.min(design.W, bx + bw, Math.max(...xs)), y1 = Math.min(design.H, by + bh, Math.max(...ys));
  return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
}
// The placeholder for a spot: stripes, a picture icon and a label, as paths in canvas pixels
function slotPlaceholder(design, it){
  const [bx, by, bw, bh] = it[5], [vx, vy, vw, vh] = slotView(design, it), n = v => +v.toFixed(1);
  const sp = Math.max(design.W, design.H) / 36, t = sp * 0.42;
  let stripes = "";
  for (let k = -bh; k < bw; k += sp) stripes += `M${n(bx+k)} ${n(by+bh)}L${n(bx+k+bh)} ${n(by)}L${n(bx+k+bh+t)} ${n(by)}L${n(bx+k+t)} ${n(by+bh)}Z`;
  const u = Math.max(12, Math.min(vw, vh) * 0.16) / 24, room = vh > 60*u && vw > 34*u, cx = vx + vw/2, cy = vy + vh/2 - (room ? 6*u : 0);
  const P = (x, y) => `${n(cx + (x-12)*u)} ${n(cy + (y-12)*u)}`;
  let icon = `M${P(2,4)}L${P(22,4)}L${P(22,20)}L${P(2,20)}Z M${P(4,6)}L${P(4,18)}L${P(20,18)}L${P(20,6)}Z`
           + `M${P(5,17)}L${P(9.5,11)}L${P(13,15)}L${P(15.5,12.5)}L${P(19,17)}Z`;
  const r = 1.8, sx = 15.5, sy = 8.8;
  icon += `M${P(sx+r,sy)}` + [...Array(12).keys()].map(i => `L${P(sx + r*Math.cos((i+1)*Math.PI/6), sy + r*Math.sin((i+1)*Math.PI/6))}`).join("") + "Z";
  const label = { kind: "label", text: "Your image here", size: Math.max(9, 3.4*u), x: vx, y: cy + 14*u, w: vw, align: "center", ls: 0.12 };
  return { stripes, icon, text: room ? textPath(label) : "" };
}
const hasPhoto = design => design.image && IMGS[design.image.id];

function artSvg(design, preview, uid){
  const card = artCard(design); let first = true, n = 0;
  // a blended layer mixes with what is under it, so the background goes inside the same group
  let s = card.items.some(it => it[6] && it[0] === "S") ? `<rect width="${design.W}" height="${design.H}" fill="${hex(design, design.bg)}"/>` : "";
  for (const it of card.items){
    if (it[0] === "G"){ s += logoSvg(design, undefined, { variant: it[1], x: it[2], y: it[3], h: it[4], color: it[5], shield: it[6] }); continue; }
    const [kind, p, m] = it, op = kind === "S" ? it[4] : it[3], clip = kind === "S" ? it[5] : it[4];
    let body;
    if (kind === "S") body = `<path transform="${mStr(m)}" fill="${artColour(design, it[3])}"${op < 1 ? ` fill-opacity="${num(op)}"` : ""}${it[6] ? ` style="mix-blend-mode:${it[6]}"` : ""} d="${ART.paths[p]}"/>`;
    else {
      const id = `${uid}-slot${n++}`, box = it[5];
      body = `<clipPath id="${id}"><path transform="${mStr(m)}" d="${ART.paths[p]}"/></clipPath><g clip-path="url(#${id})">`;
      if (hasPhoto(design)){
        const r = slotPhotoRect(design, box), P = IMGS[design.image.id], t = photoTint(design), b = `x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}"`;
        body += `<image${first ? ` id="vaagdevi-photo"` : ""} ${b} preserveAspectRatio="none" href="${preview ? P.url : P.src}"/>` + (t ? `<rect ${b} fill="${t.hex}" fill-opacity="${num(t.a)}"/>` : "");
        first = false;
      } else if (slotColour(design)) body += `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${slotColour(design)}"/>`;
      else { const ph = slotPlaceholder(design, it);
        body += `<g class="image-placeholder"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${SLOT.bg}"/><path fill="${SLOT.stripe}" d="${ph.stripes}"/><path fill="${SLOT.ink}" fill-rule="evenodd" d="${ph.icon}"/>${ph.text ? `<path fill="${SLOT.ink}" d="${ph.text}"/>` : ""}</g>`; }
      body += `</g>`;
    }
    if (kind === "I" && op < 1) body = `<g opacity="${num(op)}">${body}</g>`;
    for (const c of clipChain(card, clip).reverse()){
      const id = `${uid}-c${n++}`;
      body = `<clipPath id="${id}"><path transform="${mStr(c[1])}" d="${ART.paths[c[0]]}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
    }
    s += body;
  }
  return s;
}
function paintArt(ctx, design, S, noLogos){
  const card = artCard(design), photo = hasPhoto(design) && IMGS[design.image.id].ready;
  for (const it of card.items){
    if (it[0] === "G"){ if (!noLogos) paintLogo(ctx, design, S, undefined, { variant: it[1], x: it[2], y: it[3], h: it[4], color: it[5], shield: it[6] }); continue; }
    const [kind, p, m] = it, op = kind === "S" ? it[4] : it[3], clip = kind === "S" ? it[5] : it[4];
    ctx.save();
    for (const c of clipChain(card, clip)){ const k = c[1]; ctx.setTransform(S*k[0], S*k[1], S*k[2], S*k[3], S*k[4], S*k[5]); ctx.clip(artPath2D(c[0])); }
    ctx.globalAlpha = op; ctx.setTransform(S*m[0], S*m[1], S*m[2], S*m[3], S*m[4], S*m[5]);
    if (kind === "S"){ if (it[6]) ctx.globalCompositeOperation = it[6]; ctx.fillStyle = artColour(design, it[3]); ctx.fill(artPath2D(p)); }
    else {
      ctx.clip(artPath2D(p)); ctx.setTransform(S, 0, 0, S, 0, 0);
      const box = it[5];
      if (photo){
        const r = slotPhotoRect(design, box), t = photoTint(design);
        ctx.imageSmoothingQuality = "high"; ctx.drawImage(IMGS[design.image.id].el, r.x, r.y, r.w, r.h);
        if (t){ ctx.globalAlpha = op * t.a; ctx.fillStyle = t.hex; ctx.fillRect(r.x, r.y, r.w, r.h); }
      } else if (slotColour(design)){ ctx.fillStyle = slotColour(design); ctx.fillRect(...box); }
      else {
        const ph = slotPlaceholder(design, it);
        ctx.fillStyle = SLOT.bg; ctx.fillRect(...box);
        ctx.fillStyle = SLOT.stripe; ctx.fill(new Path2D(ph.stripes));
        ctx.fillStyle = SLOT.ink; ctx.fill(new Path2D(ph.icon), "evenodd"); if (ph.text) ctx.fill(new Path2D(ph.text));
      }
    }
    ctx.restore();
  }
}
// What colour is seen at a point of a card: read from a small copy of it
const artCache = { key: "" };
function artSample(design, x, y){
  const key = JSON.stringify([design.art, design.palette, design.W, design.H, design.image && photoRecipe(design.image), design.image && IMGS[design.image.id] && IMGS[design.image.id].ready]);
  if (artCache.key !== key){
    const k = 240 / Math.max(design.W, design.H), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(design.W*k)); c.height = Math.max(1, Math.round(design.H*k));
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = hex(design, design.bg); ctx.fillRect(0, 0, c.width, c.height);
    paintArt(ctx, design, k, true);
    Object.assign(artCache, { key, k, w: c.width, h: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data });
  }
  const i = Math.min(artCache.w-1, Math.max(0, Math.floor(x*artCache.k))), j = Math.min(artCache.h-1, Math.max(0, Math.floor(y*artCache.k))), o = (j*artCache.w + i)*4, d = artCache.data;
  return "#" + [d[o], d[o+1], d[o+2]].map(v => v.toString(16).padStart(2, "0")).join("");
}

// The card's text as the tool's text blocks. A run in another style continues on the same line or the next one.
function artTexts(card){
  const out = [], capOf = t => FONTS[t.kind].cap / FONTS[t.kind].upm * t.size;
  card.texts.forEach((b, i) => {
    const t = { id: "t" + card.id.replace(/\W/g, "") + i, kind: b.kind, text: b.text, size: b.size, lh: b.lh, ls: b.ls, color: b.color, align: "left", x: 0, y: 0, w: 100, ...(b.marks ? { marks: b.marks.map(m => [...m]) } : {}) };
    const prev = out[out.length - 1];
    if (!b.cont){
      const [x, y, w, h] = b.box, put = extra => Object.assign(t, { align: b.align, y, w: w + extra, x: b.align === "right" ? x - extra : b.align === "center" ? x - extra/2 : x });
      if (b.auto === "W") put(w*0.25 + b.size);   // a box that grows with its text: never wrap
      else {
        // a fixed width box: pick the width that gives as many lines as Figma's box is tall, so lines break where Figma breaks them
        // the box is either trimmed to the capitals (n-1 line gaps and a cap height) or full lines: take the reading that is closer to whole
        const trim = (h - capOf(t)) / (b.lh*b.size) + 1, full = h / (b.lh*b.size);
        const want = b.lines || Math.max(1, Math.round(Math.abs(trim - Math.round(trim)) <= Math.abs(full - Math.round(full)) ? trim : full));
        for (const k of [-0.01, 0, 0.01, 0.02, 0.04, 0.06, 0.08]){ put(w*k); if (layoutText(t).lines.length <= want) break; }
      }
    } else {
      const L = layoutText(prev), last = L.lines[L.lines.length - 1];
      if (b.cont === "line") Object.assign(t, { x: prev.x, w: prev.w, align: prev.align, y: last.base + b.lh*b.size - capOf(t) });
      else {
        const x = last.x + last.w + (b.gap ? lineWidth(t, " ") + lsOf(t)*t.size : 0);
        Object.assign(t, { x, w: Math.max(card.w - x, lineWidth(t, b.text) * 1.1 + t.size), y: last.base - capOf(t) });
      }
    }
    out.push(t);
  });
  return out;
}
function artDesign(card, palette, photo){
  const f = FORMATS.find(f => f.w === card.w && f.h === card.h && f.id !== "custom");
  const d = { W: card.w, H: card.h, formatId: f ? f.id : "custom", mode: "informative", palette, bg: card.bg, seed: 1, edited: false,
              textZone: null, split: false, stacks: [], art: card.id, texts: artTexts(card),
              ...(card.hl ? { hl: { ...card.hl } } : {}),
              logo: card.logo ? { variant: card.logo.variant, x: card.logo.x, y: card.logo.y, h: card.logo.h, color: card.logo.color, ...(card.logo.shield ? { shield: card.logo.shield } : {}) } : null, image: null };
  // a Figma highlight box: mark the words it covers, and keep its exact size around them
  card.texts.forEach((b, i) => {
    if (!b.hlbox) return;
    const t = d.texts[i], [bx, by, bw, bh] = b.hlbox, L = layoutText(t);
    for (const l of L.lines){
      if (l.base < by || l.base - L.cap > by + bh) continue;
      const gs = lineGlyphs(t, l), on = gs.map(g => g.ch !== " " && g.x + g.adv/2 > bx && g.x + g.adv/2 < bx + bw);
      const a = on.indexOf(true), z = on.lastIndexOf(true);
      if (a < 0) continue;
      t.marks = [...(t.marks || []), [l.o + a, l.o + z + 1]];
      const x0 = gs[a].x, x1 = gs[z].x + gs[z].adv;
      d.hl = { ...(d.hl || card.hl || {}), pad: [((x0 - bx) + (bx + bw - x1))/2/t.size, (l.base - L.cap - by)/t.size, (by + bh - l.base)/t.size].map(v => +v.toFixed(4)) };
    }
  });
  if (photo && IMGS[photo] && card.items.some(it => it[0] === "I")) d.image = { id: photo, place: "background", shape: 0, fit: "cover", zoom: 1, x: 0, y: 0, tint: "none", amount: 0.3 };
  return d;
}
