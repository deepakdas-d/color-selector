import { getContrastTextForHex, normalizeHex } from './colourUtils.js';

// Visual display order matching the simplified mockup: Primary/Dark, Light/Tint, Accent
const DISPLAY_SLOT_ORDER = [1, 0, 2];

export default function ColourControls({
  paletteColours,
  paletteColourNames,
  activeColour,
  onSelectActiveColour,
  onOpenPaletteDrawer,
  onOpenColourPicker,
  onCyclePaletteSlots,
  totalPaletteCount,
}) {
  const normalizedActive = normalizeHex(activeColour) || paletteColours[1];
  const isCustomBrush = !paletteColours.some(
    (c) => normalizeHex(c) === normalizedActive
  );

  return (
    <div className="flex flex-col">
      <h2 className="text-lg font-bold tracking-tight text-[#17191C] sm:text-xl">
        Choose colours
      </h2>
      <p className="mt-1 text-xs text-[#6B6962]">Current palette</p>

      {/* Three large circular swatches matching Screen 01 & 02 */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {DISPLAY_SLOT_ORDER.map((slotIndex) => {
          const hex = paletteColours[slotIndex] || '#102B46';
          const isSelected = normalizeHex(hex) === normalizedActive;
          const checkColor = getContrastTextForHex(hex);
          const colourName = paletteColourNames?.[slotIndex] || hex;

          return (
            <button
              key={`circle-slot-${slotIndex}`}
              type="button"
              onClick={() => onSelectActiveColour(hex)}
              aria-pressed={isSelected}
              aria-label={`Select ${colourName} (${hex})`}
              className="group flex cursor-pointer flex-col items-center gap-2 focus-visible:rounded-xl"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full border transition-transform group-hover:scale-[1.03] sm:h-[60px] sm:w-[60px] ${
                  isSelected
                    ? 'border-[#1B2026] ring-2 ring-[#1B2026] ring-offset-2'
                    : 'border-black/15'
                }`}
                style={{ backgroundColor: hex, color: checkColor }}
              >
                {isSelected && (
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
              <span className="font-mono text-[11px] font-medium text-[#6B6962]">
                {hex}
              </span>
            </button>
          );
        })}
      </div>

      {/* Browse 180 palettes & More colours buttons */}
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={onOpenPaletteDrawer}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DFDFD9] bg-white px-4 py-2.5 text-sm font-semibold text-[#17191C] transition-colors hover:border-[#B5B4AD] hover:bg-[#FAF9F6]"
        >
          <span className="hidden sm:inline">
            Browse {totalPaletteCount} palettes
          </span>
          <span className="sm:hidden">Browse palettes</span>
          <span aria-hidden="true">›</span>
        </button>

        <button
          type="button"
          onClick={onOpenColourPicker}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DFDFD9] bg-white px-4 py-2.5 text-sm font-semibold text-[#17191C] transition-colors hover:border-[#B5B4AD] hover:bg-[#FAF9F6]"
        >
          <span>More colours</span>
          <span aria-hidden="true">+</span>
        </button>
      </div>

      {/* Selected colour summary */}
      <div
        className={`mt-5 rounded-xl border p-3 transition-colors ${
          isCustomBrush
            ? 'border-[#1B2026] bg-[#FAF9F6]'
            : 'border-transparent border-t-[#F0EFEA] rounded-none px-0 pb-0 pt-4'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#57534E]">
            {isCustomBrush ? 'Custom colour active' : 'Selected colour'}
          </span>
          <button
            type="button"
            onClick={onCyclePaletteSlots}
            className="cursor-pointer text-[11px] font-medium text-[#57534E] underline underline-offset-2 hover:text-[#17191C]"
          >
            Swap roles
          </button>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <span
            className="h-7 w-7 shrink-0 rounded-full border border-black/15"
            style={{ backgroundColor: normalizedActive }}
            aria-hidden="true"
          />
          <span className="font-mono text-sm font-bold text-[#17191C]">
            {normalizedActive}
          </span>
          {isCustomBrush && (
            <span className="ml-auto rounded-full bg-[#1B2026] px-2 py-0.5 text-[10px] font-semibold text-white">
              Ready to paint
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs text-[#6B6962]">
          Tap any coloured area on the logo to apply.
        </p>
      </div>
    </div>
  );
}
