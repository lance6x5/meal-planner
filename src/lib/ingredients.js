// Ingredient lines: "1 ½ cups plain flour, sifted" -> { qty: 1.5, unit: 'cup', item: 'plain flour', note: 'sifted' }.
// Also scaling, display in metric/US units, and the normalised item key used to merge grocery lists.
import { matchUnit, formatAmount, toSystem, COUNT_UNITS } from './units.js';

const UNICODE_FRACTIONS = {
  '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
  '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8'
};

const NUMBER_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, dozen: 12, half: 0.5
};

/** Replace unicode fractions and odd dashes so the number parser sees plain ASCII. */
export function normalizeLine(line) {
  return String(line || '')
    .replace(/⁄/g, '/') // fraction slash
    .replace(/(\d)([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, '$1 $2')
    .replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (c) => UNICODE_FRACTIONS[c])
    .replace(/[‒–—−]/g, '-')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Count units that often come after the item ("2 garlic cloves", "3 celery stalks").
const TRAILING_UNITS = new Set(['clove', 'stalk', 'sprig', 'head', 'bunch', 'fillet', 'ear', 'rib']);

/** Remove list bullets and checkbox glyphs ("- ", "• ", "▢ "). Keeps leading quantities like "2 eggs". */
export function stripBullet(line) {
  let s = String(line || '').trim();
  // "1." or "1)" at the start is a list number only if followed by more text that itself starts with a quantity or letter.
  const m = /^[-*•·▢□☐◦‣⁃●○✓✔]\s*/.exec(s);
  if (m) s = s.slice(m[0].length);
  return s.trim();
}

/** Parse a number like "1", "1.5", "1,5", "1/2", "1 1/2" at the start of s. */
function parseNumberAt(s) {
  const m = /^(\d+)\s+(\d+)\/(\d+)|^(\d+)\/(\d+)|^(\d+(?:[.,]\d+)?)|^(\.\d+)/.exec(s);
  if (!m) return null;
  let value;
  if (m[1]) value = Number(m[1]) + Number(m[2]) / Number(m[3]);
  else if (m[4]) value = Number(m[4]) / Number(m[5]);
  else if (m[6]) value = Number(m[6].replace(',', '.'));
  else value = Number(m[7]);
  if (!Number.isFinite(value)) return null;
  return { value, length: m[0].length };
}

/** Parse a quantity (number, fraction, range or number word) at the start of s. */
export function parseQuantity(s) {
  const text = String(s || '');
  const first = parseNumberAt(text);
  if (first) {
    let rest = text.slice(first.length);
    const range = /^\s*(?:-|to|or)\s*/i.exec(rest);
    if (range) {
      const second = parseNumberAt(rest.slice(range[0].length));
      if (second && second.value > first.value) {
        return { qty: first.value, qtyMax: second.value, length: first.length + range[0].length + second.length };
      }
    }
    // "2 x 400 g" -> treat "2 x" as a multiplier
    const times = /^\s*x\s*(?=\d)/i.exec(rest);
    if (times) {
      const inner = parseNumberAt(rest.slice(times[0].length));
      if (inner) {
        rest = rest.slice(times[0].length + inner.length);
        return { qty: first.value * inner.value, qtyMax: null, length: text.length - rest.length };
      }
    }
    return { qty: first.value, qtyMax: null, length: first.length };
  }
  const w = /^([a-z]+)\b/i.exec(text);
  if (w && NUMBER_WORDS[w[1].toLowerCase()] !== undefined) {
    const word = w[1].toLowerCase();
    // "a/an" only count when followed by a unit or a single noun ("a pinch of salt", "an onion").
    return { qty: NUMBER_WORDS[word], qtyMax: null, length: w[0].length, word: true };
  }
  return null;
}

const HEADER_RE = /^(?:#+\s*(.+)|(?:for (?:the )?)?([A-Za-z][A-Za-z &'/-]{1,40}):)$/;

/** True if a line is an ingredient sub-heading such as "For the sauce:" or "# Dressing". */
export function isHeaderLine(line) {
  const s = String(line || '').trim();
  if (!s) return false;
  if (/^#+\s*\S/.test(s)) return true;
  return HEADER_RE.test(s) && !/\d/.test(s) && s.split(' ').length <= 6;
}

function headerText(line) {
  return String(line).trim().replace(/^#+\s*/, '').replace(/:$/, '').trim();
}

/**
 * Parse one ingredient line.
 * @returns {{ raw: string, qty: number|null, qtyMax: number|null, unit: string|null, item: string, note: string, header?: string }}
 */
export function parseIngredient(line) {
  const raw = String(line || '').trim();
  if (isHeaderLine(raw)) return { raw, header: headerText(raw), qty: null, qtyMax: null, unit: null, item: '', note: '' };
  let s = normalizeLine(stripBullet(raw));
  let qty = null;
  let qtyMax = null;
  let unit = null;
  const notes = [];

  const q = parseQuantity(s);
  if (q) {
    qty = q.qty;
    qtyMax = q.qtyMax;
    s = s.slice(q.length).trim();
  }

  // "Pinch of salt", "Handful of spinach" -> 1 pinch / 1 handful
  if (!q) {
    const u = matchUnit(s);
    const of = u && /^\s+of\s+/i.exec(s.slice(u.length));
    if (of && COUNT_UNITS[u.unit]) {
      qty = 1;
      unit = u.unit;
      s = s.slice(u.length + of[0].length);
    }
  }

  // "1 (14 oz) can tomatoes" -> note "14 oz"
  const paren = /^\(([^)]*)\)\s*/.exec(s);
  if (paren && qty !== null) {
    notes.push(paren[1].trim());
    s = s.slice(paren[0].length);
  }

  if (qty !== null) {
    const u = matchUnit(s);
    if (u) {
      const after = s.slice(u.length);
      // Don't swallow item words that only look like units ("1 can" is a unit, "2 cans" too; "1 clove" too).
      if (after === '' || /^[\s,.;:)(/-]/.test(after)) {
        unit = u.unit;
        s = after.replace(/^\.\s*/, '').trim();
      }
    }
    // "400g" glued to the number was split off by parseNumberAt; matchUnit handled it above.
    if (unit) {
      const paren2 = /^\(([^)]*)\)\s*/.exec(s);
      if (paren2) {
        notes.push(paren2[1].trim());
        s = s.slice(paren2[0].length);
      }
    }
    s = s.replace(/^of\s+/i, '');
    if (q?.word) s = s.replace(/^(?:a|an)\s+/i, '');
    // "2 garlic cloves" -> unit clove, item garlic
    if (!unit) {
      const head = s.split(/[,;(]/)[0].trim();
      const tail = /\s([a-z]+)$/i.exec(head);
      const word = tail?.[1].toLowerCase();
      const one = word && (COUNT_UNITS[word] ? word : Object.keys(COUNT_UNITS).find((k) => COUNT_UNITS[k] === word));
      if (one && TRAILING_UNITS.has(one)) {
        unit = one;
        s = head.slice(0, tail.index) + s.slice(head.length);
      }
    }
  }

  // A number word with no unit that isn't followed by a noun ("a little salt") is not a quantity.
  if (q?.word && !unit && /^(?:little|few|bit|splash|good|couple)\b/i.test(s)) {
    qty = null;
    qtyMax = null;
    s = normalizeLine(stripBullet(raw));
  }

  // Item vs. note: split at the first comma, semicolon or parenthesis.
  let item = s;
  const cut = /\s*(?:,|;|\(| - )\s*/.exec(s);
  if (cut && cut.index > 0) {
    item = s.slice(0, cut.index);
    let rest = s.slice(cut.index + cut[0].length).replace(/\)\s*/g, ', ').replace(/[,\s]+$/, '').trim();
    if (rest) notes.push(rest);
  }
  const taste = /\s+(to taste|as needed|for serving|for garnish|optional)$/i.exec(item);
  if (taste) {
    notes.push(taste[1].toLowerCase());
    item = item.slice(0, taste.index);
  }
  item = item.replace(/\s+/g, ' ').trim();
  return { raw, qty, qtyMax, unit, item, note: notes.join(', ') };
}

/** Parse many lines; blank lines are dropped. */
export function parseIngredients(text) {
  const lines = Array.isArray(text) ? text : String(text || '').split(/\r?\n/);
  return lines.map((l) => String(l).trim()).filter(Boolean).map(parseIngredient);
}

/** Back to a single editable line. */
export function ingredientToLine(ing) {
  if (ing.header) return `# ${ing.header}`;
  return ing.raw || formatIngredient(ing);
}

/** Scale an ingredient's quantity by a factor (no-op for headers and "to taste" items). */
export function scaleIngredient(ing, factor) {
  if (ing.header || ing.qty === null || ing.qty === undefined || !(factor > 0) || factor === 1) return ing;
  return { ...ing, qty: ing.qty * factor, qtyMax: ing.qtyMax ? ing.qtyMax * factor : null };
}

/** Scale factor from the recipe's servings to the wanted servings. */
export function scaleFactor(fromServings, toServings) {
  const a = Number(fromServings);
  const b = Number(toServings);
  if (!(a > 0) || !(b > 0)) return 1;
  return b / a;
}

/**
 * Display text for an ingredient, optionally converted to 'metric' or 'us'.
 * @param {'original'|'metric'|'us'} mode
 */
export function formatIngredient(ing, mode = 'original') {
  if (ing.header) return ing.header;
  const conv = toSystem(ing.qty, ing.unit, mode);
  const convMax = ing.qtyMax ? toSystem(ing.qtyMax, ing.unit, mode) : null;
  const amount = ing.qty !== null && ing.qty !== undefined ? formatAmount(conv.qty, conv.unit, convMax?.unit === conv.unit ? convMax.qty : null) : '';
  const parts = [amount, ing.item].filter(Boolean).join(' ');
  return ing.note ? `${parts}, ${ing.note}` : parts;
}

// ---------- normalised item keys (for merging grocery lists) ----------

const DROP_WORDS = new Set([
  'fresh', 'freshly', 'large', 'medium', 'small', 'extra', 'finely', 'roughly', 'coarsely', 'thinly', 'thickly',
  'chopped', 'diced', 'minced', 'sliced', 'grated', 'shredded', 'crushed', 'peeled', 'ripe', 'cooked', 'uncooked',
  'raw', 'boneless', 'skinless', 'whole', 'organic', 'cold', 'warm', 'softened', 'melted', 'room', 'temperature',
  'halved', 'quartered', 'cubed', 'trimmed', 'rinsed', 'drained', 'packed', 'heaping', 'level', 'generous',
  'about', 'approx', 'approximately', 'good', 'quality', 'of', 'the', 'plus', 'more', 'some', 'fine', 'big', 'little'
]);

const SYNONYMS = {
  scallion: 'green onion', 'spring onion': 'green onion', 'garbanzo bean': 'chickpea', 'garbanzo': 'chickpea',
  'coriander leaf': 'cilantro', 'fresh coriander': 'cilantro', 'courgette': 'zucchini', 'aubergine': 'eggplant',
  'capsicum': 'bell pepper', 'caster sugar': 'superfine sugar', 'plain flour': 'all-purpose flour',
  'all purpose flour': 'all-purpose flour', 'ap flour': 'all-purpose flour', 'egg yolk': 'egg', 'egg white': 'egg',
  'kosher salt': 'salt', 'sea salt': 'salt', 'table salt': 'salt', 'ground black pepper': 'black pepper',
  'black peppercorn': 'black pepper', pepper: 'black pepper', 'extra virgin olive oil': 'olive oil',
  'extra-virgin olive oil': 'olive oil', 'virgin olive oil': 'olive oil', 'garlic clove': 'garlic',
  'clove garlic': 'garlic', 'clove of garlic': 'garlic', 'cloves garlic': 'garlic', 'tomatoe': 'tomato',
  'chicken stock': 'chicken broth', 'vegetable stock': 'vegetable broth', 'beef stock': 'beef broth'
};

const NO_SINGULAR = new Set(['hummus', 'couscous', 'asparagus', 'molasses', 'swiss', 'grits', 'lettuce', 'brussels', 'citrus', 'octopus', 'gas', 'chips', 'oats', 'greens', 'peas', 'lentils', 'beans', 'noodles', 'oz']);

/** Very small English singulariser for the last word of an item. */
export function singular(word) {
  const w = String(word || '');
  if (w.length < 4 || NO_SINGULAR.has(w) || /ss$|us$|is$/.test(w)) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(?:oes|ches|shes|xes|zes)$/.test(w)) return w.slice(0, -2);
  if (/ves$/.test(w) && !/(?:olives|chives|cloves)$/.test(w)) return w.slice(0, -3) + 'f';
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}

// Some plurals are better merged in their plural form (we still want "peas" + "pea" to match).
const PLURAL_TO_SINGULAR = { peas: 'pea', lentils: 'lentil', beans: 'bean', noodles: 'noodle', oats: 'oat', chips: 'chip', greens: 'green' };

/** Normalised key for merging: "Finely chopped Onions" -> "onion"; "Spring onions" -> "green onion". */
export function itemKey(item) {
  let s = String(item || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s&'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  let words = s.split(' ').filter((w) => !DROP_WORDS.has(w));
  if (!words.length) words = s.split(' ');
  if (words.length) {
    const last = words[words.length - 1];
    words[words.length - 1] = PLURAL_TO_SINGULAR[last] || singular(last);
  }
  let key = words.join(' ').trim();
  if (SYNONYMS[key]) key = SYNONYMS[key];
  else {
    // Synonym match on the trailing words ("2 spring onion" was already handled; "organic scallion" -> drop handled)
    for (const [from, to] of Object.entries(SYNONYMS)) {
      if (key.endsWith(` ${from}`) && from.includes(' ')) {
        key = key.slice(0, -from.length) + to;
        break;
      }
    }
  }
  return key;
}

/** True if `unit` is one of our count units ("clove", "can"...). */
export function isCountUnit(unit) {
  return Boolean(unit && COUNT_UNITS[unit]);
}
