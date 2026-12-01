// Units: recognising unit words, converting between metric and US customary, and formatting quantities.
// Volumes are normalised to millilitres and masses to grams. Everything else ("clove", "can", "bunch")
// is a count unit that only merges with itself.

/** Canonical units. `base` is the size in ml (volume) or g (mass). */
export const UNITS = {
  tsp: { family: 'volume', base: 4.92892, label: 'tsp', system: 'both' },
  tbsp: { family: 'volume', base: 14.7868, label: 'tbsp', system: 'both' },
  floz: { family: 'volume', base: 29.5735, label: 'fl oz', system: 'us' },
  cup: { family: 'volume', base: 236.588, label: 'cup', plural: 'cups', system: 'us' },
  pint: { family: 'volume', base: 473.176, label: 'pint', plural: 'pints', system: 'us' },
  quart: { family: 'volume', base: 946.353, label: 'quart', plural: 'quarts', system: 'us' },
  gallon: { family: 'volume', base: 3785.41, label: 'gallon', plural: 'gallons', system: 'us' },
  ml: { family: 'volume', base: 1, label: 'ml', system: 'metric' },
  cl: { family: 'volume', base: 10, label: 'cl', system: 'metric' },
  dl: { family: 'volume', base: 100, label: 'dl', system: 'metric' },
  l: { family: 'volume', base: 1000, label: 'l', system: 'metric' },
  mg: { family: 'mass', base: 0.001, label: 'mg', system: 'metric' },
  g: { family: 'mass', base: 1, label: 'g', system: 'metric' },
  kg: { family: 'mass', base: 1000, label: 'kg', system: 'metric' },
  oz: { family: 'mass', base: 28.3495, label: 'oz', system: 'us' },
  lb: { family: 'mass', base: 453.592, label: 'lb', system: 'us' }
};

/** Count units (singular -> plural). */
export const COUNT_UNITS = {
  clove: 'cloves', can: 'cans', tin: 'tins', jar: 'jars', package: 'packages', packet: 'packets', bag: 'bags',
  bunch: 'bunches', head: 'heads', stalk: 'stalks', sprig: 'sprigs', slice: 'slices', piece: 'pieces',
  pinch: 'pinches', dash: 'dashes', handful: 'handfuls', stick: 'sticks', sheet: 'sheets', fillet: 'fillets',
  block: 'blocks', knob: 'knobs', cube: 'cubes', ear: 'ears', bottle: 'bottles', carton: 'cartons', box: 'boxes',
  loaf: 'loaves', rib: 'ribs', strip: 'strips', drop: 'drops', scoop: 'scoops'
};

// Aliases -> canonical id. Matched case-insensitively, except the single letters handled in CASE_SENSITIVE.
const ALIASES = {
  tsp: ['teaspoon', 'teaspoons', 'tsp', 'tsps', 'tsp.', 'teasp'],
  tbsp: ['tablespoon', 'tablespoons', 'tbsp', 'tbsps', 'tbsp.', 'tbs', 'tbs.', 'tbl', 'tbl.', 'tblsp', 'tblsp.'],
  floz: ['fluid ounce', 'fluid ounces', 'fl oz', 'fl. oz.', 'fl. oz', 'fl.oz.', 'fl.oz', 'floz'],
  cup: ['cup', 'cups', 'c.'],
  pint: ['pint', 'pints', 'pt', 'pt.', 'pts'],
  quart: ['quart', 'quarts', 'qt', 'qt.', 'qts'],
  gallon: ['gallon', 'gallons', 'gal', 'gal.'],
  ml: ['ml', 'ml.', 'milliliter', 'milliliters', 'millilitre', 'millilitres', 'mls'],
  cl: ['cl', 'centiliter', 'centiliters', 'centilitre', 'centilitres'],
  dl: ['dl', 'deciliter', 'deciliters', 'decilitre', 'decilitres'],
  l: ['l', 'liter', 'liters', 'litre', 'litres', 'ltr'],
  mg: ['mg', 'milligram', 'milligrams', 'milligramme', 'milligrammes'],
  g: ['g', 'g.', 'gr', 'gram', 'grams', 'gramme', 'grammes', 'grm'],
  kg: ['kg', 'kgs', 'kilogram', 'kilograms', 'kilogramme', 'kilo', 'kilos'],
  oz: ['oz', 'oz.', 'ounce', 'ounces'],
  lb: ['lb', 'lb.', 'lbs', 'lbs.', 'pound', 'pounds']
};
for (const [one, many] of Object.entries(COUNT_UNITS)) ALIASES[one] = [one, many];
ALIASES.package.push('pkg', 'pkg.', 'pkgs', 'pack', 'packs');
ALIASES.tin.push('tinned');
ALIASES.slice.push('slices');

const CASE_SENSITIVE = { t: 'tsp', T: 'tbsp', c: 'cup', C: 'cup' };

const ALIAS_LIST = Object.entries(ALIASES)
  .flatMap(([id, names]) => names.map((n) => [n.toLowerCase(), id]))
  .sort((a, b) => b[0].length - a[0].length);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Longest alias first; must end at a word boundary (or be followed by "." already included in the alias).
const UNIT_RE = new RegExp(`^(${ALIAS_LIST.map(([n]) => escapeRe(n)).join('|')})(?=$|[\\s,;:)(/-]|\\.)`, 'i');

/**
 * Match a unit at the start of `text`.
 * @returns {{ unit: string, length: number } | null}
 */
export function matchUnit(text) {
  const s = String(text || '');
  const single = /^([tTcC])(?=$|[\s.,])/.exec(s);
  if (single) return { unit: CASE_SENSITIVE[single[1]], length: single[1].length + (s[1] === '.' ? 1 : 0) };
  const m = UNIT_RE.exec(s);
  if (!m) return null;
  let length = m[1].length;
  if (s[length] === '.' && !m[1].endsWith('.')) length += 1; // "oz." "tbsp."
  return { unit: ALIAS_LIST.find(([n]) => n === m[1].toLowerCase())[1], length };
}

/** Parse a unit word on its own ("Tbsp", "grams") -> canonical id or null. */
export function normalizeUnit(word) {
  if (!word) return null;
  const w = String(word).trim();
  if (UNITS[w] || COUNT_UNITS[w]) return w;
  const m = matchUnit(w);
  return m && m.length >= w.replace(/\.$/, '').length ? m.unit : null;
}

export function unitFamily(unit) {
  if (!unit) return 'count';
  return UNITS[unit]?.family || 'each';
}

/** Human label for a unit given the quantity ("cup" / "cups"). */
export function unitLabel(unit, qty = 1) {
  if (!unit) return '';
  const many = qty !== null && qty !== undefined && Math.abs(qty) > 1.0001;
  if (UNITS[unit]) return many && UNITS[unit].plural ? UNITS[unit].plural : UNITS[unit].label;
  if (COUNT_UNITS[unit]) return many ? COUNT_UNITS[unit] : unit;
  return unit;
}

/** Convert qty between two units of the same family. Returns null if not convertible. */
export function convert(qty, from, to) {
  const a = UNITS[from];
  const b = UNITS[to];
  if (!a || !b || a.family !== b.family) return null;
  return (qty * a.base) / b.base;
}

export function toBase(qty, unit) {
  const u = UNITS[unit];
  return u ? qty * u.base : null;
}

/**
 * Pick a friendly unit for an amount expressed in base units (ml or g).
 * @param {'volume'|'mass'} family
 * @param {number} base
 * @param {'metric'|'us'} system
 */
export function bestUnit(family, base, system) {
  if (family === 'volume') {
    if (system === 'metric') return base >= 1000 ? 'l' : 'ml';
    if (base < 14.7) return 'tsp';
    if (base < 59) return 'tbsp';
    if (base >= 3785.41 * 0.999) return 'gallon';
    return 'cup';
  }
  if (system === 'metric') return base >= 1000 ? 'kg' : 'g';
  return base >= 453.592 * 0.999 ? 'lb' : 'oz';
}

/**
 * Express an amount in the requested system.
 * mode 'original' keeps the unit. 'metric' converts US units to ml/l/g/kg (tsp/tbsp stay: they are used in
 * metric recipes too). 'us' converts metric units to tsp/tbsp/cups/oz/lb.
 * @returns {{ qty: number, unit: string|null }}
 */
export function toSystem(qty, unit, mode) {
  const u = UNITS[unit];
  if (!u || mode === 'original' || qty === null || qty === undefined) return { qty, unit };
  if (mode === 'metric') {
    if (u.system !== 'us') return { qty, unit };
    const base = qty * u.base;
    const to = bestUnit(u.family, base, 'metric');
    return { qty: base / UNITS[to].base, unit: to };
  }
  if (mode === 'us') {
    if (u.system !== 'metric') return { qty, unit };
    const base = qty * u.base;
    const to = bestUnit(u.family, base, 'us');
    return { qty: base / UNITS[to].base, unit: to };
  }
  return { qty, unit };
}

const FRACTIONS = [
  [0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [3 / 8, '⅜'], [1 / 2, '½'], [5 / 8, '⅝'], [2 / 3, '⅔'], [3 / 4, '¾'], [7 / 8, '⅞'], [1, '']
];

/** Round to a sensible precision for display. */
function roundDecimal(n) {
  if (n >= 100) return Math.round(n / 5) * 5;
  if (n >= 10) return Math.round(n);
  if (n >= 1) return Math.round(n * 10) / 10;
  return Math.round(n * 100) / 100;
}

/**
 * Format a quantity. Metric units get decimals (250 g, 1.5 kg); US and count units get fractions (1 ½ cups).
 * @param {number|null} qty
 * @param {string|null} unit
 */
export function formatQty(qty, unit = null) {
  if (qty === null || qty === undefined || !Number.isFinite(qty)) return '';
  if (qty <= 0) return '0';
  const metric = UNITS[unit]?.system === 'metric';
  if (metric) {
    const r = roundDecimal(qty);
    return String(r);
  }
  if (qty >= 20) return String(Math.round(qty));
  const whole = Math.floor(qty);
  const frac = qty - whole;
  let best = FRACTIONS[0];
  let err = Infinity;
  for (const f of FRACTIONS) {
    const e = Math.abs(frac - f[0]);
    if (e < err) {
      err = e;
      best = f;
    }
  }
  if (err > (qty >= 2 ? 0.08 : 0.05) && qty < 10) return String(roundDecimal(qty));
  const w = best[0] === 1 ? whole + 1 : whole;
  if (!best[1]) return String(w || (qty > 0 ? roundDecimal(qty) : 0));
  return w ? `${w} ${best[1]}` : best[1];
}

/** "1 ½ cups", "250 g", "2 cloves", "3" */
export function formatAmount(qty, unit, qtyMax = null) {
  const q = formatQty(qty, unit);
  if (!q) return unit ? unitLabel(unit, 2) : '';
  const range = qtyMax && qtyMax > qty ? `${q}–${formatQty(qtyMax, unit)}` : q;
  const label = unitLabel(unit, qtyMax || qty);
  return label ? `${range} ${label}` : range;
}

/** Convert °F <-> °C mentions inside step text for the chosen system. */
export function convertTemperatures(text, mode) {
  if (mode !== 'metric' && mode !== 'us') return text;
  return String(text).replace(/(\d{2,3})\s*°\s*([FC])\b|(\d{2,3})\s*degrees\s*(F|C|Fahrenheit|Celsius)\b/gi, (m, a, ua, b, ub) => {
    const n = Number(a || b);
    const u = (ua || ub)[0].toUpperCase();
    if (mode === 'metric' && u === 'F') return `${Math.round(((n - 32) * 5) / 9 / 5) * 5}°C`;
    if (mode === 'us' && u === 'C') return `${Math.round(((n * 9) / 5 + 32) / 5) * 5}°F`;
    return m;
  });
}
