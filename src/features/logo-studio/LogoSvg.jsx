import { normalizeHex } from './colourUtils.js';

const ATTR_TO_REACT = {
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'font-style': 'fontStyle',
  'letter-spacing': 'letterSpacing',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
};

function resolveFontFamily(rawFont) {
  if (rawFont === 'Playfair Display') {
    return "'Playfair Display', Georgia, 'Times New Roman', serif";
  }
  if (rawFont === 'DM Sans') {
    return "'DM Sans', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  }
  return rawFont;
}

function toReactProps(attrs) {
  const props = {};
  for (const [k, v] of Object.entries(attrs)) {
    const reactKey = ATTR_TO_REACT[k] || k;
    props[reactKey] = reactKey === 'fontFamily' ? resolveFontFamily(v) : v;
  }
  return props;
}

function renderNode(
  node,
  key,
  regionColours,
  { interactive, hoveredRegion, selectedRegion, onRegionHover, onRegionPaint }
) {
  const props = toReactProps(node.attrs);

  if (node.fillRegion) {
    const hex = normalizeHex(regionColours[node.fillRegion]);
    if (hex) props.fill = hex;
  }

  if (node.strokeRegion) {
    const hex = normalizeHex(regionColours[node.strokeRegion]);
    if (hex) props.stroke = hex;
  }

  // Primary clickable target region for this shape (fillRegion takes precedence over strokeRegion)
  const targetRegion = node.fillRegion || node.strokeRegion || null;

  if (interactive && targetRegion) {
    const isHovered =
      hoveredRegion === node.fillRegion || hoveredRegion === node.strokeRegion;
    const isSelected =
      selectedRegion === node.fillRegion || selectedRegion === node.strokeRegion;

    props['data-region'] = targetRegion;
    props['data-paintable'] = 'true';
    if (isHovered) props['data-region-hovered'] = 'true';
    if (isSelected) props['data-region-selected'] = 'true';
    props.onMouseEnter = (event) => {
      event.stopPropagation();
      onRegionHover?.(targetRegion);
    };
    props.onMouseLeave = (event) => {
      event.stopPropagation();
      onRegionHover?.(null);
    };
    props.onClick = (event) => {
      event.stopPropagation();
      onRegionPaint?.(targetRegion);
    };
  }

  const Tag = node.tag;

  if (node.children && node.children.length > 0) {
    return (
      <Tag key={key} {...props}>
        {node.children.map((child, idx) =>
          renderNode(child, `${key}-${idx}`, regionColours, {
            interactive,
            hoveredRegion,
            selectedRegion,
            onRegionHover,
            onRegionPaint,
          })
        )}
      </Tag>
    );
  }

  if (typeof node.text === 'string') {
    return (
      <Tag key={key} {...props}>
        {node.text}
      </Tag>
    );
  }

  return <Tag key={key} {...props} />;
}

/**
 * Shared safe inline SVG renderer for all 26 A–Z concepts.
 * Uses verbatim vector geometry from src/data/logos.json without mutating coordinates.
 */
export default function LogoSvg({
  logo,
  regionColours,
  iconOnly = false,
  interactive = false,
  isDarkBackdrop = false,
  hoveredRegion = null,
  selectedRegion = null,
  onRegionHover,
  onRegionPaint,
  className = 'w-full h-auto block',
  ariaLabel,
}) {
  const interactiveClass = interactive
    ? `logo-interactive ${isDarkBackdrop ? 'logo-interactive-dark' : ''}`
    : '';

  if (iconOnly) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={logo.iconViewBox}
        className={className}
        role="img"
        aria-label={ariaLabel || `Concept ${logo.id} icon mark — ${logo.name}`}
      >
        {(logo.iconGroup.children || []).map((child, idx) =>
          renderNode(child, `icon-${idx}`, regionColours, {
            interactive: false,
            hoveredRegion: null,
            selectedRegion: null,
          })
        )}
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={logo.viewBox}
      className={`${className} ${interactiveClass} select-none`}
      role="img"
      aria-label={
        ariaLabel || `Shobha Holidays logo concept ${logo.id}: ${logo.name}`
      }
      onMouseLeave={interactive ? () => onRegionHover?.(null) : undefined}
    >
      {renderNode(logo.iconGroup, 'icon-group', regionColours, {
        interactive,
        hoveredRegion,
        selectedRegion,
        onRegionHover,
        onRegionPaint,
      })}
      {renderNode(logo.wordmarkGroup, 'wordmark-group', regionColours, {
        interactive,
        hoveredRegion,
        selectedRegion,
        onRegionHover,
        onRegionPaint,
      })}
    </svg>
  );
}
