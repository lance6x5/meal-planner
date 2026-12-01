import { describe, it, expect } from 'vitest';
import { defaultState, sanitizeState, addMissingSamples, defaultSystem, pantryItem } from '../src/lib/state.js';
import { buildBackup, parseBackup, mergeRecipes } from '../src/lib/backup.js';
import { sampleRecipes, samplePlan, SAMPLE_IDS } from '../src/lib/seed.js';
import { sanitizeRecipe, recipeToForm, matchesQuery } from '../src/lib/recipe.js';
import { buildGroceryList } from '../src/lib/grocery.js';

describe('sample recipes', () => {
  it('ships 10 original recipes that all parse cleanly', () => {
    const recipes = sampleRecipes();
    expect(recipes).toHaveLength(10);
    expect(new Set(recipes.map((r) => r.id)).size).toBe(10);
    for (const r of recipes) {
      expect(r.ingredients.length).toBeGreaterThan(4);
      expect(r.steps.length).toBeGreaterThan(1);
      for (const i of r.ingredients) expect(Boolean(i.header || i.item)).toBe(true);
    }
  });

  it('the sample week builds a sensible grocery list', () => {
    const s = defaultState();
    const plan = samplePlan({}, '2026-11-30');
    const list = buildGroceryList({ plan, weekStart: '2026-11-30', recipes: new Map(s.recipes.map((r) => [r.id, r])), pantry: new Set(s.pantry.map((p) => p.key)), system: 'us' });
    expect(list.recipeCount).toBe(10);
    expect(list.leftoverCount).toBe(1);
    const keys = list.items.map((i) => i.key);
    expect(keys).toContain('garlic');
    expect(keys).not.toContain('salt');
    expect(list.items.find((i) => i.key === 'garlic').amount).toMatch(/cloves$/);
    // every item lands in a real aisle
    for (const i of list.items) expect(s.aisles).toContain(i.aisle);
  });
});

describe('state and backups', () => {
  it('defaults are valid and stable through sanitize', () => {
    const s = defaultState();
    const again = sanitizeState(JSON.parse(JSON.stringify(s)));
    expect(again.recipes).toHaveLength(10);
    expect(again.pantry.map((p) => p.key)).toEqual(['salt', 'black pepper', 'water']);
    expect(again.settings.weekStart).toBe(1);
  });

  it('sanitizes junk without throwing', () => {
    const s = sanitizeState({ recipes: [null, 5, { title: '<b>x</b>', servings: -3, ingredients: 'one\ntwo eggs', steps: 'a\nb' }], plan: 'no', pantry: ['Rice', 'rice', 7], aisles: ['Deli'], aisleMap: { rice: 'Deli', egg: 'Nope' }, grocery: { checked: { '2026-11-30': { egg: true, x: 'yes' } }, manual: [{ name: '  Foil ' }, {}] }, settings: { system: 'x', weekStart: 3 } });
    expect(s.recipes).toHaveLength(1);
    expect(s.recipes[0].servings).toBe(4);
    expect(s.recipes[0].ingredients[1]).toMatchObject({ qty: 2, item: 'eggs' });
    expect(s.pantry).toEqual([{ key: 'rice', name: 'Rice' }]);
    expect(s.aisles).toEqual(['Deli', 'Other']);
    expect(s.aisleMap).toEqual({ rice: 'Deli' });
    expect(s.grocery.checked).toEqual({ '2026-11-30': { egg: true } });
    expect(s.grocery.manual).toHaveLength(1);
    expect(s.grocery.manual[0]).toMatchObject({ name: 'Foil', aisle: 'Other', checked: false });
    expect(s.settings.weekStart).toBe(1);
    expect(sanitizeState(null).recipes).toHaveLength(10);
  });

  it('backup round-trip and validation', () => {
    const s = defaultState();
    s.plan = samplePlan({}, '2026-11-30');
    const back = parseBackup(buildBackup(s, { 'p-1': 'data:image/jpeg;base64,AAAA', bad: 'javascript:alert(1)' }));
    expect(back.state.recipes).toHaveLength(10);
    expect(Object.keys(back.state.plan)).toHaveLength(6);
    expect(Object.keys(back.photos)).toEqual(['p-1']);
    expect(() => parseBackup('nope')).toThrow(/valid JSON/);
    expect(() => parseBackup('{"app":"other","state":{}}')).toThrow(/Simmer backup/);
  });

  it('merges recipes from a backup without duplicates', () => {
    const s = defaultState();
    const incoming = { recipes: [s.recipes[0], { ...s.recipes[1], title: 'Changed' }, sanitizeRecipe({ id: 'new-one', title: 'New' })] };
    const { state, added } = mergeRecipes(s, incoming);
    expect(added).toBe(2);
    expect(state.recipes).toHaveLength(12);
  });

  it('re-adds missing samples only', () => {
    const s = defaultState();
    s.recipes = s.recipes.filter((r) => r.id !== SAMPLE_IDS[0]);
    const res = addMissingSamples(s);
    expect(res.added).toBe(1);
    expect(addMissingSamples(res.state).added).toBe(0);
  });

  it('helpers', () => {
    expect(defaultSystem('en-US')).toBe('us');
    expect(defaultSystem('en-GB')).toBe('metric');
    expect(defaultSystem('de-DE')).toBe('metric');
    expect(pantryItem('  Olive oil ')).toEqual({ key: 'olive oil', name: 'Olive oil' });
    const r = sanitizeRecipe({ title: 'Toast', ingredients: ['# Base', '1 slice bread'], steps: ['Toast it.'], tags: 'Quick, quick, Breakfast' });
    expect(r.tags).toEqual(['quick', 'breakfast']);
    expect(recipeToForm(r).ingredients).toBe('# Base\n1 slice bread');
    expect(matchesQuery(r, 'bread')).toBe(true);
    expect(matchesQuery(r, 'breakfast toast')).toBe(true);
    expect(matchesQuery(r, 'fish')).toBe(false);
  });
});
