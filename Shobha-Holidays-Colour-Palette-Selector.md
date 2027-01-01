# Shobha Holidays | Colour Palette Selector

## 1. Objective

Build a polished, simple, interactive brand-colour selector for Shobha Holidays. The clients must be able to explore colour combinations, apply them instantly to a travel website preview, adjust individual colours, and export a selected palette.

Shobha Holidays serves Indian and international travellers and works with travel-agency partners. The colours should support a trustworthy, contemporary travel brand without limiting it to a single region or age group.

This is a separate, standalone design tool, not the production travel website. The purpose is colour selection, not collecting votes or making a final brand decision automatically.

## 2. Technology and scope

- React with plain JavaScript and JSX.
- Vite for the build and development server.
- Tailwind CSS for layout, spacing, typography and responsive design.
- CSS custom properties for colours that change at runtime.
- React built-in state and effects; browser localStorage, Clipboard and Canvas APIs as needed.
- Static JSON data and locally stored preview assets.
- No Next.js, TypeScript, backend, API server, database, authentication, voting, collaboration or analytics.
- No unnecessary routing, global state libraries, UI frameworks, animation frameworks or dependencies. Use a single page.

Inspect the existing workspace first. If it is empty, scaffold a Vite React JavaScript project and configure Tailwind using the official instructions appropriate to the installed version. Do not upgrade or replace existing tooling without necessity.

## 3. Client experience

The basic flow is:

1. Browse curated colour palettes.
2. Choose one and see the same website instantly recoloured.
3. Adjust colours or switch their roles, if desired.
4. Check how the selection looks on desktop and mobile.
5. Copy or download the final colours.

A non-technical client should be able to complete the flow without instructions. Make the colour combinations the focus.

### Desktop workspace

Use a neutral, off-white application interface which does not change colours when the preview changes. Keep the toolbar compact and restrained.

- **Header:** Shobha Holidays, "Colour palette selector", reset and export actions.
- **Left panel:** a category filter, search, palette count and a scrollable grid of palette cards. Each card displays its three swatches, name and selection indicator.
- **Centre:** a live preview, desktop/mobile toggle and a small label identifying the current palette.
- **Right panel:** three editable colour roles, their HEX values, copy buttons, contrast results, shuffle and export.
- Use a responsive grid with a flexible preview width. Do not let panels create horizontal page overflow.

On tablet, combine the selector and controls into a compact panel. On phones, use clear "Palettes", "Preview" and "Edit" tabs or stacked panels; keep the selected palette and export accessible. The miniature website must adapt to its own preview container width, not simply the browser viewport.

### Visual direction

- Professional editorial design, not a generic AI dashboard. Neutral application chrome, careful spacing, readable type, clear hierarchy.
- Use Plus Jakarta Sans if available locally, or a sensible system font fallback.
- No gradients, glassmorphism, heavy shadows, decorative blobs, excessive rounded corners or gratuitous animations.
- Focus-visible states, keyboard navigation, accessible controls and touch-friendly hit areas.
- Avoid conveying travel identity through stock icons. Do not generate new logos. If an approved logo asset is supplied, use it unchanged in every preview. Otherwise use a restrained text wordmark.
- The travel preview should use the same real, licensed travel photograph, typography, copy, spacing and layout for all palettes. Do not invent awards, reviews, prices or company credentials.

## 4. Palette library

Use the previously prepared Shobha Holidays colour selection guide (180 palettes in 15 categories) as the source of truth when provided. Extract the names, categories and HEX values accurately; preserve the original combinations and avoid duplicates. The app should work with any number of valid entries.

Do not claim all 180 have been imported unless the source has actually been supplied and the entries have been checked. If the guide is missing, create a clearly labelled starter library using the known combinations below, and document how to add the full library.

Suggested browsing categories include Premium & Luxury, Adventure, Vibrant & Youthful, Trust & Professional, Nature & Sustainability, Warm & Welcoming, Editorial & Minimal, Coastal & Tropical, Urban & Modern and Heritage. Keep the original guide's categories when importing it.

Use the two grounding colours plus one contrasting accent principle. Avoid arbitrary random combinations which sacrifice usability.

### Data structure

Store data in `src/data/palettes.json`. Each record uses a stable ID and three role-based colours:

```json
[
  {
    "id": "travel-bolder",
    "name": "Travel Bolder",
    "category": "Adventure",
    "description": "Bold contrast with an energetic travel accent.",
    "primary": "#06193D",
    "secondary": "#A8D7F7",
    "accent": "#F4F500"
  },
  {
    "id": "earthy",
    "name": "Earthy",
    "category": "Nature & Sustainability",
    "description": "Rich earthy colours with a warm accent.",
    "primary": "#07281C",
    "secondary": "#AA5B2B",
    "accent": "#DA6119"
  },
  {
    "id": "premium",
    "name": "Premium",
    "category": "Premium & Luxury",
    "description": "Deep burgundy balanced with pale green and warm cream.",
    "primary": "#65001B",
    "secondary": "#E6F3E2",
    "accent": "#EBC0B0"
  }
]
```

The three colours above are examples from the design discussion, not the final selected brand identity. Validate every HEX value, normalize to uppercase six-digit format and detect repeated exact combinations by normalized role values.

Palette cards show a short impression in ordinary language, not unsupported claims about colour psychology.

## 5. Palette editor and interactions

- Selecting a library card replaces the current preview colours immediately.
- Display primary (main brand surfaces), secondary (supporting surfaces), and accent (highlights and actions). Include their HEX codes.
- Each colour has a labelled native colour picker and editable HEX field. Accept valid six-digit HEX values with or without a leading #. Do not update the live preview with incomplete/invalid text; show a short inline error and keep the last valid value.
- Allow swapping any two colour roles or shuffling the three colours without modifying the original library. Offer a separate "Random palette" action to select another curated combination.
- Clearly identify a manually customised palette. Reset to the original selected palette; provide a separate restore-default action if useful.
- Copy an individual HEX value or the entire palette. Show a brief accessible confirmation and handle clipboard denial gracefully.
- Download the selected palette as a PNG swatch card showing each colour's role and HEX, and as JSON for reuse in the website. Use the browser Canvas and Blob APIs rather than installing export libraries.
- Remember the last selected palette, custom colour values, and optional user-saved palettes in localStorage. Validate restored data; fall back safely if storage is absent, corrupt or unavailable. Saved selections are local to the browser, not shared between clients.
- Category, search and preview mode remain simple UI state. Include a clear empty state when no results match.
- Do not include votes, rankings, approval workflows, accounts or unrelated features.

## 6. Live travel website preview

Create one reusable, realistic mockup that represents the planned Shobha Holidays public site:

- Navigation with the wordmark and destinations, tour packages, brochures and enquiry links.
- Editorial travel hero with an approved or licensed photograph, short heading and primary/secondary actions.
- A compact destination/package section, including a card, a text area, an example action and a border.
- Simple enquiry form example and footer.

Use neutral surfaces as a constant baseline; map the selected colours to real UI roles: navigation and footer, headings and links where legible, supporting sections, active indicators, primary actions and accents. The same colour mapping applies to every palette. A bright yellow accent should not automatically receive white text.

The preview is illustrative, not a booking system. Do not add fake routes or forms that submit anywhere. Clearly identify any sample text as preview content.

Desktop and mobile modes must use actual responsive layouts. The mobile preview should reflow its navigation, cards and forms at a narrow container width rather than shrinking the desktop view.

### Runtime colour implementation

Scope custom properties to the preview container only. For example:

```jsx
<section
  style={{
    "--brand-primary": palette.primary,
    "--brand-secondary": palette.secondary,
    "--brand-accent": palette.accent,
    "--on-primary": onPrimary,
    "--on-secondary": onSecondary,
    "--on-accent": onAccent
  }}
  className="preview-container"
>
  <TravelPreview />
</section>
```

Use CSS variables through CSS or static Tailwind arbitrary-value utilities such as `bg-[var(--brand-primary)]`. Avoid dynamically constructed Tailwind classes such as `bg-[${palette.primary}]`, because build-time scanning may not generate them. Use ordinary Tailwind classes for all other styles.

### Contrast checks

Implement a small JavaScript utility for sRGB relative luminance and WCAG contrast ratio. Compare candidate foregrounds (#FFFFFF and #171717) and choose the higher-contrast text colour for filled brand elements. If neither meets the target, use pure black as an alternative or flag the combination.

Show results for actual UI colour pairs, especially button labels, navigation text, body/link text and key boundaries:

- Normal text: at least 4.5:1.
- Large text: at least 3:1.
- Essential control boundaries and graphical indicators: at least 3:1 against adjacent colours when required.

Label failures with a plain explanation and suggest adjusting the text or background. Do not silently change the chosen brand colours to force a pass. These checks cover colour contrast only, not full accessibility certification.

## 7. Project structure

Keep the structure small and page/feature oriented. Use JSX for components and JavaScript for helpers.

```
src/
  main.jsx
  App.jsx
  index.css
  data/
    palettes.json
  features/
    palette-selector/
      PaletteSelector.jsx
      PaletteLibrary.jsx
      PaletteCard.jsx
      PaletteEditor.jsx
      TravelPreview.jsx
      paletteUtils.js
      exportPalette.js
public/
  images/
    travel-hero.jpg
    destination-1.jpg
    destination-2.jpg
README.md
package.json
```

This is a guideline, not a requirement to create empty files. Keep tiny components and helpers near their parent if extracting them adds more complexity than it removes.

Use React state in PaletteSelector; pass props to the library, preview and editor. Derive current colours, contrast results and filtered palettes from state. Avoid duplicate state, wrapper components, unnecessary memoisation, generic repositories/services, custom hooks used only once, or multiple layers of abstractions.

## 8. Implementation order

1. Inspect project, confirm source data and image assets, and set up React/Vite/Tailwind.
2. Create and validate the palette dataset.
3. Build the neutral responsive shell and palette library.
4. Build the reusable travel preview and CSS-variable colour mapping.
5. Add editing, role swapping, random selection, reset, filtering and keyboard support.
6. Add contrast checks, persistence, copying and PNG/JSON export.
7. Verify functionality, responsive layout, documentation and production build.

Work in small, readable increments. Do not add a feature just because it is technically possible. Comments should explain non-obvious decisions, not repeat code.

## 9. Acceptance criteria

Before handing over, confirm:

- The app runs as a React JavaScript project using Tailwind and Vite.
- Every supplied valid palette is available, categorised and selectable.
- The displayed swatches match their stored HEX values.
- Selecting, editing, swapping and shuffling updates the preview immediately.
- Invalid HEX values never break the preview.
- The original library remains unchanged when a client edits a colour.
- Search/filter/reset work and empty states are readable.
- Desktop and mobile previews reflow correctly.
- Text contrast results reflect the actual foreground/background values, not arbitrary scores.
- Copy, JSON download and PNG download work and contain exactly the selected colours and roles.
- Refresh restores the last valid selection; corrupted storage does not crash the app.
- No unwanted horizontal overflow at 360px, 390px, 768px, 1024px and 1440px viewport widths.
- Keyboard navigation, labels, focus indicators and accessible controls work.
- No runtime console errors, broken assets or unnecessary network calls.
- `npm run build` succeeds. Run the configured lint command if available.
- Review desktop and mobile screenshots; make visual corrections rather than accepting the build alone.
- README explains setup, adding palettes, changing preview imagery, exporting colour selections and static hosting.

Deliver a working static build that can be hosted as a separate single-page tool. Do not deploy or make any paid service changes without approval.
