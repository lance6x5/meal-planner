// Heuristic parser for recipe text pasted from anywhere (a message, a document, a web page's visible text).
// Finds the title, servings, times, ingredient lines and steps. Always returns a draft the user can fix up.
import { parseQuantity, normalizeLine, isHeaderLine } from './ingredients.js';
import { matchUnit } from './units.js';
import { parseTextDuration } from './duration.js';
import { htmlToText, looksLikeHtml } from './html.js';
import { parseRecipeSource } from './jsonld.js';

const ING_HEAD = /^(?:ingredients?|you(?:'ll)? need|what you need|shopping list)\b[\s:]*$/i;
const STEP_HEAD = /^(?:directions?|instructions?|method|steps?|preparation|how to make(?: it)?|to make)\b[\s:]*$/i;
const NOTE_HEAD = /^(?:notes?|tips?|cook'?s notes?|variations?|storage|to serve|serving suggestions?)\b[\s:]*$/i;
const NUTRITION_HEAD = /^(?:nutrition(?: facts| information)?|per serving)\b/i;

const SERVES_RE = /\b(?:serves|servings?|yield(?:s)?|makes|portions?)\b\s*:?\s*(?:about\s*)?(\d+)/i;
const SERVES_RE2 = /(\d+)\s*(?:servings|portions|people)\b/i;
const PREP_RE = /\bprep(?:aration)?(?:\s*time)?\s*:?\s*(.+)$/i;
const COOK_RE = /\b(?:cook(?:ing)?|bake|baking)(?:\s*time)?\s*:?\s*(.+)$/i;
const TOTAL_RE = /\btotal(?:\s*time)?\s*:?\s*(.+)$/i;

const STEP_NUM_RE = /^(?:step\s*)?(\d{1,2})\s*[.):-]\s+|^step\s*\d{1,2}\s*:?\s*/i;
const BULLET_RE = /^[-*•·▢□☐◦‣⁃●○✓✔]\s*/;

/** Does this line look like an ingredient ("2 cups flour", "Salt to taste", "- 1 onion")? */
export function looksLikeIngredient(line) {
  const s = normalizeLine(line.replace(BULLET_RE, ''));
  if (!s || s.length > 140) return false;
  const q = parseQuantity(s);
  if (q && !q.word) {
    const rest = s.slice(q.length).trim();
    if (!rest || /^[.):]/.test(rest)) return false; // "1. Preheat the oven" is a numbered step
    if (/^(?:minutes?|mins?|hours?|hrs?|seconds?|degrees|°)/i.test(rest)) return false;
    // A full sentence ending in a full stop is a step unless it's short.
    return !/[.!?]$/.test(rest) || rest.split(' ').length <= 8;
  }
  if (q?.word && matchUnit(s.slice(q.length).trim())) return true;
  return /\b(?:to taste|as needed|for serving|for garnish|optional)\b/i.test(s) && s.split(' ').length <= 8;
}

/** Does this line look like a cooking step (a sentence with a verb, or numbered)? */
export function looksLikeStep(line) {
  const s = line.trim();
  if (STEP_NUM_RE.test(s)) return true;
  return s.split(' ').length >= 7 && /[.!]$/.test(s);
}

function cleanStep(line) {
  return line.replace(STEP_NUM_RE, '').replace(BULLET_RE, '').trim();
}

function meta(line, draft) {
  const s = line.trim();
  let used = false;
  const sv = SERVES_RE.exec(s) || SERVES_RE2.exec(s);
  if (sv && s.length < 80) {
    draft.servings = Number(sv[1]);
    used = true;
  }
  // Lines like "Prep 10 min | Cook 25 min" hold several fields.
  for (const part of s.split(/\s*[|•·,;]\s*|\s{2,}/)) {
    let m;
    if ((m = PREP_RE.exec(part))) {
      const n = parseTextDuration(m[1]);
      if (n !== null) {
        draft.prepMin = n;
        used = true;
      }
    } else if ((m = TOTAL_RE.exec(part))) {
      const n = parseTextDuration(m[1]);
      if (n !== null) {
        draft.totalMin = n;
        used = true;
      }
    } else if ((m = COOK_RE.exec(part))) {
      const n = parseTextDuration(m[1]);
      if (n !== null && part.length < 60) {
        draft.cookMin = n;
        used = true;
      }
    }
  }
  return used && s.length < 120;
}

/**
 * Parse plain recipe text.
 * @returns {{ title: string, servings: number|null, prepMin: number|null, cookMin: number|null, ingredients: string[], steps: string[], tags: string[], notes: string, source: string }}
 */
export function parseRecipeText(input) {
  const lines = String(input || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
  const draft = { title: '', servings: null, prepMin: null, cookMin: null, totalMin: null, ingredients: [], steps: [], tags: [], notes: '', source: '' };
  const notes = [];
  let section = null; // 'ing' | 'step' | 'note' | 'skip' | null
  let sawHeaders = false;
  const loose = [];

  for (const line of lines) {
    if (!line) continue;
    const bare = line.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
    if (ING_HEAD.test(bare)) { section = 'ing'; sawHeaders = true; continue; }
    if (STEP_HEAD.test(bare)) { section = 'step'; sawHeaders = true; continue; }
    if (NOTE_HEAD.test(bare)) { section = 'note'; continue; }
    if (NUTRITION_HEAD.test(bare)) { section = 'skip'; continue; }
    if (!draft.title && !section && !looksLikeIngredient(bare) && bare.length <= 120 && !SERVES_RE.test(bare) && !PREP_RE.test(bare)) {
      draft.title = bare.replace(/[:.]$/, '');
      continue;
    }
    if (section !== 'step' && section !== 'note' && meta(bare, draft)) continue;
    if (/^https?:\/\/\S+$/i.test(bare)) {
      draft.source = draft.source || bare;
      continue;
    }
    if (section === 'ing') {
      if (isHeaderLine(bare) && !looksLikeIngredient(bare)) draft.ingredients.push(`# ${bare.replace(/:$/, '')}`);
      else draft.ingredients.push(bare.replace(BULLET_RE, ''));
    } else if (section === 'step') {
      if (isHeaderLine(bare) && bare.split(' ').length <= 5) draft.steps.push(`# ${bare.replace(/:$/, '')}`);
      else draft.steps.push(cleanStep(bare));
    } else if (section === 'note') notes.push(bare);
    else if (section === 'skip') continue;
    else loose.push(bare);
  }

  // No headings: sort the loose lines into ingredients (before the first step) and steps.
  if (!sawHeaders || (!draft.ingredients.length && !draft.steps.length)) {
    let inSteps = false;
    for (const l of loose) {
      if (!inSteps && looksLikeIngredient(l)) draft.ingredients.push(l.replace(BULLET_RE, ''));
      else if (looksLikeStep(l) || inSteps) {
        inSteps = true;
        draft.steps.push(cleanStep(l));
      } else notes.push(l);
    }
  } else if (loose.length) notes.unshift(...loose);

  if (draft.cookMin === null && draft.totalMin !== null) draft.cookMin = Math.max(0, draft.totalMin - (draft.prepMin || 0)) || null;
  delete draft.totalMin;
  draft.notes = notes.join('\n');
  if (!draft.title) draft.title = 'Pasted recipe';
  return draft;
}

/**
 * One entry point for the import screen: JSON-LD first (raw JSON or HTML with ld+json), then HTML-as-text,
 * then plain text.
 * @returns {{ draft: object, method: 'jsonld'|'html-text'|'text', note?: string }}
 */
export function importRecipe(input) {
  const text = String(input || '');
  const ld = parseRecipeSource(text);
  if (ld.draft) return { draft: ld.draft, method: 'jsonld', note: ld.found > 1 ? `Found ${ld.found} recipes; imported the most complete one.` : undefined };
  if (looksLikeHtml(text)) return { draft: parseRecipeText(htmlToText(text)), method: 'html-text', note: 'No recipe structured data found, so the page text was parsed. Please check the result.' };
  return { draft: parseRecipeText(text), method: 'text' };
}
