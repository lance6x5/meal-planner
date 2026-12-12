// Grocery list: gather the week's planned recipes, scale each to the planned servings, merge duplicate
// ingredients across recipes (normalising units: volumes in ml, masses in g, count units by name), skip pantry
// staples and leftovers, and group the result by aisle.
import { itemKey, scaleFactor, singular } from './ingredients.js';
import { UNITS, bestUnit, formatAmount, unitFamily } from './units.js';
import { aisleFor, DEFAULT_AISLES } from './aisles.js';
import { weekEntries } from './plan.js';

/**
 * Merge the quantities of one item into display amounts.
 * @param {{ qty: number|null, unit: string|null }[]} parts
 * @param {'metric'|'us'} system preferred units when different units are added together
 * @returns {{ amounts: { qty: number, unit: string|null }[], asNeeded: boolean }}
 */
export function mergeAmounts(parts, system = 'us') {
  const volume = { base: 0, units: new Set() };
  const mass = { base: 0, units: new Set() };
  const each = new Map(); // unit (or '' for plain counts) -> qty
  let asNeeded = false;
  for (const p of parts) {
    if (p.qty === null || p.qty === undefined || !Number.isFinite(p.qty)) {
      asNeeded = true;
      continue;
    }
    const fam = unitFamily(p.unit);
    if (fam === 'volume') {
      volume.base += p.qty * UNITS[p.unit].base;
      volume.units.add(p.unit);
    } else if (fam === 'mass') {
      mass.base += p.qty * UNITS[p.unit].base;
      mass.units.add(p.unit);
    } else {
      const k = p.unit || '';
      each.set(k, (each.get(k) || 0) + p.qty);
    }
  }
  const amounts = [];
  for (const [fam, acc] of [['volume', volume], ['mass', mass]]) {
    if (!acc.units.size) continue;
    // Mixed units, or one unit from the preferred system: pick a friendly unit (3 tsp -> 1 tbsp, 1500 ml -> 1.5 l).
    // One unit from the other system: keep it ("2 cups" stays cups on a metric list, so it matches the recipe).
    const only = acc.units.size === 1 ? [...acc.units][0] : null;
    const sys = only ? UNITS[only].system : null;
    // Spoon measures stay spoons on a metric list too ("2 tsp", not "10 ml").
    const spoons = [...acc.units].every((u) => UNITS[u].system === 'both') && acc.base < 59;
    const unit = only && sys !== 'both' && sys !== system ? only : bestUnit(fam, acc.base, spoons ? 'us' : system);
    amounts.push({ qty: acc.base / UNITS[unit].base, unit });
  }
  // You can't buy a quarter of a cucumber: round counts up (with a little tolerance for float noise).
  for (const [unit, qty] of each) amounts.push({ qty: roundUpCount(qty), unit: unit || null });
  return { amounts, asNeeded: asNeeded && !amounts.length };
}

export function roundUpCount(qty) {
  return Math.max(1, Math.ceil(qty - 0.05));
}

/** "2 ½ cups + 100 g" / "as needed" */
export function amountText(amounts, asNeeded = false) {
  if (!amounts.length) return asNeeded ? 'as needed' : '';
  return amounts.map((a) => formatAmount(a.qty, a.unit)).join(' + ');
}

/**
 * Build the grocery list for a week.
 * @param {object} opts
 * @param {object} opts.plan the meal plan
 * @param {string} opts.weekStart ISO date of the first day
 * @param {Map<string, object>} opts.recipes recipe id -> recipe
 * @param {Set<string>} [opts.pantry] item keys you already have (excluded)
 * @param {Record<string,string>} [opts.aisleMap] item key -> aisle overrides
 * @param {string[]} [opts.aisles] store aisle order
 * @param {'metric'|'us'} [opts.system]
 * @returns {{ items: object[], skipped: object[], recipeCount: number, leftoverCount: number }}
 */
export function buildGroceryList({ plan, weekStart, recipes, pantry = new Set(), aisleMap = {}, aisles = DEFAULT_AISLES, system = 'us' }) {
  const groups = new Map();
  let recipeCount = 0;
  let leftoverCount = 0;
  for (const { entry } of weekEntries(plan, weekStart)) {
    if (!entry.recipeId) continue;
    if (entry.leftovers) {
      leftoverCount++;
      continue;
    }
    const r = recipes.get(entry.recipeId);
    if (!r) continue;
    recipeCount++;
    const factor = scaleFactor(r.servings, entry.servings);
    // "Salt and pepper, to taste" (no quantity) is two items.
    const ings = r.ingredients.flatMap((ing) =>
      !ing.header && ing.item && (ing.qty === null || ing.qty === undefined) && / and /i.test(ing.item)
        ? ing.item.split(/\s+and\s+/i).map((item) => ({ ...ing, item }))
        : [ing]
    );
    for (const ing of ings) {
      if (ing.header || !ing.item) continue;
      const key = groceryKey(ing);
      if (!key) continue;
      let g = groups.get(key);
      if (!g) {
        g = { key, name: displayName(ing.item, { keepWords: key !== itemKey(ing.item) }), parts: [], sources: new Map(), raw: ing.raw || ing.item };
        groups.set(key, g);
      }
      const qty = ing.qty === null || ing.qty === undefined ? null : (ing.qtyMax || ing.qty) * factor;
      g.parts.push({ qty, unit: ing.unit || null });
      g.sources.set(r.title, (g.sources.get(r.title) || 0) + 1);
    }
  }

  const items = [];
  const skipped = [];
  for (const g of groups.values()) {
    const { amounts, asNeeded } = mergeAmounts(g.parts, system);
    const item = {
      key: g.key,
      name: g.name,
      aisle: aisleFor(g.key, { overrides: aisleMap, aisles, raw: g.raw }),
      amounts,
      amount: amountText(amounts, asNeeded),
      sources: [...g.sources.keys()]
    };
    (pantry.has(g.key) ? skipped : items).push(item);
  }
  const order = (a) => {
    const i = aisles.indexOf(a);
    return i < 0 ? aisles.length : i;
  };
  const sort = (a, b) => order(a.aisle) - order(b.aisle) || a.name.localeCompare(b.name);
  items.sort(sort);
  skipped.sort(sort);
  return { items, skipped, recipeCount, leftoverCount };
}

const CANNED_UNITS = new Set(['can', 'tin', 'jar']);

/**
 * Merge key for an ingredient. Canned and jarred goods keep their descriptive words, because "crushed tomatoes"
 * and "diced tomatoes" are different products (fresh produce drops them: "chopped onion" is just onion).
 */
export function groceryKey(ing) {
  const canned = CANNED_UNITS.has(ing.unit) || /\b(?:canned|tinned)\b/i.test(ing.item);
  if (!canned) return itemKey(ing.item);
  const words = String(ing.item)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(?:canned|tinned|can|tin|of|the)\b/g, ' ')
    .replace(/[^a-z0-9\s&'-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return itemKey(ing.item);
  words[words.length - 1] = singular(words[words.length - 1]);
  return words.join(' ');
}

/** Readable item name: "finely chopped Onions" -> "Onions". Keeps the user's wording otherwise. */
export function displayName(item, { keepWords = false } = {}) {
  const s = String(item || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(keepWords ? /(?!)/ : /^(?:(?:fresh|freshly|large|medium|small|finely|roughly|coarsely|thinly|chopped|diced|minced|sliced|grated|shredded|crushed|peeled|ripe)\s+)+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s ? s[0].toUpperCase() + s.slice(1) : String(item || '');
}

/** Group items by aisle in store order: [{ aisle, items }]. */
export function groupByAisle(items, aisles = DEFAULT_AISLES) {
  const map = new Map();
  for (const it of items) {
    if (!map.has(it.aisle)) map.set(it.aisle, []);
    map.get(it.aisle).push(it);
  }
  const known = aisles.filter((a) => map.has(a)).map((a) => ({ aisle: a, items: map.get(a) }));
  const extra = [...map.keys()].filter((a) => !aisles.includes(a)).map((a) => ({ aisle: a, items: map.get(a) }));
  return [...known, ...extra];
}

/** Manual items ("paper towels") with a guessed aisle. */
export function manualItem(text, { aisleMap = {}, aisles = DEFAULT_AISLES, id } = {}) {
  const name = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!name) return null;
  return { id: id || `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, aisle: aisleFor(itemKey(name), { overrides: aisleMap, aisles, raw: name }) };
}

/**
 * Plain-text list for sharing / copying, grouped by aisle, checked items marked.
 * @param {{ aisle: string, items: { name: string, amount?: string, checked?: boolean }[] }[]} groups
 */
export function listToText(groups, title = 'Grocery list') {
  const lines = [title];
  for (const g of groups) {
    if (!g.items.length) continue;
    lines.push('', g.aisle.toUpperCase());
    for (const it of g.items) lines.push(`${it.checked ? '[x]' : '[ ]'} ${it.name}${it.amount ? ` — ${it.amount}` : ''}`);
  }
  return lines.join('\n');
}

/**
 * How much of the list is in the basket: { done, total, left, ratio, complete }.
 * `complete` is true only for a non-empty list with every row ticked.
 * @param {{ checked?: boolean }[]} rows
 */
export function basketProgress(rows) {
  const total = Array.isArray(rows) ? rows.length : 0;
  const done = total ? rows.filter((r) => r && r.checked).length : 0;
  return { done, total, left: total - done, ratio: total ? done / total : 0, complete: total > 0 && done === total };
}
