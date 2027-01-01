export default function PaletteLibrary({
  palettes,
  filteredPalettes,
  categories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  selectedPaletteId,
  onSelectPalette,
  onStepPalette,
  onShuffleCuratedPalette,
  onClearFilters,
  savedCount = 0,
  onDeleteSavedPalette,
}) {
  const hasFilters = selectedCategory !== 'All' || searchQuery.trim() !== '';

  // Group filtered palettes by category preserving original PDF category order
  const grouped = [];
  const groupIndex = new Map();
  for (const palette of filteredPalettes) {
    if (!groupIndex.has(palette.category)) {
      groupIndex.set(palette.category, grouped.length);
      grouped.push({ category: palette.category, items: [] });
    }
    grouped[groupIndex.get(palette.category)].items.push(palette);
  }

  return (
    <div className="flex h-full flex-col bg-[#FAF9F6]">
      {/* Library header & filters */}
      <div className="border-b border-[#E4E3DD] bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            Colour Palettes
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStepPalette(-1)}
              aria-label="Previous curated palette"
              title="Previous palette"
              className="min-h-[30px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-2 py-1 text-[11px] font-medium text-[#171717] hover:bg-[#F3F2EE]"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => onStepPalette(1)}
              aria-label="Next curated palette"
              title="Next palette"
              className="min-h-[30px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-2 py-1 text-[11px] font-medium text-[#171717] hover:bg-[#F3F2EE]"
            >
              Next
            </button>
            <button
              type="button"
              onClick={onShuffleCuratedPalette}
              aria-label="Pick another curated palette"
              title="Shuffle curated palette"
              className="min-h-[30px] cursor-pointer rounded border border-[#D8D7D0] bg-white px-2 py-1 text-[11px] font-medium text-[#171717] hover:bg-[#F3F2EE]"
            >
              Shuffle
            </button>
          </div>
        </div>

        {/* Search input */}
        <div className="relative mt-2.5">
          <label htmlFor="studio-palette-search" className="sr-only">
            Search 180 palettes by name, category, number or HEX
          </label>
          <svg
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            id="studio-palette-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, #001–180 or HEX..."
            className="min-h-[36px] w-full rounded border border-[#D8D7D0] bg-white py-1.5 pl-8 pr-3 text-xs text-[#171717] placeholder:text-[#8A8880] focus:border-[#171717] focus:outline-none"
          />
        </div>

        {/* Category select */}
        <div className="mt-2">
          <label
            htmlFor="studio-palette-category"
            className="sr-only"
          >
            Filter palettes by category
          </label>
          <select
            id="studio-palette-category"
            value={selectedCategory}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="min-h-[36px] w-full cursor-pointer rounded border border-[#D8D7D0] bg-white px-2.5 py-1.5 text-xs text-[#171717] focus:border-[#171717] focus:outline-none"
          >
            <option value="All">
              All {categories.length} categories ({palettes.length})
            </option>
            {savedCount > 0 && (
              <option value="Saved custom palettes">
                Saved custom palettes ({savedCount})
              </option>
            )}
            {categories.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#57534E]">
          <span>
            Showing <strong className="text-[#171717]">{filteredPalettes.length}</strong> of{' '}
            {palettes.length}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="cursor-pointer font-medium text-[#171717] underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Scrollable grouped list of 180 compact palette cards */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3">
        {grouped.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#D6D5CE] bg-white p-5 text-center">
            <p className="text-xs font-semibold text-[#171717]">
              No matching palettes
            </p>
            <p className="mt-1 text-[11px] text-[#57534E]">
              Try a different palette name, category or HEX code.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-3 min-h-[34px] cursor-pointer rounded bg-[#171717] px-3 py-1.5 text-xs font-medium text-white"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => (
              <div key={group.category}>
                <div className="sticky top-0 z-10 mb-2 flex items-center justify-between bg-[#FAF9F6]/95 py-1">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                    {group.category}
                  </h3>
                  <span className="text-[10px] text-[#737373]">
                    {group.items.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.items.map((palette) => {
                    const isSelected = palette.id === selectedPaletteId;
                    return (
                      <div key={palette.id} className="relative">
                        <button
                          type="button"
                          onClick={() => onSelectPalette(palette)}
                          aria-pressed={isSelected}
                          className={`w-full cursor-pointer rounded-md border bg-white p-2.5 text-left transition-colors ${
                            isSelected
                              ? 'border-[#171717] ring-1 ring-[#171717]'
                              : 'border-[#E4E3DD] hover:border-[#A8A69E]'
                          }`}
                        >
                          {/* Three exact swatches in PDF order */}
                          <div
                            className="mb-2 flex h-7 w-full overflow-hidden rounded border border-[#DFDFD9]"
                            aria-hidden="true"
                          >
                            {palette.colours.map((hex, idx) => (
                              <span
                                key={`${palette.id}-${idx}`}
                                className={`h-full flex-1 ${
                                  idx > 0 ? 'border-l border-black/10' : ''
                                }`}
                                style={{ backgroundColor: hex }}
                                title={`${palette.colourNames?.[idx] || ''}: ${hex}`}
                              />
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-[#171717]">
                              <span className="mr-1.5 font-mono text-[10px] font-medium text-[#6B6962]">
                                {palette.number}
                              </span>{' '}
                              {palette.name}
                            </p>
                            {isSelected && (
                              <span className="shrink-0 rounded bg-[#171717] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
                                Active
                              </span>
                            )}
                          </div>

                          {palette.description && (
                            <p className="mt-0.5 truncate text-[11px] text-[#57534E]">
                              {palette.description}
                            </p>
                          )}

                          <p className="mt-1 font-mono text-[10px] text-[#6B6962]">
                            {palette.colours.join(' · ')}
                          </p>
                        </button>

                        {palette.isSavedLocal && onDeleteSavedPalette && (
                          <button
                            type="button"
                            onClick={() => onDeleteSavedPalette(palette.id)}
                            aria-label={`Delete saved palette ${palette.name}`}
                            className="absolute right-2 top-2 cursor-pointer rounded border border-[#E2E1DB] bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-[#57534E] hover:border-[#991B1B] hover:text-[#991B1B]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
