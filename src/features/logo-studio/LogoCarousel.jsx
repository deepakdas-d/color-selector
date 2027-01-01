import { useEffect, useRef, useState } from 'react';
import LogoSvg from './LogoSvg.jsx';
import {
  areRegionMapsEqual,
  getOriginalRegionColours,
} from './colourUtils.js';

export default function LogoCarousel({
  logos,
  selectedLogoId,
  conceptEntries,
  onSelectLogo,
}) {
  const cardRefs = useRef({});
  const touchStartXRef = useRef(null);
  const [showJumpGrid, setShowJumpGrid] = useState(false);

  const currentIndex = Math.max(
    0,
    logos.findIndex((item) => item.id === selectedLogoId)
  );
  const currentLogo = logos[currentIndex] || logos[0];

  useEffect(() => {
    const activeCard = cardRefs.current[selectedLogoId];
    if (activeCard && typeof activeCard.scrollIntoView === 'function') {
      activeCard.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedLogoId]);

  function stepConcept(delta) {
    const nextIndex = (currentIndex + delta + logos.length) % logos.length;
    onSelectLogo(logos[nextIndex].id);
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepConcept(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepConcept(1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      onSelectLogo(logos[0].id);
    } else if (event.key === 'End') {
      event.preventDefault();
      onSelectLogo(logos[logos.length - 1].id);
    }
  }

  function handleTouchStart(event) {
    if (event.touches.length === 1) {
      touchStartXRef.current = event.touches[0].clientX;
    }
  }

  function handleTouchEnd(event) {
    if (touchStartXRef.current === null || event.changedTouches.length !== 1) {
      return;
    }
    const deltaX = event.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) > 65) {
      stepConcept(deltaX < 0 ? 1 : -1);
    }
  }

  return (
    <section aria-label="Choose your logo A to Z" className="w-full">
      {/* Section heading + subtle Concept Q of 26 jump toggle */}
      <div
        className="mb-3 flex items-baseline justify-between gap-3"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <h2 className="text-lg font-bold tracking-tight text-[#17191C] sm:text-xl">
          Choose your logo
        </h2>

        <button
          type="button"
          onClick={() => setShowJumpGrid((open) => !open)}
          aria-expanded={showJumpGrid}
          title="Click to jump directly to any letter A–Z"
          className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-[#6B6962] transition-colors hover:bg-[#F3F2EE] hover:text-[#17191C]"
        >
          Concept {currentLogo.id} of {logos.length}
        </button>
      </div>

      {/* Optional compact A–Z jump-to-letter bar (toggled cleanly by Concept Q of 26) */}
      {showJumpGrid && (
        <div
          role="navigation"
          aria-label="Jump to concept letter"
          className="studio-scroll mb-3 flex flex-wrap gap-1 rounded-xl border border-[#EAE9E4] bg-[#FAF9F6] p-2"
        >
          {logos.map((logo) => {
            const isSelected = logo.id === selectedLogoId;
            return (
              <button
                key={logo.id}
                type="button"
                onClick={() => {
                  onSelectLogo(logo.id);
                  setShowJumpGrid(false);
                }}
                aria-current={isSelected ? 'true' : undefined}
                title={`Concept ${logo.id}: ${logo.name}`}
                className={`flex h-7 min-w-[28px] cursor-pointer items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#1B2026] text-white'
                    : 'text-[#57534E] hover:bg-[#EAE9E3] hover:text-[#17191C]'
                }`}
              >
                {logo.id}
              </button>
            );
          })}
        </div>
      )}

      {/* Horizontal carousel with clean flanking prev/next buttons */}
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => stepConcept(-1)}
          aria-label="Previous logo concept"
          className="hidden w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#EAE9E4] bg-white text-[#57534E] transition-colors hover:border-[#C7C6BE] hover:bg-[#FAF9F6] hover:text-[#17191C] sm:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Scrollable logo concepts A to Z. Use left and right arrow keys to switch concepts."
          className="studio-scroll flex min-w-0 flex-1 snap-x snap-mandatory items-stretch gap-2.5 overflow-x-auto py-0.5"
        >
          {logos.map((logo) => {
            const isSelected = logo.id === selectedLogoId;
            const entry = conceptEntries[logo.id];
            const displayColours =
              entry?.regionColours || getOriginalRegionColours(logo);
            const cardTint =
              entry?.paletteColours?.[0] || logo.originalPalette[0] || '#F4F3EE';
            const isEdited =
              entry &&
              !areRegionMapsEqual(
                logo,
                entry.regionColours,
                getOriginalRegionColours(logo)
              );

            return (
              <button
                key={logo.id}
                ref={(el) => {
                  cardRefs.current[logo.id] = el;
                }}
                type="button"
                onClick={() => onSelectLogo(logo.id)}
                aria-pressed={isSelected}
                aria-label={`Concept ${logo.id}: ${logo.name}`}
                className={`group relative flex shrink-0 snap-center cursor-pointer flex-col rounded-xl bg-white p-1.5 pb-2 text-center transition-all ${
                  isSelected
                    ? 'w-[122px] border-2 border-[#1B2026] sm:w-[138px]'
                    : 'w-[106px] border border-[#EAE9E4] hover:border-[#BDBCB5] sm:w-[124px]'
                }`}
              >
                <div
                  className="flex aspect-[640/280] w-full items-center justify-center rounded-lg px-2 py-1.5"
                  style={{ backgroundColor: cardTint }}
                >
                  <LogoSvg
                    logo={logo}
                    regionColours={displayColours}
                    className="h-auto max-h-full w-full"
                    ariaLabel={`Concept ${logo.id}: ${logo.name}`}
                  />
                </div>

                <span
                  className={`mt-1.5 text-xs ${
                    isSelected
                      ? 'font-bold text-[#17191C]'
                      : 'font-medium text-[#57534E]'
                  }`}
                >
                  {logo.id}
                </span>

                {isEdited && (
                  <span
                    className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#1B2026]"
                    title="Customised"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepConcept(1)}
          aria-label="Next logo concept"
          className="hidden w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#EAE9E4] bg-white text-[#57534E] transition-colors hover:border-[#C7C6BE] hover:bg-[#FAF9F6] hover:text-[#17191C] sm:flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
