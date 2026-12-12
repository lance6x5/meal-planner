// Paste a recipe: plain text, a page's HTML source, or its schema.org JSON-LD. Nothing is fetched or uploaded.
import { useState } from 'react';
import { importRecipe } from '../lib/recipeText.js';
import { Icon } from './icons.jsx';

const MAX_PASTE = 3_000_000; // ~3 MB of page source is plenty

export default function ImportPage({ app }) {
  const { setDraft, go } = app;
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  function read(input) {
    setError('');
    const src = String(input || '').slice(0, MAX_PASTE);
    if (!src.trim()) {
      setError('Paste a recipe first.');
      return;
    }
    const { draft, note } = importRecipe(src);
    if (!draft.ingredients.length && !draft.steps.length) {
      setError("Couldn't find ingredients or steps in that. Try pasting just the recipe text, or the page source (see below).");
      return;
    }
    setDraft({ ...draft, importNote: note || '' });
    go('new');
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_PASTE) {
      setError('That file is too large.');
      return;
    }
    try {
      const t = await file.text();
      setText(t.slice(0, 20000));
      read(t);
    } catch {
      setError("Couldn't read that file.");
    }
  }

  return (
    <div className="stack narrow">
      <div className="back-row"><a href="#/recipes"><Icon name="back" size={18} /> All recipes</a></div>
      <h1>Paste a recipe</h1>
      <div className="card stack">
        <label className="field">
          <span>Recipe text, page source or JSON-LD</span>
          <textarea
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Banana Bread\nServes 8\n\nIngredients\n3 ripe bananas\n2 cups flour\n...\n\nMethod\n1. Heat the oven to 350°F.\n..."}
          />
        </label>
        {error && <p className="banner warn" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => read(text)}>Read recipe</button>
          <label className="btn file-btn">
            Open a saved page or .json file
            <input type="file" accept=".html,.htm,.json,.txt,text/html,application/json,application/ld+json,text/plain" onChange={onFile} className="visually-hidden" />
          </label>
          {text && <button type="button" className="btn ghost" onClick={() => { setText(''); setError(''); }}>Clear</button>}
        </div>
        <p className="small muted">You'll see the result in the recipe editor before anything is saved.</p>
      </div>

      <section className="card stack">
        <h2 className="h3">Why can't I just paste a link?</h2>
        <p>
          Simmer has no server: it runs entirely in your browser, and browsers don't let one website read another
          website's pages. So instead of a link, paste the recipe itself. Either:
        </p>
        <ol>
          <li><strong>Copy the recipe text</strong> (title, ingredients and steps) from the page, a message or a document, and paste it above. Simmer looks for headings like “Ingredients” and “Method”, servings and times.</li>
          <li>
            <strong>Paste the page source</strong> for the best result. Most recipe sites include a hidden, structured copy of the
            recipe (schema.org JSON-LD) with exact ingredients, steps, servings and times.
            <ul>
              <li>On a computer: open the recipe, press <kbd>Ctrl</kbd>+<kbd>U</kbd> (<kbd>⌘</kbd>+<kbd>⌥</kbd>+<kbd>U</kbd> on a Mac), then select all and copy.</li>
              <li>Or save the page (<kbd>Ctrl</kbd>+<kbd>S</kbd>) and open the file with the button above.</li>
              <li>On a phone, copying the recipe text is usually easiest.</li>
            </ul>
          </li>
        </ol>
        <p className="small muted">What you paste is read on this device only and never sent anywhere. Please respect recipe authors: recipes you import are for your own use.</p>
      </section>
    </div>
  );
}
