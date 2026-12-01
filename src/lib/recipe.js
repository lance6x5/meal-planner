// Recipe model: creation, validation/sanitising (for imports and backups) and editor round-trips.
import { parseIngredient, ingredientToLine } from './ingredients.js';

export const LIMITS = { title: 120, item: 200, step: 2000, notes: 5000, tags: 12, tag: 30, ingredients: 150, steps: 100, source: 300 };

let counter = 0;
/** Short unique id (time + random + counter). */
export function newId(prefix = 'r') {
  counter = (counter + 1) % 1e6;
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}${rnd}${counter.toString(36)}`;
}

const str = (v, max) => (typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v)).replace(/\s+/g, ' ').trim().slice(0, max);
const multiline = (v, max) => (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').slice(0, max).trim();
const posInt = (v, max = 10000) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : null;
};

/** Normalise a tag list from a string ("dinner, quick") or array. */
export function normalizeTags(v) {
  const arr = Array.isArray(v) ? v : String(v || '').split(/[,;#\n]/);
  const out = [];
  for (const t of arr) {
    const s = str(t, LIMITS.tag).toLowerCase();
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= LIMITS.tags) break;
  }
  return out;
}

function sanitizeIngredient(i) {
  if (typeof i === 'string') return parseIngredient(i.slice(0, LIMITS.item));
  if (!i || typeof i !== 'object') return null;
  if (i.header) return { raw: str(i.raw || `# ${i.header}`, LIMITS.item), header: str(i.header, LIMITS.item), qty: null, qtyMax: null, unit: null, item: '', note: '' };
  // Re-parse from the raw line so stored data always matches the current parser.
  if (typeof i.raw === 'string' && i.raw.trim()) return parseIngredient(i.raw.slice(0, LIMITS.item));
  const line = [i.qty, i.unit, i.item].filter((x) => x !== null && x !== undefined && x !== '').join(' ') + (i.note ? `, ${i.note}` : '');
  return line.trim() ? parseIngredient(line.slice(0, LIMITS.item)) : null;
}

/**
 * Build a clean recipe from untrusted input (editor form, import, backup).
 * Ingredients may be strings or objects; steps are strings (lines starting with "# " are section headings).
 */
export function sanitizeRecipe(r = {}) {
  const now = new Date().toISOString();
  const ingredients = (Array.isArray(r.ingredients) ? r.ingredients : String(r.ingredients || '').split('\n'))
    .slice(0, LIMITS.ingredients)
    .map(sanitizeIngredient)
    .filter((i) => i && (i.header || i.item || i.raw));
  const steps = (Array.isArray(r.steps) ? r.steps : String(r.steps || '').split('\n'))
    .map((s) => str(typeof s === 'object' && s ? s.text : s, LIMITS.step))
    .filter(Boolean)
    .slice(0, LIMITS.steps);
  return {
    id: typeof r.id === 'string' && /^[\w:.-]{1,80}$/.test(r.id) ? r.id : newId('r'),
    title: str(r.title, LIMITS.title) || 'Untitled recipe',
    servings: posInt(r.servings, 100) || 4,
    prepMin: posInt(r.prepMin, 10000),
    cookMin: posInt(r.cookMin, 10000),
    ingredients,
    steps,
    tags: normalizeTags(r.tags),
    notes: multiline(r.notes, LIMITS.notes),
    source: str(r.source, LIMITS.source),
    photoId: typeof r.photoId === 'string' && /^[\w:.-]{1,80}$/.test(r.photoId) ? r.photoId : null,
    favorite: r.favorite === true,
    sample: r.sample === true,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt.slice(0, 40) : now,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt.slice(0, 40) : now
  };
}

/** Recipe -> editor form values (multi-line strings). */
export function recipeToForm(r) {
  return {
    title: r.title || '',
    servings: r.servings || 4,
    prepMin: r.prepMin || '',
    cookMin: r.cookMin || '',
    ingredients: (r.ingredients || []).map(ingredientToLine).join('\n'),
    steps: (r.steps || []).join('\n'),
    tags: (r.tags || []).join(', '),
    notes: r.notes || '',
    source: r.source || ''
  };
}

/** Is a step line a section heading ("# For the sauce")? */
export function isStepHeader(step) {
  return /^#+\s*\S/.test(String(step || ''));
}

export function stepHeaderText(step) {
  return String(step).replace(/^#+\s*/, '').trim();
}

/** Total time in minutes. */
export function totalMinutes(r) {
  return (r.prepMin || 0) + (r.cookMin || 0);
}

/** Text search across title, tags and ingredient items. */
export function matchesQuery(r, q) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return true;
  const hay = [r.title, r.tags.join(' '), r.ingredients.map((i) => i.item).join(' '), r.notes].join(' ').toLowerCase();
  return s.split(/\s+/).every((w) => hay.includes(w));
}
