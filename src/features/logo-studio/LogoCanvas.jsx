import { useState } from 'react';
import LogoSvg from './LogoSvg.jsx';

export default function LogoCanvas({
  logo,
  regionColours,
  paletteTint,
  activeColour,
  artboardBg,
  onArtboardBgChange,
  hoveredRegion,
  selectedRegion,
  onRegionHover,
  onRegionPaint,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetToPalette,
  onResetToOriginal,
  hasSourcePalette,
}) {
  const [showDetails, setShowDetails] = useState(false);
  const [showResetMenu, setShowResetMenu] = useState(false);

  const isDark = artboardBg === 'dark';
  const artboardStyle =
    artboardBg === 'tint'
      ? { backgroundColor: paletteTint || '#EBF3F8' }
      : artboardBg === 'white'
        ? { backgroundColor: '#FFFFFF' }
        : artboardBg === 'neutral'
          ? { backgroundColor: '#F2F1EC' }
          : { backgroundColor: '#14171C' };

  const hoveredMeta = hoveredRegion
    ? logo.regions.find((r) => r.id === hoveredRegion)
    : null;

  return (
    <div className="flex flex-col">
      {/* Clean interactive SVG artboard */}
      <div
        style={artboardStyle}
        className={`relative flex min-h-[210px] items-center justify-center rounded-2xl border px-6 py-9 transition-colors sm:min-h-[300px] sm:px-10 sm:py-12 ${
          artboardBg === 'white'
            ? 'border-[#E6E5DF]'
            : isDark
              ? 'border-[#252A33]'
              : 'border-black/[0.04]'
        }`}
      >
        {/* Discreet display-backdrop switcher tucked cleanly in top-right */}
        <div
          role="group"
          aria-label="Artboard display background"
          className={`absolute right-3 top-3 inline-flex items-center gap-0.5 rounded-lg p-0.5 text-[11px] ${
            isDark
              ? 'bg-white/10 text-white/80'
              : 'bg-white/80 text-[#57534E] border border-black/[0.06]'
          }`}
        >
          {[
            { id: 'tint', label: 'Tint' },
            { id: 'white', label: 'White' },
            { id: 'dark', label: 'Dark' },
          ].map((bg) => {
            const active = artboardBg === bg.id;
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => onArtboardBgChange(bg.id)}
                aria-pressed={active}
                className={`min-h-[26px] cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? isDark
                      ? 'bg-white text-[#17191C]'
                      : 'bg-[#1B2026] text-white'
                    : 'hover:opacity-100'
                }`}
              >
                {bg.label}
              </button>
            );
          })}
        </div>

        {/* Main clickable SVG artwork */}
        <div className="w-full max-w-[520px]">
          <LogoSvg
            logo={logo}
            regionColours={regionColours}
            interactive
            isDarkBackdrop={isDark}
            hoveredRegion={hoveredRegion}
            selectedRegion={selectedRegion}
            onRegionHover={onRegionHover}
            onRegionPaint={onRegionPaint}
            className="block h-auto w-full"
          />
        </div>

        {/* Subtle live region cue only while hovering */}
        {hoveredMeta && (
          <div
            className={`pointer-events-none absolute bottom-3 left-3 rounded-md px-2.5 py-1 text-[11px] font-medium ${
              isDark
                ? 'bg-white/15 text-white'
                : 'bg-white/90 text-[#17191C] border border-black/[0.06]'
            }`}
          >
            Click to paint: {hoveredMeta.label}
          </div>
        )}
      </div>

      {/* Clean single-line helper + Undo / Redo / Reset row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="text-[#6B6962]">
          Select a colour, then click the part of the logo you want to paint.
        </p>

        <div className="relative flex items-center gap-4">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last colour change"
            className="cursor-pointer font-semibold text-[#17191C] transition-opacity hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Undo
          </button>

          {canRedo && (
            <button
              type="button"
              onClick={onRedo}
              aria-label="Redo colour change"
              className="cursor-pointer font-semibold text-[#17191C] transition-opacity hover:opacity-75"
            >
              Redo
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (hasSourcePalette) {
                setShowResetMenu((open) => !open);
              } else {
                onResetToOriginal();
              }
            }}
            aria-expanded={hasSourcePalette ? showResetMenu : undefined}
            className="cursor-pointer font-semibold text-[#17191C] transition-opacity hover:opacity-75"
          >
            Reset
          </button>

          {showResetMenu && hasSourcePalette && (
            <div className="absolute right-0 top-7 z-20 w-48 rounded-xl border border-[#E4E3DD] bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  onResetToPalette();
                  setShowResetMenu(false);
                }}
                className="w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#17191C] hover:bg-[#F4F3EE]"
              >
                Reset to palette defaults
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetToOriginal();
                  setShowResetMenu(false);
                }}
                className="w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#57534E] hover:bg-[#F4F3EE] hover:text-[#17191C]"
              >
                Reset to original colours
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Unobtrusive collapsible bar for named regions + Light/Dark/Icon small previews */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setShowDetails((open) => !open)}
          aria-expanded={showDetails}
          className="cursor-pointer text-xs font-medium text-[#6B6962] underline underline-offset-4 transition-colors hover:text-[#17191C]"
        >
          {showDetails
            ? 'Hide logo parts & small-size previews'
            : `Logo parts (${logo.regions.length}) & small-size previews`}
        </button>

        {showDetails && (
          <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#EAE9E4] bg-[#FAF9F6] p-3.5 sm:grid-cols-2">
            {/* Keyboard-accessible named regions */}
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B6962]">
                Paint by part
              </p>
              <ul className="space-y-1.5">
                {logo.regions.map((region) => {
                  const hex = regionColours[region.id];
                  const isSelected = selectedRegion === region.id;
                  return (
                    <li key={region.id}>
                      <button
                        type="button"
                        onClick={() => onRegionPaint(region.id)}
                        onMouseEnter={() => onRegionHover(region.id)}
                        onMouseLeave={() => onRegionHover(null)}
                        onFocus={() => onRegionHover(region.id)}
                        onBlur={() => onRegionHover(null)}
                        aria-label={`Paint ${region.label} with ${activeColour}. Currently ${hex}.`}
                        className={`flex min-h-[34px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-1 text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-[#1B2026]'
                            : 'border-[#E6E5DF] hover:border-[#A8A69E]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium text-[#17191C]">
                            {region.label}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-[#6B6962]">
                          {hex}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Compact Light / Dark / Icon Mark preview */}
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6962]">
                Light, dark &amp; icon check
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex h-16 items-center justify-center rounded-lg border border-[#E6E5DF] bg-white px-2">
                  <LogoSvg
                    logo={logo}
                    regionColours={regionColours}
                    className="max-h-11 w-auto max-w-full"
                    ariaLabel={`Concept ${logo.id} on white`}
                  />
                </div>
                <div className="flex h-16 items-center justify-center rounded-lg border border-[#242830] bg-[#14171C] px-2">
                  <LogoSvg
                    logo={logo}
                    regionColours={regionColours}
                    className="max-h-11 w-auto max-w-full"
                    ariaLabel={`Concept ${logo.id} on dark`}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#E6E5DF] bg-white px-3 py-2">
                <span className="text-[11px] text-[#6B6962]">
                  Icon mark (40px · 24px)
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#EAE9E4] bg-white p-1">
                    <LogoSvg
                      logo={logo}
                      regionColours={regionColours}
                      iconOnly
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#242830] bg-[#14171C] p-1">
                    <LogoSvg
                      logo={logo}
                      regionColours={regionColours}
                      iconOnly
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex h-6 w-6 items-center justify-center rounded border border-[#EAE9E4] bg-white p-0.5">
                    <LogoSvg
                      logo={logo}
                      regionColours={regionColours}
                      iconOnly
                      className="h-full w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
