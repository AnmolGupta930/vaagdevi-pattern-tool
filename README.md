# Vaagdevi Pattern Generator

An offline tool that makes on-brand Vaagdevi pattern backgrounds, shapes, text and finished layouts (social posts, covers, banners, signage and print). It exports SVG, PNG and JPG.

**Use it online:** open the GitHub Pages link for this repo.
**Use it offline:** download `vaagdevi-pattern-tool.html` and double-click it (Chrome or Edge). It needs no internet and no install.

## How to use
1. Pick a **style**, **colour** and background in the left panel. Pick the **size** under the canvas.
2. Press **Shuffle**, or click one of the variations.
   - Or press **All cards**: 18 exact designs from the Figma file (9 Instagram posts, 5 brand banners and 4 LinkedIn and Facebook covers, in your palette and with your image). The swan and Saraswati are the brand mascots: they keep their own colours in every palette. Where a card takes an image, a gray striped area marks the spot until you upload one. You can also fill that area with a palette colour under **Image**. Click one to edit it. The status chip also checks the team copy rules (heading case, one header font, one copy colour, no full stops, VISTAR as the logo).
3. Add text with **Heading**, **Title**, **Body** or **Label** in the right panel:
   - Drag to move it. It snaps to margins, the centre and other text (hold Alt to switch that off).
   - Double-click to type. Drag the right edge for width, or the corner for size.
   - To highlight words, select them in the text box and press **Highlight words**. The tool draws the box behind them and keeps it on those words as you edit. Pick the box colour under it: one colour for every highlight in the design.
   - Text stays when you shuffle, and new designs leave clear space around it in the Informative style.
4. Optional extras in the right panel:
   - **Image:** upload a photo (or drop it on the canvas). Show it as the background or inside a shape. Set fill or fit, zoom, position, and a colour wash in a brand colour.
   - **Logo:** add the full logo or the mark. Drag it, resize it from the corner, and pick a colour (Auto picks a readable one).
5. Fine-tune shapes if needed: drag them, or use the **Shape** controls.
6. Press **Export** for PNG, JPG or SVG, or for a single shape on its own.

The **…** menu saves a design (with its image) and opens it again later. It also opens any SVG the tool exported. Ctrl+Z undoes. The last image you used is kept after a reload if the browser has room for it (about 5 MB).

## Brand rules the tool enforces
- Only the original band curves from the Figma brand guide are used, never redrawn (`brand-source/`).
- Shapes are scaled evenly only, never stretched or skewed.
- Colours come only from one 5-step ramp (Purple or Blue) plus white. The ramps are never mixed, and colours always run in order.
- Headings are always Marcellus; titles, body and labels are always Onest, with the sizes and spacing from the Figma examples.
- The logo is the exact vector from the Figma file, scaled evenly only.
- No transparency, gradients or outlines on the pattern. (A photo's colour wash is the only see-through layer.)
- Automatic checks: text and logo readable (also on photos), text not overlapping, text and logo kept clear of the pattern, no curve points just touching the edge, no thin slivers, no visible straight band ends.

## Files
| File | What it is |
|---|---|
| `vaagdevi-pattern-tool.html` | The tool (a single self-contained file) |
| `index.html` | Redirects the Pages link to the tool |
| `brand-source/` | The original curve and logo SVGs exported from Figma |
| `fonts/` | Marcellus and Onest with their licences (already built into the tool, no install needed) |
| `CONCEPT.md` | Concept, decisions, risks and build notes |
| `src/` | Source of the tool, split into parts |
| `tools/build.js` | Rebuilds the tool from `src/`: `node tools/build.js` |
| `tools/figma_cards.py` | Rebuilds `src/figma_art.json` (the exact Figma cards) from layer data read from the Figma file |
| `tools/build_fonts.py` | Rebuilds glyph outlines for `src/fontdata.json` (needs fontTools) |
