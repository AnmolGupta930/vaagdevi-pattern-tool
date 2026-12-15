/* ======================= photo layer ======================= */
// design.image = { id, place:"background"|"shape", shape, fit:"cover"|"contain", zoom, x, y, tint, amount }
// The pixels live in IMGS (not in the design), so undo history stays small. Saved files embed them.
const IMGS = {};
const PHOTO_SRC = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
let onPhotoReady = () => {};

function registerPhoto(id, src, w, h){
  if (IMGS[id]) return IMGS[id];
  const bin = atob(src.slice(src.indexOf(",") + 1)), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const e = IMGS[id] = { id, src, w, h, url: URL.createObjectURL(new Blob([bytes], { type: src.slice(5, src.indexOf(";")) })), el: new Image(), ready: false };
  e.el.onload = () => { e.ready = true; e.w = e.el.naturalWidth; e.h = e.el.naturalHeight; sampleCache.key = ""; onPhotoReady(e); };
  e.el.src = e.url;
  return e;
}
// Read a file the user picked, shrink it to at most 2400 px, return { id, src, w, h }
async function readPhoto(file){
  if (!/^image\/(png|jpeg|webp|gif|avif|bmp)$/.test(file.type)) throw new Error("use a JPG, PNG or WebP image");
  const url = URL.createObjectURL(file), el = new Image();
  try {
    el.src = url; await el.decode();
    const k = Math.min(1, 2400 / Math.max(el.naturalWidth, el.naturalHeight)), w = Math.round(el.naturalWidth*k), h = Math.round(el.naturalHeight*k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const png = file.type === "image/png", ctx = c.getContext("2d");
    if (!png){ ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, w, h); }
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(el, 0, 0, w, h);
    let src = c.toDataURL(png ? "image/png" : "image/jpeg", 0.9);
    if (png && src.length > 4e6) src = c.toDataURL("image/jpeg", 0.9);
    return { id: "p" + Date.now().toString(36), src, w, h };
  } finally { URL.revokeObjectURL(url); }
}
function photoRecipe(im){
  return { id: im.id, place: im.place, shape: im.shape, fit: im.fit, zoom: num(im.zoom), x: num(im.x), y: num(im.y), tint: im.tint, amount: num(im.amount) };
}
const photoStack = design => design.image ? Math.max(0, Math.min(design.image.shape || 0, design.stacks.length - 1)) : -1;
// Where the photo sits on the canvas: fill or fit, then zoom and pan (x, y from -1 to 1)
function photoRect(design){
  const im = design.image, P = IMGS[im.id], { W, H } = design;
  const s = (im.fit === "contain" ? Math.min(W/P.w, H/P.h) : Math.max(W/P.w, H/P.h)) * im.zoom, w = P.w*s, h = P.h*s;
  return { x: (W-w)/2 + im.x*Math.abs(W-w)/2, y: (H-h)/2 + im.y*Math.abs(H-h)/2, w, h };
}
const photoTint = design => design.image.tint === "none" || !design.image.amount ? null : { hex: hex(design, design.image.tint), a: design.image.amount };
function photoSvg(design, preview){
  const r = photoRect(design), P = IMGS[design.image.id], t = photoTint(design), box = `x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}"`;
  return `<image id="vaagdevi-photo" ${box} preserveAspectRatio="none" href="${preview ? P.url : P.src}"/>` + (t ? `<rect ${box} fill="${t.hex}" fill-opacity="${num(t.a)}"/>` : "");
}
// masked: draw only where the layer already has pixels (the shape), keeping them out everywhere else
function paintPhoto(ctx, design, masked){
  const r = photoRect(design), t = photoTint(design);
  if (masked) ctx.globalCompositeOperation = "source-in";
  ctx.imageSmoothingQuality = "high"; ctx.drawImage(IMGS[design.image.id].el, r.x, r.y, r.w, r.h);
  if (t){ if (masked) ctx.globalCompositeOperation = "source-atop"; ctx.globalAlpha = t.a; ctx.fillStyle = t.hex; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }
  ctx.globalCompositeOperation = "source-over";
}
// A small copy of the photo with its tint, read to choose readable text and logo colours
const sampleCache = { key: "" };
function samplePhoto(design, x, y){
  const P = IMGS[design.image.id]; if (!P || !P.ready) return null;
  const key = JSON.stringify([photoRecipe(design.image), design.W, design.H, design.palette]);
  if (sampleCache.key !== key){
    const k = 240 / Math.max(design.W, design.H), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(design.W*k)); c.height = Math.max(1, Math.round(design.H*k));
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.setTransform(k,0,0,k,0,0); paintPhoto(ctx, design);
    Object.assign(sampleCache, { key, k, w: c.width, h: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data, rect: photoRect(design) });
  }
  const r = sampleCache.rect; if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return null;
  const i = Math.min(sampleCache.w-1, Math.max(0, Math.floor(x*sampleCache.k))), j = Math.min(sampleCache.h-1, Math.max(0, Math.floor(y*sampleCache.k))), o = (j*sampleCache.w + i)*4, d = sampleCache.data;
  if (d[o+3] < 128) return null;
  return "#" + [d[o], d[o+1], d[o+2]].map(v => v.toString(16).padStart(2, "0")).join("");
}

