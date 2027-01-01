import { useRef, useState } from 'react';
import {
  HEX_HONEYCOMB_CELLS,
  NEUTRAL_RAMP,
  getContrastTextForHex,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  normalizeHex,
  rgbToHex,
} from './colourUtils.js';

const HEX_RADIUS = 10.9;

function hexPolygonPoints(cx, cy, radius) {
  const pts = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

export default function ColourPicker({
  activeColour,
  onSelectActiveColour,
  onConfirmColour,
  onCancel,
  paletteColours,
  onReplacePaletteSlot,
  onSaveCustomPalette,
  canReturnToCurated,
  onReturnToCurated,
  recentColours,
}) {
  const svAreaRef = useRef(null);
  const draggingRef = useRef(false);

  const [draftColour, setDraftColour] = useState(
    () => normalizeHex(activeColour) || '#102B46'
  );
  const [hueOverride, setHueOverride] = useState(null);
  const [hexTextDraft, setHexTextDraft] = useState(null);
  const [hexError, setHexError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);

  const rgb = hexToRgb(draftColour);
  const derivedHsv = hexToHsv(draftColour);
  const currentHue =
    derivedHsv.s === 0 && hueOverride !== null ? hueOverride : derivedHsv.h;
  const currentSat = derivedHsv.s;
  const currentVal = derivedHsv.v;
  const pureHueHex = hsvToHex(currentHue, 100, 100);

  function setValidDraft(nextHex) {
    const valid = normalizeHex(nextHex);
    if (!valid) return;
    setDraftColour(valid);
    setHexTextDraft(null);
    setHexError('');
  }

  function updateFromPointer(clientX, clientY) {
    const box = svAreaRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const xRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const yRatio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const nextS = Math.round(xRatio * 100);
    const nextV = Math.round((1 - yRatio) * 100);
    setValidDraft(hsvToHex(currentHue, nextS, nextV));
  }

  function handleSvPointerDown(event) {
    event.preventDefault();
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromPointer(event.clientX, event.clientY);
  }

  function handleSvPointerMove(event) {
    if (!draggingRef.current) return;
    updateFromPointer(event.clientX, event.clientY);
  }

  function handleSvPointerUp(event) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }

  function handleSvKeyDown(event) {
    const step = event.shiftKey ? 10 : 2;
    let nextS = currentSat;
    let nextV = currentVal;
    if (event.key === 'ArrowRight') nextS = Math.min(100, currentSat + step);
    else if (event.key === 'ArrowLeft') nextS = Math.max(0, currentSat - step);
    else if (event.key === 'ArrowUp') nextV = Math.min(100, currentVal + step);
    else if (event.key === 'ArrowDown') nextV = Math.max(0, currentVal - step);
    else return;
    event.preventDefault();
    setValidDraft(hsvToHex(currentHue, nextS, nextV));
  }

  function handleHueChange(val) {
    const h = Number(val);
    setHueOverride(h);
    const effS = currentSat === 0 ? 75 : currentSat;
    const effV = currentVal === 0 ? 80 : currentVal;
    setValidDraft(hsvToHex(h, effS, effV));
  }

  function handleHexInputChange(raw) {
    setHexTextDraft(raw);
    const valid = normalizeHex(raw);
    if (valid) {
      setDraftColour(valid);
      setHueOverride(null);
      setHexError('');
    } else {
      setHexError('Enter a valid 6-digit HEX (e.g. #102B46).');
    }
  }

  function handleRgbChange(channel, rawValue) {
    const numeric = Math.max(
      0,
      Math.min(255, parseInt(rawValue || '0', 10) || 0)
    );
    const nextRgb = { ...rgb, [channel]: numeric };
    setHueOverride(null);
    setValidDraft(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b));
  }

  function handleUseThisColour() {
    onSelectActiveColour(draftColour, { recordRecent: true });
    onConfirmColour?.(draftColour);
  }

  function handleSavePaletteSubmit(event) {
    event.preventDefault();
    const trimmed = saveName.trim();
    if (!trimmed) return;
    onSaveCustomPalette(trimmed);
    setSaveName('');
    setShowSaveForm(false);
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="studio-scroll flex-1 overflow-y-auto px-5 py-5">
        <h2 className="text-xl font-bold tracking-tight text-[#17191C]">
          More colours
        </h2>
        <p className="mt-1 text-xs text-[#6B6962]">
          Use any colour, then paint your logo.
        </p>

        {/* Hexagonal honeycomb spectrum (127 flat SVG hex swatches) */}
        <div className="mx-auto mt-4 w-full max-w-[280px]">
          <svg
            viewBox="-146 -136 292 272"
            className="block h-auto w-full select-none"
            role="group"
            aria-label="Hexagonal colour spectrum"
          >
            {HEX_HONEYCOMB_CELLS.map((cell) => {
              const isSelected = cell.hex === draftColour;
              return (
                <polygon
                  key={cell.id}
                  points={hexPolygonPoints(cell.cx, cell.cy, HEX_RADIUS)}
                  fill={cell.hex}
                  stroke={
                    isSelected
                      ? '#17191C'
                      : cell.hex === '#FFFFFF'
                        ? '#DFDFD9'
                        : 'rgba(23,23,23,0.06)'
                  }
                  strokeWidth={isSelected ? '2.4' : '0.6'}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select colour ${cell.label}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setHueOverride(null);
                    setValidDraft(cell.hex);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setHueOverride(null);
                      setValidDraft(cell.hex);
                    }
                  }}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                >
                  <title>{cell.label}</title>
                </polygon>
              );
            })}
          </svg>
        </div>

        {/* Neutrals row */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-[#17191C]">Neutrals</p>
          <div
            role="group"
            aria-label="Neutral greyscale swatches"
            className="grid grid-cols-13 gap-1"
          >
            {NEUTRAL_RAMP.map((hex) => {
              const isSelected = hex === draftColour;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValidDraft(hex)}
                  aria-label={`Select neutral ${hex}`}
                  aria-pressed={isSelected}
                  title={hex}
                  className={`aspect-square w-full cursor-pointer rounded-[4px] border ${
                    isSelected
                      ? 'z-10 border-[#1B2026] ring-2 ring-[#1B2026]'
                      : 'border-black/15 hover:opacity-85'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </div>

        {/* Fine-tune colour (HSV 2D area + Hue slider) */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-[#17191C]">
            Fine-tune colour
          </p>

          <div
            ref={svAreaRef}
            role="slider"
            tabIndex={0}
            aria-label="Saturation and brightness area. Use arrow keys to adjust."
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={currentSat}
            aria-valuetext={`Saturation ${currentSat}%, Brightness ${currentVal}%`}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            onPointerUp={handleSvPointerUp}
            onKeyDown={handleSvKeyDown}
            className="relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-black/10"
            style={{
              backgroundColor: pureHueHex,
              backgroundImage:
                'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_#17191C]"
              style={{
                left: `${currentSat}%`,
                top: `${100 - currentVal}%`,
                backgroundColor: draftColour,
              }}
            />
          </div>

          <div className="mt-3">
            <label htmlFor="hsv-hue-slider" className="sr-only">
              Hue
            </label>
            <input
              id="hsv-hue-slider"
              type="range"
              min="0"
              max="359"
              value={currentHue}
              onChange={(event) => handleHueChange(event.target.value)}
              className="h-3 w-full cursor-pointer appearance-none rounded-full border border-black/10"
              style={{
                background:
                  'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
              }}
            />
          </div>
        </div>

        {/* Clean HEX pill with native picker dot */}
        <div className="mt-4">
          <div
            className={`flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2 ${
              hexError ? 'border-[#B91C1C]' : 'border-[#E2E1DB]'
            }`}
          >
            <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-black/15">
              <input
                type="color"
                value={draftColour}
                onChange={(event) => {
                  const valid = normalizeHex(event.target.value);
                  if (valid) {
                    setHueOverride(null);
                    setValidDraft(valid);
                  }
                }}
                aria-label="Browser native colour picker"
                className="absolute -inset-2 h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
              />
            </div>

            <label htmlFor="picker-hex-input" className="sr-only">
              HEX colour value
            </label>
            <input
              id="picker-hex-input"
              type="text"
              value={hexTextDraft !== null ? hexTextDraft : draftColour}
              onChange={(event) => handleHexInputChange(event.target.value)}
              onBlur={() => {
                setHexTextDraft(null);
                setHexError('');
              }}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={Boolean(hexError)}
              className="min-w-0 flex-1 bg-transparent font-mono text-sm font-semibold uppercase text-[#17191C] focus:outline-none"
            />
          </div>
          {hexError && (
            <p role="alert" className="mt-1.5 text-[11px] text-[#B91C1C]">
              {hexError}
            </p>
          )}
        </div>

        {/* Optional compact disclosure for RGB, Working Slots, Recents & Save Custom Palette */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowAdvanced((open) => !open)}
            aria-expanded={showAdvanced}
            className="cursor-pointer text-xs font-medium text-[#6B6962] underline underline-offset-4 hover:text-[#17191C]"
          >
            {showAdvanced
              ? 'Hide RGB, palette slots & recents'
              : 'RGB values, palette slots & recent colours'}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3 rounded-xl border border-[#EAE9E4] bg-[#FAF9F6] p-3">
              {/* RGB inputs */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'r', label: 'R', value: rgb.r },
                  { key: 'g', label: 'G', value: rgb.g },
                  { key: 'b', label: 'B', value: rgb.b },
                ].map((ch) => (
                  <div key={ch.key}>
                    <label
                      htmlFor={`picker-rgb-${ch.key}`}
                      className="mb-0.5 block text-[10px] font-medium text-[#6B6962]"
                    >
                      {ch.label}
                    </label>
                    <input
                      id={`picker-rgb-${ch.key}`}
                      type="number"
                      min={0}
                      max={255}
                      value={ch.value}
                      onChange={(e) => handleRgbChange(ch.key, e.target.value)}
                      className="min-h-[32px] w-full rounded-lg border border-[#D8D7D0] bg-white px-2 py-1 font-mono text-xs text-[#17191C]"
                    />
                  </div>
                ))}
              </div>

              {/* Working palette slots */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#17191C]">
                    Replace working slot
                  </span>
                  {canReturnToCurated && (
                    <button
                      type="button"
                      onClick={onReturnToCurated}
                      className="cursor-pointer text-[10px] font-medium text-[#17191C] underline"
                    >
                      Restore curated
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {paletteColours.map((slotHex, idx) => (
                    <button
                      key={`slot-${idx}`}
                      type="button"
                      onClick={() => onReplacePaletteSlot(idx, draftColour)}
                      className="flex min-h-[32px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#DCDCD5] bg-white px-2 text-[11px] font-medium text-[#17191C] hover:bg-[#F0EFEA]"
                      title={`Replace slot ${idx + 1} (${slotHex}) with ${draftColour}`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{
                          backgroundColor: slotHex,
                          color: getContrastTextForHex(slotHex),
                        }}
                      />
                      Set {idx + 1}
                    </button>
                  ))}
                </div>

                {!showSaveForm ? (
                  <button
                    type="button"
                    onClick={() => setShowSaveForm(true)}
                    className="mt-2 min-h-[30px] w-full cursor-pointer rounded-lg border border-dashed border-[#C7C6BE] bg-white px-2 py-1 text-[11px] font-medium text-[#57534E] hover:border-[#1B2026] hover:text-[#17191C]"
                  >
                    + Save working palette locally
                  </button>
                ) : (
                  <form
                    onSubmit={handleSavePaletteSubmit}
                    className="mt-2 flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                      maxLength={40}
                      placeholder="Custom palette name"
                      className="min-h-[32px] min-w-0 flex-1 rounded-lg border border-[#D8D7D0] bg-white px-2 text-xs"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!saveName.trim()}
                      className="min-h-[32px] cursor-pointer rounded-lg bg-[#1B2026] px-2.5 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Save
                    </button>
                  </form>
                )}
              </div>

              {/* Recent colours */}
              {recentColours.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B6962]">
                    Recently used
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recentColours.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setHueOverride(null);
                          setValidDraft(hex);
                        }}
                        aria-label={`Select recent colour ${hex}`}
                        title={hex}
                        className="h-6 w-6 cursor-pointer rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Cancel + Use this colour footer matching Screen 04 */}
      <div className="border-t border-[#EFECE6] bg-white px-5 py-4">
        <button
          type="button"
          onClick={onCancel}
          className="mb-2.5 cursor-pointer text-xs font-semibold text-[#57534E] hover:text-[#17191C]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleUseThisColour}
          className="min-h-[44px] w-full cursor-pointer rounded-xl bg-[#1B2026] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2F3640]"
        >
          Use this colour
        </button>
      </div>
    </div>
  );
}
