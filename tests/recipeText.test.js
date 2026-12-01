import { describe, it, expect } from 'vitest';
import { parseRecipeText, importRecipe, looksLikeIngredient } from '../src/lib/recipeText.js';

describe('pasted recipe text', () => {
  it('uses Ingredients / Method headings, servings and times', () => {
    const text = `Grandma's Apple Crisp

Serves 6
Prep time: 20 minutes | Cook time: 45 mins

Ingredients
• 6 apples, peeled and sliced
• 1 tbsp lemon juice
• 3/4 cup rolled oats
• 1/2 cup brown sugar
• 1/4 cup butter, melted

For the topping:
• 1 tsp cinnamon

Directions
1. Heat the oven to 350°F.
2. Toss the apples with the lemon juice and spread in a dish.
3) Mix the oats, sugar, butter and cinnamon and scatter over the apples.
Step 4: Bake for 45 minutes until golden.

Notes
Lovely with yogurt.`;
    const d = parseRecipeText(text);
    expect(d.title).toBe("Grandma's Apple Crisp");
    expect(d.servings).toBe(6);
    expect(d.prepMin).toBe(20);
    expect(d.cookMin).toBe(45);
    expect(d.ingredients).toEqual([
      '6 apples, peeled and sliced',
      '1 tbsp lemon juice',
      '3/4 cup rolled oats',
      '1/2 cup brown sugar',
      '1/4 cup butter, melted',
      '# For the topping',
      '1 tsp cinnamon'
    ]);
    expect(d.steps).toEqual([
      'Heat the oven to 350°F.',
      'Toss the apples with the lemon juice and spread in a dish.',
      'Mix the oats, sugar, butter and cinnamon and scatter over the apples.',
      'Bake for 45 minutes until golden.'
    ]);
    expect(d.notes).toBe('Lovely with yogurt.');
  });

  it('sorts lines without headings into ingredients and steps', () => {
    const d = parseRecipeText(`Quick Garlic Toast
2 slices bread
1 tbsp butter
1 clove garlic
Salt to taste
Toast the bread until golden and crisp on both sides.
Rub with the garlic clove, spread with butter and sprinkle with salt.`);
    expect(d.title).toBe('Quick Garlic Toast');
    expect(d.ingredients).toEqual(['2 slices bread', '1 tbsp butter', '1 clove garlic', 'Salt to taste']);
    expect(d.steps).toHaveLength(2);
  });

  it('handles markdown-style headings and total time', () => {
    const d = parseRecipeText(`# Lemon Rice
Makes 4 servings
Total time: 1 hr 5 min
Prep: 5 min
## Ingredients
- 1 cup rice
- 1 lemon
## Instructions
- Cook the rice in salted water.
- Stir in the lemon zest and juice.`);
    expect(d.title).toBe('Lemon Rice');
    expect(d.servings).toBe(4);
    expect(d.prepMin).toBe(5);
    expect(d.cookMin).toBe(60);
    expect(d.ingredients).toEqual(['1 cup rice', '1 lemon']);
    expect(d.steps).toEqual(['Cook the rice in salted water.', 'Stir in the lemon zest and juice.']);
  });

  it('classifies lines', () => {
    expect(looksLikeIngredient('2 cups flour')).toBe(true);
    expect(looksLikeIngredient('Salt and pepper to taste')).toBe(true);
    expect(looksLikeIngredient('1. Preheat the oven')).toBe(false);
    expect(looksLikeIngredient('20 minutes in the oven')).toBe(false);
    expect(looksLikeIngredient('Heat the oven')).toBe(false);
  });

  it('importRecipe prefers JSON-LD and falls back to text', () => {
    expect(importRecipe('{"@type":"Recipe","name":"X","recipeIngredient":["1 egg"]}').method).toBe('jsonld');
    const res = importRecipe('Toast\n1 slice bread\nToast the bread in a hot pan until crisp.');
    expect(res.method).toBe('text');
    expect(res.draft.ingredients).toEqual(['1 slice bread']);
  });

  it('never returns an empty title', () => {
    expect(parseRecipeText('').title).toBe('Pasted recipe');
  });
});
