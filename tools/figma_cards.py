"""Turn the raw layer data read from the Figma file Dev-Canvas (sections 1854:2 "Instagram" and 1854:1071 banners)
into src/figma_art.json.

The raw files come from read-only use_figma scripts (one frame_<id>.json per frame): fillGeometry of every visible
vector with its transform in the frame's screen space, solid fills, blend modes, masks, image rectangles, text
segments and logo groups.
Run: python tools/figma_cards.py <folder with frame_1854_*.json> [more folders]

Team rules applied to the copy: one heading font (Larken becomes the heading font, Marcellus), headings never in
capitals, and no full stops at the end of sentences.
"""
import json, re, sys, os

SRCS = sys.argv[1:]
ROOT = os.path.join(os.path.dirname(__file__), "..")

PAL = {"purple": ["#e0c4ff", "#bc83fb", "#8247e4", "#551bb5", "#1c1351"],
       "blue":   ["#f6fcfd", "#c7ecfb", "#8acfeb", "#50b7e1", "#1b80a9"]}
NEUTRAL = {"#ffffff", "#151515", "#f6fcfd"}
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
dist = lambda a, b: sum((x-y)**2 for x, y in zip(rgb(a), rgb(b)))
nearest = lambda c, pal: min(range(5), key=lambda i: dist(c, PAL[pal][i])) + 1

# id, name, category, frame id (in the order of the Figma sections)
CARDS = [
    ("ig-faculty", "Faculty timetable", "insta", "1854:404"),
    ("ig-futures", "Let's build your futures", "insta", "1854:461"),
    ("ig-applications", "Applications open", "insta", "1854:441"),
    ("ig-learning", "Learning that shapes lives", "insta", "1854:371"),
    ("ig-student", "Start here, go anywhere", "insta", "1854:25"),
    ("ig-campus", "A place to make every day count", "insta", "1854:3"),
    ("ig-alumni", "Alumni note", "insta", "1854:216"),
    ("ig-book", "The beginning", "insta", "1854:138"),
    ("ig-wider", "A wider world begins here", "insta", "1854:306"),
    ("bn-discover", "Banner, discover", "banners", "1854:568"),
    ("bn-swan", "Banner, swan", "banners", "1854:492"),
    ("bn-possibilities", "Banner, possibilities", "banners", "1854:547"),
    # section 1854:1639
    ("bn-swan-light", "Banner, swan", "banners", "1854:1114"),
    ("bn-saraswati", "Banner, Saraswati", "banners", "1854:1164"),
    # sections 1877:7164 (LinkedIn) and 1877:6228 (Facebook)
    ("li-wordmark", "LinkedIn cover, VISTAR", "covers", "1877:7165"),
    ("li-light", "LinkedIn cover, light", "covers", "1877:7185"),
    ("fb-swan", "Facebook cover, swan", "covers", "1877:6229"),
    ("fb-saraswati", "Facebook cover, Saraswati", "covers", "1877:6851"),
]
# text runs drawn with a fully transparent fill in Figma (spacers under an italic word)
HIDDEN = set()   # the extractor now drops runs with a transparent fill itself
# logos that sit on a frame on the Figma canvas without being inside it: frame -> (variant, box, colour)
# a text whose last line ends in a transparent spacer under an outlined italic word: from this word on, the line is
# its own text that ends where the italic word starts
SPLIT = {}
# fixed-size text boxes taller than their text: how many lines Figma shows (the italic word sits on the next line)
LINES = {}
# Figma draws these in another colour than their fill reports (a bound style): the colour as rendered
RENDERED = {("1854:1114", "text:here."): "#1b80a9"}
OVERLAY = {}

def find(fid):
    for d in SRCS:
        p = os.path.join(d, "frame_%s.json" % fid.replace(":", "_"))
        if os.path.exists(p): return p
    raise SystemExit("no data for " + fid)

def nums(sub):
    v = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", sub)]
    return v[0::2], v[1::2]
def drop_stop(d):
    """Outlined text: remove the full stop, the small last contour on the right."""
    subs = [m for m in re.split(r"(?=M)", d) if m.strip()]
    if len(subs) < 2: return d
    bx = [nums(m) for m in subs]
    H = max(max(y) for x, y in bx) - min(min(y) for x, y in bx)
    i = max(range(len(subs)), key=lambda k: min(bx[k][0]))
    x, y = bx[i]
    if max(x) - min(x) < H * 0.25 and max(y) - min(y) < H * 0.25: subs.pop(i)
    return " ".join(m.strip() for m in subs)

# Figma blend modes the browser has. LINEAR_BURN has no CSS twin: it is baked into the colour over its backdrop.
BLEND = {"SCREEN": "screen", "DARKEN": "darken", "COLOR_DODGE": "color-dodge", "MULTIPLY": "multiply",
         "COLOR_BURN": "color-burn", "SOFT_LIGHT": "soft-light", "OVERLAY": "overlay", "LIGHTEN": "lighten"}
def linear_burn(top, back):
    return "#" + "".join("%02x" % max(0, a + b - 255) for a, b in zip(rgb(top), rgb(back)))

paths, pidx = [], {}
def pid(d):
    if d not in pidx: pidx[d] = len(paths); paths.append(d)
    return pidx[d]

ONEST_AUTO, SERIF_AUTO = 1.275, 1.254
def kind_of(font, size, text):
    fam, style = font.split(" ", 1) if " " in font else (font, "Regular")
    if fam.startswith(("Larken", "Marcellus")): return "heading"
    if "Bold" in style:      # Bold, SemiBold, ExtraBold
        return "label" if text == text.upper() else "title"
    if "Medium" in style: return "title"
    return "body"

def case(s, tc):
    if tc == "UPPER": return s.upper()
    if tc == "LOWER": return s.lower()
    if tc == "TITLE": return re.sub(r"\w+", lambda m: m.group(0)[:1].upper() + m.group(0)[1:].lower(), s)
    return s

def clean(s):
    s = s.replace(" ", "\n").replace("Let�s", "Let’s")
    s = re.sub(r"^�", "“", s); s = s.replace("�", "”")
    return re.sub(r"\.(?=[\s”\"]|$)", "", s)       # no full stops (VISTAR.EDU.IN keeps its dots)

def inside(box, W, H):
    x, y, w, h = box
    return x < W and y < H and x + w > 0 and y + h > 0

def split_line(f, out, start):
    word = SPLIT.get(f["id"])
    if not word: return
    ital = [it[6] for it in f["items"] if it[0] == "S" and len(it) > 7 and str(it[7]).startswith("text:")]
    for b in out[start:]:
        i = b["text"].find(word)
        if i <= 0 or "box" not in b or not ital: continue
        x0, y0, w0, h0 = b["box"]
        first, rest = b["text"][:i].rstrip(), b["text"][i:]
        b["text"] = first
        n1 = first.count("\n") + 1
        ix = min(ital, key=lambda r: abs(r[1] - (y0 + n1*b["lh"]*b["size"])))[0]
        right = ix - b["size"]*0.25
        nb = dict(b, text=rest, align="right", auto="W", box=[round(right - 400, 2), round(y0 + n1*b["lh"]*b["size"], 2), 400, round(b["lh"]*b["size"], 2)])
        b["box"] = [x0, y0, w0, round(n1*b["lh"]*b["size"], 2)]
        out.insert(out.index(b) + 1, nb)
        return

def texts_of(f, hl_boxes):
    out, seen = [], set()
    for it in f["items"]:
        if it[0] != "T": continue
        _, box, align, auto, op, clip, rot, segs = it
        if not inside(box, f["w"], f["h"]): continue
        key = json.dumps([box, segs])
        if key in seen: continue          # the same text layer twice
        seen.add(key)
        runs = []
        for chars, font, size, col, ls, lh, tc in segs:
            if (f["id"], chars) in HIDDEN: continue
            t = clean(case(chars, tc))
            k = kind_of(font, size, t.strip() or "x")
            lhv = (SERIF_AUTO if k == "heading" else ONEST_AUTO) if lh == "auto" else round(lh, 4)
            r = dict(kind=k, text=t, size=round(size, 3), color=col, ls=round(ls, 4), lh=lhv)
            if runs and all(runs[-1][f2] == r[f2] for f2 in ("kind", "size", "color", "ls", "lh")): runs[-1]["text"] += t
            else: runs.append(r)
        prev_nl, first, start = None, True, len(out)
        for i, r in enumerate(runs):
            t = r["text"]
            block = dict(r, text=t.strip("\n").rstrip())
            if not block["text"].strip(): prev_nl = t.endswith("\n") or prev_nl; continue
            if first:
                block.update(box=box, align={"L": "left", "R": "right", "C": "center", "J": "left"}[align], auto=auto)
                first = False
            else:
                block["cont"] = "line" if prev_nl or t.lstrip(" ").startswith("\n") else "after"
                if block["cont"] == "after":
                    block["gap"] = t[:1].isspace() or runs[i-1]["text"][-1:].isspace()
                    block["text"] = block["text"].lstrip()
                if any(b[1] < box[1] + box[3] and b[1] + b[3] > box[1] for b in hl_boxes): block["hl"] = True
            out.append(block)
            prev_nl = t.endswith("\n")
        split_line(f, out, start)
        if f["id"] in LINES and start == 0: out[0]["lines"] = LINES[f["id"]]
    return out

def logos_of(f):
    res = []
    for L in f["logo"] + ([list(OVERLAY[f["id"]])] if f["id"] in OVERLAY else []):
        k, (x, y, w, h), col = L[0], L[1], L[2]
        if not inside((x, y, w, h), f["w"], f["h"]): continue
        if k == "lockup":
            r = w / h
            v = "lockup" if r > 3.7 else "word" if r > 2.6 else "crest"
        else: v = k
        if v == "word":
            nh = w / 3.2716; y += (h - nh) / 2; h = nh
        g = dict(variant=v, x=round(x, 2), y=round(y, 2), h=round(h, 3), color=col)
        if v == "crest": g["shield"] = "#c7ecfb"
        res.append(g)
    order = {"lockup": 0, "word": 1, "crest": 2, "mark": 3}
    res.sort(key=lambda g: order[g["variant"]])
    return res

cards = []
for cid, name, cat, fid in CARDS:
    d = json.load(open(find(fid), encoding="utf-8"))
    P, f = d["P"], d["f"]
    W, H = f["w"], f["h"]
    bg = f["bg"][0] if f["bg"] and f["bg"][0].startswith("#") else "#ffffff"
    cols = {bg}
    items, hl_boxes = [], []
    for it in f["items"]:
        t = it[0]
        if t == "T": continue
        box = it[6] if len(it) > 6 else None
        if box and not inside(box, W, H): continue
        if t in ("S", "L"):
            if it[1] is None or it[1] < 0: continue
            col, blend = it[3], (it[7] if len(it) > 7 else "") or ""
            fixed = it[-1] == "fixed"
            col = RENDERED.get((fid, blend), col)
            if blend.startswith("text:"):
                path = drop_stop(P[it[1]]) if blend.rstrip().endswith(".") else P[it[1]]
                blend = ""
            else: path = P[it[1]]
            if blend == "LINEAR_BURN": col, blend = linear_burn(col, bg), ""   # it sits on the light background
            row = ["S", pid(path), it[2], "=" + col if fixed else col, it[4], it[5]]
            if blend in BLEND: row.append(BLEND[blend])
            items.append(row)
            if not fixed: cols.add(col)
            # a plain rectangle under a heading is a highlight
            if box and re.fullmatch(r"M0 0 L[\d.]+ 0 L[\d.]+ [\d.]+ L0 [\d.]+ L0 0 Z", P[it[1]]) and 60 < box[3] < 140:
                hl_boxes.append(box); row.append("hlbox")
        elif t == "I":
            items.append(["I", pid(P[it[1]]), it[2], it[4], it[5], [round(v, 2) for v in box]])
    clips = [[pid(P[c[0]]) if c[0] is not None and c[0] >= 0 else -1, c[1], c[2]] for c in f["clips"]]
    def fix(c):
        while c is not None and clips[c][0] < 0: c = clips[c][2]
        return c
    for it in items:
        if it[0] == "S": it[5] = fix(it[5])
        elif it[0] == "I": it[4] = fix(it[4])
    for c in clips: c[2] = fix(c[2])
    texts = texts_of(f, hl_boxes)
    # a highlighted run becomes marked words of the text before it; the tool draws the box, so the Figma rectangle goes
    hl = None
    # a small plain rectangle lying under words of a text block: the tool marks those words (see artDesign)
    for it in items:
        if it[0] != "S" or it[-1] == "hlbox" or not re.fullmatch(r"M0 0 L[\d.]+ 0 L[\d.]+ [\d.]+ L0 [\d.]+ L0 0 Z", paths[it[1]]): continue
        a, b, c, d, x, y = it[2]
        if abs(b) > 1e-3 or abs(c) > 1e-3: continue
        nv = [float(v) for v in re.findall(r"[\d.]+", paths[it[1]])]; w, h = nv[2], nv[5]
        rx, ry, rw, rh = (x if a > 0 else x - w), (y if d > 0 else y - h), w, h
        for t in texts:
            if "box" not in t: continue
            bx, by, bw, bh = t["box"]
            if 0.5*t["size"] < rh < 1.5*t["size"] and rw < bw and bx - 2 <= rx and rx + rw <= bx + bw + 2 and by - rh/2 <= ry and ry + rh <= by + bh + rh/2:
                t["hlbox"] = [round(rx, 2), round(ry, 2), round(rw, 2), round(rh, 2)]
                hl = dict(color=it[3], ink=t["color"]); it.append("hlbox"); break
    for i in range(len(texts) - 1, 0, -1):
        t, prev = texts[i], texts[i-1]
        if not t.get("hl") or t.get("cont") != "after" or any(prev[k] != t[k] for k in ("kind", "size", "ls", "lh")): continue
        start = len(prev["text"]) + (1 if t.get("gap") else 0)
        prev["text"] = prev["text"] + (" " if t.get("gap") else "") + t["text"]
        prev["marks"] = prev.get("marks", []) + [[start, len(prev["text"])]]
        hl = dict(color=next(it[3] for it in items if it[-1] == "hlbox"), ink=t["color"])
        del texts[i]
    if hl: items = [it for it in items if it[-1] != "hlbox"]
    else:
        for it in items:
            if it[-1] == "hlbox": it.pop()
    logos = logos_of(f)
    for t in texts: cols.add(t["color"])
    for g in logos: cols.add(g["color"]); cols.add(g.get("shield", "#ffffff"))
    own = [it[3] for it in items if it[0] == "S" and it[3][0] == "#"] + [t["color"] for t in texts] + [g["color"] for g in logos]
    own = [c for c in own if c not in NEUTRAL] or list(cols - NEUTRAL)
    score = {p: sum(min(dist(c, s) for s in PAL[p]) for c in own) for p in PAL}
    pal = min(score, key=score.get)
    cmap = {c: nearest(c, pal) for c in sorted(cols - NEUTRAL)}
    main = logos[0] if logos else None
    for g in logos[1:]: items.append(["G", g["variant"], g["x"], g["y"], g["h"], g["color"], g.get("shield")])
    cards.append(dict(id=cid, name=name, cat=cat, src=fid, w=W, h=H, pal=pal, bg=bg,
                      map=cmap, clips=clips, items=items, texts=texts, logo=main, **({"hl": hl} if hl else {})))

out = {"paths": paths, "cards": cards}
s = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open(os.path.join(ROOT, "src", "figma_art.json"), "w", encoding="utf-8").write(s)
print("cards", len(cards), "paths", len(paths), "bytes", len(s))
for c in cards:
    print(c["id"], c["pal"], c["bg"], len(c["items"]), "logo", c["logo"] and c["logo"]["variant"],
          [(t["kind"], t["text"][:30], t.get("cont"), t.get("marks")) for t in c["texts"]], c.get("hl"))
