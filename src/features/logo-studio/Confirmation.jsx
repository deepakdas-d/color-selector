import { useState } from 'react';
import LogoSvg from './LogoSvg.jsx';
import { VisitingCardFaces } from './VisitingCardPreview.jsx';
import {
  VISITING_CARD_TAGLINE,
  getContrastTextForHex,
  resolveCardFaceStyles,
  summarizeUsedColours,
} from './colourUtils.js';
import {
  copyToClipboard,
  downloadLogoJson,
  downloadLogoPng,
  downloadLogoSvg,
  downloadSpecificationSheetPng,
  downloadVisitingCardBackPng,
  downloadVisitingCardFrontPng,
  formatConfirmationCopyText,
} from './exportLogo.js';

export default function Confirmation({
  logo,
  regionColours,
  sourcePalette,
  paletteColours,
  cardSettings,
  isCustomised,
  confirmedAt,
  onEditSelection,
  onAnnounce,
}) {
  const [exportBusy, setExportBusy] = useState('');
  const [manualCopyText, setManualCopyText] = useState('');
  const [exportError, setExportError] = useState('');

  const usedColours = summarizeUsedColours(logo, regionColours);
  const resolvedCard = resolveCardFaceStyles(cardSettings, paletteColours);

  function handleDownloadSvg() {
    setExportError('');
    try {
      downloadLogoSvg(logo, regionColours);
      onAnnounce('Downloaded transparent vector SVG.');
    } catch {
      setExportError('Could not generate SVG download in this browser.');
    }
  }

  async function handleDownloadPng() {
    setExportError('');
    setExportBusy('png');
    try {
      await downloadLogoPng(logo, regionColours, 2048);
      onAnnounce('Downloaded 2048px transparent PNG.');
    } catch {
      setExportError('Could not generate PNG download in this browser.');
    } finally {
      setExportBusy('');
    }
  }

  async function handleDownloadSpecSheet() {
    setExportError('');
    setExportBusy('spec');
    try {
      await downloadSpecificationSheetPng(
        logo,
        regionColours,
        sourcePalette,
        paletteColours,
        isCustomised
      );
      onAnnounce('Downloaded branded colour specification PNG.');
    } catch {
      setExportError('Could not generate specification sheet PNG.');
    } finally {
      setExportBusy('');
    }
  }

  async function handleDownloadCardFront() {
    setExportError('');
    setExportBusy('card-front');
    try {
      await downloadVisitingCardFrontPng(logo, regionColours, {
        ...cardSettings,
        background: resolvedCard.frontBg,
        text: resolvedCard.frontText,
        accent: resolvedCard.frontAccent,
      });
      onAnnounce('Downloaded visiting card front preview PNG.');
    } catch {
      setExportError('Could not generate visiting card front PNG.');
    } finally {
      setExportBusy('');
    }
  }

  async function handleDownloadCardBack() {
    setExportError('');
    setExportBusy('card-back');
    try {
      await downloadVisitingCardBackPng(logo, regionColours, {
        ...cardSettings,
        background: resolvedCard.backBg,
        text: resolvedCard.backText,
        accent: resolvedCard.backAccent,
      });
      onAnnounce('Downloaded visiting card back preview PNG.');
    } catch {
      setExportError('Could not generate visiting card back PNG.');
    } finally {
      setExportBusy('');
    }
  }

  function handleDownloadJson() {
    setExportError('');
    try {
      downloadLogoJson(
        logo,
        regionColours,
        sourcePalette,
        paletteColours,
        isCustomised
      );
      onAnnounce('Downloaded palette JSON specification.');
    } catch {
      setExportError('Could not generate JSON file.');
    }
  }

  async function handleCopyHexCodes() {
    const text = formatConfirmationCopyText(
      logo,
      regionColours,
      sourcePalette,
      isCustomised
    );
    const result = await copyToClipboard(text);
    if (result.ok) {
      setManualCopyText('');
      onAnnounce('Copied HEX specification to clipboard.');
    } else {
      setManualCopyText(text);
      onAnnounce(result.reason);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-8">
      <div className="overflow-hidden rounded-md border border-[#DFDFD9] bg-white">
        {/* Top confirmation banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E3DD] bg-[#FAF9F6] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#171717] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                Confirmed locally
              </span>
              {confirmedAt && (
                <span className="text-xs text-[#6B6962]">
                  Saved{' '}
                  {new Date(confirmedAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-xl font-bold text-[#171717]">
              Concept {logo.id} — {logo.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              {sourcePalette ? (
                <>
                  Source palette:{' '}
                  <strong className="font-semibold text-[#171717]">
                    {sourcePalette.isSavedLocal ? '' : `#${sourcePalette.number} `}
                    {sourcePalette.name}
                  </strong>{' '}
                  ({sourcePalette.category})
                  {isCustomised ? ' · Custom region edits applied' : ''}
                </>
              ) : (
                <>Custom colour arrangement</>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onEditSelection}
            className="min-h-[38px] cursor-pointer rounded border border-[#171717] bg-white px-4 py-2 text-xs font-semibold text-[#171717] transition-colors hover:bg-[#F3F2EE]"
          >
            Edit selection
          </button>
        </div>

        {/* Light, dark & icon review */}
        <div className="grid grid-cols-1 gap-4 border-b border-[#EAE9E4] p-5 md:grid-cols-[1fr_1fr_160px]">
          <div className="rounded-md border border-[#E4E3DD] bg-white p-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#6B6962]">
              Light preview
            </p>
            <div className="flex min-h-[120px] items-center justify-center px-2">
              <LogoSvg
                logo={logo}
                regionColours={regionColours}
                className="h-auto w-full max-w-[340px]"
                ariaLabel={`Confirmed Concept ${logo.id} on light background`}
              />
            </div>
          </div>

          <div className="rounded-md border border-[#242830] bg-[#14171C] p-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Dark preview
            </p>
            <div className="flex min-h-[120px] items-center justify-center px-2">
              <LogoSvg
                logo={logo}
                regionColours={regionColours}
                className="h-auto w-full max-w-[340px]"
                ariaLabel={`Confirmed Concept ${logo.id} on dark background`}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-md border border-[#E4E3DD] bg-[#FAF9F6] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6962]">
              Icon mark
            </p>
            <div className="my-3 flex items-center justify-around gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded border border-[#E4E3DD] bg-white p-1.5">
                <LogoSvg
                  logo={logo}
                  regionColours={regionColours}
                  iconOnly
                  className="h-full w-full"
                />
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded border border-[#242830] bg-[#14171C] p-1.5">
                <LogoSvg
                  logo={logo}
                  regionColours={regionColours}
                  iconOnly
                  className="h-full w-full"
                />
              </div>
            </div>
            <p className="text-[10px] text-[#6B6962]">Standalone symbol</p>
          </div>
        </div>

        {/* Live two-sided visiting card review (separate from logo region colours) */}
        <div className="border-b border-[#EAE9E4] bg-[#FAF9F6] p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                Visiting Card Preview — “{VISITING_CARD_TAGLINE}”
              </h3>
              <p className="mt-0.5 text-[11px] text-[#6B6962]">
                Card-only styling (Front {resolvedCard.frontBg} · Back{' '}
                {resolvedCard.backBg} · Accent {resolvedCard.frontAccent}) is kept
                separate from the final logo region colours below.
              </p>
            </div>
          </div>

          <VisitingCardFaces
            logo={logo}
            regionColours={regionColours}
            paletteColours={paletteColours}
            cardSettings={cardSettings}
          />
        </div>

        {/* Exact logo colours & region assignments */}
        <div className="grid grid-cols-1 gap-5 border-b border-[#EAE9E4] p-5 lg:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              Logo colours actually used ({usedColours.length})
            </h3>
            <div className="mt-3 space-y-2.5">
              {usedColours.map((entry) => {
                const textCol = getContrastTextForHex(entry.hex);
                return (
                  <div
                    key={entry.hex}
                    className="flex items-center gap-3 rounded-md border border-[#E4E3DD] bg-[#FAF9F6] p-2.5"
                  >
                    <div
                      className="flex h-12 w-24 shrink-0 items-center justify-center rounded border border-black/15 font-mono text-xs font-bold"
                      style={{ backgroundColor: entry.hex, color: textCol }}
                    >
                      {entry.hex}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#171717]">
                        {entry.regions.map((r) => r.label).join(', ')}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6B6962]">
                        {entry.regions.length}{' '}
                        {entry.regions.length === 1 ? 'region' : 'regions'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              Region-by-region specification
            </h3>
            <ul className="mt-3 divide-y divide-[#EFECE6] rounded-md border border-[#E4E3DD] bg-white">
              {logo.regions.map((region) => (
                <li
                  key={region.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                >
                  <span className="font-medium text-[#171717]">
                    {region.label}
                  </span>
                  <span className="flex items-center gap-2 font-mono text-[#57534E]">
                    <span
                      className="h-4 w-4 rounded-sm border border-black/15"
                      style={{ backgroundColor: regionColours[region.id] }}
                      aria-hidden="true"
                    />
                    {regionColours[region.id]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Downloads & copy actions */}
        <div className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            Download confirmed logo &amp; specification
          </h3>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="min-h-[42px] cursor-pointer rounded bg-[#171717] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#333333]"
            >
              Download SVG
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exportBusy === 'png'}
              className="min-h-[42px] cursor-pointer rounded border border-[#171717] bg-white px-3.5 py-2 text-xs font-semibold text-[#171717] transition-colors hover:bg-[#F3F2EE] disabled:opacity-50"
            >
              {exportBusy === 'png'
                ? 'Rendering PNG...'
                : 'Download PNG (2048px)'}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[42px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-3.5 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F3F2EE]"
            >
              Download Palette JSON
            </button>

            <button
              type="button"
              onClick={handleCopyHexCodes}
              className="min-h-[42px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-3.5 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F3F2EE]"
            >
              Copy HEX codes
            </button>

            <button
              type="button"
              onClick={handleDownloadSpecSheet}
              disabled={exportBusy === 'spec'}
              className="min-h-[42px] cursor-pointer rounded border border-[#D8D7D0] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#171717] transition-colors hover:bg-[#F0EFEA] disabled:opacity-50"
            >
              {exportBusy === 'spec' ? 'Rendering...' : 'Swatch Card PNG'}
            </button>
          </div>

          {/* Separate Visiting Card digital preview downloads */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E4E3DD] bg-[#FAF9F6] p-3">
            <div>
              <p className="text-xs font-semibold text-[#171717]">
                Visiting card preview PNGs (optional)
              </p>
              <p className="text-[11px] text-[#6B6962]">
                Digital sRGB previews (1800 × 1100 px, 90 × 55 mm ratio) — separate
                from the transparent logo export.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadCardFront}
                disabled={exportBusy === 'card-front'}
                className="min-h-[36px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-[#F0EFEA] disabled:opacity-50"
              >
                {exportBusy === 'card-front'
                  ? 'Exporting...'
                  : 'Card Front PNG'}
              </button>
              <button
                type="button"
                onClick={handleDownloadCardBack}
                disabled={exportBusy === 'card-back'}
                className="min-h-[36px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-[#F0EFEA] disabled:opacity-50"
              >
                {exportBusy === 'card-back' ? 'Exporting...' : 'Card Back PNG'}
              </button>
            </div>
          </div>

          {exportError && (
            <p role="alert" className="mt-3 text-xs text-[#B91C1C]">
              {exportError}
            </p>
          )}

          {manualCopyText && (
            <div className="mt-3 rounded border border-[#E5DEC0] bg-[#FFFBEB] p-3">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#171717]">
                <span>Copy the specification below manually:</span>
                <button
                  type="button"
                  onClick={() => setManualCopyText('')}
                  className="cursor-pointer underline"
                >
                  Dismiss
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded border border-[#E5DEC0] bg-white p-2.5 font-mono text-[11px] select-all">
                {manualCopyText}
              </pre>
            </div>
          )}

          <p className="mt-4 border-t border-[#EFECE6] pt-3 text-xs leading-relaxed text-[#57534E]">
            Your confirmation is saved locally in this browser only and has not
            been sent anywhere automatically. Download the transparent SVG,
            high-resolution PNG, Palette JSON, and optional visiting-card
            preview PNGs above and share them with Deepak when ready to proceed
            with website branding.
          </p>
        </div>
      </div>
    </div>
  );
}
