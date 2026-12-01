// schema.org Recipe import from pasted JSON-LD or a page's HTML source.
// Handles the shapes real sites publish: a bare object, a top-level array, an "@graph" array (Yoast/WordPress),
// "@type" as a string or array (with or without the schema.org prefix), nested mainEntity, recipeInstructions as
// a string, an array of strings, HowToStep, HowToSection (with itemListElement), ItemList and ListItem wrappers,
// recipeYield as number/string/array, and ISO 8601 durations.
// Nothing is fetched: the user pastes the source. The result is a plain "draft" for the recipe editor.
import { cleanText, decodeEntities, htmlToText, looksLikeHtml } from './html.js';
import { parseDuration } from './duration.js';

const MAX_DEPTH = 12;

/** Pull every <script type="application/ld+json"> block out of an HTML string. */
export function extractJsonLdBlocks(html) {
  const out = [];
  const re = /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi;
  let m;
  while ((m = re.exec(String(html || '')))) out.push(m[1]);
  return out;
}

/** JSON.parse that tolerates the usual copy/paste damage (CDATA, HTML comments, trailing commas, raw newlines). */
export function lenientJsonParse(text) {
  let s = String(text || '').trim();
  s = s
    .replace(/^\/\/\s*<!\[CDATA\[|\/\/\s*\]\]>$/g, '')
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/^<!--|-->$/g, '')
    .trim()
    .replace(/[,;]+$/, '')
    .trim();
  try {
    return JSON.parse(s);
  } catch {
    /* try harder below */
  }
  try {
    const fixed = s
      .replace(/,\s*([}\]])/g, '$1')
      // raw control characters inside strings
      .replace(/[\u0000-\u001f]+/g, ' ');
    return JSON.parse(fixed);
  } catch {
    return undefined;
  }
}

function typesOf(node) {
  const t = node?.['@type'];
  const arr = Array.isArray(t) ? t : t ? [t] : [];
  return arr.map((x) => String(x).replace(/^https?:\/\/schema\.org\//i, '').replace(/^schema:/i, ''));
}

export function isRecipeNode(node) {
  return Boolean(node && typeof node === 'object' && !Array.isArray(node) && typesOf(node).includes('Recipe'));
}

/** Walk any JSON value and collect every Recipe object (arrays, @graph, mainEntity, nested values). */
export function findRecipes(value, depth = 0, out = []) {
  if (!value || typeof value !== 'object' || depth > MAX_DEPTH) return out;
  if (Array.isArray(value)) {
    for (const v of value) findRecipes(v, depth + 1, out);
    return out;
  }
  if (isRecipeNode(value)) out.push(value);
  for (const [k, v] of Object.entries(value)) {
    if (k === '@context') continue;
    if (v && typeof v === 'object') findRecipes(v, depth + 1, out);
  }
  return out;
}

const asArray = (v) => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);

function textOf(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number') return cleanText(String(v));
  if (typeof v === 'object') return textOf(v.text ?? v.name ?? v['@value'] ?? v.description ?? '');
  return '';
}

/** Split an instructions string that may contain HTML lists/paragraphs or plain newlines into steps. */
function splitInstructionText(s) {
  const str = String(s || '');
  const text = looksLikeHtml(str) || /<br|<li|<p/i.test(str) ? htmlToText(str) : decodeEntities(str);
  let lines = text.split(/\r?\n+/).map((l) => l.trim()).filter(Boolean);
  // One long paragraph with numbered steps "1. Do this. 2. Do that."
  if (lines.length === 1 && /(?:^|\s)\d+[.)]\s+\S/.test(lines[0])) {
    const parts = lines[0].split(/\s+(?=\d+[.)]\s+)/);
    if (parts.length > 1) lines = parts;
  }
  return lines.map((l) => l.replace(/^(?:step\s*)?\d+[.):]\s*/i, '').trim()).filter(Boolean);
}

/**
 * Flatten recipeInstructions into step lines. HowToSection names become "# Section" heading lines.
 * @returns {string[]}
 */
export function flattenInstructions(value, depth = 0) {
  if (depth > MAX_DEPTH || value === null || value === undefined) return [];
  if (typeof value === 'string') return splitInstructionText(value);
  if (Array.isArray(value)) return value.flatMap((v) => flattenInstructions(v, depth + 1));
  if (typeof value !== 'object') return [];
  const types = typesOf(value);
  if (types.includes('HowToSection') || (value.itemListElement && !types.includes('HowToStep'))) {
    const name = textOf(value.name);
    const inner = flattenInstructions(value.itemListElement, depth + 1);
    return name && types.includes('HowToSection') ? [`# ${name}`, ...inner] : inner;
  }
  if (types.includes('ListItem') && value.item) return flattenInstructions(value.item, depth + 1);
  if (types.includes('HowToTip')) return [];
  // HowToStep / HowToDirection / untyped {text}: prefer text, then name, then description.
  const raw = value.text ?? value.description ?? value.name ?? '';
  if (Array.isArray(raw)) return flattenInstructions(raw, depth + 1);
  if (typeof raw === 'object' && raw) return flattenInstructions(raw, depth + 1);
  const lines = splitInstructionText(String(raw));
  if (value.itemListElement) lines.push(...flattenInstructions(value.itemListElement, depth + 1));
  return lines;
}

/** recipeYield -> { servings, yieldText }. Accepts 4, "4", "4 servings", "Serves 4-6", ["4", "4 servings"]. */
export function parseYield(value) {
  const items = asArray(value).map((v) => textOf(v)).filter(Boolean);
  let servings = null;
  for (const t of items) {
    const m = /(\d+(?:[.,]\d+)?)/.exec(t);
    if (m) {
      servings = Math.round(Number(m[1].replace(',', '.')));
      if (servings > 0) break;
    }
  }
  const yieldText = items.find((t) => /[a-z]/i.test(t)) || items[0] || '';
  return { servings: servings > 0 ? Math.min(servings, 100) : null, yieldText };
}

function tagsFrom(node) {
  const out = [];
  for (const key of ['recipeCategory', 'recipeCuisine', 'keywords']) {
    for (const v of asArray(node[key])) {
      for (const t of textOf(v).split(',')) {
        const s = t.trim().toLowerCase();
        if (s && s.length <= 30 && !out.includes(s)) out.push(s);
      }
    }
  }
  return out.slice(0, 8);
}

function sourceOf(node) {
  const url = textOf(node.url) || (typeof node['@id'] === 'string' && /^https?:/i.test(node['@id']) ? node['@id'].split('#')[0] : '');
  const author = asArray(node.author).map(textOf).filter(Boolean).join(', ');
  return [author, url].filter(Boolean).join(' · ');
}

/** Convert one schema.org Recipe node to an editor draft. */
export function recipeFromJsonLd(node) {
  const ingredients = asArray(node.recipeIngredient ?? node.ingredients)
    .flatMap((v) => (typeof v === 'string' && v.includes('\n') ? v.split('\n') : [v]))
    .map(textOf)
    .filter(Boolean);
  const steps = flattenInstructions(node.recipeInstructions);
  const { servings, yieldText } = parseYield(node.recipeYield ?? node.yield);
  const prep = parseDuration(textOf(node.prepTime));
  let cook = parseDuration(textOf(node.cookTime));
  const total = parseDuration(textOf(node.totalTime));
  if (cook === null && total !== null) cook = Math.max(0, total - (prep || 0)) || null;
  const description = textOf(node.description);
  const notes = [description, yieldText && !/^\d+$/.test(yieldText) ? `Yield: ${yieldText}` : ''].filter(Boolean).join('\n');
  return {
    title: textOf(node.name) || textOf(node.headline) || 'Imported recipe',
    servings,
    prepMin: prep || null,
    cookMin: cook || null,
    ingredients,
    steps,
    tags: tagsFrom(node),
    notes,
    source: sourceOf(node)
  };
}

/** Pick the most complete recipe when a page has several. */
function bestRecipe(list) {
  return list
    .map((n, i) => ({ n, i, score: asArray(n.recipeIngredient ?? n.ingredients).length * 2 + (n.recipeInstructions ? 5 : 0) + (n.name ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)[0]?.n;
}

/**
 * Parse pasted JSON-LD or HTML source.
 * @returns {{ draft: object|null, found: number, error?: string }}
 */
export function parseRecipeSource(input) {
  const text = String(input || '').trim();
  if (!text) return { draft: null, found: 0, error: 'Paste a recipe first.' };
  const values = [];
  if (/^[[{]/.test(text)) {
    const v = lenientJsonParse(text);
    if (v !== undefined) values.push(v);
  }
  if (!values.length) {
    for (const block of extractJsonLdBlocks(text)) {
      const v = lenientJsonParse(block);
      if (v !== undefined) values.push(v);
    }
  }
  const recipes = values.flatMap((v) => findRecipes(v));
  if (!recipes.length) return { draft: null, found: 0, error: values.length ? 'Found structured data, but no schema.org Recipe in it.' : 'No recipe JSON-LD found.' };
  return { draft: recipeFromJsonLd(bestRecipe(recipes)), found: recipes.length };
}
