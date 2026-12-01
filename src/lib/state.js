// The whole Simmer document (recipes, plan, pantry, aisles, list state, settings), its defaults and validation.
// Recipe photos live separately in IndexedDB (see db.js).
import { sanitizeRecipe, newId } from './recipe.js';
import { sanitizePlan } from './plan.js';
import { DEFAULT_AISLES, sanitizeAisles } from './aisles.js';
import { itemKey } from './ingredients.js';
import { sampleRecipes } from './seed.js';

export const SCHEMA = 1;

/** Guess US vs metric units from the browser locale. */
export function defaultSystem(locale = typeof navigator !== 'undefined' ? navigator.language : 'en-US') {
  return /^en-(US|LR)|^my\b/i.test(String(locale || '')) ? 'us' : 'metric';
}

export const DEFAULT_PANTRY = ['Salt', 'Black pepper', 'Water'];

export function pantryItem(name) {
  const n = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const key = itemKey(n);
  return n && key ? { key, name: n } : null;
}

export function defaultState({ withSamples = true } = {}) {
  return {
    schema: SCHEMA,
    recipes: withSamples ? sampleRecipes() : [],
    plan: {},
    pantry: DEFAULT_PANTRY.map(pantryItem),
    aisles: [...DEFAULT_AISLES],
    aisleMap: {},
    grocery: { checked: {}, manual: [], hideChecked: false },
    settings: { system: defaultSystem(), weekStart: 1, defaultServings: 4 }
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Validate everything coming from storage or a backup file. Throws only on a totally unusable value. */
export function sanitizeState(raw) {
  if (!isObj(raw)) return defaultState();
  const d = defaultState({ withSamples: false });
  const seen = new Set();
  const recipes = (Array.isArray(raw.recipes) ? raw.recipes : []).slice(0, 2000).flatMap((r) => {
    if (!isObj(r)) return [];
    const clean = sanitizeRecipe(r);
    if (seen.has(clean.id)) clean.id = newId('r');
    seen.add(clean.id);
    return [clean];
  });
  const ids = new Set(recipes.map((r) => r.id));
  const pantry = [];
  for (const p of Array.isArray(raw.pantry) ? raw.pantry.slice(0, 500) : d.pantry) {
    const item = pantryItem(typeof p === 'string' ? p : p?.name);
    if (item && !pantry.some((x) => x.key === item.key)) pantry.push(item);
  }
  const aisles = Array.isArray(raw.aisles) ? sanitizeAisles(raw.aisles) : d.aisles;
  const aisleMap = {};
  if (isObj(raw.aisleMap)) {
    for (const [k, v] of Object.entries(raw.aisleMap).slice(0, 2000)) {
      if (typeof k === 'string' && k.length <= 120 && typeof v === 'string' && aisles.includes(v)) aisleMap[k] = v;
    }
  }
  const g = isObj(raw.grocery) ? raw.grocery : {};
  const checked = {};
  if (isObj(g.checked)) {
    for (const [week, map] of Object.entries(g.checked).slice(-20)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !isObj(map)) continue;
      checked[week] = {};
      for (const [k, v] of Object.entries(map).slice(0, 1000)) if (v === true && k.length <= 120) checked[week][k] = true;
    }
  }
  const manual = (Array.isArray(g.manual) ? g.manual : []).slice(0, 300).flatMap((m) => {
    if (!isObj(m)) return [];
    const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!name) return [];
    return [{
      id: typeof m.id === 'string' && /^[\w:.-]{1,80}$/.test(m.id) ? m.id : newId('m'),
      name,
      aisle: typeof m.aisle === 'string' && aisles.includes(m.aisle) ? m.aisle : 'Other',
      checked: m.checked === true
    }];
  });
  const s = isObj(raw.settings) ? raw.settings : {};
  return {
    schema: SCHEMA,
    recipes,
    plan: sanitizePlan(raw.plan, ids),
    pantry,
    aisles,
    aisleMap,
    grocery: { checked, manual, hideChecked: g.hideChecked === true },
    settings: {
      system: s.system === 'metric' || s.system === 'us' ? s.system : d.settings.system,
      weekStart: [0, 1, 6].includes(s.weekStart) ? s.weekStart : 1,
      defaultServings: Math.max(1, Math.min(50, Math.round(Number(s.defaultServings) || 4)))
    }
  };
}

/** Add sample recipes that are missing (by id), without touching the user's recipes. */
export function addMissingSamples(state) {
  const have = new Set(state.recipes.map((r) => r.id));
  const missing = sampleRecipes().filter((r) => !have.has(r.id));
  return { state: missing.length ? { ...state, recipes: [...state.recipes, ...missing] } : state, added: missing.length };
}
