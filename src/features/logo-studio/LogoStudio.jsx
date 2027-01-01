import { useEffect, useRef, useState } from 'react';
import logosData from '../../data/logos.json';
import palettesData from '../../data/palettes.json';
import LogoCarousel from './LogoCarousel.jsx';
import LogoCanvas from './LogoCanvas.jsx';
import ColourControls from './ColourControls.jsx';
import ColourPicker from './ColourPicker.jsx';
import PaletteLibrary from './PaletteLibrary.jsx';
import VisitingCardPreview from './VisitingCardPreview.jsx';
import Confirmation from './Confirmation.jsx';
import {
  applyPaletteToLogo,
  areRegionMapsEqual,
  createCustomPaletteId,
  createInitialConceptEntry,
  getOriginalRegionColours,
  loadStudioStorage,
  normalizeHex,
  pickRandomCuratedPalette,
  pushConceptSnapshot,
  pushRecentColour,
  saveStudioStorage,
} from './colourUtils.js';

const CURATED_BY_ID = new Map(palettesData.map((p) => [p.id, p]));
const LOGO_BY_ID = new Map(logosData.map((l) => [l.id, l]));

const CATEGORIES = (() => {
  const counts = new Map();
  for (const p of palettesData) {
    counts.set(p.category, (counts.get(p.category) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
})();

export default function LogoStudio() {
  const [initial] = useState(() => loadStudioStorage(logosData, palettesData));

  const [selectedLogoId, setSelectedLogoId] = useState(initial.selectedLogoId);
  const [conceptEntries, setConceptEntries] = useState(initial.conceptEntries);
  const [confirmedSelection, setConfirmedSelection] = useState(
    initial.confirmedSelection
  );
  const [recentColours, setRecentColours] = useState(initial.recentColours);
  const [savedPalettes, setSavedPalettes] = useState(initial.savedPalettes);
  const [cardSettings, setCardSettings] = useState(initial.cardSettings);

  const currentLogo = LOGO_BY_ID.get(selectedLogoId) || logosData[0];
  const currentEntry =
    conceptEntries[currentLogo.id] ||
    createInitialConceptEntry(currentLogo, null);

  // Default selected brush to primary ink (matching Screen 01: #102B46 selected)
  const [activeColour, setActiveColour] = useState(
    () => currentEntry.paletteColours[1] || currentEntry.paletteColours[2]
  );
  const [artboardBg, setArtboardBg] = useState('tint'); // tint | white | dark
  const [workspaceView, setWorkspaceView] = useState('logo'); // logo | card
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'palettes' | 'picker'
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const statusTimerRef = useRef(null);

  const allPalettes = [...savedPalettes, ...palettesData];
  const paletteById = new Map(allPalettes.map((p) => [p.id, p]));

  const sourcePalette = currentEntry.paletteId
    ? paletteById.get(currentEntry.paletteId) || null
    : null;

  const curatedSourcePalette = currentEntry.paletteId
    ? CURATED_BY_ID.get(currentEntry.paletteId) || null
    : null;

  const workingSlotsDifferFromCurated =
    Boolean(curatedSourcePalette) &&
    curatedSourcePalette.colours.some(
      (hex, idx) => hex !== currentEntry.paletteColours[idx]
    );

  const canUndo = currentEntry.historyIndex > 0;
  const canRedo = currentEntry.historyIndex < currentEntry.history.length - 1;

  useEffect(() => {
    saveStudioStorage({
      selectedLogoId,
      conceptEntries,
      confirmedSelection,
      recentColours,
      savedPalettes,
      cardSettings,
    });
  }, [
    selectedLogoId,
    conceptEntries,
    confirmedSelection,
    recentColours,
    savedPalettes,
    cardSettings,
  ]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  function announce(message) {
    setStatusMessage(message);
    if (statusTimerRef.current) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage('');
      statusTimerRef.current = null;
    }, 2600);
  }

  function updateCurrentConcept(mutator) {
    setConceptEntries((prev) => {
      const existing =
        prev[currentLogo.id] || createInitialConceptEntry(currentLogo, null);
      const next = mutator(existing);
      if (!next) return prev;
      return {
        ...prev,
        [currentLogo.id]: next,
      };
    });
  }

  function handleSelectActiveColour(hex, { recordRecent = true } = {}) {
    const valid = normalizeHex(hex);
    if (!valid) return;
    setActiveColour(valid);
    if (recordRecent) {
      setRecentColours((prev) => pushRecentColour(prev, valid));
    }
  }

  function handleSelectLogo(nextLogoId) {
    const targetLogo = LOGO_BY_ID.get(nextLogoId);
    if (!targetLogo) return;

    setSelectedLogoId(nextLogoId);
    setHoveredRegion(null);
    setSelectedRegion(null);
    setShowConfirmation(false);

    setConceptEntries((prev) => {
      if (prev[nextLogoId]) return prev;
      return {
        ...prev,
        [nextLogoId]: createInitialConceptEntry(targetLogo, null),
      };
    });

    const nextEntry =
      conceptEntries[nextLogoId] || createInitialConceptEntry(targetLogo, null);
    setActiveColour(nextEntry.paletteColours[1] || nextEntry.paletteColours[2]);
  }

  function handleSelectPalette(palette) {
    const nextRegionColours = applyPaletteToLogo(currentLogo, palette.colours);
    const nextSnapshot = {
      regionColours: nextRegionColours,
      paletteId: palette.id,
      paletteColours: [...palette.colours],
    };

    updateCurrentConcept((entry) => pushConceptSnapshot(entry, nextSnapshot));
    setActiveColour(palette.colours[1]);
    announce(
      `Applied ${palette.isSavedLocal ? '' : `#${palette.number} `}${palette.name}.`
    );

    // On mobile, close drawer smoothly right after selecting a palette
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 767px)').matches
    ) {
      setActiveDrawer(null);
    }
  }

  function handleRegionPaint(regionId, overrideHex) {
    const validHex = normalizeHex(overrideHex || activeColour);
    if (!validHex) return;

    setSelectedRegion(regionId);
    setRecentColours((prev) => pushRecentColour(prev, validHex));

    if (normalizeHex(currentEntry.regionColours[regionId]) === validHex) {
      return;
    }

    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: {
          ...entry.regionColours,
          [regionId]: validHex,
        },
        paletteId: entry.paletteId,
        paletteColours: [...entry.paletteColours],
      })
    );

    const regionMeta = currentLogo.regions.find((r) => r.id === regionId);
    if (regionMeta) {
      announce(`Painted ${regionMeta.label} with ${validHex}.`);
    }
  }

  function handleReplacePaletteSlot(slotIndex, hex) {
    const valid = normalizeHex(hex);
    if (!valid) return;
    const oldSlotHex = normalizeHex(currentEntry.paletteColours[slotIndex]);
    const nextPaletteColours = [...currentEntry.paletteColours];
    nextPaletteColours[slotIndex] = valid;

    // Also recolour any logo regions currently using that slot's old colour so replacing
    // a palette swatch immediately updates both the palette circle and the logo artwork.
    const nextRegionColours = { ...currentEntry.regionColours };
    for (const region of currentLogo.regions) {
      if (
        normalizeHex(nextRegionColours[region.id]) === oldSlotHex ||
        region.defaultSlot === slotIndex
      ) {
        if (normalizeHex(nextRegionColours[region.id]) === oldSlotHex) {
          nextRegionColours[region.id] = valid;
        }
      }
    }

    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: nextRegionColours,
        paletteId: entry.paletteId,
        paletteColours: nextPaletteColours,
      })
    );
    setActiveColour(valid);
    setRecentColours((prev) => pushRecentColour(prev, valid));
    const slotNames = ['Light', 'Primary', 'Accent'];
    announce(`Replaced ${slotNames[slotIndex] || 'swatch'} colour with ${valid}.`);
  }

  function handleSaveCustomPalette(name) {
    const id = createCustomPaletteId(name);
    const nextPalette = {
      id,
      number: 'CUS',
      name,
      category: 'Saved custom palettes',
      description: 'Custom palette saved locally on this device.',
      colours: [...currentEntry.paletteColours],
      colourNames: ['Slot 1', 'Slot 2', 'Slot 3'],
      isSavedLocal: true,
    };
    setSavedPalettes((prev) => [nextPalette, ...prev]);
    announce(`Saved "${name}" on this device.`);
  }

  function handleDeleteSavedPalette(idToDelete) {
    setSavedPalettes((prev) => prev.filter((p) => p.id !== idToDelete));
    if (
      selectedCategory === 'Saved custom palettes' &&
      savedPalettes.length <= 1
    ) {
      setSelectedCategory('All');
    }
    announce('Removed saved palette.');
  }

  function handleCyclePaletteSlots() {
    const [c0, c1, c2] = currentEntry.paletteColours;
    const nextPaletteColours = [c1, c2, c0];
    const nextRegionColours = applyPaletteToLogo(
      currentLogo,
      nextPaletteColours
    );

    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: nextRegionColours,
        paletteId: entry.paletteId,
        paletteColours: nextPaletteColours,
      })
    );
    setActiveColour(nextPaletteColours[1]);
    announce('Swapped palette colour roles.');
  }

  function handleUndo() {
    if (!canUndo) return;
    updateCurrentConcept((entry) => {
      const nextIndex = entry.historyIndex - 1;
      const snap = entry.history[nextIndex];
      return {
        ...entry,
        ...snap,
        historyIndex: nextIndex,
      };
    });
    announce('Undid last change.');
  }

  function handleRedo() {
    if (!canRedo) return;
    updateCurrentConcept((entry) => {
      const nextIndex = entry.historyIndex + 1;
      const snap = entry.history[nextIndex];
      return {
        ...entry,
        ...snap,
        historyIndex: nextIndex,
      };
    });
    announce('Redid change.');
  }

  function handleResetToPalette() {
    if (!sourcePalette) return;
    const nextRegionColours = applyPaletteToLogo(
      currentLogo,
      sourcePalette.colours
    );
    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: nextRegionColours,
        paletteId: sourcePalette.id,
        paletteColours: [...sourcePalette.colours],
      })
    );
    setActiveColour(sourcePalette.colours[1]);
    announce(`Reset Concept ${currentLogo.id} to ${sourcePalette.name}.`);
  }

  function handleReturnToCuratedSlots() {
    if (!curatedSourcePalette) return;
    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: { ...entry.regionColours },
        paletteId: curatedSourcePalette.id,
        paletteColours: [...curatedSourcePalette.colours],
      })
    );
    announce(`Restored palette swatches to ${curatedSourcePalette.name}.`);
  }

  function handleResetToOriginal() {
    const originalColours = getOriginalRegionColours(currentLogo);
    updateCurrentConcept((entry) =>
      pushConceptSnapshot(entry, {
        regionColours: originalColours,
        paletteId: null,
        paletteColours: [...currentLogo.originalPalette],
      })
    );
    setActiveColour(currentLogo.originalPalette[1]);
    announce(`Reset Concept ${currentLogo.id} to original colours.`);
  }

  function handleStepPalette(delta) {
    const currentIdx = palettesData.findIndex(
      (p) => p.id === currentEntry.paletteId
    );
    const nextIdx =
      currentIdx === -1
        ? delta > 0
          ? 0
          : palettesData.length - 1
        : (currentIdx + delta + palettesData.length) % palettesData.length;
    handleSelectPalette(palettesData[nextIdx]);
  }

  function handleShuffleCuratedPalette() {
    const pick = pickRandomCuratedPalette(palettesData, currentEntry.paletteId);
    handleSelectPalette(pick);
  }

  function handleConfirmSelection() {
    const record = {
      logoId: currentLogo.id,
      paletteId: currentEntry.paletteId,
      paletteColours: [...currentEntry.paletteColours],
      regionColours: { ...currentEntry.regionColours },
      cardSettings: {
        ...cardSettings,
        contact: { ...cardSettings.contact },
      },
      confirmedAt: new Date().toISOString(),
    };
    setConfirmedSelection(record);
    setActiveDrawer(null);
    setShowConfirmation(true);
    announce(`Confirmed Concept ${currentLogo.id} on this device.`);
  }

  // Keyboard shortcuts: Escape closes drawer, Ctrl+Z / Ctrl+Y for Undo/Redo
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && activeDrawer) {
        setActiveDrawer(null);
        return;
      }

      const target = event.target;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable || showConfirmation) return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'y'
      ) {
        event.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const query = searchQuery.trim().toLowerCase();
  const filteredPalettes = allPalettes.filter((palette) => {
    if (selectedCategory !== 'All' && palette.category !== selectedCategory) {
      return false;
    }
    if (!query) return true;
    return (
      palette.number.toLowerCase().includes(query) ||
      palette.name.toLowerCase().includes(query) ||
      palette.category.toLowerCase().includes(query) ||
      palette.description.toLowerCase().includes(query) ||
      palette.colours.some((hex) => hex.toLowerCase().includes(query)) ||
      (palette.colourNames || []).some((n) => n.toLowerCase().includes(query))
    );
  });

  const confirmedLogo = confirmedSelection
    ? LOGO_BY_ID.get(confirmedSelection.logoId) || currentLogo
    : currentLogo;
  const confirmedPalette = confirmedSelection?.paletteId
    ? paletteById.get(confirmedSelection.paletteId) || null
    : null;
  const confirmedIsCustomised = confirmedSelection
    ? confirmedPalette
      ? !areRegionMapsEqual(
          confirmedLogo,
          confirmedSelection.regionColours,
          applyPaletteToLogo(confirmedLogo, confirmedPalette.colours)
        )
      : true
    : false;

  return (
    <div className="min-h-screen bg-[#F3F2EE] text-[#17191C] sm:px-5 sm:py-6">
      {/* Main calm editorial studio sheet */}
      <div className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col bg-white sm:min-h-0 sm:rounded-2xl sm:border sm:border-[#E6E5DF]">
        {/* Restrained minimal header matching Screens 01–04 */}
        <header className="flex items-center justify-between gap-3 border-b border-[#EFECE6] px-4 py-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-bold tracking-tight text-[#17191C]">
              Shobha Holidays
            </h1>
            {confirmedSelection && !showConfirmation && (
              <button
                type="button"
                onClick={() => setShowConfirmation(true)}
                className="cursor-pointer rounded-full border border-[#E2E1DB] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E] hover:border-[#1B2026] hover:text-[#17191C]"
              >
                Confirmed: {confirmedSelection.logoId}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {showConfirmation ? (
              <button
                type="button"
                onClick={() => setShowConfirmation(false)}
                className="cursor-pointer text-xs font-semibold text-[#17191C] underline underline-offset-4"
              >
                Back to studio
              </button>
            ) : (
              <span className="text-xs font-medium text-[#737373]">
                Logo studio
              </span>
            )}
          </div>
        </header>

        {/* Live status announcer */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {statusMessage}
        </div>
        {statusMessage && (
          <div className="fixed bottom-4 right-4 z-50 max-w-xs rounded-xl bg-[#1B2026] px-4 py-2.5 text-xs font-medium text-white">
            {statusMessage}
          </div>
        )}

        {showConfirmation && confirmedSelection ? (
          <Confirmation
            logo={confirmedLogo}
            regionColours={confirmedSelection.regionColours}
            sourcePalette={confirmedPalette}
            paletteColours={confirmedSelection.paletteColours}
            cardSettings={confirmedSelection.cardSettings || cardSettings}
            isCustomised={confirmedIsCustomised}
            confirmedAt={confirmedSelection.confirmedAt}
            onEditSelection={() => {
              setSelectedLogoId(confirmedSelection.logoId);
              setShowConfirmation(false);
            }}
            onAnnounce={announce}
          />
        ) : (
          <main className="flex flex-1 flex-col px-4 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
            {/* Step 1: Choose your logo (A–Z Carousel) */}
            <LogoCarousel
              logos={logosData}
              selectedLogoId={currentLogo.id}
              conceptEntries={conceptEntries}
              onSelectLogo={handleSelectLogo}
            />

            <hr className="my-5 border-[#F0EFEA] sm:my-6" />

            {/* Step 2 & 3: Main two-column simplified workspace */}
            <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_316px] lg:gap-8">
              {/* Left: Make it yours (Logo artboard OR Visiting card preview) */}
              <div>
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold tracking-tight text-[#17191C] sm:text-xl">
                    {workspaceView === 'card'
                      ? 'Preview your brand'
                      : 'Make it yours'}
                  </h2>

                  {/* Clean Logo | Visiting card pill toggle */}
                  <div
                    role="tablist"
                    aria-label="Preview mode"
                    className="grid w-full grid-cols-2 rounded-xl bg-[#F3F2EE] p-1 sm:w-auto sm:min-w-[220px]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={workspaceView === 'logo'}
                      onClick={() => setWorkspaceView('logo')}
                      className={`min-h-[36px] cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                        workspaceView === 'logo'
                          ? 'bg-[#1B2026] text-white'
                          : 'text-[#57534E] hover:text-[#17191C]'
                      }`}
                    >
                      Logo
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={workspaceView === 'card'}
                      onClick={() => setWorkspaceView('card')}
                      className={`min-h-[36px] cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                        workspaceView === 'card'
                          ? 'bg-[#1B2026] text-white'
                          : 'text-[#57534E] hover:text-[#17191C]'
                      }`}
                    >
                      Visiting card
                    </button>
                  </div>
                </div>

                {workspaceView === 'logo' ? (
                  <LogoCanvas
                    logo={currentLogo}
                    regionColours={currentEntry.regionColours}
                    paletteTint={currentEntry.paletteColours[0]}
                    activeColour={activeColour}
                    artboardBg={artboardBg}
                    onArtboardBgChange={setArtboardBg}
                    hoveredRegion={hoveredRegion}
                    selectedRegion={selectedRegion}
                    onRegionHover={setHoveredRegion}
                    onRegionPaint={(regionId) => handleRegionPaint(regionId)}
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    onResetToPalette={handleResetToPalette}
                    onResetToOriginal={handleResetToOriginal}
                    hasSourcePalette={Boolean(sourcePalette)}
                  />
                ) : (
                  <VisitingCardPreview
                    logo={currentLogo}
                    regionColours={currentEntry.regionColours}
                    paletteColours={currentEntry.paletteColours}
                    activeColour={activeColour}
                    cardSettings={cardSettings}
                    onCardSettingsChange={setCardSettings}
                    onAnnounce={announce}
                  />
                )}
              </div>

              {/* Right: Choose colours (3 circular swatches + Browse 180 palettes + More colours) */}
              <div className="lg:border-l lg:border-[#F0EFEA] lg:pl-7">
                <ColourControls
                  paletteColours={currentEntry.paletteColours}
                  paletteColourNames={sourcePalette?.colourNames}
                  activeColour={activeColour}
                  onSelectActiveColour={(hex) =>
                    handleSelectActiveColour(hex, { recordRecent: true })
                  }
                  onOpenPaletteDrawer={() => setActiveDrawer('palettes')}
                  onOpenColourPicker={() => setActiveDrawer('picker')}
                  onCyclePaletteSlots={handleCyclePaletteSlots}
                  totalPaletteCount={palettesData.length}
                />
              </div>
            </div>

            {/* Clean Footer Bar: Concept label + local save note + Confirm selection CTA */}
            <footer className="mt-7 flex flex-col gap-4 border-t border-[#F0EFEA] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-[#17191C]">
                  {currentLogo.id} · {currentLogo.name}
                </p>
                <p className="mt-0.5 text-xs text-[#737373]">
                  Your changes stay saved on this device.
                </p>
              </div>

              <button
                type="button"
                onClick={handleConfirmSelection}
                className="min-h-[46px] w-full cursor-pointer rounded-xl bg-[#1B2026] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2F3640] sm:w-auto"
              >
                Confirm selection
              </button>
            </footer>
          </main>
        )}
      </div>

      {/* Slide-over drawer / sheet for "Browse 180 palettes" and "More colours" */}
      {activeDrawer && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label={
            activeDrawer === 'palettes'
              ? 'Browse 180 curated palettes'
              : 'More colours picker'
          }
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="flex h-full w-full max-w-[390px] flex-col border-l border-[#E6E5DF] bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            {activeDrawer === 'palettes' ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-[#EFECE6] px-4 py-3.5">
                  <div>
                    <h2 className="text-base font-bold text-[#17191C]">
                      Browse 180 palettes
                    </h2>
                    <p className="text-[11px] text-[#6B6962]">
                      Tap any palette to recolour Concept {currentLogo.id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer(null)}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-[#E2E1DB] px-3 py-1 text-xs font-semibold text-[#17191C] hover:bg-[#FAF9F6]"
                  >
                    Done
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-hidden">
                  <PaletteLibrary
                    palettes={allPalettes}
                    filteredPalettes={filteredPalettes}
                    categories={CATEGORIES}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedPaletteId={currentEntry.paletteId}
                    onSelectPalette={handleSelectPalette}
                    onStepPalette={handleStepPalette}
                    onShuffleCuratedPalette={handleShuffleCuratedPalette}
                    onClearFilters={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    savedCount={savedPalettes.length}
                    onDeleteSavedPalette={handleDeleteSavedPalette}
                  />
                </div>
              </div>
            ) : (
              <ColourPicker
                activeColour={activeColour}
                onSelectActiveColour={handleSelectActiveColour}
                onConfirmColour={(hex) => {
                  setActiveDrawer(null);
                  if (workspaceView !== 'logo') {
                    setWorkspaceView('logo');
                  }
                  announce(`Selected ${hex}. Click any part of the logo to paint.`);
                }}
                onCancel={() => setActiveDrawer(null)}
                paletteColours={currentEntry.paletteColours}
                onReplacePaletteSlot={handleReplacePaletteSlot}
                onSaveCustomPalette={handleSaveCustomPalette}
                canReturnToCurated={workingSlotsDifferFromCurated}
                onReturnToCurated={handleReturnToCuratedSlots}
                recentColours={recentColours}
                logoRegions={currentLogo.regions}
                onPaintRegionWithColour={(regionId, hex) => {
                  handleSelectActiveColour(hex, { recordRecent: true });
                  handleRegionPaint(regionId, hex);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
