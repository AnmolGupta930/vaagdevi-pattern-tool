/* ======================= logo: exact vectors from the Figma brand file ======================= */
// lockup: Dev-Canvas node 1827:1771 (brand-source/logo-lockup.svg). mark: node 1732:2465 (brand-source/logo-mark.svg).
// word: the lockup's VISTAR and DEEMED TO BE UNIVERSITY outlines, cropped. crest: node 1827:1561 (brand-source/logo-crest.svg),
// a shield in its own colour (logo.shield) with the name and V inside.
const LOGO = {
  lockup: { name: "Full logo", w: 441, h: 110, d: "__LOGO_LOCKUP__" },
  word:   { name: "Name",      w: 307.124, h: 93.8754, ox: 132.145, oy: 7.63258, d: "__LOGO_WORD__" },
  crest:  { name: "Crest",     w: 160.932, h: 240, d: "__LOGO_CREST__", shield: "__LOGO_SHIELD__" },
  mark:   { name: "Mark",      w: 131.102, h: 137.311, d: "__LOGO_MARK__" }
};
const LOGO2D = Object.fromEntries(Object.entries(LOGO).map(([k, L]) => [k, new Path2D(L.d)]));
const SHIELD2D = new Path2D(LOGO.crest.shield);
function logoRect(logo){ const L = LOGO[logo.variant]; return { x: logo.x, y: logo.y, w: logo.h * L.w / L.h, h: logo.h }; }
// Auto colour: the brand's dark logo colour where it reads, otherwise white
function logoInk(design, prep = prepare(design), logo = design.logo){
  const r = logoRect(logo), under = new Set();
  if (logo.variant === "crest" && logo.shield) under.add(hex(design, logo.shield));   // the crest's letters sit on its own shield
  else for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) under.add(colourAt(design, prep, r.x + r.w*i/8, r.y + r.h*j/4));
  const worst = c => Math.min(...[...under].map(u => contrast(c, u))), c = logo.color;
  if (c !== "auto"){ const h = c === "ink" ? INK : hex(design, c); return { hex: h, worst: worst(h) }; }
  const opts = [hex(design, design.palette === "purple" ? 4 : 5), hex(design, 5), BRAND.white].map(h => ({ hex: h, worst: worst(h) }));
  return opts.find(o => o.worst >= 3) || opts.sort((a, b) => b.worst - a.worst)[0];
}
const logoMatrix = g => { const L = LOGO[g.variant], k = g.h / L.h; return [k, 0, 0, k, g.x - (L.ox || 0)*k, g.y - (L.oy || 0)*k]; };
function logoSvg(design, prep, g = design.logo){
  const m = logoMatrix(g).map(num).join(" "), L = LOGO[g.variant], main = g === design.logo;
  return `<g${main ? ` id="logo"` : ""} transform="matrix(${m})">` + (L.shield && g.shield ? `<path fill="${hex(design, g.shield)}" d="${L.shield}"/>` : "")
       + `<path fill="${logoInk(design, prep, g).hex}" d="${L.d}"/></g>`;
}
function paintLogo(ctx, design, S, prep, g = design.logo){
  const m = logoMatrix(g); ctx.setTransform(S*m[0], 0, 0, S*m[3], S*m[4], S*m[5]);
  if (LOGO[g.variant].shield && g.shield){ ctx.fillStyle = hex(design, g.shield); ctx.fill(SHIELD2D); }
  ctx.fillStyle = logoInk(design, prep, g).hex; ctx.fill(LOGO2D[g.variant]);
}
