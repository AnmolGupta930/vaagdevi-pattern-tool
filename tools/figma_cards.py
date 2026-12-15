"""Turn the raw layer data read from the Figma file Dev-Canvas (section 1827:1345) into src/figma_art.json.

The raw files come from read-only use_figma scripts: fillGeometry of every visible vector, its transform
relative to the frame, solid fills, masks, image rectangles, text segments and logo groups.
Run: python tools/figma_cards.py <folder with data22.json, swan.json, sar_out.json, sar_p0.json, sar_p1.json, sar_txt.json>
"""
import json, re, sys, os

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), "..")
load = lambda n: json.load(open(os.path.join(SRC, n), encoding="utf-8"))

PAL = {"purple": ["#e0c4ff", "#bc83fb", "#8247e4", "#551bb5", "#1c1351"],
       "blue":   ["#f6fcfd", "#c7ecfb", "#8acfeb", "#50b7e1", "#1b80a9"]}
NEUTRAL = {"#ffffff", "#151515", "#f6fcfd"}
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
dist = lambda a, b: sum((x-y)**2 for x, y in zip(rgb(a), rgb(b)))
nearest = lambda c, pal: min(range(5), key=lambda i: dist(c, PAL[pal][i])) + 1

# name, category, frame id
CARDS = [
    ("ig-beginning", "The beginning", "insta", "1827:1754"),
    ("ig-corner", "Something around every corner", "insta", "1827:1488"),
    ("ig-alumni", "Alumni note", "insta", "1827:1612"),
    ("ig-alumni-blue", "Alumni note, blue", "insta", "1827:1633"),
    ("ig-faculty", "Faculty timetable", "insta", "1827:1776"),
    ("ig-faculty-dark", "Faculty timetable, dark", "insta", "1827:1586"),
    ("ig-campus", "A place to make every day count", "insta", "1827:3365"),
    ("ig-campus-caps", "Every day count, capitals", "insta", "1827:1465"),
    ("ig-student", "Student photo", "insta", "1827:1505"),
    ("ig-student-frame", "Student photo, framed", "insta", "1827:1522"),
    ("ig-learning", "Learning that shapes lives", "insta", "1827:1654"),
    ("ig-story", "Our story list", "insta", "1827:1674"),
    ("ig-book", "Open book", "insta", "1827:3286"),
    ("ig-futures", "Let's build your futures", "insta", "1827:1706"),
    ("ig-futures-cta", "Let's build, with button", "insta", "1827:1728"),
    ("ig-applications", "Applications open", "insta", "1827:3393"),
    ("ig-wider", "A wider world begins here", "insta", "1827:1552"),
    ("ig-wider-serif", "A wider world, serif", "insta", "1827:1566"),
    ("bn-campus", "Banner, campus photo", "banners", "1827:1346"),
    ("bn-aerial", "Banner, aerial photo", "banners", "1827:1445"),
    ("bn-swan", "Banner, swan", "banners", "1827:4228"),
    ("bn-saraswati", "Banner, Saraswati", "banners", "1827:4278"),
    ("bb-message", "Billboard, message", "banners", "1827:6018"),
    ("bb-graduates", "Billboard, graduates", "banners", "1827:6062"),
]

# --- gather frames in one shape: {w,h,bg,logo,clips,items, P(list)} ---
frames = {}
d22 = load("data22.json")
for f in d22["out"]: frames[f["id"]] = dict(f, P=d22["P"])
sw = load("swan.json"); frames["1827:4228"] = dict(sw["out"][0], P=sw["P"])
so, st = load("sar_out.json"), load("sar_txt.json")["out"][0]
P = load("sar_p0.json")["P"] + load("sar_p1.json")["P"]
clips = [[c[0], c[1], c[2]] for c in so["clips"]]
items = [it for it in so["items"]] + [it for it in st["items"] if it[0] == "T"]
frames["1827:4278"] = dict(w=st["w"], h=st["h"], bg=st["bg"], logo=st["logo"], clips=clips, items=items, P=P)

# --- shared path table ---
paths, pidx = [], {}
def pid(d):
    if d not in pidx: pidx[d] = len(paths); paths.append(d)
    return pidx[d]

ONEST_AUTO, SERIF_AUTO = 1.275, 1.254
def kind_of(font, size, text):
    fam, style = font.split(" ", 1) if " " in font else (font, "Regular")
    if fam.startswith("Larken"): return "heading"
    if "Bold" in style or "SemiBold" in style:
        return "label" if size <= 30 and text == text.upper() else "title"
    if "Medium" in style: return "title"
    return "body"

def case(s, tc):
    if tc == "UPPER": return s.upper()
    if tc == "LOWER": return s.lower()
    if tc == "TITLE": return re.sub(r"\w+", lambda m: m.group(0)[:1].upper() + m.group(0)[1:].lower(), s)
    return s

def texts_of(items):
    out, seen = [], set()
    for it in items:
        if it[0] != "T": continue
        _, box, align, auto, op, clip, rot, segs = it
        key = json.dumps([box, segs])
        if key in seen: continue          # the billboard has one text layer twice
        seen.add(key)
        runs = []
        for chars, font, size, col, ls, lh, tc in segs:
            t = case(chars.replace(" ", "\n"), tc).replace("UINVERSITY", "UNIVERSITY")
            k = kind_of(font, size, t.strip() or "x")
            lhv = (SERIF_AUTO if k == "heading" else ONEST_AUTO) if lh == "auto" else round(lh, 4)
            r = dict(kind=k, text=t, size=round(size, 3), color=col, ls=round(ls, 4), lh=lhv)
            if runs and all(runs[-1][f] == r[f] for f in ("kind", "size", "color", "ls", "lh")): runs[-1]["text"] += t
            else: runs.append(r)
        prev_nl = None
        for i, r in enumerate(runs):
            t = r["text"]
            block = dict(r, text=t.strip("\n").rstrip())
            if not block["text"].strip(): prev_nl = t.endswith("\n") or prev_nl; continue
            if i == 0 or not out:
                block.update(box=box, align={"L": "left", "R": "right", "C": "center", "J": "left"}[align], auto=auto)
            else:
                block["cont"] = "line" if prev_nl or t.lstrip(" ").startswith("\n") else "after"
                if block["cont"] == "after":
                    block["gap"] = t[:1].isspace() or runs[i-1]["text"][-1:].isspace()
                    block["text"] = block["text"].lstrip()
            out.append(block)
            prev_nl = t.endswith("\n")
    return out

def logos_of(f, fid):
    res = []
    for L in f["logo"]:
        k, (x, y, w, h), col = L[0], L[1], L[2]
        if k == "lockup":
            r = w / h
            v = "lockup" if r > 3.7 else "word" if r > 2.6 else "crest"
        else: v = k
        if v == "word":      # Figma's box is the text frames; ours is the tight outline (ratio 3.2716): fit by width
            nh = w / 3.2716; y += (h - nh) / 2; h = nh
        g = dict(variant=v, x=round(x, 2), y=round(y, 2), h=round(h, 3), color=col)
        if v == "crest": g["shield"] = "#551bb5" if fid == "1827:1465" else "#c7ecfb"
        res.append(g)
    order = {"lockup": 0, "word": 1, "crest": 2, "mark": 3}
    res.sort(key=lambda g: order[g["variant"]])
    return res

# Frames flipped top to bottom on the Figma canvas (absoluteTransform d = -1). Shapes were read in the frame's own
# space; text and logos in screen space. Flip the shapes so everything is what Figma shows.
FLIPPED = {"1827:1505", "1827:1522", "1827:1552", "1827:1566", "1827:1586", "1827:3286", "1827:3393"}
def flipm(m, H): a, b, c, d, e, f = m; return [a, -b, c, -d, e, round(H - f, 3)]

# Layers drawn with a blend mode in Figma: (frame, fill) -> (CSS blend mode, longer side of the layer, to pick the right one)
BLEND = {("1827:3286", "#551bb5"): ("screen", 2891), ("1827:4228", "#79d8ff"): ("color-burn", 4412),
         ("1827:4228", "#002433"): ("soft-light", 4603), ("1827:6062", "#baebff"): ("screen", 7396)}

cards = []
for cid, name, cat, fid in CARDS:
    f = frames[fid]
    P = f["P"]
    flip = fid in FLIPPED
    cols = set(f["bg"])
    items = []
    for it in f["items"]:
        t = it[0]
        if t == "T": continue
        if t in ("S", "L"):
            if it[1] < 0: continue
            row = ["S", pid(P[it[1]]), flipm(it[2], f["h"]) if flip else it[2], it[3], it[4], it[5]]
            b = BLEND.get((fid, it[3]))
            if b and abs(max(it[6][2], it[6][3]) - b[1]) < b[1]*0.05: row.append(b[0])
            items.append(row)
            cols.add(it[3])
        elif t == "I":
            bx, by, bw, bh = it[6]
            items.append(["I", pid(P[it[1]]), flipm(it[2], f["h"]) if flip else it[2], it[4], it[5], [round(v, 2) for v in (bx, by, bw, bh)]])   # the box was read in screen space already
    clips = [[pid(P[c[0]]) if c[0] >= 0 else -1, flipm(c[1], f["h"]) if flip else c[1], c[2]] for c in f["clips"]]
    # a clip with no geometry (group masks) is dropped: point its users at its parent
    def fix(c):
        while c is not None and clips[c][0] < 0: c = clips[c][2]
        return c
    for it in items:
        if it[0] == "S": it[5] = fix(it[5])
        elif it[0] == "I": it[4] = fix(it[4])
    for c in clips: c[2] = fix(c[2])
    texts = texts_of(f["items"])
    logos = logos_of(f, fid)
    for t in texts: cols.add(t["color"])
    for g in logos: cols.add(g["color"]); cols.add(g.get("shield", "#ffffff"))
    cols = {c for c in cols if c.startswith("#")}
    # which ramp the card is drawn in: judged by its shapes, text and logos (the background can sit under a full photo)
    own = [it[3] for it in items if it[0] == "S"] + [t["color"] for t in texts] + [g["color"] for g in logos]
    own = [c for c in own if c.startswith("#") and c not in NEUTRAL] or list(cols - NEUTRAL)
    score = {p: sum(min(dist(c, s) for s in PAL[p]) for c in own) for p in PAL}
    pal = min(score, key=score.get)
    cmap = {c: nearest(c, pal) for c in sorted(cols - NEUTRAL)}
    main = logos[0] if logos and logos[0]["variant"] != "mark" or len(logos) == 1 else None
    if logos and main is None: main = logos[0]
    extra = [g for g in logos if g is not main]
    for g in extra: items.append(["G", g["variant"], round(g["x"], 2), round(g["y"], 2), round(g["h"], 3), g["color"], g.get("shield")])
    card = dict(id=cid, name=name, cat=cat, src=fid, w=f["w"], h=f["h"], pal=pal, bg=f["bg"][0] if f["bg"] else "#ffffff",
                map=cmap, clips=clips, items=items, texts=texts, logo=main)
    cards.append(card)

out = {"paths": paths, "cards": cards}
s = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open(os.path.join(ROOT, "src", "figma_art.json"), "w", encoding="utf-8").write(s)
print("cards", len(cards), "paths", len(paths), "bytes", len(s))
print("blended", sum(len(it) > 6 for c in cards for it in c["items"] if it[0] == "S"))
for c in cards: print(c["id"], c["pal"], c["bg"], len(c["items"]), "texts", len(c["texts"]), "logo", c["logo"] and c["logo"]["variant"], [i[1] for i in c["items"] if i[0] == "G"])
