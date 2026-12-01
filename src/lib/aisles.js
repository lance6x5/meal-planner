// Store aisles: the default aisle list and keyword rules that sort grocery items. Users can reorder aisles to
// match their store and move any item to another aisle (saved as an override for that item).

export const DEFAULT_AISLES = [
  'Produce',
  'Bakery',
  'Meat & seafood',
  'Dairy & eggs',
  'Pantry',
  'Canned & jarred',
  'Spices & baking',
  'Frozen',
  'Drinks',
  'Household',
  'Other'
];

export const OTHER = 'Other';

// [keyword, aisle]. Multi-word keywords win over single words ("black pepper" before "pepper").
const RULES = [
  // Spices & baking (checked first via length ordering for multi-word keys)
  ['black pepper', 'Spices & baking'], ['salt', 'Spices & baking'], ['peppercorn', 'Spices & baking'], ['cumin', 'Spices & baking'],
  ['paprika', 'Spices & baking'], ['chili powder', 'Spices & baking'], ['chilli powder', 'Spices & baking'], ['chili flake', 'Spices & baking'],
  ['red pepper flake', 'Spices & baking'], ['cinnamon', 'Spices & baking'], ['nutmeg', 'Spices & baking'], ['turmeric', 'Spices & baking'],
  ['curry powder', 'Spices & baking'], ['garam masala', 'Spices & baking'], ['dried oregano', 'Spices & baking'], ['oregano', 'Spices & baking'],
  ['dried thyme', 'Spices & baking'], ['dried basil', 'Spices & baking'], ['bay leaf', 'Spices & baking'], ['coriander seed', 'Spices & baking'],
  ['ground coriander', 'Spices & baking'], ['garlic powder', 'Spices & baking'], ['onion powder', 'Spices & baking'],
  ['flour', 'Spices & baking'], ['sugar', 'Spices & baking'], ['baking powder', 'Spices & baking'], ['baking soda', 'Spices & baking'],
  ['bicarbonate', 'Spices & baking'], ['yeast', 'Spices & baking'], ['vanilla', 'Spices & baking'], ['cocoa', 'Spices & baking'],
  ['chocolate chip', 'Spices & baking'], ['cornstarch', 'Spices & baking'], ['cornflour', 'Spices & baking'], ['sesame seed', 'Spices & baking'],
  ['chia seed', 'Spices & baking'],
  // Produce
  ['onion', 'Produce'], ['green onion', 'Produce'], ['shallot', 'Produce'], ['garlic', 'Produce'], ['ginger', 'Produce'],
  ['tomato', 'Produce'], ['cherry tomato', 'Produce'], ['potato', 'Produce'], ['sweet potato', 'Produce'], ['carrot', 'Produce'],
  ['celery', 'Produce'], ['lettuce', 'Produce'], ['spinach', 'Produce'], ['kale', 'Produce'], ['arugula', 'Produce'], ['rocket', 'Produce'],
  ['cabbage', 'Produce'], ['broccoli', 'Produce'], ['cauliflower', 'Produce'], ['zucchini', 'Produce'], ['cucumber', 'Produce'],
  ['bell pepper', 'Produce'], ['red pepper', 'Produce'], ['green pepper', 'Produce'], ['jalapeno', 'Produce'], ['chili', 'Produce'],
  ['mushroom', 'Produce'], ['avocado', 'Produce'], ['lemon', 'Produce'], ['lime', 'Produce'], ['orange', 'Produce'], ['apple', 'Produce'],
  ['banana', 'Produce'], ['berry', 'Produce'], ['blueberry', 'Produce'], ['strawberry', 'Produce'], ['raspberry', 'Produce'], ['grape', 'Produce'],
  ['pear', 'Produce'], ['mango', 'Produce'], ['pineapple', 'Produce'], ['green bean', 'Produce'], ['snap pea', 'Produce'], ['corn', 'Produce'],
  ['eggplant', 'Produce'], ['squash', 'Produce'], ['pumpkin', 'Produce'], ['leek', 'Produce'], ['radish', 'Produce'], ['beet', 'Produce'],
  ['parsley', 'Produce'], ['cilantro', 'Produce'], ['basil', 'Produce'], ['mint', 'Produce'], ['dill', 'Produce'], ['chive', 'Produce'],
  ['thyme', 'Produce'], ['rosemary', 'Produce'], ['sage', 'Produce'], ['bean sprout', 'Produce'], ['tofu', 'Produce'], ['salad', 'Produce'],
  // Bakery
  ['bread', 'Bakery'], ['tortilla', 'Bakery'], ['wrap', 'Bakery'], ['pita', 'Bakery'], ['bun', 'Bakery'], ['roll', 'Bakery'],
  ['baguette', 'Bakery'], ['bagel', 'Bakery'], ['naan', 'Bakery'], ['flatbread', 'Bakery'],
  // Meat & seafood
  ['chicken', 'Meat & seafood'], ['beef', 'Meat & seafood'], ['pork', 'Meat & seafood'], ['lamb', 'Meat & seafood'], ['turkey', 'Meat & seafood'],
  ['bacon', 'Meat & seafood'], ['sausage', 'Meat & seafood'], ['ham', 'Meat & seafood'], ['mince', 'Meat & seafood'], ['salmon', 'Meat & seafood'],
  ['cod', 'Meat & seafood'], ['fish', 'Meat & seafood'], ['shrimp', 'Meat & seafood'], ['prawn', 'Meat & seafood'], ['tuna steak', 'Meat & seafood'],
  // Dairy & eggs
  ['milk', 'Dairy & eggs'], ['butter', 'Dairy & eggs'], ['cheese', 'Dairy & eggs'], ['cheddar', 'Dairy & eggs'], ['feta', 'Dairy & eggs'],
  ['parmesan', 'Dairy & eggs'], ['mozzarella', 'Dairy & eggs'], ['yogurt', 'Dairy & eggs'], ['yoghurt', 'Dairy & eggs'], ['cream', 'Dairy & eggs'],
  ['sour cream', 'Dairy & eggs'], ['egg', 'Dairy & eggs'], ['creme fraiche', 'Dairy & eggs'],
  // Pantry
  ['rice', 'Pantry'], ['pasta', 'Pantry'], ['spaghetti', 'Pantry'], ['noodle', 'Pantry'], ['oat', 'Pantry'], ['rolled oat', 'Pantry'],
  ['quinoa', 'Pantry'], ['couscous', 'Pantry'], ['lentil', 'Pantry'], ['oil', 'Pantry'], ['olive oil', 'Pantry'], ['vinegar', 'Pantry'],
  ['soy sauce', 'Pantry'], ['fish sauce', 'Pantry'], ['hot sauce', 'Pantry'], ['sriracha', 'Pantry'], ['honey', 'Pantry'], ['maple syrup', 'Pantry'],
  ['peanut butter', 'Pantry'], ['tahini', 'Pantry'], ['chicken broth', 'Pantry'], ['beef broth', 'Pantry'], ['vegetable broth', 'Pantry'], ['chicken stock', 'Pantry'], ['broth', 'Pantry'], ['stock', 'Pantry'], ['bouillon', 'Pantry'], ['mustard', 'Pantry'],
  ['mayonnaise', 'Pantry'], ['ketchup', 'Pantry'], ['nut', 'Pantry'], ['almond', 'Pantry'], ['walnut', 'Pantry'], ['peanut', 'Pantry'],
  ['raisin', 'Pantry'], ['cereal', 'Pantry'], ['cracker', 'Pantry'], ['breadcrumb', 'Pantry'], ['panko', 'Pantry'],
  // Canned & jarred
  ['tomato paste', 'Canned & jarred'], ['canned tomato', 'Canned & jarred'], ['crushed tomato', 'Canned & jarred'], ['diced tomato', 'Canned & jarred'],
  ['tomato sauce', 'Canned & jarred'], ['passata', 'Canned & jarred'], ['coconut milk', 'Canned & jarred'], ['chickpea', 'Canned & jarred'],
  ['black bean', 'Canned & jarred'], ['kidney bean', 'Canned & jarred'], ['cannellini', 'Canned & jarred'], ['bean', 'Canned & jarred'],
  ['tuna', 'Canned & jarred'], ['olive', 'Canned & jarred'], ['salsa', 'Canned & jarred'], ['pesto', 'Canned & jarred'], ['jam', 'Canned & jarred'],
  // Frozen
  ['frozen', 'Frozen'], ['ice cream', 'Frozen'], ['pea', 'Frozen'], ['edamame', 'Frozen'],
  // Drinks
  ['juice', 'Drinks'], ['coffee', 'Drinks'], ['tea', 'Drinks'], ['wine', 'Drinks'], ['beer', 'Drinks'], ['sparkling water', 'Drinks'],
  // Household
  ['paper towel', 'Household'], ['foil', 'Household'], ['baking paper', 'Household'], ['parchment', 'Household'], ['dish soap', 'Household'],
  ['detergent', 'Household'], ['toilet paper', 'Household'], ['trash bag', 'Household'], ['bin bag', 'Household'], ['sponge', 'Household']
].sort((a, b) => b[0].length - a[0].length);

/**
 * Pick an aisle for an item key (and optionally the raw ingredient text, so "frozen peas" lands in Frozen).
 * @param {string} key normalised item key (see itemKey)
 * @param {{ overrides?: Record<string,string>, aisles?: string[], raw?: string }} [opts]
 */
export function aisleFor(key, { overrides = {}, aisles = DEFAULT_AISLES, raw = '' } = {}) {
  const o = overrides[key];
  if (o && aisles.includes(o)) return o;
  const hay = ` ${String(key || '').toLowerCase()} `;
  const rawHay = ` ${String(raw || '').toLowerCase()} `;
  if (/\bfrozen\b/.test(rawHay) && aisles.includes('Frozen')) return 'Frozen';
  if (/\b(?:canned|tinned|can|cans|tin|tins|jar)\b/.test(rawHay) && aisles.includes('Canned & jarred') && !/\bcandle/.test(rawHay)) {
    // "1 can coconut milk", "a tin of tomatoes"
    return 'Canned & jarred';
  }
  for (const [kw, aisle] of RULES) {
    const re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`);
    if (re.test(hay)) return aisles.includes(aisle) ? aisle : aisles.includes(OTHER) ? OTHER : aisles[aisles.length - 1];
  }
  return aisles.includes(OTHER) ? OTHER : aisles[aisles.length - 1] || OTHER;
}

/** Clean an aisle list: trimmed, unique, non-empty, max 30; always keeps an "Other" fallback. */
export function sanitizeAisles(list) {
  const out = [];
  for (const a of Array.isArray(list) ? list : []) {
    const s = String(a ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
    if (out.length >= 30) break;
  }
  if (!out.length) return [...DEFAULT_AISLES];
  if (!out.includes(OTHER)) out.push(OTHER);
  return out;
}

/** Move an aisle up (-1) or down (+1) in the store order. */
export function moveAisle(aisles, name, dir) {
  const i = aisles.indexOf(name);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= aisles.length) return aisles;
  const next = [...aisles];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
