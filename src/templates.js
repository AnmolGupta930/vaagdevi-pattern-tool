/* ======================= templates ("All cards") ======================= */
// Layouts from the Figma file Dev-Canvas, section 1827:1345. Positions are in the template's own pixels;
// y is the top of the capital letters. Figma's Larken italic accent words are set in Marcellus.
// at:"after" puts a block on the same baseline right after the previous one; at:"below" starts it on the next line.
// The pattern is generated around the text and logo with the current style, colour and design number.
const TEMPLATE_CATS = { social:"Social", covers:"Covers", banners:"Banners", signage:"Signage", print:"Print" };
const HEAD = (text, o) => ({ kind:"heading", text, ...o }), TITLE = (text, o) => ({ kind:"title", text, ...o });
const BODY = (text, o) => ({ kind:"body", text, ...o }), LABEL = (text, o) => ({ kind:"label", text, ...o });
const TEMPLATES = [
  { id:"announce", name:"Announcement", cat:"social", w:1080, h:1350, logo:{ variant:"lockup", x:100, y:100, h:110 }, texts:[
      BODY("The beginning of\nsomething", { x:100, y:470, w:880, size:100, lh:1.06, ls:-0.02 }), HEAD("bigger.", { at:"after", size:104 }),
      BODY("A place where fresh perspectives, new opportunities and meaningful experiences come together.", { x:100, y:700, w:776, size:40, lh:1.23, ls:-0.02 }),
      LABEL("Vistar University", { x:580, y:1210, w:400, size:22, align:"right" }), BODY("MAKE YOUR MARK", { x:580, y:1244, w:400, size:22, align:"right", ls:0.06 }) ] },
  { id:"alumni", name:"Alumni note", cat:"social", w:1080, h:1350, logo:{ variant:"mark", x:100, y:100, h:120 }, texts:[
      HEAD("Alumni\nNote", { x:101, y:360, w:760, size:135, lh:0.92, ls:-0.01 }),
      TITLE("A JOURNEY THAT CONTINUES BEYOND CAMPUS", { x:101, y:751, w:640, size:42, lh:1.095, ls:-0.01 }),
      BODY("“Being a part of VISTAR University shaped more than my education; it shaped the way I think, the way I approach challenges, and the opportunities I pursue. The experiences, mentors and friendships I found here continue to influence my journey long after graduation.”", { x:101, y:879, w:652, size:28, lh:1.29, ls:-0.01 }),
      LABEL("Aarav Mehta", { x:100, y:1210, w:500, size:22 }), BODY("BBA | Class of 2024", { x:100, y:1244, w:500, size:22 }) ] },
  { id:"learning", name:"Learning", cat:"social", w:1080, h:1350, logo:{ variant:"mark", x:100, y:100, h:120 }, texts:[
      BODY("Learning that\nshapes lives &", { x:100, y:399, w:880, size:109, lh:1.04, ls:-0.04 }), HEAD("futures.", { at:"below", size:112 }),
      TITLE("DISCOVER\nWHAT’S NEXT.", { x:101, y:930, w:560, size:68, lh:1.0, ls:-0.02 }),
      BODY("ELEVATE YOUR POTENTIAL.\nEXPLORE YOUR POSSIBILITIES.", { x:100, y:1196, w:520, size:22, lh:1.3 }),
      LABEL("Vistar University", { x:587, y:1196, w:400, size:22, align:"right" }), BODY("LEARN. EXPLORE. BECOME.", { x:587, y:1226, w:400, size:22, align:"right" }) ] },
  { id:"statement", name:"Photo statement", cat:"social", w:1080, h:1350, bg:5, photo:{ place:"background", tint:5, amount:0.35 }, logo:{ variant:"mark", x:101, y:1110, h:140 }, texts:[
      TITLE("A WIDER WORLD\nBEGINS HERE.", { x:105, y:100, w:880, size:100, lh:1.04, ls:-0.02 }) ] },
  { id:"admissions", name:"Admissions open", cat:"social", w:1080, h:1350, logo:{ variant:"lockup", x:58, y:1100, h:180 }, texts:[
      LABEL("Apply now", { x:58, y:405, w:400, size:18.4, ls:0.13 }),
      HEAD("New Year\nApplications\nNow Open", { x:58, y:470, w:820, size:108, lh:1.06 }) ] },
  { id:"faculty", name:"Faculty timetable", cat:"social", w:1080, h:1350, bg:5, photo:{ place:"background", tint:5, amount:0.3 }, logo:{ variant:"mark", x:80, y:80, h:120 }, texts:[
      HEAD("Rahul Verma", { x:80, y:930, w:900, size:72 }), BODY("Business Administration", { x:80, y:1020, w:800, size:30 }),
      LABEL("Mon – Wed", { x:80, y:1100, w:500, size:26 }), BODY("04:00 – 05:00 pm", { x:80, y:1142, w:500, size:26 }) ] },
  { id:"openhouse", name:"Open house story", cat:"social", w:1080, h:1920, logo:{ variant:"lockup", x:100, y:290, h:90 }, texts:[
      HEAD("Open\nHouse", { x:100, y:560, w:880, size:170, lh:0.92 }),
      BODY("Visit the campus, meet our faculty and find the course that fits you.", { x:100, y:930, w:820, size:44, lh:1.23, ls:-0.02 }),
      LABEL("Saturday, 14 March · 10 AM", { x:100, y:1480, w:880, size:28 }), BODY("vistar.edu.in", { x:100, y:1524, w:880, size:28 }) ] },

  ...[["About us", "about"], ["Campus", "campus"], ["Research", "research"], ["Student\nlife", "life"]].map(([t, id]) => (
    { id:"cover-" + id, name:"Highlight: " + t.replace("\n", " "), cat:"covers", w:1080, h:1080, round:true, photo:{ place:"background", tint:3, amount:0.6 }, texts:[
      HEAD(t, { x:90, w:900, size:145, lh:0.94, align:"center", middle:true }) ] })),
  { id:"facebook", name:"Facebook cover", cat:"covers", w:820, h:315, photo:{ place:"shape", tint:"none", amount:0 }, logo:{ variant:"lockup", x:36, y:36, h:46 }, texts:[
      BODY("There’s more ahead\nthan you", { x:420, y:120, w:364, size:36, lh:1.0, ls:-0.04, align:"right" }), HEAD("imagine.", { at:"below", size:38 }) ] },
  { id:"linkedin-cover", name:"LinkedIn cover", cat:"covers", w:1512, h:256, photo:{ place:"shape", tint:"none", amount:0 }, logo:{ variant:"lockup", x:1288, y:22, h:52 }, texts:[
      BODY("Where disciplines\nmeet, possibilities", { x:1150, y:136, w:341, size:36.25, lh:0.99, ls:-0.04, align:"right" }), HEAD("multiply.", { at:"below", size:38 }),
      LABEL("A wider world\nbegins here.", { x:20, y:20, w:300, size:14, lh:1.07 }), LABEL("vistar.edu.in", { x:20, y:222, w:240, size:14 }) ] },

  { id:"banner-dark", name:"Banner, dark", cat:"banners", w:1920, h:1080, bg:4, photo:{ place:"shape", tint:"none", amount:0 }, logo:{ variant:"lockup", x:80, y:80, h:126 }, texts:[
      TITLE("A wider\nworld begins", { x:80, y:642, w:1000, size:143.5, lh:0.82, ls:-0.04 }), HEAD("here.", { at:"below", size:150 }) ] },
  { id:"banner-light", name:"Banner, light", cat:"banners", w:1920, h:1080, photo:{ place:"shape", tint:"none", amount:0 }, logo:{ variant:"lockup", x:1334, y:874, h:126 }, texts:[
      TITLE("A wider\nworld begins", { x:80, y:80, w:820, size:120.7, lh:0.82, ls:-0.04 }), HEAD("here.", { at:"below", size:126 }),
      BODY("From the classroom to the campus, every day brings something new to discover. Find the people, ideas and experiences that make university life your own.", { x:80, y:805, w:400, size:28, lh:1.25, ls:-0.02 }) ] },
  { id:"billboard", name:"Billboard", cat:"banners", w:4500, h:1500, bg:5, logo:{ variant:"lockup", x:3678, y:100, h:180 }, texts:[
      BODY("A Wider World\nBegins", { x:94, y:525, w:1700, size:242, lh:0.93, ls:-0.04 }), HEAD("Here.", { at:"after", size:250 }),
      BODY("We are dedicated to creating an environment where curiosity meets opportunity, ideas turn into action, and students are empowered to explore, discover and shape their future.", { x:2326, y:548, w:1362, size:64, lh:1.0, ls:-0.02 }),
      LABEL("Contact", { x:2363, y:1298, w:600, size:42, ls:-0.02 }), BODY("+91 97653 66736\nhello@vistaruniversity.edu", { x:2363, y:1353, w:700, size:26, lh:1.11 }),
      LABEL("vistar.edu.in", { x:100, y:1370, w:600, size:42, ls:-0.02 }),
      LABEL("Vistar University", { x:3400, y:1298, w:1000, size:42, ls:-0.02, align:"right" }), BODY("BOLLIKUNTA WARANGAL\nTELANGANA, INDIA", { x:3400, y:1353, w:1000, size:26, lh:1.11, align:"right" }) ] },

  { id:"lab-sign", name:"Lab signage", cat:"signage", w:2000, h:800, bg:4, logo:{ variant:"lockup", x:50, y:50, h:100 }, texts:[
      HEAD("115", { x:56, y:400, w:800, size:460 }),
      LABEL("(Catecir)", { x:1281, y:50, w:669, size:17, align:"right" }),
      LABEL("Centre for Advanced Technology Exploration, Creativity and Innovative Research", { x:1275, y:427, w:669, size:22, lh:1.15, align:"right" }),
      TITLE("RESEARCH\nLABORATORY", { x:915, y:517, w:1035, size:110, lh:0.95, ls:-0.02, align:"right" }) ] },
  { id:"room-sign", name:"Room signage", cat:"signage", w:1411, h:800, logo:{ variant:"lockup", x:70, y:70, h:90 }, texts:[
      HEAD("Seminar\nHall", { x:70, y:330, w:800, size:150, lh:0.92 }),
      LABEL("Block A · Floor 2", { x:70, y:650, w:600, size:26 }), BODY("Room 204", { x:70, y:692, w:600, size:26 }) ] },

  { id:"card-front", name:"Business card, front", cat:"print", w:1418, h:872, bg:4, logo:{ variant:"lockup", x:159, y:299, h:274 }, texts:[] },
  { id:"card-back", name:"Business card, back", cat:"print", w:1418, h:872, logo:{ variant:"mark", x:85, y:85, h:260 }, texts:[
      BODY("A WIDER WORLD\nBEGINS HERE.", { x:85, y:745, w:300, size:24, lh:1.04, ls:-0.02 }),
      HEAD("Dr. Kishore\nSomanath Pai", { x:471, y:79, w:920, size:125, lh:0.89, ls:-0.02 }),
      TITLE("CEO & DIRECTOR", { x:474, y:348, w:800, size:35 }), BODY("SCHOOL OF APPLIED SCIENCE", { x:474, y:394, w:800, size:35 }),
      BODY("P: +91 98765 43210\nE: dr.k.prakash@vistar.edu.in\nA: VISTAR University, Bollikunta\n     Warangal, Telangana, India", { x:476, y:560, w:820, size:29, lh:1.3, ls:-0.02 }),
      BODY("W: WWW.VISTAR.EDU.IN", { x:833, y:800, w:500, size:29, ls:-0.02, align:"right" }) ] },
  { id:"notebook", name:"Notebook cover", cat:"print", w:897, h:1283, bg:4, logo:{ variant:"lockup", x:70, y:70, h:80 }, texts:[
      TITLE("A wider\nworld begins", { x:70, y:385, w:790, size:110, lh:0.82, ls:-0.04 }), HEAD("here.", { at:"below", size:116 }),
      TITLE("DISCOVER\nWHAT’S NEXT.", { x:70, y:950, w:466, size:50, lh:1.0, ls:-0.02 }),
      LABEL("Lectures &\nDeadlines", { x:70, y:1178, w:220, size:14, lh:1.2 }), LABEL("Plans &\nPriorities", { x:391, y:1178, w:220, size:14, lh:1.2 }),
      LABEL("Academic\nPlanner", { x:707, y:1178, w:120, size:14, lh:1.2, align:"right" }) ] },
  { id:"id-card", name:"Student ID card", cat:"print", w:518, h:735, logo:{ variant:"mark", x:30, y:30, h:80 }, texts:[
      HEAD("KAVYA\nSHARMA", { x:30, y:190, w:440, size:38, lh:1.13 }),
      LABEL("ID number", { x:30, y:333, w:300, size:16, ls:0.09 }), BODY("V16278396", { x:30, y:354, w:300, size:18 }),
      LABEL("D.O.B", { x:30, y:404, w:300, size:16, ls:0.09 }), BODY("16.02.2005", { x:30, y:425, w:300, size:18 }),
      LABEL("Status", { x:30, y:474, w:300, size:16, ls:0.09 }), BODY("Undergraduate", { x:30, y:495, w:300, size:18 }),
      LABEL("Department", { x:30, y:545, w:300, size:16, ls:0.09 }), BODY("College of engineering", { x:30, y:566, w:300, size:18 }),
      LABEL("Student", { x:30, y:680, w:300, size:24, ls:0.06 }) ] }
];
// Turn a template into text blocks and a logo, resolving "after" / "below" placements
function materialize(T){
  const texts = [];
  T.texts.forEach((src, i) => {
    const t = { id:"t" + T.id.replace(/\W/g, "") + i, kind:src.kind, text:src.text, x:src.x || 0, y:src.y || 0, w:src.w || T.w*0.8,
                size:src.size || TYPE[src.kind].size, align:src.align || "left", color:"auto" };
    if (isFinite(src.lh)) t.lh = src.lh;
    if (isFinite(src.ls)) t.ls = src.ls;
    const prev = texts[texts.length - 1];
    if (src.at && prev){
      const L = layoutText(prev), last = L.lines[L.lines.length - 1], cap = FONTS[t.kind].cap / FONTS[t.kind].upm * t.size;
      if (src.at === "after"){ t.x = last.x + last.w + 0.24*t.size; t.y = last.base - cap; t.w = lineWidth(t, t.text) * 1.1 + 4; }
      else { t.x = prev.x; t.w = prev.w; t.align = prev.align; t.y = last.base + Math.max(lhOf(prev)*prev.size*1.04 - cap, 0.21*prev.size); }
    }
    if (src.middle) t.y = (T.h - layoutText(t).h) / 2;
    texts.push(t);
  });
  return { texts, logo: T.logo ? { color:"auto", ...T.logo } : null };
}
function templateOpts(T, seed, photo){
  // a dark template background: that step if white reads on it in this palette, else the darkest step
  const dark = T.bg !== undefined && contrast(BRAND.palettes[ui.palette].steps[T.bg - 1], BRAND.white) >= 3 ? T.bg : 5;
  const m = materialize(T), bgChoice = ui.bgChoice === "auto" && ui.mode === "informative" && T.bg !== undefined ? dark : ui.bgChoice;
  const image = photo && T.photo ? { id:photo, place:T.photo.place, shape:0, fit:"cover", zoom:1, x:0, y:0, tint:T.photo.tint, amount:T.photo.amount } : null;
  return { W:T.w, H:T.h, formatId:(FORMATS.find(f => f.id !== "custom" && f.w === T.w && f.h === T.h) || { id:"custom" }).id,
           mode:ui.mode, palette:ui.palette, bgChoice, patternPref:ui.patternPref, seed, texts:m.texts, logo:m.logo, image, tries:400 };
}
// The cleanest of up to three design numbers, starting with the current one
function templateDesign(T, seed, photo){
  let best = null, bestN = Infinity;
  for (let k = 0; k < 3 && bestN > 0; k++){
    const d = generate(templateOpts(T, (seed - 1 + k*7919) % 999999 + 1, photo));
    const n = violations(d, analyze(d)).length + textWarnings(d).length + logoWarnings(d).length;
    if (n < bestN){ best = d; bestN = n; }
  }
  return best;
}

