import { describe, it, expect } from 'vitest';
import { parseIngredient, parseQuantity, itemKey, scaleIngredient, scaleFactor, formatIngredient, isHeaderLine, parseIngredients } from '../src/lib/ingredients.js';

const p = (s) => {
  const r = parseIngredient(s);
  return { qty: r.qty, qtyMax: r.qtyMax, unit: r.unit, item: r.item, note: r.note };
};

describe('parseIngredient', () => {
  it('parses quantity, unit, item and note', () => {
    expect(p('2 cups all-purpose flour, sifted')).toEqual({ qty: 2, qtyMax: null, unit: 'cup', item: 'all-purpose flour', note: 'sifted' });
    expect(p('1 1/2 tsp salt')).toEqual({ qty: 1.5, qtyMax: null, unit: 'tsp', item: 'salt', note: '' });
    expect(p('½ cup milk')).toMatchObject({ qty: 0.5, unit: 'cup', item: 'milk' });
    expect(p('1½ cups water')).toMatchObject({ qty: 1.5, unit: 'cup', item: 'water' });
    expect(p('400g chickpeas')).toMatchObject({ qty: 400, unit: 'g', item: 'chickpeas' });
    expect(p('1,5 kg potatoes')).toMatchObject({ qty: 1.5, unit: 'kg', item: 'potatoes' });
    expect(p('2 Tbsp. olive oil')).toMatchObject({ qty: 2, unit: 'tbsp', item: 'olive oil' });
    expect(p('1 T butter')).toMatchObject({ qty: 1, unit: 'tbsp', item: 'butter' });
    expect(p('1 t baking soda')).toMatchObject({ qty: 1, unit: 'tsp', item: 'baking soda' });
    expect(p('8 fl oz cream')).toMatchObject({ qty: 8, unit: 'floz', item: 'cream' });
    expect(p('3 lbs. ground beef')).toMatchObject({ qty: 3, unit: 'lb', item: 'ground beef' });
  });

  it('handles ranges, number words, count units and parentheses', () => {
    expect(p('2-3 cloves garlic, minced')).toEqual({ qty: 2, qtyMax: 3, unit: 'clove', item: 'garlic', note: 'minced' });
    expect(p('2 to 3 tbsp honey')).toMatchObject({ qty: 2, qtyMax: 3, unit: 'tbsp' });
    expect(p('2 garlic cloves')).toMatchObject({ qty: 2, unit: 'clove', item: 'garlic' });
    expect(p('a pinch of salt')).toMatchObject({ qty: 1, unit: 'pinch', item: 'salt' });
    expect(p('Pinch of salt')).toMatchObject({ qty: 1, unit: 'pinch', item: 'salt' });
    expect(p('an onion, diced')).toMatchObject({ qty: 1, unit: null, item: 'onion', note: 'diced' });
    expect(p('two eggs')).toMatchObject({ qty: 2, item: 'eggs' });
    expect(p('1 (14 oz) can diced tomatoes')).toMatchObject({ qty: 1, unit: 'can', item: 'diced tomatoes', note: '14 oz' });
    expect(p('2 cans (15 oz) black beans, drained')).toMatchObject({ qty: 2, unit: 'can', item: 'black beans', note: '15 oz, drained' });
    expect(p('2 x 400 g tins tomatoes')).toMatchObject({ qty: 800, unit: 'g' });
    expect(p('3 large eggs')).toMatchObject({ qty: 3, unit: null, item: 'large eggs' });
  });

  it('handles items with no quantity, bullets and "to taste"', () => {
    expect(p('Salt to taste')).toEqual({ qty: null, qtyMax: null, unit: null, item: 'Salt', note: 'to taste' });
    expect(p('- 1 lemon')).toMatchObject({ qty: 1, item: 'lemon' });
    expect(p('▢ 200 ml stock')).toMatchObject({ qty: 200, unit: 'ml', item: 'stock' });
    expect(p('Fresh cilantro, for serving')).toMatchObject({ qty: null, item: 'Fresh cilantro', note: 'for serving' });
    expect(p('a little oil')).toMatchObject({ qty: null, item: 'a little oil' });
    // "large" must not be read as the unit "l", nor "garlic" as "g"
    expect(p('1 large onion')).toMatchObject({ unit: null, item: 'large onion' });
    expect(p('4 garlic bulbs')).toMatchObject({ unit: null, item: 'garlic bulbs' });
  });

  it('recognises section headers', () => {
    expect(isHeaderLine('For the sauce:')).toBe(true);
    expect(isHeaderLine('# Dressing')).toBe(true);
    expect(isHeaderLine('2 cups flour')).toBe(false);
    expect(parseIngredient('# Topping')).toMatchObject({ header: 'Topping' });
    expect(parseIngredients('1 egg\n\n# Glaze\n2 tbsp sugar')).toHaveLength(3);
  });

  it('parseQuantity', () => {
    expect(parseQuantity('3/4 cup')).toMatchObject({ qty: 0.75 });
    expect(parseQuantity('.5 tsp')).toMatchObject({ qty: 0.5 });
    expect(parseQuantity('dozen eggs')).toMatchObject({ qty: 12 });
    expect(parseQuantity('flour')).toBeNull();
  });
});

describe('itemKey', () => {
  it('normalises names so duplicates merge', () => {
    expect(itemKey('Onions')).toBe('onion');
    expect(itemKey('finely chopped onion')).toBe('onion');
    expect(itemKey('large eggs')).toBe('egg');
    expect(itemKey('Tomatoes')).toBe('tomato');
    expect(itemKey('mixed berries')).toBe('mixed berry');
    expect(itemKey('spring onions')).toBe('green onion');
    expect(itemKey('scallions')).toBe('green onion');
    expect(itemKey('Kosher salt')).toBe('salt');
    expect(itemKey('extra virgin olive oil')).toBe('olive oil');
    expect(itemKey('fresh ginger')).toBe('ginger');
    expect(itemKey('hummus')).toBe('hummus');
    expect(itemKey('frozen peas')).toBe('frozen pea');
    expect(itemKey('chickpeas')).toBe('chickpea');
    expect(itemKey('bay leaves')).toBe('bay leaf');
    expect(itemKey('')).toBe('');
  });
});

describe('scaling and display', () => {
  it('scales quantities and ranges', () => {
    const ing = parseIngredient('2-3 cups stock');
    expect(scaleIngredient(ing, 2)).toMatchObject({ qty: 4, qtyMax: 6 });
    expect(scaleIngredient(parseIngredient('Salt to taste'), 3).qty).toBeNull();
    expect(scaleFactor(4, 6)).toBe(1.5);
    expect(scaleFactor(0, 6)).toBe(1);
  });

  it('formats with fractions and converts units', () => {
    expect(formatIngredient(scaleIngredient(parseIngredient('1 cup milk'), 1.5))).toBe('1 ½ cups milk');
    expect(formatIngredient(parseIngredient('2 cups milk'), 'metric')).toBe('475 ml milk');
    expect(formatIngredient(parseIngredient('500 g flour'), 'us')).toBe('1 ⅛ lb flour');
    expect(formatIngredient(parseIngredient('100 g butter, cold'), 'us')).toBe('3 ½ oz butter, cold');
    expect(formatIngredient(parseIngredient('1 tbsp oil'), 'metric')).toBe('1 tbsp oil');
    expect(formatIngredient(parseIngredient('3 cloves garlic'))).toBe('3 cloves garlic');
    expect(formatIngredient(scaleIngredient(parseIngredient('1 clove garlic'), 0.5))).toBe('½ clove garlic');
    expect(formatIngredient(parseIngredient('2-3 tbsp honey'))).toBe('2–3 tbsp honey');
  });
});
