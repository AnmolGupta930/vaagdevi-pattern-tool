"""Glyph outlines + kerning for the text the tool draws as vector paths.

Run:  python tools/build_fonts.py <kind> <font file> [wght]   (needs: pip install fonttools)
Prints one JSON entry {upm, cap, g:{char:[advance, path]}, k:{value:"pairpair..."}}
that goes into src/fontdata.json under <kind>. Paths are y-flipped (baseline at 0, up is negative).
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib import instancer

CHARS = ("0123456789 !\"#$%&'()*+,-./:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~"
         + "".join(chr(c) for c in range(0xA0, 0x100)) + "–—‘’“”•…€™←→")


def build(path, wght=None):
    font = TTFont(path)
    if wght is not None and "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": wght})
    upm = font["head"].unitsPerEm
    cap = getattr(font["OS/2"], "sCapHeight", 0) or 0
    cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    g, names = {}, {}
    for ch in CHARS:
        gn = cmap.get(ord(ch))
        if not gn:
            continue
        pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
        gs[gn].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        g[ch] = [hmtx[gn][0], pen.getCommands()]
        names[gn] = ch
    kern = {}
    if "GPOS" in font:
        gpos = font["GPOS"].table
        idx = {i for fr in gpos.FeatureList.FeatureRecord if fr.FeatureTag == "kern" for i in fr.Feature.LookupListIndex}
        for li in sorted(idx):
            lk = gpos.LookupList.Lookup[li]
            for st in lk.SubTable:
                if lk.LookupType == 9:
                    st = st.ExtSubTable
                if getattr(st, "LookupType", 2) != 2 and lk.LookupType not in (2, 9):
                    continue
                cov = st.Coverage.glyphs
                if st.Format == 1:
                    for i, first in enumerate(cov):
                        if first not in names:
                            continue
                        for pvr in st.PairSet[i].PairValueRecord:
                            v = getattr(pvr.Value1, "XAdvance", 0) if pvr.Value1 else 0
                            if v and pvr.SecondGlyph in names:
                                kern.setdefault(names[first] + names[pvr.SecondGlyph], v)
                elif st.Format == 2:
                    c1, c2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                    seconds = [n for n in names]
                    for first in cov:
                        if first not in names:
                            continue
                        row = st.Class1Record[c1.get(first, 0)]
                        for sec in seconds:
                            rec = row.Class2Record[c2.get(sec, 0)]
                            v = getattr(rec.Value1, "XAdvance", 0) if rec.Value1 else 0
                            if v:
                                kern.setdefault(names[first] + names[sec], v)
    k = {}
    for pair, v in kern.items():
        k[str(v)] = k.get(str(v), "") + pair
    return {"upm": upm, "cap": cap, "g": g, "k": k}


if __name__ == "__main__":
    kind, path = sys.argv[1], sys.argv[2]
    w = float(sys.argv[3]) if len(sys.argv) > 3 else None
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps({kind: build(path, w)}, ensure_ascii=False, separators=(",", ":")))
