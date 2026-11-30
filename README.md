# Vaagdevi Pattern Generator

An offline tool that makes on-brand Vaagdevi pattern backgrounds and shapes for social posts and banners. It exports SVG, PNG and JPG.

**Use it online:** open the GitHub Pages link for this repo.
**Use it offline:** download `vaagdevi-pattern-tool.html` and double-click it (Chrome or Edge). It needs no internet and no install.

## How to use
1. Pick a **size**: Instagram post, Instagram square, Story/Reel, LinkedIn, web banner or custom.
2. Pick a **style**:
   - **Informative:** curves along one edge, with space left for text.
   - **Reveal:** shapes that cross or split.
   - **Immersive:** a full-bleed pattern.
3. Pick a **colour** (Purple or Blue) and a background.
4. Press **Shuffle**, or click one of the variations on the right.
5. Fine-tune if needed: move (drag), resize, rotate, mirror, recolour.
6. **Export** PNG, JPG or SVG, or **Shape SVG/PNG** for a single shape on a transparent background.
7. **Save recipe** to keep a design. **Open recipe** reopens it from the saved file or from any SVG the tool exported.

## Brand rules the tool enforces
- Only the original band curves from the Figma brand guide are used, never redrawn (`brand-source/`).
- Shapes are scaled evenly only, never stretched or skewed.
- Colours come only from one 5-step ramp (Purple or Blue) plus white. The ramps are never mixed, and colours always run in order.
- No transparency, gradients or outlines.
- Automatic checks: text area kept clear, no curve points just touching the edge, no thin slivers, no visible straight band ends.

## Files
| File | What it is |
|---|---|
| `vaagdevi-pattern-tool.html` | The tool (a single self-contained file) |
| `index.html` | Redirects the Pages link to the tool |
| `brand-source/` | The original curve SVGs exported from Figma |
| `CONCEPT.md` | Concept, decisions, risks and build notes |
