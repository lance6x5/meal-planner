import { describe, it, expect } from 'vitest';
import { convert, toSystem, formatQty, formatAmount, matchUnit, normalizeUnit, bestUnit, convertTemperatures, unitLabel } from '../src/lib/units.js';

describe('unit conversion', () => {
  it('converts within a family only', () => {
    expect(convert(1, 'cup', 'ml')).toBeCloseTo(236.588, 2);
    expect(convert(3, 'tsp', 'tbsp')).toBeCloseTo(1, 3);
    expect(convert(16, 'oz', 'lb')).toBeCloseTo(1, 3);
    expect(convert(1, 'kg', 'g')).toBe(1000);
    expect(convert(1, 'cup', 'g')).toBeNull();
    expect(convert(1, 'clove', 'g')).toBeNull();
  });

  it('switches systems with friendly units', () => {
    expect(toSystem(2, 'cup', 'metric')).toMatchObject({ unit: 'ml' });
    expect(toSystem(5, 'cup', 'metric').unit).toBe('l');
    expect(toSystem(1, 'tbsp', 'metric')).toEqual({ qty: 1, unit: 'tbsp' });
    expect(toSystem(250, 'ml', 'us').unit).toBe('cup');
    expect(toSystem(10, 'ml', 'us').unit).toBe('tsp');
    expect(toSystem(30, 'ml', 'us').unit).toBe('tbsp');
    expect(toSystem(200, 'g', 'us').unit).toBe('oz');
    expect(toSystem(1, 'kg', 'us').unit).toBe('lb');
    expect(toSystem(2, 'lb', 'metric').unit).toBe('g');
    expect(toSystem(3, 'lb', 'metric').unit).toBe('kg');
    expect(toSystem(2, 'clove', 'metric')).toEqual({ qty: 2, unit: 'clove' });
    expect(toSystem(2, 'cup', 'original')).toEqual({ qty: 2, unit: 'cup' });
    expect(bestUnit('volume', 4000, 'us')).toBe('gallon');
  });

  it('formats quantities', () => {
    expect(formatQty(0.5, 'cup')).toBe('½');
    expect(formatQty(1.333, 'cup')).toBe('1 ⅓');
    expect(formatQty(2.66, 'cup')).toBe('2 ⅔');
    expect(formatQty(0.99, 'cup')).toBe('1');
    expect(formatQty(473.2, 'ml')).toBe('475');
    expect(formatQty(1.25, 'kg')).toBe('1.3');
    expect(formatQty(12, null)).toBe('12');
    expect(formatQty(0.12, 'tsp')).toBe('⅛');
    expect(formatQty(null)).toBe('');
    expect(formatAmount(2, 'cup')).toBe('2 cups');
    expect(formatAmount(1, 'cup')).toBe('1 cup');
    expect(formatAmount(2, 'bunch')).toBe('2 bunches');
    expect(formatAmount(3, null)).toBe('3');
    expect(unitLabel('tbsp', 3)).toBe('tbsp');
  });

  it('recognises unit words', () => {
    expect(matchUnit('cups flour')).toEqual({ unit: 'cup', length: 4 });
    expect(matchUnit('tbsp. oil')).toEqual({ unit: 'tbsp', length: 5 });
    expect(matchUnit('large egg')).toBeNull();
    expect(matchUnit('garlic')).toBeNull();
    expect(normalizeUnit('Tablespoons')).toBe('tbsp');
    expect(normalizeUnit('grams')).toBe('g');
    expect(normalizeUnit('banana')).toBeNull();
  });

  it('converts oven temperatures in step text', () => {
    expect(convertTemperatures('Heat the oven to 350°F.', 'metric')).toBe('Heat the oven to 175°C.');
    expect(convertTemperatures('Bake at 200°C', 'us')).toBe('Bake at 390°F');
    expect(convertTemperatures('Bake at 200 degrees C', 'us')).toBe('Bake at 390°F');
    expect(convertTemperatures('Bake at 200°C', 'original')).toBe('Bake at 200°C');
  });
});
