// Ten original sample recipes (written for Simmer by Silverlight DevTech) so the app is useful on first run.
// Mixed US and metric units on purpose, to show conversion and merging.
import { sanitizeRecipe } from './recipe.js';
import { addEntry, addDays, makeEntry } from './plan.js';

const RAW = [
  {
    id: 'sample-sheet-pan-chicken',
    title: 'Sheet-Pan Lemon Herb Chicken & Potatoes',
    servings: 4,
    prepMin: 15,
    cookMin: 40,
    tags: ['dinner', 'one pan', 'gluten-free'],
    ingredients: [
      '1 1/2 lb baby potatoes, halved',
      '3 tbsp olive oil, divided',
      '1 tsp salt',
      '1/2 tsp black pepper',
      '6 bone-in chicken thighs',
      '1 lemon, thinly sliced',
      '4 cloves garlic, smashed',
      '1 tbsp fresh rosemary, chopped',
      '1 tsp dried oregano',
      '2 cups broccoli florets'
    ],
    steps: [
      'Heat the oven to 425°F and line a large sheet pan with baking paper.',
      'Toss the potatoes with 1 tablespoon of the oil and half the salt and pepper, then spread them out on the pan.',
      'Rub the chicken with the remaining oil, salt, pepper, rosemary and oregano. Nestle the thighs skin-side up between the potatoes with the garlic and lemon slices.',
      'Roast for 30 minutes, add the broccoli to the gaps, and roast 10 minutes more until the chicken reaches 175°F inside and the skin is crisp.',
      'Squeeze the roasted lemon over everything before serving.'
    ],
    notes: 'Boneless thighs work too; take 10 minutes off the first roast.'
  },
  {
    id: 'sample-black-bean-chili',
    title: 'Weeknight Black Bean Chili',
    servings: 6,
    prepMin: 10,
    cookMin: 35,
    tags: ['dinner', 'vegan', 'freezer-friendly'],
    ingredients: [
      '2 tbsp olive oil',
      '1 large onion, diced',
      '1 red bell pepper, diced',
      '3 cloves garlic, minced',
      '2 tsp ground cumin',
      '1 tbsp chili powder',
      '1 tsp smoked paprika',
      '2 cans (15 oz) black beans, drained and rinsed',
      '1 can (28 oz) crushed tomatoes',
      '1 cup vegetable broth',
      '1 cup frozen corn',
      '1 tsp salt',
      '1 lime, juiced',
      'Fresh cilantro, for serving'
    ],
    steps: [
      'Warm the oil in a large pot over medium heat. Cook the onion and pepper for 6 minutes until soft.',
      'Stir in the garlic, cumin, chili powder and paprika and cook for 1 minute until fragrant.',
      'Add the beans, tomatoes, broth and salt. Simmer gently, stirring now and then, for 25 minutes.',
      'Stir in the corn for the last 5 minutes. Finish with lime juice and taste for salt.',
      'Serve topped with cilantro.'
    ],
    notes: 'Keeps 4 days in the fridge or 3 months in the freezer. Leftovers make great burrito filling.'
  },
  {
    id: 'sample-overnight-oats',
    title: 'Berry Overnight Oats',
    servings: 2,
    prepMin: 5,
    cookMin: null,
    tags: ['breakfast', 'make-ahead', 'vegetarian'],
    ingredients: [
      '1 cup rolled oats',
      '1 cup milk',
      '1/2 cup plain yogurt',
      '1 tbsp chia seeds',
      '1 tbsp maple syrup',
      '1/2 tsp vanilla extract',
      'Pinch of salt',
      '1 cup mixed berries'
    ],
    steps: [
      'Stir the oats, milk, yogurt, chia seeds, maple syrup, vanilla and salt together in a bowl or two jars.',
      'Cover and refrigerate overnight, or for at least 4 hours.',
      'Top with the berries in the morning. Loosen with a splash of milk if it is too thick.'
    ],
    notes: 'Any milk works, including oat or soy.'
  },
  {
    id: 'sample-veggie-fried-rice',
    title: 'Clean-Out-the-Fridge Fried Rice',
    servings: 4,
    prepMin: 10,
    cookMin: 12,
    tags: ['dinner', 'lunch', 'quick', 'vegetarian'],
    ingredients: [
      '600 g cooked rice, cold',
      '2 tbsp vegetable oil',
      '3 eggs, beaten',
      '1 carrot, diced',
      '1 cup frozen peas',
      '4 green onions, sliced',
      '2 cloves garlic, minced',
      '1 tbsp fresh ginger, grated',
      '3 tbsp soy sauce',
      '1 tsp sesame oil'
    ],
    steps: [
      'Heat 1 tablespoon of oil in a wok or large pan over high heat. Scramble the eggs until just set, then tip onto a plate.',
      'Add the remaining oil, the carrot and the white parts of the green onions. Stir-fry for 3 minutes.',
      'Add the garlic and ginger for 30 seconds, then the rice. Press it against the pan and toss until hot and lightly crisp, about 5 minutes.',
      'Stir in the peas, soy sauce, sesame oil, eggs and green onion tops. Toss for 1 minute and serve.'
    ],
    notes: 'Day-old rice fries best. Add leftover chicken or tofu for more protein.'
  },
  {
    id: 'sample-tomato-lentil-soup',
    title: 'Red Lentil & Tomato Soup',
    servings: 4,
    prepMin: 10,
    cookMin: 30,
    tags: ['lunch', 'soup', 'vegan', 'freezer-friendly'],
    ingredients: [
      '2 tbsp olive oil',
      '1 onion, chopped',
      '2 carrots, chopped',
      '2 celery stalks, chopped',
      '2 cloves garlic, minced',
      '1 tsp ground cumin',
      '200 g red lentils, rinsed',
      '400 g canned chopped tomatoes',
      '1 l vegetable broth',
      '1/2 lemon, juiced',
      'Salt and black pepper, to taste'
    ],
    steps: [
      'Warm the oil in a pot and soften the onion, carrot and celery for 8 minutes.',
      'Add the garlic and cumin and cook for 1 minute.',
      'Add the lentils, tomatoes and broth. Bring to a boil, then simmer for 20 minutes until the lentils collapse.',
      'Blend until smooth, or leave chunky. Season with lemon juice, salt and pepper.'
    ],
    notes: 'Thickens as it stands; add a splash of water when reheating.'
  },
  {
    id: 'sample-spinach-feta-omelette',
    title: 'Spinach & Feta Omelette',
    servings: 1,
    prepMin: 3,
    cookMin: 5,
    tags: ['breakfast', 'quick', 'vegetarian', 'gluten-free'],
    ingredients: [
      '2 eggs',
      '1 tbsp milk',
      '1 tsp butter',
      '1 handful baby spinach',
      '30 g feta, crumbled',
      'Pinch of black pepper'
    ],
    steps: [
      'Whisk the eggs, milk and pepper together.',
      'Melt the butter in a small non-stick pan over medium heat. Wilt the spinach for 30 seconds.',
      'Pour in the eggs and tilt the pan, pulling the edges in, until mostly set.',
      'Scatter the feta over one half, fold, and slide onto a plate.'
    ],
    notes: ''
  },
  {
    id: 'sample-chickpea-salad-wraps',
    title: 'Crunchy Chickpea Salad Wraps',
    servings: 4,
    prepMin: 15,
    cookMin: null,
    tags: ['lunch', 'no-cook', 'vegetarian'],
    ingredients: [
      '2 cans (15 oz) chickpeas, drained',
      '1/3 cup plain yogurt',
      '1 tbsp Dijon mustard',
      '1 lemon, juiced',
      '2 celery stalks, finely chopped',
      '1/2 red onion, finely chopped',
      '1/2 cucumber, diced',
      '2 tbsp fresh dill, chopped',
      '1/2 tsp salt',
      '4 large tortillas',
      '2 cups lettuce, shredded'
    ],
    steps: [
      'Mash the chickpeas roughly with a fork, leaving some whole.',
      'Stir in the yogurt, mustard, lemon juice, celery, onion, cucumber, dill and salt.',
      'Spread a quarter of the filling and some lettuce down the middle of each tortilla, fold in the sides and roll up.'
    ],
    notes: 'The filling keeps 3 days in the fridge; assemble wraps just before eating.'
  },
  {
    id: 'sample-salmon-green-beans',
    title: 'Baked Salmon with Garlicky Green Beans',
    servings: 2,
    prepMin: 10,
    cookMin: 15,
    tags: ['dinner', 'quick', 'gluten-free'],
    ingredients: [
      '2 salmon fillets (about 150 g each)',
      '250 g green beans, trimmed',
      '1 tbsp olive oil',
      '2 cloves garlic, thinly sliced',
      '1 tbsp butter',
      '1/2 lemon, cut into wedges',
      '1/4 tsp salt',
      'Black pepper, to taste'
    ],
    steps: [
      'Heat the oven to 200°C. Put the salmon on a lined tray, season with salt and pepper, and bake for 12 to 15 minutes.',
      'Meanwhile, boil the green beans for 3 minutes and drain.',
      'Warm the oil and butter in a pan, add the garlic and cook until just golden. Toss in the beans for 2 minutes.',
      'Serve the salmon on the beans with lemon wedges.'
    ],
    notes: ''
  },
  {
    id: 'sample-peanut-noodles',
    title: 'Peanut Noodles with Crunchy Veg',
    servings: 4,
    prepMin: 15,
    cookMin: 10,
    tags: ['dinner', 'lunch', 'vegan'],
    ingredients: [
      '250 g noodles',
      '# Sauce',
      '1/3 cup peanut butter',
      '3 tbsp soy sauce',
      '1 tbsp rice vinegar',
      '1 tbsp maple syrup',
      '1 tsp sesame oil',
      '1 clove garlic, grated',
      '1 tsp fresh ginger, grated',
      '1/4 cup warm water',
      '# Vegetables',
      '1 red bell pepper, thinly sliced',
      '1 carrot, cut into matchsticks',
      '2 cups shredded red cabbage',
      '3 green onions, sliced',
      '2 tbsp roasted peanuts, chopped'
    ],
    steps: [
      '# Sauce',
      'Whisk the peanut butter, soy sauce, vinegar, maple syrup, sesame oil, garlic, ginger and water until smooth.',
      '# Noodles',
      'Cook the noodles as the packet says, rinse under cold water and drain well.',
      'Toss the noodles with the sauce, pepper, carrot and cabbage.',
      'Top with green onions and peanuts. Serve cold or at room temperature.'
    ],
    notes: 'Use tamari and rice noodles to make it gluten-free.'
  },
  {
    id: 'sample-banana-oat-muffins',
    title: 'Banana Oat Muffins',
    servings: 12,
    prepMin: 15,
    cookMin: 22,
    tags: ['snack', 'breakfast', 'baking', 'vegetarian'],
    ingredients: [
      '3 ripe bananas, mashed',
      '2 eggs',
      '1/3 cup vegetable oil',
      '1/2 cup brown sugar',
      '1 tsp vanilla extract',
      '1 1/2 cups all-purpose flour',
      '1 cup rolled oats',
      '1 tsp baking soda',
      '1 tsp ground cinnamon',
      '1/4 tsp salt',
      '1/2 cup chopped walnuts (optional)'
    ],
    steps: [
      'Heat the oven to 350°F and line a 12-cup muffin tin.',
      'Whisk the bananas, eggs, oil, sugar and vanilla in a large bowl.',
      'Stir in the flour, oats, baking soda, cinnamon and salt until just combined. Fold in the walnuts.',
      'Divide between the cups and bake for 20 to 22 minutes, until a skewer comes out clean.',
      'Cool for 10 minutes in the tin, then on a rack.'
    ],
    notes: 'Freeze cooled muffins in a bag; 30 seconds in the microwave brings them back.'
  }
];

export const SAMPLE_IDS = RAW.map((r) => r.id);

/** Fresh copies of the sample recipes. */
export function sampleRecipes(now = new Date().toISOString()) {
  return RAW.map((r) => sanitizeRecipe({ ...r, sample: true, createdAt: now, updatedAt: now }));
}

/** A sample week: a few dinners, lunches (with leftovers) and breakfasts. */
export function samplePlan(plan, weekStart) {
  const d = (i) => addDays(weekStart, i);
  const e = (recipeId, servings, leftovers = false) => makeEntry({ recipeId, servings, leftovers });
  let p = plan;
  p = addEntry(p, d(0), 'dinner', e('sample-black-bean-chili', 6));
  p = addEntry(p, d(1), 'lunch', e('sample-black-bean-chili', 2, true));
  p = addEntry(p, d(1), 'dinner', e('sample-salmon-green-beans', 2));
  p = addEntry(p, d(2), 'breakfast', e('sample-overnight-oats', 2));
  p = addEntry(p, d(2), 'dinner', e('sample-veggie-fried-rice', 4));
  p = addEntry(p, d(3), 'lunch', e('sample-tomato-lentil-soup', 4));
  p = addEntry(p, d(3), 'dinner', e('sample-sheet-pan-chicken', 4));
  p = addEntry(p, d(4), 'lunch', e('sample-chickpea-salad-wraps', 2));
  p = addEntry(p, d(4), 'dinner', e('sample-peanut-noodles', 4));
  p = addEntry(p, d(5), 'breakfast', e('sample-spinach-feta-omelette', 2));
  p = addEntry(p, d(5), 'snacks', e('sample-banana-oat-muffins', 12));
  return p;
}
