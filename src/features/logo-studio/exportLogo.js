import {
  VISITING_CARD_EMAIL,
  VISITING_CARD_TAGLINE,
  VISITING_CARD_WEBSITE,
  getContrastTextForHex,
  normalizeHex,
  slugify,
  summarizeUsedColours,
} from './colourUtils.js';

function resolveFontFamily(rawFont) {
  if (!rawFont) return undefined;
  if (rawFont === 'Playfair Display') {
    return "'Playfair Display', Georgia, 'Times New Roman', serif";
  }
  if (rawFont === 'DM Sans') {
    return "'DM Sans', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  }
  return rawFont;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function serializeSvgNode(node, regionColours) {
  const attrs = { ...node.attrs };

  if (attrs['font-family']) {
    attrs['font-family'] = resolveFontFamily(attrs['font-family']);
  }

  if (node.fillRegion) {
    const col = normalizeHex(regionColours[node.fillRegion]);
    if (col) attrs.fill = col;
  }

  if (node.strokeRegion) {
    const col = normalizeHex(regionColours[node.strokeRegion]);
    if (col) attrs.stroke = col;
  }

  const attrStr = Object.entries(attrs)
    .map(([k, v]) => `${k}="${escapeXml(v)}"`)
    .join(' ');

  const openTag = attrStr ? `<${node.tag} ${attrStr}>` : `<${node.tag}>`;

  if (node.children && node.children.length > 0) {
    const inner = node.children
      .map((child) => serializeSvgNode(child, regionColours))
      .join('');
    return `${openTag}${inner}</${node.tag}>`;
  }

  if (typeof node.text === 'string') {
    return `${openTag}${escapeXml(node.text)}</${node.tag}>`;
  }

  return attrStr ? `<${node.tag} ${attrStr}/>` : `<${node.tag}/>`;
}

/**
 * Produces a clean, self-contained, transparent vector SVG with exact literal HEX
 * values embedded and zero editor-only outlines or UI attributes.
 */
export function buildCleanSvgMarkup(logo, regionColours, { iconOnly = false } = {}) {
  if (iconOnly) {
    const innerChildren = (logo.iconGroup.children || [])
      .map((child) => serializeSvgNode(child, regionColours))
      .join('');
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${escapeXml(logo.iconViewBox)}">` +
      innerChildren +
      '</svg>'
    );
  }

  const [, , vbW, vbH] = logo.viewBox.split(/\s+/).map(Number);
  const width = vbW || 640;
  const height = vbH || 260;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${escapeXml(logo.viewBox)}">` +
    serializeSvgNode(logo.iconGroup, regionColours) +
    serializeSvgNode(logo.wordmarkGroup, regionColours) +
    '</svg>'
  );
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildFilename(logo, suffix, ext) {
  return `shobha-holidays-logo-${logo.id.toLowerCase()}-${slugify(logo.name)}${suffix ? `-${suffix}` : ''}.${ext}`;
}

export function downloadLogoSvg(logo, regionColours) {
  const svgMarkup = buildCleanSvgMarkup(logo, regionColours);
  const blob = new Blob([svgMarkup], {
    type: 'image/svg+xml;charset=utf-8',
  });
  triggerBlobDownload(blob, buildFilename(logo, '', 'svg'));
  return true;
}

function loadSvgAsImage(svgMarkup) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not rasterize SVG for PNG export.'));
    };
    img.src = url;
  });
}

/**
 * Exports a high-resolution transparent PNG (longest edge = 2048px) preserving the
 * exact original aspect ratio without stretching or adding an opaque background.
 */
export async function downloadLogoPng(logo, regionColours, longestEdge = 2048) {
  const [, , vbW = 640, vbH = 260] = logo.viewBox.split(/\s+/).map(Number);
  const scale = longestEdge / Math.max(vbW, vbH);
  const outW = Math.round(vbW * scale);
  const outH = Math.round(vbH * scale);

  const svgMarkup = buildCleanSvgMarkup(logo, regionColours);
  const img = await loadSvgAsImage(svgMarkup);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.clearRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outW, outH);

  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('PNG encoding failed.'));
          return;
        }
        triggerBlobDownload(blob, buildFilename(logo, 'transparent', 'png'));
        resolve(true);
      }, 'image/png');
    } else {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = buildFilename(logo, 'transparent', 'png');
      link.click();
      resolve(true);
    }
  });
}

/**
 * Optional branded colour specification sheet PNG showing the confirmed logo on
 * light & dark panels alongside its exact final colour swatches and region mapping.
 */
export async function downloadSpecificationSheetPng(
  logo,
  regionColours,
  sourcePalette,
  paletteColours,
  isCustomised
) {
  const width = 1400;
  const height = 920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const fontStack =
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // Neutral studio canvas
  ctx.fillStyle = '#F6F5F2';
  ctx.fillRect(0, 0, width, height);

  // White sheet
  const margin = 48;
  const sx = margin;
  const sy = margin;
  const sw = width - margin * 2;
  const sh = height - margin * 2;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = '#DFDFD9';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy, sw, sh);

  const px = sx + 48;
  ctx.fillStyle = '#57534E';
  ctx.font = `600 15px ${fontStack}`;
  ctx.fillText('SHOBHA HOLIDAYS  ·  CONFIRMED LOGO & COLOUR SPECIFICATION', px, sy + 52);

  ctx.fillStyle = '#171717';
  ctx.font = `700 34px ${fontStack}`;
  ctx.fillText(`Concept ${logo.id} — ${logo.name}`, px, sy + 100);

  const paletteLine = sourcePalette
    ? `Source palette: #${sourcePalette.number} ${sourcePalette.name} (${sourcePalette.category})${isCustomised ? ' · Customised' : ''}`
    : 'Custom colour arrangement';
  ctx.fillStyle = '#57534E';
  ctx.font = `400 17px ${fontStack}`;
  ctx.fillText(paletteLine, px, sy + 132);

  // Light and Dark artwork preview panels
  const panelTop = sy + 162;
  const panelGap = 24;
  const panelW = (sw - 96 - panelGap) / 2;
  const panelH = 270;

  const svgMarkup = buildCleanSvgMarkup(logo, regionColours);
  const logoImg = await loadSvgAsImage(svgMarkup);

  // Light panel
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px, panelTop, panelW, panelH);
  ctx.strokeStyle = '#DFDFD9';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, panelTop, panelW, panelH);

  // Dark panel
  const darkX = px + panelW + panelGap;
  ctx.fillStyle = '#14171C';
  ctx.fillRect(darkX, panelTop, panelW, panelH);
  ctx.strokeStyle = '#2B2F38';
  ctx.strokeRect(darkX, panelTop, panelW, panelH);

  // Draw logo preserving exact 640:260 aspect ratio
  const logoDrawW = panelW - 72;
  const logoDrawH = (logoDrawW * 260) / 640;
  const logoOffsetY = panelTop + (panelH - logoDrawH) / 2 - 8;
  ctx.drawImage(logoImg, px + 36, logoOffsetY, logoDrawW, logoDrawH);
  ctx.drawImage(logoImg, darkX + 36, logoOffsetY, logoDrawW, logoDrawH);

  ctx.fillStyle = '#737373';
  ctx.font = `600 12px ${fontStack}`;
  ctx.fillText('LIGHT BACKGROUND', px + 18, panelTop + panelH - 16);
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText('DARK BACKGROUND', darkX + 18, panelTop + panelH - 16);

  // Used colour swatches & regions
  const used = summarizeUsedColours(logo, regionColours);
  const swatchesTop = panelTop + panelH + 40;
  ctx.fillStyle = '#171717';
  ctx.font = `600 16px ${fontStack}`;
  ctx.fillText('Final colours & assigned logo regions', px, swatchesTop);

  const count = Math.max(used.length, 1);
  const cardGap = 20;
  const cardW = Math.min(340, (sw - 96 - cardGap * (count - 1)) / count);
  const cardTop = swatchesTop + 20;

  used.forEach((item, idx) => {
    const cx = px + idx * (cardW + cardGap);
    ctx.fillStyle = item.hex;
    ctx.fillRect(cx, cardTop, cardW, 128);
    ctx.strokeStyle = '#D4D3CC';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, cardTop, cardW, 128);

    ctx.fillStyle = getContrastTextForHex(item.hex);
    ctx.font = `700 22px "Consolas", "SFMono-Regular", Menlo, monospace`;
    ctx.fillText(item.hex, cx + 18, cardTop + 104);

    ctx.fillStyle = '#171717';
    ctx.font = `600 14px ${fontStack}`;
    const regionText = item.regions.map((r) => r.label).join(', ');
    wrapText(ctx, regionText, cx, cardTop + 154, cardW, 20);
  });

  // Footer
  const fy = sy + sh - 30;
  ctx.strokeStyle = '#EAE9E4';
  ctx.beginPath();
  ctx.moveTo(px, fy - 24);
  ctx.lineTo(sx + sw - 48, fy - 24);
  ctx.stroke();

  ctx.fillStyle = '#737373';
  ctx.font = `400 13px ${fontStack}`;
  const paletteHexLine = paletteColours.join('  ·  ');
  ctx.fillText(
    `Palette reference: ${paletteHexLine}   |   Shobha Holidays Interactive Logo Colour Studio`,
    px,
    fy
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Swatch sheet PNG export failed.'));
        return;
      }
      triggerBlobDownload(blob, buildFilename(logo, 'colour-spec', 'png'));
      resolve(true);
    }, 'image/png');
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

/**
 * Exports a digital preview PNG of the visiting card FRONT (1800 x 1100, exact 90:55 ratio).
 * Kept separate from the standalone transparent logo export.
 */
export async function downloadVisitingCardFrontPng(
  logo,
  regionColours,
  cardSettings
) {
  const width = 1800;
  const height = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const fontStack =
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // Flat card background
  ctx.fillStyle = cardSettings.background;
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent bar
  ctx.fillStyle = cardSettings.accent;
  ctx.fillRect(0, 0, width, 16);

  // Live SVG logo centered with generous clear space (preserving 640:260 ratio)
  const svgMarkup = buildCleanSvgMarkup(logo, regionColours);
  const logoImg = await loadSvgAsImage(svgMarkup);

  const logoW = 1040;
  const logoH = Math.round((logoW * 260) / 640);
  const logoX = Math.round((width - logoW) / 2);
  const logoY = Math.round((height - logoH) / 2 - 54);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);

  // Understated divider & exact tagline
  ctx.fillStyle = cardSettings.accent;
  ctx.fillRect(Math.round(width / 2 - 48), logoY + logoH + 56, 96, 4);

  ctx.fillStyle = cardSettings.text;
  ctx.font = `500 40px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText(VISITING_CARD_TAGLINE, Math.round(width / 2), logoY + logoH + 124);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Visiting card front PNG export failed.'));
        return;
      }
      triggerBlobDownload(
        blob,
        buildFilename(logo, 'visiting-card-front-preview', 'png')
      );
      resolve(true);
    }, 'image/png');
  });
}

/**
 * Exports a digital preview PNG of the visiting card BACK (1800 x 1100, exact 90:55 ratio).
 * Uses only verified contact details plus any optional details explicitly entered by the user.
 */
export async function downloadVisitingCardBackPng(
  logo,
  regionColours,
  cardSettings
) {
  const width = 1800;
  const height = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const fontStack =
    '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // Flat card background
  ctx.fillStyle = cardSettings.background;
  ctx.fillRect(0, 0, width, height);

  // Subtle left accent stripe
  ctx.fillStyle = cardSettings.accent;
  ctx.fillRect(0, 0, 20, height);

  const padX = 148;
  const contact = cardSettings.contact || {};
  const hasPerson = Boolean(contact.name?.trim() || contact.designation?.trim());

  // Standalone icon mark in top-right corner
  const iconSvg = buildCleanSvgMarkup(logo, regionColours, { iconOnly: true });
  const iconImg = await loadSvgAsImage(iconSvg);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(iconImg, width - 310, 128, 170, 170);

  // Brand heading
  ctx.fillStyle = cardSettings.text;
  ctx.font = `700 48px ${fontStack}`;
  ctx.fillText('SHOBHA HOLIDAYS', padX, 200);

  ctx.fillStyle = cardSettings.accent;
  ctx.fillRect(padX, 236, 108, 6);

  // Optional personal details (omitted when blank)
  let nextY = 340;
  if (hasPerson) {
    if (contact.name?.trim()) {
      ctx.fillStyle = cardSettings.text;
      ctx.font = `600 42px ${fontStack}`;
      ctx.fillText(contact.name.trim(), padX, nextY);
      nextY += 54;
    }
    if (contact.designation?.trim()) {
      ctx.fillStyle = cardSettings.text;
      ctx.globalAlpha = 0.78;
      ctx.font = `400 32px ${fontStack}`;
      ctx.fillText(contact.designation.trim(), padX, nextY);
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = cardSettings.text;
    ctx.globalAlpha = 0.78;
    ctx.font = `400 34px ${fontStack}`;
    ctx.fillText(VISITING_CARD_TAGLINE, padX, nextY);
    ctx.globalAlpha = 1;
  }

  // Verified contact block near bottom-left
  const infoLines = [
    { label: 'WEB', value: VISITING_CARD_WEBSITE },
    { label: 'EMAIL', value: VISITING_CARD_EMAIL },
  ];
  if (contact.phone?.trim()) {
    infoLines.push({ label: 'PHONE', value: contact.phone.trim() });
  }
  if (contact.address?.trim()) {
    infoLines.push({ label: 'ADDRESS', value: contact.address.trim() });
  }

  const lineSpacing = 68;
  let lineY = height - 130 - (infoLines.length - 1) * lineSpacing;
  for (const row of infoLines) {
    ctx.fillStyle = cardSettings.accent;
    ctx.font = `700 22px ${fontStack}`;
    ctx.fillText(row.label, padX, lineY);

    ctx.fillStyle = cardSettings.text;
    ctx.font = `500 34px ${fontStack}`;
    ctx.fillText(row.value, padX + 168, lineY);
    lineY += lineSpacing;
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Visiting card back PNG export failed.'));
        return;
      }
      triggerBlobDownload(
        blob,
        buildFilename(logo, 'visiting-card-back-preview', 'png')
      );
      resolve(true);
    }, 'image/png');
  });
}

export function downloadLogoJson(
  logo,
  regionColours,
  sourcePalette,
  paletteColours,
  isCustomised
) {
  const usedColours = summarizeUsedColours(logo, regionColours).map((entry) => ({
    hex: entry.hex,
    regions: entry.regions.map((r) => r.label),
  }));

  const payload = {
    brand: 'Shobha Holidays',
    conceptId: logo.id,
    conceptName: logo.name,
    sourceAsset: logo.sourceFile,
    sourcePalette: sourcePalette
      ? {
          id: sourcePalette.id,
          number: sourcePalette.number,
          name: sourcePalette.name,
          category: sourcePalette.category,
          colours: sourcePalette.colours,
        }
      : null,
    activePaletteColours: paletteColours,
    customised: isCustomised,
    regionColours,
    regions: logo.regions.map((r) => ({
      id: r.id,
      label: r.label,
      hex: regionColours[r.id],
    })),
    usedColours,
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerBlobDownload(blob, buildFilename(logo, 'palette', 'json'));
  return true;
}

export function formatConfirmationCopyText(
  logo,
  regionColours,
  sourcePalette,
  isCustomised
) {
  const used = summarizeUsedColours(logo, regionColours);
  const lines = [
    `Shobha Holidays — Confirmed Logo Selection`,
    `Concept: ${logo.id} — ${logo.name}`,
    sourcePalette
      ? `Source Palette: #${sourcePalette.number} ${sourcePalette.name} (${sourcePalette.category})${isCustomised ? ' [Customised]' : ''}`
      : 'Source Palette: Custom',
    '',
    'Region Colours:',
    ...logo.regions.map((r) => `- ${r.label}: ${regionColours[r.id]}`),
    '',
    'Unique HEX Codes:',
    ...used.map(
      (u) => `- ${u.hex} (${u.regions.map((r) => r.label).join(', ')})`
    ),
  ];
  return lines.join('\n');
}

export async function copyToClipboard(text) {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch {
      // Fallback below
    }
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    if (ok) return { ok: true };
  } catch {
    // Handled below
  }

  return {
    ok: false,
    reason: 'Clipboard access was denied by the browser. Copy the specification manually.',
  };
}
