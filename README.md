# Vaagdevi Pattern Generator

An offline tool that makes on-brand Vaagdevi pattern backgrounds, shapes and text for social posts and banners. It exports SVG, PNG and JPG.

**Use it online:** open the GitHub Pages link for this repo.
**Use it offline:** download `vaagdevi-pattern-tool.html` and double-click it (Chrome or Edge). It needs no internet and no install.

## How to use
1. Pick a **style**, **colour** and background in the left panel. Pick the **size** under the canvas.
2. Press **Shuffle**, or click one of the variations.
3. Add text with **Heading** or **Body** in the right panel:
   - Drag to move it. It snaps to margins, the centre and other text (hold Alt to switch that off).
   - Double-click to type. Drag the right edge for width, or the corner for size.
   - Text stays when you shuffle, and new designs leave clear space around it in the Informative style.
4. Fine-tune shapes if needed: drag them, or use the **Shape** controls.
5. Press **Export** for PNG, JPG or SVG, or for a single shape on its own.

The **…** menu saves a design and opens it again later. It also opens any SVG the tool exported. Ctrl+Z undoes.

## Brand rules the tool enforces
- Only the original band curves from the Figma brand guide are used, never redrawn (`brand-source/`).
- Shapes are scaled evenly only, never stretched or skewed.
- Colours come only from one 5-step ramp (Purple or Blue) plus white. The ramps are never mixed, and colours always run in order.
- Headings are always Marcellus and body text is always Onest, with the sizes and spacing from the Figma example.
- No transparency, gradients or outlines.
- Automatic checks: text readable and not overlapping, text area kept clear, no curve points just touching the edge, no thin slivers, no visible straight band ends.

## Files
| File | What it is |
|---|---|
| `vaagdevi-pattern-tool.html` | The tool (a single self-contained file) |
| `index.html` | Redirects the Pages link to the tool |
| `brand-source/` | The original curve and logo SVGs exported from Figma |
| `fonts/` | Marcellus and Onest with their licences (already built into the tool, no install needed) |
| `CONCEPT.md` | Concept, decisions, risks and build notes |
