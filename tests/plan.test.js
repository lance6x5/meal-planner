import { describe, it, expect } from 'vitest';
import {
  startOfWeek, weekDates, addDays, addEntry, removeEntry, moveEntry, updateEntry, copyWeek, clearWeek, weekEntries,
  makeEntry, addLeftovers, removeRecipeFromPlan, sanitizePlan, isISODate, prunePlan, weekIsEmpty
} from '../src/lib/plan.js';

describe('week dates', () => {
  it('finds the start of the week for Monday and Sunday starts', () => {
    expect(startOfWeek('2026-12-03', 1)).toBe('2026-11-30'); // Thursday -> Monday
    expect(startOfWeek('2026-11-30', 1)).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06', 1)).toBe('2026-11-30'); // Sunday belongs to the Monday week
    expect(startOfWeek('2026-12-03', 0)).toBe('2026-11-29');
    expect(weekDates('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // across a DST change in many zones
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('2026-02-28')).toBe(true);
  });
});

describe('plan edits', () => {
  it('adds, updates, moves and removes entries', () => {
    const e = makeEntry({ recipeId: 'r1', servings: 4 });
    let plan = addEntry({}, '2026-11-30', 'dinner', e);
    expect(plan['2026-11-30'].dinner).toHaveLength(1);
    plan = updateEntry(plan, '2026-11-30', 'dinner', e.id, { servings: 6 });
    expect(plan['2026-11-30'].dinner[0].servings).toBe(6);
    plan = moveEntry(plan, { date: '2026-11-30', slot: 'dinner', id: e.id }, { date: '2026-12-01', slot: 'lunch' });
    expect(plan['2026-11-30']).toBeUndefined();
    expect(plan['2026-12-01'].lunch[0].id).toBe(e.id);
    plan = removeEntry(plan, '2026-12-01', 'lunch', e.id);
    expect(plan).toEqual({});
  });

  it('plans leftovers for the next day', () => {
    const e = makeEntry({ recipeId: 'chili', servings: 6 });
    const plan = addLeftovers(addEntry({}, '2026-11-30', 'dinner', e), '2026-11-30', e);
    expect(plan['2026-12-01'].lunch[0]).toMatchObject({ recipeId: 'chili', leftovers: true, servings: 3 });
  });

  it('repeats last week with fresh ids, replacing the target week', () => {
    let plan = {};
    plan = addEntry(plan, '2026-11-23', 'dinner', makeEntry({ recipeId: 'a' }));
    plan = addEntry(plan, '2026-11-29', 'breakfast', makeEntry({ recipeId: 'b' }));
    plan = addEntry(plan, '2026-12-02', 'lunch', makeEntry({ recipeId: 'old' }));
    const next = copyWeek(plan, '2026-11-23', '2026-11-30');
    expect(next['2026-11-30'].dinner[0].recipeId).toBe('a');
    expect(next['2026-11-30'].dinner[0].id).not.toBe(plan['2026-11-23'].dinner[0].id);
    expect(next['2026-12-06'].breakfast[0].recipeId).toBe('b');
    expect(next['2026-12-02']).toBeUndefined(); // replaced (last week's Wednesday was empty)
    expect(next['2026-11-23']).toEqual(plan['2026-11-23']); // source untouched
    expect(weekEntries(next, '2026-11-30')).toHaveLength(2);
    expect(weekIsEmpty(clearWeek(next, '2026-11-30'), '2026-11-30')).toBe(true);
  });

  it('removes a deleted recipe and prunes old days', () => {
    let plan = addEntry({}, '2026-01-01', 'dinner', makeEntry({ recipeId: 'gone' }));
    plan = addEntry(plan, '2026-11-30', 'dinner', makeEntry({ recipeId: 'gone' }));
    plan = addEntry(plan, '2026-11-30', 'dinner', makeEntry({ recipeId: 'kept' }));
    expect(removeRecipeFromPlan(plan, 'gone')['2026-11-30'].dinner).toHaveLength(1);
    expect(removeRecipeFromPlan(plan, 'gone')['2026-01-01']).toBeUndefined();
    expect(Object.keys(prunePlan(plan, '2026-11-30', 120))).toEqual(['2026-11-30']);
  });

  it('sanitises untrusted plans', () => {
    const plan = sanitizePlan({
      '2026-11-30': { dinner: [{ id: 'e1', recipeId: 'known', servings: '3' }, { recipeId: 'unknown' }, { title: 'Takeaway', servings: 999 }, 'junk'], brunch: [{}] },
      'not-a-date': { dinner: [{ title: 'x' }] }
    }, new Set(['known']));
    expect(Object.keys(plan)).toEqual(['2026-11-30']);
    expect(plan['2026-11-30'].dinner).toHaveLength(2);
    expect(plan['2026-11-30'].dinner[0]).toMatchObject({ id: 'e1', recipeId: 'known', servings: 3 });
    expect(plan['2026-11-30'].dinner[1]).toMatchObject({ recipeId: null, title: 'Takeaway', servings: 100 });
  });
});

describe('day strip counts', () => {
  it('counts meals per day and per slot for the week', async () => {
    const { dayCounts, calendarDay } = await import('../src/lib/plan.js');
    let p = addEntry({}, '2026-11-30', 'dinner', makeEntry({ recipeId: 'chili', servings: 4 }));
    p = addEntry(p, '2026-11-30', 'lunch', makeEntry({ title: 'Eat out', servings: 2 }));
    p = addEntry(p, '2026-12-02', 'dinner', makeEntry({ recipeId: 'chili', servings: 2, leftovers: true }));
    const counts = dayCounts(p, '2026-11-30');
    expect(counts).toHaveLength(7);
    expect(counts[0]).toEqual({ date: '2026-11-30', count: 2, slots: { breakfast: 0, lunch: 1, dinner: 1, snacks: 0 } });
    expect(counts[1].count).toBe(0);
    expect(counts[2].slots.dinner).toBe(1);
    expect(calendarDay('2026-11-30', 'en-US')).toEqual({ weekday: 'Mon', day: '30' });
  });
});
