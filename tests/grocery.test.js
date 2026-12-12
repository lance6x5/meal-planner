import { describe, it, expect } from 'vitest';
import { buildGroceryList, mergeAmounts, amountText, groupByAisle, listToText, manualItem, displayName } from '../src/lib/grocery.js';
import { sanitizeRecipe } from '../src/lib/recipe.js';
import { addEntry, makeEntry } from '../src/lib/plan.js';
import { aisleFor, DEFAULT_AISLES, moveAisle, sanitizeAisles } from '../src/lib/aisles.js';

const WEEK = '2026-11-30'; // a Monday

function setup() {
  const pancakes = sanitizeRecipe({
    id: 'pancakes', title: 'Pancakes', servings: 4,
    ingredients: ['2 cups all-purpose flour', '2 eggs', '1 1/2 cups milk', '1 tbsp sugar', 'Pinch of salt', '2 tbsp butter, melted']
  });
  const crepes = sanitizeRecipe({
    id: 'crepes', title: 'Crepes', servings: 2,
    ingredients: ['100 g plain flour', '1 large egg', '250 ml milk', '1 tsp sugar', '1 tbsp butter']
  });
  const soup = sanitizeRecipe({
    id: 'soup', title: 'Soup', servings: 4,
    ingredients: ['1 onion, chopped', '2 Onions, sliced', '3 cloves garlic', '2 garlic cloves', '1 can (400 g) chopped tomatoes', '1 cup frozen peas', 'Salt and black pepper, to taste', '1 bunch parsley']
  });
  const recipes = new Map([pancakes, crepes, soup].map((r) => [r.id, r]));
  let plan = {};
  plan = addEntry(plan, WEEK, 'breakfast', makeEntry({ recipeId: 'pancakes', servings: 8 })); // doubled
  plan = addEntry(plan, '2026-12-01', 'breakfast', makeEntry({ recipeId: 'crepes', servings: 2 }));
  plan = addEntry(plan, '2026-12-02', 'dinner', makeEntry({ recipeId: 'soup', servings: 4 }));
  plan = addEntry(plan, '2026-12-03', 'lunch', makeEntry({ recipeId: 'soup', servings: 2, leftovers: true }));
  plan = addEntry(plan, '2026-12-08', 'dinner', makeEntry({ recipeId: 'soup', servings: 4 })); // next week
  plan = addEntry(plan, '2026-12-04', 'dinner', makeEntry({ title: 'Eat out', servings: 2 }));
  return { recipes, plan };
}

const find = (items, key) => items.find((i) => i.key === key);

describe('grocery list', () => {
  it('scales, merges across recipes and normalises units', () => {
    const { recipes, plan } = setup();
    const list = buildGroceryList({ plan, weekStart: WEEK, recipes, pantry: new Set(), system: 'us' });
    expect(list.recipeCount).toBe(3);
    expect(list.leftoverCount).toBe(1);
    // flour: 4 cups (doubled pancakes) + 100 g (crepes): volume and mass stay separate
    expect(find(list.items, 'all-purpose flour').amount).toBe('4 cups + 100 g');
    // eggs: 4 + 1
    expect(find(list.items, 'egg').amount).toBe('5');
    // milk: 3 cups + 250 ml -> mixed units, US system -> cups
    expect(find(list.items, 'milk').amount).toBe('4 cups');
    // sugar: 2 tbsp + 1 tsp -> 7 tsp = 2.33 tbsp
    expect(find(list.items, 'sugar').amount).toBe('2 ⅓ tbsp');
    // butter 4 tbsp + 1 tbsp
    expect(find(list.items, 'butter').amount).toBe('⅓ cup'); // 5 tbsp
    // onion 1 + 2, garlic 3 + 2 cloves
    expect(find(list.items, 'onion').amount).toBe('3');
    expect(find(list.items, 'garlic').amount).toBe('5 cloves');
    expect(find(list.items, 'chopped tomato').amount).toBe('1 can');
    expect(find(list.items, 'parsley').amount).toBe('1 bunch');
    expect(find(list.items, 'salt').amount).toBe('2 pinches'); // pancakes doubled
    expect(find(list.items, 'black pepper').amount).toBe('as needed');
    expect(find(list.items, 'egg').sources).toEqual(['Pancakes', 'Crepes']);
  });

  it('uses metric units for mixed amounts when asked', () => {
    const { recipes, plan } = setup();
    const list = buildGroceryList({ plan, weekStart: WEEK, recipes, system: 'metric' });
    expect(find(list.items, 'milk').amount).toBe('960 ml');
  });

  it('skips pantry staples and groups by aisle in store order', () => {
    const { recipes, plan } = setup();
    const list = buildGroceryList({ plan, weekStart: WEEK, recipes, pantry: new Set(['salt', 'black pepper']), system: 'us' });
    expect(find(list.items, 'salt')).toBeUndefined();
    expect(list.skipped.map((i) => i.key).sort()).toEqual(['black pepper', 'salt']);
    expect(find(list.items, 'frozen pea').aisle).toBe('Frozen');
    expect(find(list.items, 'chopped tomato').aisle).toBe('Canned & jarred');
    expect(find(list.items, 'onion').aisle).toBe('Produce');
    expect(find(list.items, 'milk').aisle).toBe('Dairy & eggs');
    const groups = groupByAisle(list.items, DEFAULT_AISLES);
    const order = groups.map((g) => g.aisle);
    expect(order[0]).toBe('Produce');
    expect(order.indexOf('Dairy & eggs')).toBeLessThan(order.indexOf('Frozen'));
  });

  it('respects aisle overrides and custom aisle order', () => {
    const { recipes, plan } = setup();
    const custom = ['Dairy & eggs', ...DEFAULT_AISLES.filter((a) => a !== 'Dairy & eggs')];
    const list = buildGroceryList({ plan, weekStart: WEEK, recipes, aisles: custom, aisleMap: { parsley: 'Other' } });
    expect(list.items[0].aisle).toBe('Dairy & eggs');
    expect(find(list.items, 'parsley').aisle).toBe('Other');
  });

  it('mergeAmounts and amountText', () => {
    expect(amountText(mergeAmounts([{ qty: 1, unit: 'lb' }, { qty: 8, unit: 'oz' }], 'us').amounts)).toBe('1 ½ lb');
    expect(amountText(mergeAmounts([{ qty: 500, unit: 'g' }, { qty: 1, unit: 'kg' }], 'metric').amounts)).toBe('1.5 kg');
    expect(amountText(mergeAmounts([{ qty: 1, unit: 'cup' }, { qty: 1, unit: 'cup' }], 'metric').amounts)).toBe('2 cups');
    expect(amountText(mergeAmounts([{ qty: 2, unit: 'tsp' }, { qty: 1, unit: 'tsp' }], 'us').amounts)).toBe('1 tbsp');
    expect(amountText(mergeAmounts([{ qty: 2, unit: 'tsp' }], 'metric').amounts)).toBe('2 tsp');
    expect(amountText(mergeAmounts([{ qty: 600, unit: 'ml' }, { qty: 0.9, unit: 'l' }], 'metric').amounts)).toBe('1.5 l');
    expect(amountText(mergeAmounts([{ qty: 0.25, unit: null }, { qty: 0.5, unit: null }]).amounts)).toBe('1'); // counts round up
    expect(amountText(mergeAmounts([{ qty: 2.5, unit: 'can' }]).amounts)).toBe('3 cans');
    const m = mergeAmounts([{ qty: null, unit: null }]);
    expect(amountText(m.amounts, m.asNeeded)).toBe('as needed');
  });

  it('manual items, plain-text export and display names', () => {
    const m = manualItem('  Paper towels ');
    expect(m.name).toBe('Paper towels');
    expect(m.aisle).toBe('Household');
    expect(manualItem('   ')).toBeNull();
    const text = listToText([{ aisle: 'Produce', items: [{ name: 'Onion', amount: '3' }, { name: 'Lemon', checked: true }] }], 'Week of 30 Nov');
    expect(text).toBe('Week of 30 Nov\n\nPRODUCE\n[ ] Onion — 3\n[x] Lemon');
    expect(displayName('finely chopped onions')).toBe('Onions');
  });

  it('aisle helpers', () => {
    expect(aisleFor('black pepper')).toBe('Spices & baking');
    expect(aisleFor('red bell pepper')).toBe('Produce');
    expect(aisleFor('chicken broth')).toBe('Pantry');
    expect(aisleFor('chicken thigh')).toBe('Meat & seafood');
    expect(aisleFor('peanut butter')).toBe('Pantry');
    expect(aisleFor('eggplant')).toBe('Produce');
    expect(aisleFor('something odd')).toBe('Other');
    expect(moveAisle(['A', 'B', 'C'], 'C', -1)).toEqual(['A', 'C', 'B']);
    expect(moveAisle(['A', 'B'], 'A', -1)).toEqual(['A', 'B']);
    expect(sanitizeAisles(['Produce', 'produce', ' ', 'Deli'])).toEqual(['Produce', 'Deli', 'Other']);
    expect(sanitizeAisles(null)).toEqual(DEFAULT_AISLES);
  });
});

describe('basket progress', () => {
  it('counts ticked rows and knows when the list is done', async () => {
    const { basketProgress } = await import('../src/lib/grocery.js');
    expect(basketProgress([])).toEqual({ done: 0, total: 0, left: 0, ratio: 0, complete: false });
    expect(basketProgress([{ checked: true }, { checked: false }, {}, { checked: true }])).toEqual({ done: 2, total: 4, left: 2, ratio: 0.5, complete: false });
    expect(basketProgress([{ checked: true }, { checked: true }]).complete).toBe(true);
    expect(basketProgress(null).total).toBe(0);
  });
});
