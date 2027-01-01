export const STORAGE_KEY = 'shobha-holidays-logo-studio:v1';
export const MAX_HISTORY = 40;
export const MAX_RECENT_COLOURS = 12;
export const DEFAULT_CONCEPT_ID = 'Q';
export const DEFAULT_PALETTE_ID = '025-atlantic-current';

export const VISITING_CARD_TAGLINE = 'Every Journey, A Story.';
export const VISITING_CARD_WEBSITE = 'shobhaholidays.com';
export const VISITING_CARD_EMAIL = 'operations@shobhaholidays.com';

export const DEFAULT_CARD_SETTINGS = {
  variant: 'light',
  background: '#FFFFFF',
  text: '#102B46',
  accent: '#FF5A36',
  contact: {
    name: '',
    designation: '',
    phone: '',
    address: '',
  },
};

export const NEUTRAL_RAMP = [
  '#FFFFFF',
  '#F5F5F4',
  '#E7E5E4',
  '#D6D3D1',
  '#A8A29E',
  '#78716C',
  '#57534E',
  '#44403C',
  '#292524',
  '#1C1917',
  '#14171C',
  '#0A0A0A',
  '#000000',
];

const HEX_REGEX = /^#?([0-9A-Fa-f]{6})$/;

export function normalizeHex(value) {
  if (typeof value !== 'string') return null;
  const match = HEX_REGEX.exec(value.trim());
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

export function isValidHex(value) {
  return normalizeHex(value) !== null;
}

export function slugify(text) {
  return (
    String(text || 'logo')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'logo'
  );
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return { r: 0, g: 0, b: 0 };
  const intVal = parseInt(normalized.slice(1), 16);
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

export function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
  const toByte = (n) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/**
 * Converts RGB (0-255) to HSV ({ h: 0-360, s: 0-100, v: 0-100 }).
 */
export function rgbToHsv(r, g, b) {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;

  return {
    h: Math.round(h) % 360,
    s: Math.round(s),
    v: Math.round(v),
  };
}

/**
 * Converts HSV ({ h: 0-360, s: 0-100, v: 0-100 }) to RGB (0-255).
 */
export function hsvToRgb(h, s, v) {
  const hh = ((Number(h) % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, Number(s))) / 100;
  const vn = Math.max(0, Math.min(100, Number(v))) / 100;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hh < 60) {
    r1 = c;
    g1 = x;
  } else if (hh < 120) {
    r1 = x;
    g1 = c;
  } else if (hh < 180) {
    g1 = c;
    b1 = x;
  } else if (hh < 240) {
    g1 = x;
    b1 = c;
  } else if (hh < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hexToHsv(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}

export function hsvToHex(h, s, v) {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

/**
 * Generates a 127-cell hexagonal spectrum honeycomb (axial radius 6) arranged
 * radially by hue with coordinated pastel -> vivid -> rich deep colour rings.
 */
export function generateHexHoneycomb(rings = 6, cellRadius = 11.5) {
  const cells = [];
  const sqrt3 = Math.sqrt(3);

  // Ring styling: pale tints near centre, saturated midtones in middle, rich deep shades outside
  const ringProfile = [
    { s: 0, v: 100 }, // ring 0: pure white centre
    { s: 22, v: 98 }, // ring 1: soft tints
    { s: 45, v: 96 }, // ring 2: airy pastels
    { s: 72, v: 94 }, // ring 3: clear brights
    { s: 90, v: 88 }, // ring 4: full spectrum
    { s: 86, v: 66 }, // ring 5: medium-deep brand tones
    { s: 82, v: 42 }, // ring 6: rich deep anchoring shades
  ];

  for (let q = -rings; q <= rings; q += 1) {
    const rMin = Math.max(-rings, -q - rings);
    const rMax = Math.min(rings, -q + rings);
    for (let r = rMin; r <= rMax; r += 1) {
      const sCoord = -q - r;
      const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(sCoord));

      // Pointy-top axial-to-pixel conversion
      const cx = cellRadius * sqrt3 * (q + r / 2);
      const cy = cellRadius * 1.5 * r;

      let hex = '#FFFFFF';
      let label = 'White (#FFFFFF)';

      if (dist > 0) {
        const angleRad = Math.atan2(cy, cx);
        const hue = ((angleRad * 180) / Math.PI + 360) % 360;
        const prof = ringProfile[Math.min(dist, ringProfile.length - 1)];
        hex = hsvToHex(hue, prof.s, prof.v);
        label = `${describeHue(hue)} (${hex})`;
      }

      cells.push({
        id: `hex-${q}-${r}`,
        q,
        r,
        dist,
        cx,
        cy,
        hex,
        label,
      });
    }
  }

  return cells;
}

function describeHue(hue) {
  const h = ((hue % 360) + 360) % 360;
  if (h < 15 || h >= 345) return 'Red';
  if (h < 42) return 'Orange';
  if (h < 68) return 'Yellow';
  if (h < 150) return 'Green';
  if (h < 195) return 'Teal';
  if (h < 255) return 'Blue';
  if (h < 295) return 'Violet';
  return 'Magenta';
}

export const HEX_HONEYCOMB_CELLS = generateHexHoneycomb(6, 11.5);

/**
 * WCAG 2.1 sRGB relative luminance & contrast ratio.
 */
export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA, hexB) {
  const lA = getRelativeLuminance(hexA);
  const lB = getRelativeLuminance(hexB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastTextForHex(hex) {
  const whiteRatio = getContrastRatio('#FFFFFF', hex);
  const darkRatio = getContrastRatio('#171717', hex);
  return whiteRatio >= darkRatio ? '#FFFFFF' : '#171717';
}

/**
 * Checks visiting card readability (tagline/contact text + logo wordmark vs card bg)
 * without ever modifying logo colours.
 */
export function evaluateCardContrast(cardBg, cardText, logoWordmarkHex) {
  const textRatio = getContrastRatio(cardText, cardBg);
  const logoRatio = getContrastRatio(logoWordmarkHex, cardBg);

  const textLow = textRatio < 4.5;
  const logoLow = logoRatio < 3.0;

  const whiteLogoRatio = getContrastRatio(logoWordmarkHex, '#FFFFFF');
  const darkLogoRatio = getContrastRatio(logoWordmarkHex, '#14171C');
  const recommendedBg =
    whiteLogoRatio >= darkLogoRatio ? '#FFFFFF' : '#14171C';
  const recommendedText =
    recommendedBg === '#FFFFFF' ? '#171717' : '#F5F5F4';

  return {
    textRatio,
    logoRatio,
    textLow,
    logoLow,
    hasWarning: textLow || logoLow,
    recommendedBg,
    recommendedText,
  };
}

/**
 * Returns a map of { [regionId]: hex } using each logo region's original vector colour.
 */
export function getOriginalRegionColours(logo) {
  const map = {};
  for (const region of logo.regions) {
    map[region.id] = region.originalColor.toUpperCase();
  }
  return map;
}

/**
 * Applies a 3-colour array [slot0, slot1, slot2] to a logo's regions via defaultSlot.
 */
export function applyPaletteToLogo(logo, paletteColours) {
  const map = {};
  for (const region of logo.regions) {
    const slot = Number.isInteger(region.defaultSlot) ? region.defaultSlot : 1;
    const raw = paletteColours[slot] || paletteColours[1] || paletteColours[0];
    map[region.id] = normalizeHex(raw) || region.originalColor;
  }
  return map;
}

export function areRegionMapsEqual(logo, mapA, mapB) {
  if (!mapA || !mapB) return false;
  return logo.regions.every(
    (region) =>
      normalizeHex(mapA[region.id]) === normalizeHex(mapB[region.id])
  );
}

export function createInitialConceptEntry(logo, initialPalette) {
  const regionColours = initialPalette
    ? applyPaletteToLogo(logo, initialPalette.colours)
    : getOriginalRegionColours(logo);

  const paletteColours = initialPalette
    ? [...initialPalette.colours]
    : [...logo.originalPalette];

  const paletteId = initialPalette ? initialPalette.id : null;

  const snapshot = {
    regionColours,
    paletteId,
    paletteColours,
  };

  return {
    ...snapshot,
    history: [snapshot],
    historyIndex: 0,
  };
}

export function pushConceptSnapshot(entry, nextSnapshot) {
  const baseHistory = entry.history.slice(0, entry.historyIndex + 1);
  const trimmed =
    baseHistory.length >= MAX_HISTORY
      ? baseHistory.slice(baseHistory.length - MAX_HISTORY + 1)
      : baseHistory;
  const nextHistory = [...trimmed, nextSnapshot];

  return {
    ...nextSnapshot,
    history: nextHistory,
    historyIndex: nextHistory.length - 1,
  };
}

export function summarizeUsedColours(logo, regionColours) {
  const groups = new Map();
  for (const region of logo.regions) {
    const hex = normalizeHex(regionColours[region.id]) || region.originalColor;
    if (!groups.has(hex)) {
      groups.set(hex, { hex, regions: [] });
    }
    groups.get(hex).regions.push({ id: region.id, label: region.label });
  }
  return Array.from(groups.values());
}

export function pushRecentColour(list, hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return list;
  const filtered = list.filter((item) => item !== normalized);
  return [normalized, ...filtered].slice(0, MAX_RECENT_COLOURS);
}

export function createCustomPaletteId(name) {
  return `custom-${slugify(name)}-${Date.now()}`;
}

export function pickRandomCuratedPalette(palettes, excludeId) {
  const pool = palettes.filter((p) => p.id !== excludeId);
  if (pool.length === 0) return palettes[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Resolves paired Front & Back card colours from cardSettings + current palette,
 * supporting two-tone Light / Dark business card presets or custom card colours.
 */
export function resolveCardFaceStyles(cardSettings, paletteColours) {
  const lightTint = normalizeHex(paletteColours?.[0]) || '#EBF3F8';
  const darkTone = normalizeHex(paletteColours?.[1]) || '#102B46';
  const accentTone = normalizeHex(paletteColours?.[2]) || '#FF5A36';

  if (cardSettings.variant === 'custom') {
    const backBg = cardSettings.backBackground || darkTone;
    return {
      frontBg: cardSettings.background,
      frontText: cardSettings.text,
      frontAccent: cardSettings.accent,
      backBg,
      backText: cardSettings.backText || getContrastTextForHex(backBg),
      backAccent: cardSettings.accent,
    };
  }

  if (cardSettings.variant === 'dark') {
    return {
      frontBg: darkTone,
      frontText: lightTint,
      frontAccent: accentTone,
      backBg: '#FFFFFF',
      backText: darkTone,
      backAccent: accentTone,
    };
  }

  return {
    frontBg: lightTint,
    frontText: darkTone,
    frontAccent: accentTone,
    backBg: darkTone,
    backText: '#FFFFFF',
    backAccent: accentTone,
  };
}

export function loadStudioStorage(logos, palettes) {
  const logoMap = new Map(logos.map((l) => [l.id, l]));
  const paletteMap = new Map(palettes.map((p) => [p.id, p]));

  const defaultLogo = logoMap.get(DEFAULT_CONCEPT_ID) || logos[0];
  const defaultPalette = paletteMap.get(DEFAULT_PALETTE_ID) || palettes[0];

  const fallback = {
    selectedLogoId: defaultLogo.id,
    conceptEntries: {
      [defaultLogo.id]: createInitialConceptEntry(defaultLogo, defaultPalette),
    },
    confirmedSelection: null,
    recentColours: ['#FF5A36', '#102B46', '#CBE7F5'],
    savedPalettes: [],
    cardSettings: {
      ...DEFAULT_CARD_SETTINGS,
      contact: { ...DEFAULT_CARD_SETTINGS.contact },
    },
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    // Validate locally saved custom palettes first so selected palette IDs can reference them
    const savedPalettes = [];
    if (Array.isArray(parsed.savedPalettes)) {
      for (const item of parsed.savedPalettes) {
        if (!item || typeof item !== 'object') continue;
        const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : '';
        const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : '';
        if (
          id &&
          name &&
          Array.isArray(item.colours) &&
          item.colours.length === 3 &&
          item.colours.every(isValidHex)
        ) {
          savedPalettes.push({
            id,
            number: 'CUS',
            name,
            category: 'Saved custom palettes',
            description: 'Custom palette saved locally in this browser.',
            colours: item.colours.map(normalizeHex),
            colourNames: ['Slot 1', 'Slot 2', 'Slot 3'],
            isSavedLocal: true,
          });
        }
      }
    }

    const allPaletteIds = new Set([
      ...paletteMap.keys(),
      ...savedPalettes.map((p) => p.id),
    ]);

    const selectedLogoId = logoMap.has(parsed.selectedLogoId)
      ? parsed.selectedLogoId
      : defaultLogo.id;

    const conceptEntries = {};
    if (parsed.conceptEntries && typeof parsed.conceptEntries === 'object') {
      for (const [logoId, saved] of Object.entries(parsed.conceptEntries)) {
        const logo = logoMap.get(logoId);
        if (!logo || !saved || typeof saved !== 'object') continue;

        const validRegionColours = {};
        let allValid = true;
        for (const region of logo.regions) {
          const hex = normalizeHex(saved.regionColours?.[region.id]);
          if (!hex) {
            allValid = false;
            break;
          }
          validRegionColours[region.id] = hex;
        }
        if (!allValid) continue;

        const validPaletteColours =
          Array.isArray(saved.paletteColours) &&
          saved.paletteColours.length === 3 &&
          saved.paletteColours.every(isValidHex)
            ? saved.paletteColours.map(normalizeHex)
            : [...logo.originalPalette];

        const validPaletteId =
          typeof saved.paletteId === 'string' && allPaletteIds.has(saved.paletteId)
            ? saved.paletteId
            : null;

        const snap = {
          regionColours: validRegionColours,
          paletteId: validPaletteId,
          paletteColours: validPaletteColours,
        };
        conceptEntries[logoId] = {
          ...snap,
          history: [snap],
          historyIndex: 0,
        };
      }
    }

    if (!conceptEntries[selectedLogoId]) {
      const targetLogo = logoMap.get(selectedLogoId);
      conceptEntries[selectedLogoId] = createInitialConceptEntry(
        targetLogo,
        selectedLogoId === DEFAULT_CONCEPT_ID ? defaultPalette : null
      );
    }

    const recentColours = Array.isArray(parsed.recentColours)
      ? Array.from(
          new Set(parsed.recentColours.map(normalizeHex).filter(Boolean))
        ).slice(0, MAX_RECENT_COLOURS)
      : fallback.recentColours;

    const rawCard = parsed.cardSettings;
    const cardSettings = {
      variant:
        rawCard?.variant === 'light' ||
        rawCard?.variant === 'dark' ||
        rawCard?.variant === 'custom'
          ? rawCard.variant
          : DEFAULT_CARD_SETTINGS.variant,
      background:
        normalizeHex(rawCard?.background) || DEFAULT_CARD_SETTINGS.background,
      text: normalizeHex(rawCard?.text) || DEFAULT_CARD_SETTINGS.text,
      accent: normalizeHex(rawCard?.accent) || DEFAULT_CARD_SETTINGS.accent,
      contact: {
        name:
          typeof rawCard?.contact?.name === 'string'
            ? rawCard.contact.name.slice(0, 60)
            : '',
        designation:
          typeof rawCard?.contact?.designation === 'string'
            ? rawCard.contact.designation.slice(0, 60)
            : '',
        phone:
          typeof rawCard?.contact?.phone === 'string'
            ? rawCard.contact.phone.slice(0, 40)
            : '',
        address:
          typeof rawCard?.contact?.address === 'string'
            ? rawCard.contact.address.slice(0, 120)
            : '',
      },
    };

    let confirmedSelection = null;
    if (
      parsed.confirmedSelection &&
      typeof parsed.confirmedSelection === 'object' &&
      logoMap.has(parsed.confirmedSelection.logoId)
    ) {
      const cLogo = logoMap.get(parsed.confirmedSelection.logoId);
      const cRegions = {};
      let valid = true;
      for (const region of cLogo.regions) {
        const hex = normalizeHex(
          parsed.confirmedSelection.regionColours?.[region.id]
        );
        if (!hex) {
          valid = false;
          break;
        }
        cRegions[region.id] = hex;
      }
      if (valid) {
        const cPaletteId = allPaletteIds.has(parsed.confirmedSelection.paletteId)
          ? parsed.confirmedSelection.paletteId
          : null;
        const cPaletteColours =
          Array.isArray(parsed.confirmedSelection.paletteColours) &&
          parsed.confirmedSelection.paletteColours.length === 3 &&
          parsed.confirmedSelection.paletteColours.every(isValidHex)
            ? parsed.confirmedSelection.paletteColours.map(normalizeHex)
            : [...cLogo.originalPalette];

        const savedCard = parsed.confirmedSelection.cardSettings;
        confirmedSelection = {
          logoId: cLogo.id,
          paletteId: cPaletteId,
          paletteColours: cPaletteColours,
          regionColours: cRegions,
          cardSettings:
            savedCard && typeof savedCard === 'object'
              ? {
                  variant: savedCard.variant || cardSettings.variant,
                  background:
                    normalizeHex(savedCard.background) || cardSettings.background,
                  text: normalizeHex(savedCard.text) || cardSettings.text,
                  accent: normalizeHex(savedCard.accent) || cardSettings.accent,
                  contact: {
                    name:
                      typeof savedCard.contact?.name === 'string'
                        ? savedCard.contact.name
                        : '',
                    designation:
                      typeof savedCard.contact?.designation === 'string'
                        ? savedCard.contact.designation
                        : '',
                    phone:
                      typeof savedCard.contact?.phone === 'string'
                        ? savedCard.contact.phone
                        : '',
                    address:
                      typeof savedCard.contact?.address === 'string'
                        ? savedCard.contact.address
                        : '',
                  },
                }
              : cardSettings,
          confirmedAt:
            typeof parsed.confirmedSelection.confirmedAt === 'string'
              ? parsed.confirmedSelection.confirmedAt
              : new Date().toISOString(),
        };
      }
    }

    return {
      selectedLogoId,
      conceptEntries,
      confirmedSelection,
      recentColours:
        recentColours.length > 0 ? recentColours : fallback.recentColours,
      savedPalettes,
      cardSettings,
    };
  } catch {
    return fallback;
  }
}

export function saveStudioStorage({
  selectedLogoId,
  conceptEntries,
  confirmedSelection,
  recentColours,
  savedPalettes,
  cardSettings,
}) {
  if (typeof window === 'undefined') return false;
  try {
    const compactEntries = {};
    for (const [logoId, entry] of Object.entries(conceptEntries)) {
      compactEntries[logoId] = {
        regionColours: entry.regionColours,
        paletteId: entry.paletteId,
        paletteColours: entry.paletteColours,
      };
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        selectedLogoId,
        conceptEntries: compactEntries,
        confirmedSelection,
        recentColours,
        savedPalettes,
        cardSettings,
      })
    );
    return true;
  } catch {
    return false;
  }
}
