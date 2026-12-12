// Simmer's drawings. Two families, both inline SVG on a 24 px grid:
// - Icon: plain interface glyphs (arrows, close, tick), one 1.75 px stroke in currentColor.
// - Spot: small illustrations in the style of a two-colour cookbook: an ink outline in currentColor over a
//   turquoise wash printed slightly off register (the wash sits 1 px down and right of the line).

const ICONS = {
  'chevron-left': <path d="M14.5 5.5 8 12l6.5 6.5" />,
  'chevron-right': <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  'chevron-down': <path d="M6 9.5l6 6 6-6" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M4.5 12.5l4.5 4.5L19.5 6.5" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  print: <path d="M7 9V4h10v5M7 17H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9h14a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 19 17h-2M7 14h10v6H7z" />,
  repeat: <path d="M17 3.5l3 3-3 3M20 6.5H8a4 4 0 0 0-4 4V12M7 20.5l-3-3 3-3M4 17.5h12a4 4 0 0 0 4-4V12" />,
  share: <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7" />,
  eye: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.25a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5z" />,
  trash: <path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10 10.5v6M14 10.5v6" />,
  edit: <path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3" />,
  copy: <path d="M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4" />,
  sun: <path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />,
  back: <path d="M10 5.5 3.5 12l6.5 6.5M4 12h16.5" />,
  calendar: <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM4 10h16M8.5 3v4M15.5 3v4M8 13.5h2M14 13.5h2M8 16.5h2" />,
  book: <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6" />,
  notepad: <path d="M6 4.5h12a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1zM8.5 3v3M12 3v3M15.5 3v3M8.5 11h7M8.5 14.5h7M8.5 18h4" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
  upload: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14" />,
  undo: <path d="M8.5 5 4 9.5 8.5 14M4 9.5h10a5.5 5.5 0 0 1 0 11h-3" />
};

/** Interface glyph. Decorative by default; pass `label` to make it an image with a name. */
export function Icon({ name, size = 20, label, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label}
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

// Each spot: `wash` is the turquoise fill shape, `line` the ink drawing.
const SPOTS = {
  pot: {
    wash: <path d="M5 10.5h14V16a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 16z" />,
    line: <path d="M5 10.5h14V16a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 16zM3.5 10.5h17M5 13H3M19 13h2M9 7.5c-.9-1.1.9-2 0-3.2M12 7.5c-.9-1.1.9-2 0-3.2M15 7.5c-.9-1.1.9-2 0-3.2" />
  },
  egg: {
    wash: <circle cx="12.5" cy="12" r="2.6" />,
    line: <path d="M5.5 13.5c-1.6-3.2 1-6.6 4.4-6 2.2-2.6 6.4-1.6 7 1.6 2.6 1.2 2.4 5.4-.3 6.3-1.2 2.6-5.4 3-7.4 1.4-2.4.6-4.6-1.2-3.7-3.3zM12.5 9.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z" />
  },
  bowl: {
    wash: <path d="M3.5 11.5h17a8.5 7 0 0 1-17 0z" />,
    line: <path d="M3.5 11.5h17a8.5 7 0 0 1-17 0zM9.5 20.5h5M10 8.5c-.9-1 .9-1.9 0-3M14 8.5c-.9-1 .9-1.9 0-3" />
  },
  apple: {
    wash: <path d="M12 8c-3-2-7 0-7 4.5S8 20 10 20c1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-4 5-7.5S15 6 12 8z" />,
    line: <path d="M12 8c-3-2-7 0-7 4.5S8 20 10 20c1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-4 5-7.5S15 6 12 8zM12 8c0-2 .8-3.4 2-4.5M11.8 6.6C10 6.8 8.6 5.8 8.4 4c1.8-.2 3.2.8 3.4 2.6z" />
  },
  carrot: {
    wash: <path d="M14 7c1.7-.4 3.4 1.2 3 3L6.7 19.6c-.7.7-1.6-.2-1-.9z" />,
    line: <path d="M14 7c1.7-.4 3.4 1.2 3 3L6.7 19.6c-.7.7-1.6-.2-1-.9zM15 6.5c-.2-1.8.3-3.2 1.4-4.2M16.5 7.5c1-1.4 2.6-2 4.2-1.8M17.5 9c1.6-.3 3 .2 4 1.2M10.5 12l1.6 1.4M8.4 14.8l1.4 1.2" />
  },
  loaf: {
    wash: <path d="M4 11.5A4 4 0 0 1 6 6C8 5 16 5 18 6a4 4 0 0 1 2 5.5v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />,
    line: <path d="M4 11.5A4 4 0 0 1 6 6C8 5 16 5 18 6a4 4 0 0 1 2 5.5v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM8.5 9l1.4 2M12 8.5l1.4 2M15.5 9l1.2 1.8" />
  },
  fish: {
    wash: <path d="M3 12c3-4.5 9-5.5 13-2l4-3v10l-4-3c-4 3.5-10 2.5-13-2z" />,
    line: <path d="M3 12c3-4.5 9-5.5 13-2l4-3v10l-4-3c-4 3.5-10 2.5-13-2zM10.5 9.4c.8 1.7.8 3.5 0 5.2M7 11.2h.01" />
  },
  bottle: {
    wash: <path d="M7 12h10v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" />,
    line: <path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3zM9 6h6M7 12h10" />
  },
  jar: {
    wash: <path d="M9 11h6v5H9z" />,
    line: <path d="M7 3h10v3H7zM6 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM9 11h6v5H9z" />
  },
  can: {
    wash: <path d="M6 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v5c0 1.4-2.7 2.5-6 2.5S6 16.4 6 15z" />,
    line: <path d="M6 5.5C6 4.1 8.7 3 12 3s6 1.1 6 2.5v13c0 1.4-2.7 2.5-6 2.5s-6-1.1-6-2.5zM6 5.5C6 6.9 8.7 8 12 8s6-1.1 6-2.5M6 10c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5M6 15c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" />
  },
  whisk: {
    wash: <path d="M12 15c-3.6-1-4.6-7.6-3.2-11C10 1.8 14 1.8 15.2 4c1.4 3.4.4 10-3.2 11z" />,
    line: <path d="M12 15c-3.6-1-4.6-7.6-3.2-11C10 1.8 14 1.8 15.2 4c1.4 3.4.4 10-3.2 11zM12 15c-1.4-2-1.8-7.6-.6-11.2M12 15c1.4-2 1.8-7.6.6-11.2M12 15v6.5" />
  },
  snowflake: {
    wash: <circle cx="12" cy="12" r="3.2" />,
    line: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M10 4.6 12 6l2-1.4M10 19.4 12 18l2 1.4M4.6 10.6 6.8 10l-.4-2.4M19.4 13.4l-2.2.6.4 2.4" />
  },
  cup: {
    wash: <path d="M6.7 11h10.6l-.8 9a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z" />,
    line: <path d="M6 5h12l-1.5 15a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM13 5l2-3h3M6.6 11h10.8" />
  },
  spray: {
    wash: <path d="M8 12h7v8a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" />,
    line: <path d="M8 9h7v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1zM9.5 9V6h4v3M9 6l-.5-2.5h7.5l1 2.5zM17.5 4.5h2.5M18 7l2 1" />
  },
  bag: {
    wash: <path d="M5.6 12h12.8l-.6 8a1 1 0 0 1-1 1H7.2a1 1 0 0 1-1-1z" />,
    line: <path d="M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM9 8V6a3 3 0 0 1 6 0v2" />
  },
  muffin: {
    wash: <path d="M6 12.5h12l-1.6 7.5H7.6z" />,
    line: <path d="M6 12.5h12l-1.6 7.5H7.6zM5 12.5C4.5 9 7 6.5 10 7c1-2 4-2 5 0 3-.5 5 2 4 5.5M10 12.5l.6 7.5M14 12.5l-.6 7.5" />
  },
  sandwich: {
    wash: <path d="M4 13.5h16l-1 2.5H5z" />,
    line: <path d="M3.5 10 12 5l8.5 5zM3.5 10h17v2H3.5zM4 13.5h16l-1 2.5H5zM3.5 18h17v1.5h-17z" />
  }
};

/** Two-colour spot illustration. Decorative unless `label` is given. */
export function Spot({ name, size = 28, label, className = '' }) {
  const s = SPOTS[name] || SPOTS.pot;
  return (
    <svg
      className={`spot ${className}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label}
      focusable="false"
    >
      <g className="spot-wash" transform="translate(1 1)">{s.wash}</g>
      <g className="spot-line" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{s.line}</g>
    </svg>
  );
}

const AISLE_SPOTS = {
  produce: 'carrot', bakery: 'loaf', 'meat & seafood': 'fish', 'dairy & eggs': 'bottle', pantry: 'jar',
  'canned & jarred': 'can', 'spices & baking': 'whisk', frozen: 'snowflake', drinks: 'cup', household: 'spray'
};

/** The spot drawn beside an aisle heading. Custom aisles get a shopping bag. */
export function spotForAisle(aisle) {
  return AISLE_SPOTS[String(aisle || '').toLowerCase()] || 'bag';
}

export const SLOT_SPOTS = { breakfast: 'egg', lunch: 'sandwich', dinner: 'pot', snacks: 'apple' };

/** A spot that suits a recipe, from its title and tags (soups get a bowl, muffins a muffin). */
export function spotForRecipe(recipe) {
  const t = `${recipe?.title || ''} ${(recipe?.tags || []).join(' ')}`.toLowerCase();
  if (/salmon|fish|tuna|cod|prawn|shrimp/.test(t)) return 'fish';
  if (/muffin|cake|cookie|bread|baking|scone|pie/.test(t)) return 'muffin';
  if (/omelette|omelet|egg|frittata|pancake/.test(t)) return 'egg';
  if (/oats|porridge|granola|smoothie/.test(t)) return 'cup';
  if (/soup|noodle|rice|ramen|bowl|curry/.test(t)) return 'bowl';
  if (/salad|wrap|slaw|sandwich/.test(t)) return 'carrot';
  return 'pot';
}
