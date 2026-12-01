import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseRecipeSource, flattenInstructions, parseYield, findRecipes, extractJsonLdBlocks, lenientJsonParse } from '../src/lib/jsonld.js';
import { importRecipe } from '../src/lib/recipeText.js';
import { sanitizeRecipe } from '../src/lib/recipe.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

describe('JSON-LD recipe import', () => {
  it('finds the Recipe inside a Yoast-style @graph and flattens HowToSections', () => {
    const { draft, found } = parseRecipeSource(fixture('yoast-graph.html'));
    expect(found).toBe(1);
    expect(draft.title).toBe('Golden Squash Soup');
    expect(draft.servings).toBe(4);
    expect(draft.prepMin).toBe(15);
    expect(draft.cookMin).toBe(45);
    expect(draft.ingredients).toHaveLength(6);
    expect(draft.ingredients[5]).toBe('½ tsp salt');
    expect(draft.steps).toEqual([
      '# Roast the squash',
      'Heat the oven to 200°C.',
      'Toss the squash with half the oil and roast for 30 minutes.',
      '# Make the soup',
      'Soften the onion and ginger in the remaining oil.',
      'Add the squash and stock, simmer 15 minutes, then blend.'
    ]);
    expect(draft.tags).toEqual(['soup', 'lunch', 'modern', 'squash', 'autumn', 'vegan']);
    expect(draft.notes).toContain('roasted squash & a little ginger');
    expect(draft.source).toContain('Robin Tester');
  });

  it('reads a top-level array, numeric yield and P0DT0H20M durations', () => {
    const { draft } = parseRecipeSource(fixture('top-array.json'));
    expect(draft.title).toBe('Quick Herb Flatbreads');
    expect(draft.servings).toBe(8);
    expect(draft.prepMin).toBe(20);
    expect(draft.cookMin).toBe(10);
    expect(draft.steps).toHaveLength(3);
    expect(draft.tags).toEqual(['bread', 'quick']);
  });

  it('handles @type arrays, commented/trailing-comma JSON, string ingredients and HTML instructions', () => {
    const { draft } = parseRecipeSource(fixture('html-instructions.html'));
    expect(draft.title).toBe('Plum Crumble');
    expect(draft.servings).toBe(6);
    expect(draft.prepMin).toBe(20);
    expect(draft.cookMin).toBe(45); // total 65 - prep 20
    expect(draft.ingredients).toEqual(['8 ripe plums, halved and stoned', '100 g butter, cold', '150 g plain flour', '75 g demerara sugar']);
    expect(draft.steps).toEqual(['Heat the oven to 180°C.', 'Lay the plums in a dish.', 'Rub the butter into the flour, stir in the sugar, scatter over and bake for 45 minutes.']);
    expect(draft.tags).toEqual(['dessert']);
  });

  it('handles mainEntity nesting, schema: prefixes, ItemList/ListItem wrappers, HowToStep names and skips tips', () => {
    const { draft } = parseRecipeSource(fixture('howtostep-names.json'));
    expect(draft.title).toBe('Toasted Sesame Greens');
    expect(draft.servings).toBe(2);
    expect(draft.cookMin).toBe(8);
    expect(draft.steps).toEqual(['Strip the kale from its stems.', 'Wilt it in the oil for 5 minutes.', 'Scatter over the seeds and salt.']);
  });

  it('falls back to parsing the page text when there is no JSON-LD', () => {
    const res = importRecipe(fixture('no-jsonld.html'));
    expect(res.method).toBe('html-text');
    expect(res.draft.title).toBe('Midweek Pea Pasta');
    expect(res.draft.servings).toBe(2);
    expect(res.draft.prepMin).toBe(5);
    expect(res.draft.cookMin).toBe(12);
    expect(res.draft.ingredients).toEqual(['200 g pasta', '1 cup frozen peas', '1 lemon, zested', '30 g parmesan, grated']);
    expect(res.draft.steps).toHaveLength(2);
  });

  it('imported drafts become valid recipes with parsed ingredients', () => {
    const r = sanitizeRecipe(parseRecipeSource(fixture('yoast-graph.html')).draft);
    expect(r.ingredients[0]).toMatchObject({ qty: 1, unit: null, item: 'medium butternut squash' });
    expect(r.ingredients[4]).toMatchObject({ qty: 750, unit: 'ml', item: 'vegetable stock' });
    expect(r.ingredients[5]).toMatchObject({ qty: 0.5, unit: 'tsp', item: 'salt' });
  });

  it('reports pages without a recipe', () => {
    expect(parseRecipeSource('{"@type":"Article","name":"x"}').draft).toBeNull();
    expect(parseRecipeSource('<p>hello</p>').error).toMatch(/No recipe/);
    expect(parseRecipeSource('').draft).toBeNull();
  });

  it('picks the most complete recipe when there are several', () => {
    const html = `<script type="application/ld+json">{"@type":"Recipe","name":"Stub"}</script>
      <script type="application/ld+json">{"@type":"Recipe","name":"Full","recipeIngredient":["1 egg","2 cups milk"],"recipeInstructions":"Whisk.\\nCook."}</script>`;
    expect(extractJsonLdBlocks(html)).toHaveLength(2);
    const { draft, found } = parseRecipeSource(html);
    expect(found).toBe(2);
    expect(draft.title).toBe('Full');
    expect(draft.steps).toEqual(['Whisk.', 'Cook.']);
  });

  it('helpers: yields, numbered instruction strings, nested search, lenient JSON', () => {
    expect(parseYield('Makes 12 muffins')).toEqual({ servings: 12, yieldText: 'Makes 12 muffins' });
    expect(parseYield(['4', '4 servings']).servings).toBe(4);
    expect(parseYield(null).servings).toBeNull();
    expect(flattenInstructions('1. Chop. 2. Fry the onions. 3. Serve.')).toEqual(['Chop.', 'Fry the onions.', 'Serve.']);
    expect(findRecipes({ a: { b: [{ '@type': 'http://schema.org/Recipe', name: 'Deep' }] } })).toHaveLength(1);
    expect(lenientJsonParse('{"a": 1,}')).toEqual({ a: 1 });
    expect(lenientJsonParse('nope')).toBeUndefined();
  });
});
