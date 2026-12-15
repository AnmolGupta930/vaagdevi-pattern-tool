# Vaagdevi Pattern Generator: Concept and Risks

Status: built. Text and the new interface were added on 2026-12-04 (section 5c). Decisions are in section 0. Source: Figma "Dev-Canvas", Section 1 (node 1672-514).
The original curve SVGs pulled from Figma are saved in `brand-source/`. The Figma download links expire after 7 days; these local copies don't.

---

## 0. Decisions (confirmed 2026-11-30)
| # | Topic | Decision |
|---|---|---|
| 1 | Colours | The 10 ramp colours in 1.3 are correct. The only neutral is pure white `#FFFFFF`, used as a background. |
| 2 | Mixing / order | Purple and blue are **never mixed** in one design. The ramp order **may be flipped** (dark at the top). |
| 3 | Rotation | **Any angle** is allowed. |
| 4 | Output sizes | IG post 1080×1350 · IG square 1080×1080 · Story/Reel 1080×1920 · LinkedIn post 1200×1200 (assumed square; 1200×627 landscape could be added) · Web banner 1920×1080. Custom size is kept as an extra option. **No print sizes.** |
| 5 | Scope | **Backgrounds and shapes only.** There is no logo or photo. (Heading and body text were added on 2026-12-04.) "Shapes" means the motif can also be exported on its own with a transparent background. |
| 6 | Export | **SVG and PNG**, plus JPG for social, as in the original brief. There is no flattened SVG and no batch ZIP in v1. |
| 7 | Name | **Vaagdevi**. Used in the tool title and in file names (`vaagdevi_ig-post_informative_purple_s4821.png`). |

---

## 1. What the brand file actually contains

### 1.1 The core shape (the "band")
Every pattern is built from one primitive: a **band**, a horizontal strip whose top and bottom edges dip to a point at the centre, like an open book or a pair of wings.

- Each band is a closed path made of cubic Béziers. The **upper edge** is a shallow notch (about 70 units deep on a 213-wide band). The **lower edge** is a deeper cusp (about 137 units).
- There are **two band profiles**:
  - **Band A, sharp:** the lower edge ends in a sharp cusp. Bounding box is about 213 × 137.6.
  - **Band B, soft:** the lower edge has a softer, rounded notch. Bounding box is about 213 × 118.
- Bands are **stacked vertically** with a fixed step of about 48.4 units (roughly 35% of a band's height). They **overlap**, and each later band paints over the earlier one. The visible "stripes" are the parts of each band that aren't covered.

### 1.2 The two pattern recipes
| Recipe | Bands | Layering | Meaning (from the guide) |
|---|---|---|---|
| **Expanding Form** | 5, alternating A/B | light at the top, dark at the bottom, one colour per band | Growth / multiplication |
| **Extended Pattern** | 8, mixed A/B | uneven steps, colours repeat (light ×3, mid ×2, …) | Diversity / continuity |

Extended is the same geometry at a **uniform** scale of 0.889. I checked width and height: they shrink by the same ratio, so the bands are not stretched. Only the spacing and order change.

### 1.3 Colours (pulled from the vector fills)
| Step | Purple ramp | Blue ramp |
|---|---|---|
| 1 lightest | `#E0C4FF` | `#F6FCFD` |
| 2 | `#BC83FB` | `#C7ECFB` |
| 3 | `#8247E4` | `#8ACFEB` |
| 4 | `#551BB5` | `#50B7E1` |
| 5 darkest | `#1C1351` | `#1B80A9` |

The application frames also use white backgrounds and a deep-navy background (`#1C1351`, the same as purple step 5).

### 1.4 The three composition modes (how the band is *used*)
In the application frames the motif is **not tiled**. A few bands are scaled up 3–8×, rotated, mirrored and cropped by the frame:

- **Informative:** 1–3 huge bands sweep in from one edge or corner and leave a large calm area for text. Background is white or the lightest tint. Seen in the IG posts "Let's Build Your Futures Together" and "Learning that shapes lives".
- **Reveal:** two mirrored stacks overlap, or bands are cut by other bands ("Subtract" shapes in Figma), creating windows and lenses. Photos are placed inside these curved windows.
- **Immersive:** a full-bleed stack where the cusp points are the hero, either centred or entering from the top or bottom. No empty space.

Rotations in the frames are arbitrary angles (74.53°, −114.66°, −32.71°, 73.48°…), with horizontal flips.

### 1.5 Layout grid in the frames
Hidden "grid" layers show a 4:5 portrait artboard (1080 × 1350 IG post) with **50 px side margins** and an **88 px text/footer band** near the bottom. These can become the tool's safe-zone overlay.

---

## 2. The golden rule for the tool

> **Geometry is locked. Composition is free.**

**Allowed** (affine transforms that keep the curves exact):
- uniform scale (any size)
- rotation (any angle, or snapped; see the questions)
- horizontal or vertical mirroring
- translation, which includes cropping by the canvas edge
- choosing how many bands, which profile (A/B) and the stacking order
- assigning colours **only from one ramp**, following the ramp-order rules
- clipping one band by another (how the Reveal windows and "Subtract" shapes are made)

**Never allowed** (the tool must make these impossible, not just discouraged):
- non-uniform scaling or stretching (the most likely way to break the brand when switching from a 4:5 post to a 9:16 story or a 16:9 banner; the answer is always *crop, never stretch*)
- skew, perspective, or editing path nodes
- any hex value not in the palette, including colours created by **opacity or blend modes** (a 50% `#8247E4` over white is an off-brand colour)
- gradients, strokes, outlines, shadows
- re-drawing or re-fitting the curves (the path data is stored exactly as Figma exported it)

---

## 3. Tool concept

A **single self-contained `.html` file**: double-click it and it opens in Chrome or Edge with no internet and no install. All path data, palettes and code live inline in that file.

### 3.1 Screen layout
```
┌───────────────┬──────────────────────────────────┬──────────────┐
│ 1. PURPOSE    │                                  │ VARIATIONS   │
│  IG Post 4:5  │                                  │  ▢ ▢ ▢       │
│  IG Square    │        LIVE CANVAS (SVG)         │  ▢ ▢ ▢       │
│  Story 9:16   │   - drag to move the pattern     │  (click to   │
│  LinkedIn     │   - safe-zone / text overlay     │   load)      │
│  Web banner   │   - grid toggle                  │              │
│  A4 / Poster  │                                  │              │
│  Custom W×H   │                                  │              │
│ 2. MODE       │                                  │              │
│  Informative  │                                  │              │
│  Reveal       │                                  │              │
│  Immersive    │                                  │              │
│ 3. COLOUR     │                                  │              │
│  Purple│Blue  │                                  │              │
│  Background ▾ │                                  │              │
│ 4. TUNE       ├──────────────────────────────────┤              │
│  Scale ─●──   │ EXPORT: SVG · PNG · JPG          │              │
│  Angle ─●──   │  size 1× 2× 4× · Batch (×12)     │              │
│  Bands ─●──   │  Save / Load recipe (.json)      │              │
│  Flip ⇆ ⇅     │                                  │              │
│  🎲 Shuffle    │                                  │              │
└───────────────┴──────────────────────────────────┴──────────────┘
```

### 3.2 How generation works
1. **Purpose** sets the canvas size and safe zones.
2. **Mode** picks a *composition template*: a set of rules with ranges, not a fixed picture. For example, Informative means "bands anchored to one corner, cover 25–45% of the area, keep the text zone ≥ 50% clear".
3. **Shuffle** uses a seeded random number generator inside those ranges. The same seed always gives the same pattern, so any output can be recreated.
4. **Tune** sliders override individual values, and a lock icon on each one keeps it fixed during the next shuffle.
5. **Variations rail** shows about 9 shuffles at once to pick from.
6. **Export:**
   - **SVG:** the exact vector, with the recipe JSON stored in `<metadata>` so the file can be reopened in the tool.
   - **PNG/JPG:** the SVG is drawn to a canvas at 1×, 2× or 4×.
   - **Batch:** N variations exported as a ZIP. The ZIP writer is a small inline routine, so it stays offline.
   - File names hold the parameters: `ig-post_informative_purple_seed4821.jpg`.

### 3.3 Internal data model (kept separate so the brand can be updated without touching code)
```js
BRAND = {
  version: "1.0",
  palettes: { purple: [...5 hex], blue: [...5 hex], neutrals: [...] },
  bands:    { A: "<path d exactly from Figma>", B: "<path d>" },
  recipes:  { expanding: [{band:"A", y:0, color:1}, ...],
              extended:  [...] },
  modes:    { informative: {...rules}, reveal: {...}, immersive: {...} },
  formats:  { "ig-post": {w:1080,h:1350,safe:{...}}, ... }
}
```

### 3.4 Ideas for later versions (not v1)
- **Photo-in-shape** for the Reveal posts: drop a photo, and it is clipped inside a band window.
- **Text layer** with brand fonts (see the font issue below).
- **Logo lockup slot** placing the official logo SVG, untouched, in a fixed corner.
- **Brand lock / admin mode:** a password-free "designer" toggle that opens up extra freedom, with "safe mode" as the default.

---

## 4. Issues and risks to watch

### Brand fidelity
1. **Two slightly different masters.** The blue motif is exported 213.667 wide and the purple one 212.785, about 0.4% apart. They are probably the same curve at different scales, but the tool needs **one canonical band A and one band B**, normalised once and checked visually against Figma. This needs confirming.
2. **The Figma file has no variables or colour styles** (`get_variable_defs` returned nothing). The palette above was *inferred from fills*, so the brand team must confirm it, including:
   - the neutrals (white, the off-white lavender seen behind IG posts, text navy)
   - whether purple and blue may **ever be mixed** in one composition
   - whether ramp order is fixed (light→dark going down) or may be reversed
3. **The "Subtract" shapes in Reveal are boolean results** made in Figma, not the raw band. The tool can recreate them exactly with SVG `clipPath` and masks, so no new curves are invented. Some editors (Canva, older Illustrator, some print RIPs) handle clip paths poorly. Option: also offer a "flattened" SVG export, which needs a bundled geometry library (e.g. Paper.js, about 200 KB inline). See question 6.
4. **Stretching when the aspect ratio changes.** This must be blocked at code level: the transform function only accepts one scale value.
5. **Random ≠ good.** Unconstrained shuffling will produce ugly results: the cusp cropped off, thin slivers at the frame edge, bands nearly tangent to the edge, or the text zone covered. Guardrails needed:
   - the cusp is either clearly visible or clearly off-canvas (no "just touching")
   - each visible stripe has a minimum width (e.g. ≥ 2% of the canvas)
   - a coverage % range per mode
   - the safe/text zone stays clear (Informative)
   A curated set of starting presets per mode is safer than pure randomness.
6. **Free rotation vs snapped angles.** The examples use arbitrary angles. Does the brand want any angle, or a fixed set (e.g. 0, ±30, ±75, 180)?

### Rendering and export
7. **Hairline seams.** When two shapes meet edge-to-edge, browsers' anti-aliasing leaves a faint light line, which is worse after rotation and in JPG. The original design avoids this by *overlapping* bands. The tool must keep that overlap and never butt bands edge-to-edge. A clipped band also needs a tiny bleed past its clip.
8. **JPG damage to saturated purple.** JPG compression blurs colour edges, so `#551BB5` next to `#E0C4FF` gets fuzzy edges, and Instagram re-compresses on top of that. Export JPG at quality ≥ 0.92, recommend PNG for anything with fine stripes, and render 2× before downscaling to reduce jagged edges.
9. **No colour profile in browser exports.** Canvas output is untagged sRGB. That's fine for social and web, but **print (A4/poster) needs CMYK**, which a browser cannot produce. For print, the tool should export SVG (or a high-res PNG) and the hand-off goes through Illustrator or InDesign with brand CMYK values. The brand guide's CMYK equivalents are needed.
10. **Canvas size limits.** Chrome caps canvas at about 16,384 px per side and around 268 MP in total. A1 at 300 dpi (7016 × 9933) fits but 4× scale does not. Cap raster sizes and point print users to SVG.
11. **SVG portability.** Write plain attributes (`fill="#…"`) instead of CSS classes, add no filters and set an explicit `viewBox`, so the files open cleanly in Figma, Illustrator, Canva and PowerPoint.

### Offline / technical
12. **`file://` restrictions.** Opened from disk, Chrome blocks `fetch()` of local JSON and font files. Everything must be **inlined** in the one HTML file, with no separate `brand.json` loaded at runtime (or a manual "Load brand file" picker).
13. **Fonts.** If text is ever added, the brand fonts (a serif display face plus a sans, as in the posts) must be **licensed for embedding** and inlined as base64. Fonts also don't carry over when an SVG is drawn to a canvas unless they are embedded *inside* the SVG. Recommendation: **v1 makes backgrounds only, without text**, which matches the request.
14. **Browser support.** Target Chrome and Edge on Windows. Firefox and Safari should work, but their anti-aliasing differs a little.
15. **Batch ZIP without a library** is doable but is extra code. The alternative is downloading files one by one, which browsers will ask permission for after the first few.

### Process / governance
16. **Brand name.** The folder says *Vaagdevi*, the posts say *VISTAR*. Confirm which name goes in the tool, file names and metadata.
17. **Versioning.** When the brand team tweaks a colour, old recipes should still reopen. Store `brandVersion` in every exported SVG's metadata.
18. **Who is the user?** Designers want sliders and freedom. Social-media or marketing staff want 3 clicks and guaranteed-safe output. The default UI should serve the second group, with an "advanced" panel for the first.

---

## 5. How the decisions change the risk list
- **Resolved / no longer relevant:** #2 (palette confirmed), #3 (no flattened export, so clip paths are fine), #6 (any angle), #9 and #10 (no print, so no CMYK and no huge canvases; the largest size is 1920×1920 at 1×, 3840 at 2×), #13 (no fonts), #15 (no batch ZIP), #16 (name is Vaagdevi).
- **Still open, handled in the build:** #1 (one master band A/B), #4 (stretching blocked in code), #5 (guardrails for random results), #7 (seams), #8 (JPG quality), #11 (plain SVG), #12 (single inline file), #17 (version in metadata), #18 (simple default UI).
- **New, from decision 2:** flipping the ramp must flip the **whole** order; colours are never shuffled freely, so a stack always reads as a smooth light→dark (or dark→light) progression.
- **New, from decision 5:** a shape exported on a transparent background needs a tight `viewBox` around the visible bands, so it can be dropped into other layouts without extra empty space.
- **Assumption to check:** LinkedIn post size (square 1200×1200 vs landscape 1200×627).

## 5b. Build notes (v1, 2026-11-30)
- **Tool:** `vaagdevi-pattern-tool.html`, one file with no internet or install needed. Open it in Chrome or Edge.
- **Geometry check:** the tool's two master bands (A = Figma "Vector", B = "Vector_3") are byte-for-byte copies of the Figma path data. Every band in the four Figma motifs (purple and blue, Expanding and Extended) equals a master band, moved and uniformly scaled, to within 0.003% of its width (Figma's own rounding).
- **Hairline gaps found in the source artwork:** where a soft band (B) meets the sharp band below it, the original curves leave a sliver up to 0.85 units wide at the cusp. It's invisible at guide size, but shows as a background line once scaled up for posts. The fix is a hidden "seam fill" layer: copies of each band, nudged 1.2 units down, painted under the stack. Every visible edge is still an original curve. Tested: 0 gaps remain, and the seam layer never shows outside the stack.
- **Extra guardrails added after visual review:**
  - Informative needs at least 2 visible colours, and a cusp on or near the canvas (otherwise the curve looks like a straight slab).
  - Immersive needs at least 3 colours.
  - A band's straight cut end must never show, except in the Reveal "split" layout, which uses it on purpose as in the Figma frame.
- **Paint order:** lower bands are painted over upper ones. Figma's layer order differs for one band, which only decides which colour sits in the sub-unit overlaps, not the shapes.
- **Test results:** 360/360 generated designs (3 styles × 5 sizes × 2 colours × 12 seeds) pass every check, in 66 ms or less each. Exports: SVG valid, PNG/JPG at the correct size, sampled pixels 100% brand colours, raster matches vector geometry, and the recipe round-trips through SVG metadata.

## 5c. Text and new interface (2026-12-04)
- **Type, from Figma frame 1732:2436 (1080 px wide):** heading Marcellus 94.769 px, line height 0.9, tracking −3%, `#1C1351`. Body Onest 40.597 px, line height 1.25, tracking −2%, `#151515`. Both fonts use the SIL Open Font License, so they can be embedded.
- **Text is exported as outlines**, so it looks the same in every app with no fonts installed. It can't be retyped in Figma or Illustrator; reopen the SVG in this tool to edit the words.
- **No ₹ sign:** neither font has one. The tool shows a warning.
- **Not added:** the example frame also uses an off-white background and a purple outside the 10 confirmed colours.
- **Interface:** layout, panels, sliders and transitions follow light-stroke-rail.vercel.app, from its measured styles.
- **Same number, same design:** a design number now always gives the same result for the same settings and text. Numbers from v1 can give a different design; saved v1 files still open unchanged.
- **Correction to 5b:** only three of the four Figma motifs had been compared at that point. The fourth (blue Extended) has now been checked and matches within 0.0023%.
- **Test results:** 480/480 designs (3 styles × 5 sizes × 2 colours × 8 seeds, with and without text) pass every check.

## 5d. All cards, images and logo (2026-12-15)
- **All cards:** 22 templates in 5 groups (Social 7, Covers 6, Banners 3, Signage 2, Print 4), laid out from the Figma file Dev-Canvas, section 1827:1345. Each card is generated with the current style, colours and design number. If that number gives a card with brand warnings, the tool tries up to two more numbers and keeps the cleanest. Clicking a card loads it for editing at its own size.
- **Not included:** the lanyard (3402 × 76) and photo frames (such as the ID card photo).
- **Fonts in templates:** Figma's Larken italic accent words (a paid font) are set in Marcellus. Two more Onest weights were embedded as outlines: Title (500) and Label (700, capitals).
- **Logo:** the lockup (node 1827:1771) and the mark (node 1732:2465), exact vectors in `brand-source/`.
- **Image:** resized to at most 2400 px. It is embedded in saved files and SVGs, but kept out of the undo history to save memory.
- **Clear space:** the generator now keeps a separate box clear around each text block and the logo, instead of one big box. Overlap is scored by how much, not just yes or no. Informative's 18% minimum pattern size drops to as low as 8% as text and logo fill the canvas.
- **Readable on photos:** text and logo colours are checked against the photo pixels under them, including the colour wash.
- **Test results:** 44 template cards (22 × 2 numbers) in purple Informative: 39 with no warnings, 5 with only "one colour shows". Blue Informative: 19/22 clean. Reveal (purple) and Immersive (blue): 11/11 sampled templates clean in each. Image (background and in-shape), logo drag and resize, undo, PNG = preview, SVG and JSON round trips, phone width: all pass, no console errors.

## 6. Build phases
1. **Core engine:** normalise bands A and B, render the Expanding and Extended recipes matched against Figma, export SVG/PNG/JPG.
2. **Formats + modes:** the 5 size presets plus custom, the three mode templates with guardrails, safe-zone overlays, white or tinted background.
3. **Generation UX:** seeded shuffle, locks, ramp flip, the variations rail, saving/loading recipes.
4. **Shape export + polish:** motif-only export with a transparent background, file naming, final check against the Figma frames.
