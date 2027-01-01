import { useState } from 'react';
import LogoSvg from './LogoSvg.jsx';
import {
  VISITING_CARD_EMAIL,
  VISITING_CARD_TAGLINE,
  VISITING_CARD_WEBSITE,
  evaluateCardContrast,
  getContrastTextForHex,
  normalizeHex,
  resolveCardFaceStyles,
} from './colourUtils.js';
import {
  downloadVisitingCardBackPng,
  downloadVisitingCardFrontPng,
} from './exportLogo.js';

/**
 * Live two-sided visiting card faces (standard 90 x 55 mm landscape aspect ratio).
 */
export function VisitingCardFaces({
  logo,
  regionColours,
  paletteColours,
  cardSettings,
  stackVertical = false,
}) {
  const styles = resolveCardFaceStyles(cardSettings, paletteColours);
  const contact = cardSettings.contact || {};
  const hasPerson = Boolean(contact.name?.trim() || contact.designation?.trim());

  return (
    <div
      className={
        stackVertical
          ? 'grid grid-cols-1 gap-4'
          : 'grid grid-cols-1 gap-4 lg:grid-cols-2'
      }
    >
      {/* FRONT */}
      <div>
        <p className="mb-1.5 text-xs font-medium text-[#737373]">Front</p>
        <div
          aria-label="Visiting card front preview"
          className="relative flex aspect-[90/55] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] px-6 py-6"
          style={{
            backgroundColor: styles.frontBg,
            color: styles.frontText,
          }}
        >
          <div className="w-[66%] max-w-[260px]">
            <LogoSvg
              logo={logo}
              regionColours={regionColours}
              className="block h-auto w-full"
              ariaLabel={`Visiting card front — Concept ${logo.id}`}
            />
          </div>

          <p className="mt-4 text-center text-xs font-medium tracking-[0.02em] sm:text-[13px]">
            {VISITING_CARD_TAGLINE}
          </p>
        </div>
      </div>

      {/* BACK */}
      <div>
        <p className="mb-1.5 text-xs font-medium text-[#737373]">Back</p>
        <div
          aria-label="Visiting card back preview"
          className="relative flex aspect-[90/55] w-full flex-col justify-between overflow-hidden rounded-2xl border border-black/[0.08] p-5 sm:p-6"
          style={{
            backgroundColor: styles.backBg,
            color: styles.backText,
          }}
        >
          {/* Top header block with crisp vertical accent bar matching mockup */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-stretch gap-3">
              <span
                className="w-1 shrink-0 rounded-full"
                style={{ backgroundColor: styles.backAccent }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight sm:text-[15px]">
                  Shobha Holidays
                </p>
                {hasPerson && (
                  <div className="mt-0.5">
                    {contact.name?.trim() && (
                      <p className="truncate text-xs font-medium opacity-95">
                        {contact.name.trim()}
                      </p>
                    )}
                    {contact.designation?.trim() && (
                      <p className="truncate text-[11px] opacity-75">
                        {contact.designation.trim()}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="h-8 w-8 shrink-0 opacity-90 sm:h-9 sm:w-9">
              <LogoSvg
                logo={logo}
                regionColours={regionColours}
                iconOnly
                className="h-full w-full"
                ariaLabel={`Concept ${logo.id} icon on visiting card back`}
              />
            </div>
          </div>

          {/* Bottom verified contact lines + optional phone/address if entered */}
          <div className="space-y-0.5 text-xs opacity-90">
            <p className="truncate">{VISITING_CARD_WEBSITE}</p>
            <p className="truncate">{VISITING_CARD_EMAIL}</p>
            {contact.phone?.trim() && (
              <p className="truncate">{contact.phone.trim()}</p>
            )}
            {contact.address?.trim() && (
              <p className="truncate opacity-80">{contact.address.trim()}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VisitingCardPreview({
  logo,
  regionColours,
  paletteColours,
  activeColour,
  cardSettings,
  onCardSettingsChange,
  onAnnounce,
}) {
  const [showCustomise, setShowCustomise] = useState(false);
  const [exporting, setExporting] = useState('');

  const styles = resolveCardFaceStyles(cardSettings, paletteColours);
  const wordmarkHex =
    normalizeHex(regionColours.wordmark) ||
    normalizeHex(Object.values(regionColours)[0]) ||
    '#171717';

  const contrast = evaluateCardContrast(
    styles.frontBg,
    styles.frontText,
    wordmarkHex
  );

  const cardSwatches = Array.from(
    new Set([
      '#FFFFFF',
      '#F6F5F2',
      '#14171C',
      ...paletteColours.map(normalizeHex).filter(Boolean),
    ])
  );

  function setAppearance(variant) {
    onCardSettingsChange({
      ...cardSettings,
      variant,
    });
  }

  function setCustomCardColor(field, hex) {
    const valid = normalizeHex(hex);
    if (!valid) return;
    onCardSettingsChange({
      ...cardSettings,
      variant: 'custom',
      background: field === 'background' ? valid : styles.frontBg,
      text: field === 'text' ? valid : styles.frontText,
      accent: field === 'accent' ? valid : styles.frontAccent,
      backBackground: field === 'backBackground' ? valid : styles.backBg,
      backText:
        field === 'backBackground'
          ? getContrastTextForHex(valid)
          : styles.backText,
    });
  }

  function updateContactField(field, value) {
    onCardSettingsChange({
      ...cardSettings,
      contact: {
        ...cardSettings.contact,
        [field]: value,
      },
    });
  }

  async function handleExportFront() {
    setExporting('front');
    try {
      await downloadVisitingCardFrontPng(logo, regionColours, {
        ...cardSettings,
        background: styles.frontBg,
        text: styles.frontText,
        accent: styles.frontAccent,
      });
      onAnnounce('Downloaded visiting card front digital preview PNG.');
    } catch {
      onAnnounce('Could not export visiting card front PNG.');
    } finally {
      setExporting('');
    }
  }

  async function handleExportBack() {
    setExporting('back');
    try {
      await downloadVisitingCardBackPng(logo, regionColours, {
        ...cardSettings,
        background: styles.backBg,
        text: styles.backText,
        accent: styles.backAccent,
      });
      onAnnounce('Downloaded visiting card back digital preview PNG.');
    } catch {
      onAnnounce('Could not export visiting card back PNG.');
    } finally {
      setExporting('');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Low-contrast banner (never silently alters logo colours) */}
      {contrast.hasWarning && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F2D5D5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
        >
          <div className="min-w-0 flex-1">
            <strong className="font-semibold">Low card contrast: </strong>
            {contrast.logoLow && (
              <span>
                Logo wordmark ({wordmarkHex}) vs front card ({styles.frontBg}) is{' '}
                {contrast.logoRatio.toFixed(1)}:1.{' '}
              </span>
            )}
            {contrast.textLow && (
              <span>
                Tagline ({styles.frontText}) vs front card is{' '}
                {contrast.textRatio.toFixed(1)}:1.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              onCardSettingsChange({
                ...cardSettings,
                variant: 'custom',
                background: contrast.recommendedBg,
                text: contrast.recommendedText,
                accent: styles.frontAccent,
                backBackground: styles.backBg,
                backText: styles.backText,
              })
            }
            className="min-h-[30px] shrink-0 cursor-pointer rounded-lg border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
          >
            Use higher-contrast background
          </button>
        </div>
      )}

      {/* Live Front & Back Visiting Cards */}
      <VisitingCardFaces
        logo={logo}
        regionColours={regionColours}
        paletteColours={paletteColours}
        cardSettings={cardSettings}
      />

      {/* Clean Card appearance selector matching Screen 03 */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex-1">
          <p className="mb-2 text-xs font-medium text-[#57534E]">
            Card appearance
          </p>
          <div
            role="group"
            aria-label="Card appearance"
            className="grid max-w-[280px] grid-cols-2 gap-2"
          >
            <button
              type="button"
              onClick={() => setAppearance('light')}
              aria-pressed={cardSettings.variant === 'light'}
              className={`min-h-[38px] cursor-pointer rounded-xl border text-xs font-semibold transition-colors ${
                cardSettings.variant === 'light'
                  ? 'border-[#1B2026] bg-[#1B2026] text-white'
                  : 'border-[#DFDFD9] bg-white text-[#17191C] hover:bg-[#FAF9F6]'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setAppearance('dark')}
              aria-pressed={cardSettings.variant === 'dark'}
              className={`min-h-[38px] cursor-pointer rounded-xl border text-xs font-semibold transition-colors ${
                cardSettings.variant === 'dark'
                  ? 'border-[#1B2026] bg-[#1B2026] text-white'
                  : 'border-[#DFDFD9] bg-white text-[#17191C] hover:bg-[#FAF9F6]'
              }`}
            >
              Dark
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomise((open) => !open)}
          aria-expanded={showCustomise}
          className="cursor-pointer self-end text-xs font-medium text-[#57534E] underline underline-offset-4 hover:text-[#17191C]"
        >
          {showCustomise
            ? 'Hide card options'
            : 'Customise card colours, details & PNG'}
        </button>
      </div>

      {/* Expandable card-only colour overrides, optional contact fields & PNG exports */}
      {showCustomise && (
        <div className="space-y-4 rounded-xl border border-[#EAE9E4] bg-[#FAF9F6] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { field: 'background', label: 'Front background', current: styles.frontBg },
              { field: 'text', label: 'Front text', current: styles.frontText },
              { field: 'backBackground', label: 'Back background', current: styles.backBg },
              { field: 'accent', label: 'Accent bar', current: styles.frontAccent },
            ].map((item) => (
              <div key={item.field}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#17191C]">{item.label}</span>
                  <span className="font-mono text-[#6B6962]">{item.current}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {cardSwatches.map((hex) => (
                    <button
                      key={`${item.field}-${hex}`}
                      type="button"
                      onClick={() => setCustomCardColor(item.field, hex)}
                      aria-label={`Set ${item.label} to ${hex}`}
                      aria-pressed={item.current === hex}
                      className={`h-6 w-6 cursor-pointer rounded-full border ${
                        item.current === hex
                          ? 'border-[#1B2026] ring-2 ring-[#1B2026] ring-offset-1'
                          : 'border-black/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomCardColor(item.field, activeColour)}
                    className="min-h-[24px] cursor-pointer rounded-md border border-[#D8D7D0] bg-white px-2 text-[10px] font-medium text-[#17191C] hover:bg-[#F0EFEA]"
                  >
                    Use active
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 border-t border-[#E6E5DF] pt-3 sm:grid-cols-2">
            {[
              { key: 'name', label: 'Personal name (optional)', max: 60 },
              { key: 'designation', label: 'Designation (optional)', max: 60 },
              { key: 'phone', label: 'Phone (optional)', max: 40 },
              { key: 'address', label: 'Address (optional)', max: 120 },
            ].map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`card-contact-${field.key}`}
                  className="mb-1 block text-[11px] font-medium text-[#57534E]"
                >
                  {field.label}
                </label>
                <input
                  id={`card-contact-${field.key}`}
                  type="text"
                  value={cardSettings.contact[field.key]}
                  onChange={(e) => updateContactField(field.key, e.target.value)}
                  maxLength={field.max}
                  placeholder="Blank by default"
                  className="min-h-[34px] w-full rounded-lg border border-[#D8D7D0] bg-white px-2.5 py-1 text-xs text-[#17191C] focus:border-[#1B2026] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5DF] pt-3">
            <p className="text-[11px] text-[#6B6962]">
              Digital sRGB preview (90 × 55 mm ratio, not print-ready CMYK).
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExportFront}
                disabled={exporting === 'front'}
                className="min-h-[34px] cursor-pointer rounded-lg border border-[#D8D7D0] bg-white px-3 py-1 text-xs font-medium text-[#17191C] hover:bg-[#F0EFEA]"
              >
                {exporting === 'front' ? 'Exporting...' : 'Download Front PNG'}
              </button>
              <button
                type="button"
                onClick={handleExportBack}
                disabled={exporting === 'back'}
                className="min-h-[34px] cursor-pointer rounded-lg border border-[#D8D7D0] bg-white px-3 py-1 text-xs font-medium text-[#17191C] hover:bg-[#F0EFEA]"
              >
                {exporting === 'back' ? 'Exporting...' : 'Download Back PNG'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
