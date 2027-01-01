# Shobha Holidays — Interactive Logo Colour Studio

A standalone, neutral single-page studio where clients can browse all **26 original A–Z logo concepts**, apply any of the **180 curated colour palettes** across 15 categories or pick any colour from the **built-in hexagonal spectrum & HSV colour picker**, click or tap individual logo regions to paint them, preview on light/dark/icon contexts and a **live two-sided visiting card**, and confirm + download the final recoloured artwork and colour specification.

## Setup and development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — starts the local Vite dev server.
- `npm run build` — outputs the static production bundle to `dist/`.
- `npm run preview` — previews the built `dist/` bundle locally.
- `npm run lint` — runs ESLint checks across the codebase.

## Imported source assets

All brand artwork and colour palettes come directly from the verified Shobha Holidays reference files:

- `references/original-logos/` — unmodified original SVGs extracted from `Shobha Holidays - A-Z Editable SVG Pack.zip`.
- `public/logos/A.svg` – `public/logos/Z.svg` — transparent prepared vector assets with `data-region` metadata.
- `src/data/logos.json` — all 26 concepts (`A` through `Z`, defaulting to `Q — Suitcase & mountains`) with verbatim vector geometry, standalone icon-only geometry, and named paintable regions (preserving fill vs stroke mappings and negative-space cutouts).
- `src/data/palettes.json` — all 180 curated palettes (`001`–`180`) across all 15 exact categories from `Shobha Holidays - Colour Selection Guide.pdf`.

## Built-in colour picker & visiting-card preview

- **Curated palettes / Colour picker switch:** Switch between the 180 curated PDF palettes and a full-spectrum picker featuring a 127-cell hexagonal SVG honeycomb + 13-step neutral ramp (140 flat swatches), continuous 2D Saturation/Brightness area, Hue slider, synchronised HEX & RGB inputs, browser native colour fallback, working palette slot replacement, recently used colours, and local custom palette saving. Choosing a colour never unexpectedly recolours the logo until a region is clicked (or explicit live-adjust mode is enabled).
- **Live visiting-card preview:** Dedicated **Visiting card** tab displaying front and back at the standard `90 × 55 mm` landscape ratio using the exact live SVG artwork, exact front tagline **Every Journey, A Story.**, verified contact details (`shobhaholidays.com` and `operations@shobhaholidays.com`), optional blank-by-default personal fields, independent card-only colour controls with WCAG contrast warnings, and separate front/back digital preview PNG exports.

## Extending or replacing palettes and logos

### Updating palettes (`src/data/palettes.json`)

Each entry follows:

```json
{
  "id": "025-atlantic-current",
  "number": "025",
  "name": "Atlantic Current",
  "category": "Trust & professionalism",
  "description": "Reliable, open and energetic.",
  "colours": ["#CBE7F5", "#102B46", "#FF5A36"],
  "colourNames": ["Glacier blue", "Midnight navy", "Vivid coral"]
}
```

Categories and counts in the palette library are derived automatically from `src/data/palettes.json`, preserving display order.

### Updating or adding logo concepts (`src/data/logos.json`)

Each concept entry in `src/data/logos.json` contains:

- `id`, `name`, `viewBox`, `iconViewBox`, `originalPalette`
- `regions`: array of `{ id, label, defaultSlot, originalColor }`
- `iconGroup` and `wordmarkGroup`: structured SVG element trees with exact original attributes and optional `fillRegion` / `strokeRegion` references.

When adding a new vector concept, keep its original file in `references/original-logos/`, strip any opaque background rectangle or unsafe attributes, map each logical paintable shape's `fillRegion` and/or `strokeRegion` to its region ID, and keep transparent cutouts unmodified.

## Confirming and exporting

Selecting **Confirm logo and colours** saves the active concept, region-colour map, and card preview settings locally in the browser (`localStorage`) and opens the confirmation summary with:

1. **Download SVG** — self-contained transparent vector SVG with literal HEX values embedded (no editor outlines or backdrop).
2. **Download PNG (2048px)** — high-resolution transparent PNG preserving the exact `640:260` aspect ratio via native Canvas + SVG Blob.
3. **Download Palette JSON** — concept ID, source palette metadata, active swatches, and exact region-to-HEX colour mapping.
4. **Copy HEX codes** — formatted text specification with manual-copy fallback if clipboard access is blocked.
5. **Swatch Card PNG** — optional branded colour specification sheet displaying the confirmed logo on light and dark panels alongside final HEX codes.
6. **Card Front PNG & Card Back PNG** — optional digital sRGB visiting-card previews (`1800 × 1100 px`), independent of the standalone transparent logo export.

Saved state is stored locally in each browser and is never automatically submitted or shared.

## Static deployment

Run `npm run build` and upload the generated `dist/` folder to any static hosting provider (Netlify, Vercel, Cloudflare Pages, GitHub Pages, or Nginx/S3). There is no backend, database, or external network dependency at runtime.
