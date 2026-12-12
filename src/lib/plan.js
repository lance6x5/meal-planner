// Weekly meal plan: dates, slots, adding/moving entries, leftovers and "repeat last week".
// The plan is { 'YYYY-MM-DD': { breakfast: Entry[], lunch: Entry[], dinner: Entry[], snacks: Entry[] } }.
// Entry = { id, recipeId|null, title (free text when recipeId is null), servings, leftovers }.
import { newId } from './recipe.js';

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const SLOT_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };

const pad = (n) => String(n).padStart(2, '0');

/** Local date -> 'YYYY-MM-DD' (no time zone surprises). */
export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12); // noon avoids DST edge cases
}

export function addDays(iso, n) {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function isISODate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISODate(fromISODate(s)) === s;
}

/**
 * First day of the week containing `iso`.
 * @param {number} weekStart 1 = Monday (default), 0 = Sunday, 6 = Saturday
 */
export function startOfWeek(iso, weekStart = 1) {
  const d = fromISODate(iso);
  const diff = (d.getDay() - weekStart + 7) % 7;
  return addDays(iso, -diff);
}

/** The 7 ISO dates of the week starting at `start`. */
export function weekDates(start) {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function emptyDay() {
  return { breakfast: [], lunch: [], dinner: [], snacks: [] };
}

export function dayOf(plan, iso) {
  return plan[iso] || emptyDay();
}

/** All entries of a week as [{ date, slot, entry }]. */
export function weekEntries(plan, start) {
  const out = [];
  for (const date of weekDates(start)) {
    const day = plan[date];
    if (!day) continue;
    for (const slot of SLOTS) for (const entry of day[slot] || []) out.push({ date, slot, entry });
  }
  return out;
}

export function makeEntry({ recipeId = null, title = '', servings = 4, leftovers = false } = {}) {
  return { id: newId('e'), recipeId, title: String(title || '').slice(0, 120), servings: Math.max(1, Math.min(100, Math.round(Number(servings) || 1))), leftovers: Boolean(leftovers) };
}

/** Immutable update of one day/slot list. */
function withSlot(plan, date, slot, fn) {
  const day = { ...emptyDay(), ...(plan[date] || {}) };
  day[slot] = fn(day[slot] || []);
  const next = { ...plan, [date]: day };
  if (SLOTS.every((s) => !next[date][s].length)) delete next[date];
  return next;
}

export function addEntry(plan, date, slot, entry) {
  return withSlot(plan, date, slot, (list) => [...list, entry]);
}

export function removeEntry(plan, date, slot, id) {
  return withSlot(plan, date, slot, (list) => list.filter((e) => e.id !== id));
}

export function updateEntry(plan, date, slot, id, patch) {
  return withSlot(plan, date, slot, (list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
}

/** Move an entry to another day/slot (drag and drop). */
export function moveEntry(plan, from, to) {
  const list = plan[from.date]?.[from.slot] || [];
  const entry = list.find((e) => e.id === from.id);
  if (!entry || (from.date === to.date && from.slot === to.slot)) return plan;
  return addEntry(removeEntry(plan, from.date, from.slot, from.id), to.date, to.slot, entry);
}

/**
 * "Plan leftovers": add a leftovers copy of an entry to the next day's lunch (or another slot).
 * Leftover entries are not added to the grocery list.
 */
export function addLeftovers(plan, date, entry, slot = 'lunch') {
  const next = addDays(date, 1);
  return addEntry(plan, next, slot, makeEntry({ recipeId: entry.recipeId, title: entry.title, servings: Math.max(1, Math.round(entry.servings / 2)), leftovers: true }));
}

/**
 * Copy the week starting `fromStart` into the week starting `toStart`, replacing what's there.
 * New entry ids are generated.
 */
export function copyWeek(plan, fromStart, toStart) {
  const next = { ...plan };
  const from = weekDates(fromStart);
  const to = weekDates(toStart);
  to.forEach((date, i) => {
    const src = plan[from[i]];
    if (!src) {
      delete next[date];
      return;
    }
    const day = emptyDay();
    for (const slot of SLOTS) day[slot] = (src[slot] || []).map((e) => ({ ...e, id: newId('e') }));
    next[date] = day;
  });
  return next;
}

export function clearWeek(plan, start) {
  const next = { ...plan };
  for (const date of weekDates(start)) delete next[date];
  return next;
}

export function weekIsEmpty(plan, start) {
  return weekEntries(plan, start).length === 0;
}

/** Remove every plan entry that points at a deleted recipe. */
export function removeRecipeFromPlan(plan, recipeId) {
  const next = {};
  for (const [date, day] of Object.entries(plan)) {
    const d = emptyDay();
    for (const slot of SLOTS) d[slot] = (day[slot] || []).filter((e) => e.recipeId !== recipeId);
    if (SLOTS.some((s) => d[s].length)) next[date] = d;
  }
  return next;
}

/** Drop days older than `keepDays` to keep storage small. */
export function prunePlan(plan, today, keepDays = 120) {
  const cutoff = addDays(today, -keepDays);
  const next = {};
  for (const [date, day] of Object.entries(plan)) if (date >= cutoff) next[date] = day;
  return next;
}

/** Validate a plan from a backup. Unknown recipe ids are kept as free-text entries. */
export function sanitizePlan(plan, recipeIds = new Set()) {
  const out = {};
  if (!plan || typeof plan !== 'object') return out;
  for (const [date, day] of Object.entries(plan).slice(0, 2000)) {
    if (!isISODate(date) || !day || typeof day !== 'object') continue;
    const d = emptyDay();
    for (const slot of SLOTS) {
      d[slot] = (Array.isArray(day[slot]) ? day[slot] : []).slice(0, 20).flatMap((e) => {
        if (!e || typeof e !== 'object') return [];
        const known = typeof e.recipeId === 'string' && recipeIds.has(e.recipeId);
        const title = String(e.title || '').slice(0, 120);
        if (!known && !title) return [];
        return [{ ...makeEntry({ recipeId: known ? e.recipeId : null, title, servings: e.servings, leftovers: e.leftovers }), id: typeof e.id === 'string' && /^[\w:.-]{1,80}$/.test(e.id) ? e.id : newId('e') }];
      });
    }
    if (SLOTS.some((s) => d[s].length)) out[date] = d;
  }
  return out;
}

/** "Mon 1 Dec" style label. */
export function dayLabel(iso, locale) {
  try {
    return fromISODate(iso).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return iso;
  }
}

export function weekLabel(start, locale) {
  const end = addDays(start, 6);
  try {
    const a = fromISODate(start).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    const b = fromISODate(end).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    return `${a} – ${b}`;
  } catch {
    return `${start} – ${end}`;
  }
}

/**
 * Meals planned per day, for the phone's day strip: [{ date, count, slots: { breakfast: n, ... } }].
 * Leftovers count as planned meals (they fill a slot) but free-text and recipe meals are not told apart.
 */
export function dayCounts(plan, start) {
  return weekDates(start).map((date) => {
    const day = dayOf(plan, date);
    const slots = Object.fromEntries(SLOTS.map((s) => [s, (day[s] || []).length]));
    return { date, count: SLOTS.reduce((n, s) => n + slots[s], 0), slots };
  });
}

/** Short weekday and day number for calendar headers: { weekday: 'Mon', day: '7' }. */
export function calendarDay(iso, locale) {
  try {
    const d = fromISODate(iso);
    return { weekday: d.toLocaleDateString(locale, { weekday: 'short' }), day: String(d.getDate()) };
  } catch {
    return { weekday: '', day: iso.slice(-2) };
  }
}
