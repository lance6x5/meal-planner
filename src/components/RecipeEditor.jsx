// Add / edit a recipe. Ingredients are typed one per line ("1 ½ cups flour, sifted"; "# For the sauce" starts a
// section) and parsed live so you can see how Simmer understood each line. Photos are resized on the device.
import { useMemo, useState } from 'react';
import { parseIngredients, formatIngredient } from '../lib/ingredients.js';
import { sanitizeRecipe, recipeToForm, newId } from '../lib/recipe.js';
import { unitLabel } from '../lib/units.js';
import { compressPhoto } from '../lib/photo.js';
import { putPhoto, deletePhoto } from '../lib/db.js';
import { RecipePhoto } from './common.jsx';

const EMPTY = { title: '', servings: 4, prepMin: '', cookMin: '', ingredients: '', steps: '', tags: '', notes: '', source: '' };

export default function RecipeEditor({ app, id }) {
  const { state, update, recipesById, go, notify, draft, setDraft } = app;
  const existing = id ? recipesById.get(id) : null;
  const [form, setForm] = useState(() => {
    if (existing) return recipeToForm(existing);
    if (draft) {
      return {
        ...EMPTY,
        ...draft,
        servings: draft.servings || state.settings.defaultServings,
        prepMin: draft.prepMin || '',
        cookMin: draft.cookMin || '',
        ingredients: (draft.ingredients || []).join('\n'),
        steps: (draft.steps || []).join('\n'),
        tags: (draft.tags || []).join(', ')
      };
    }
    return { ...EMPTY, servings: state.settings.defaultServings };
  });
  const [photoId, setPhotoId] = useState(existing?.photoId || null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');
  const fromImport = !existing && Boolean(draft);

  const parsed = useMemo(() => parseIngredients(form.ingredients), [form.ingredients]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (id && !existing) {
    return (
      <div className="card callout">
        <h1>Recipe not found</h1>
        <p><a href="#/recipes">Back to your recipes</a></p>
      </div>
    );
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setError('');
    try {
      const blob = await compressPhoto(file);
      const pid = newId('p');
      await putPhoto(pid, blob);
      setPhotoId(pid);
    } catch (err) {
      setError(err?.message || "Couldn't save that photo in this browser.");
    } finally {
      setPhotoBusy(false);
    }
  }

  function save(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please give the recipe a name.');
      document.getElementById('r-title')?.focus();
      return;
    }
    const now = new Date().toISOString();
    const recipe = sanitizeRecipe({
      ...(existing || {}),
      ...form,
      id: existing?.id,
      ingredients: form.ingredients.split('\n'),
      steps: form.steps.split('\n'),
      photoId,
      sample: false,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    });
    if (existing?.photoId && existing.photoId !== photoId) deletePhoto(existing.photoId);
    update((s) => ({
      ...s,
      recipes: existing ? s.recipes.map((r) => (r.id === existing.id ? recipe : r)) : [...s.recipes, recipe]
    }));
    setDraft(null);
    notify(existing ? 'Recipe saved.' : 'Recipe added.');
    go(`recipe/${recipe.id}`);
  }

  function cancel() {
    if (photoId && photoId !== existing?.photoId) deletePhoto(photoId);
    setDraft(null);
    go(existing ? `recipe/${existing.id}` : 'recipes');
  }

  return (
    <form className="stack editor" onSubmit={save} noValidate>
      <h1>{existing ? 'Edit recipe' : fromImport ? 'Check the imported recipe' : 'New recipe'}</h1>
      {fromImport && <p className="banner info">Simmer read this from what you pasted. Check the ingredients and steps, then save.{draft.importNote ? ` ${draft.importNote}` : ''}</p>}
      {error && <p className="banner warn" role="alert">{error}</p>}

      <div className="card stack">
        <label className="field">
          <span>Recipe name</span>
          <input id="r-title" required maxLength={120} value={form.title} onChange={set('title')} placeholder="e.g. Grandma's apple crisp" />
        </label>
        <div className="grid-3">
          <label className="field">
            <span>Servings</span>
            <input type="number" inputMode="numeric" min="1" max="100" value={form.servings} onChange={set('servings')} />
          </label>
          <label className="field">
            <span>Prep (minutes)</span>
            <input type="number" inputMode="numeric" min="0" max="10000" value={form.prepMin} onChange={set('prepMin')} />
          </label>
          <label className="field">
            <span>Cook (minutes)</span>
            <input type="number" inputMode="numeric" min="0" max="10000" value={form.cookMin} onChange={set('cookMin')} />
          </label>
        </div>
        <label className="field">
          <span>Tags <span className="small muted">(comma separated: dinner, vegan, quick)</span></span>
          <input value={form.tags} onChange={set('tags')} maxLength={400} />
        </label>
      </div>

      <div className="editor-two">
        <div className="card stack">
          <label className="field">
            <span>Ingredients <span className="small muted">— one per line; start a line with # for a section</span></span>
            <textarea rows={12} value={form.ingredients} onChange={set('ingredients')} placeholder={'2 cups all-purpose flour\n1 tsp salt\n3 eggs, beaten\n# For the glaze\n1/2 cup icing sugar'} spellCheck />
          </label>
          {parsed.length > 0 && (
            <details className="parsed">
              <summary>How Simmer reads these ({parsed.filter((p) => !p.header).length} ingredients)</summary>
              <table className="parsed-table">
                <thead><tr><th scope="col">Amount</th><th scope="col">Unit</th><th scope="col">Item</th><th scope="col">Note</th></tr></thead>
                <tbody>
                  {parsed.map((p, i) =>
                    p.header ? (
                      <tr key={i} className="parsed-header"><td colSpan={4}>{p.header}</td></tr>
                    ) : (
                      <tr key={i}>
                        <td>{p.qty === null ? '—' : formatIngredient({ ...p, item: '', note: '', unit: null })}</td>
                        <td>{p.unit ? unitLabel(p.unit, p.qty) : ''}</td>
                        <td>{p.item}</td>
                        <td className="muted">{p.note}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </details>
          )}
        </div>
        <div className="card stack">
          <label className="field">
            <span>Steps <span className="small muted">— one per line; # for a section</span></span>
            <textarea rows={12} value={form.steps} onChange={set('steps')} placeholder={'Heat the oven to 180°C.\nMix the dry ingredients.\n...'} spellCheck />
          </label>
        </div>
      </div>

      <div className="card stack">
        <label className="field">
          <span>Notes</span>
          <textarea rows={3} value={form.notes} onChange={set('notes')} maxLength={5000} />
        </label>
        <label className="field">
          <span>Source <span className="small muted">(where it came from: a person, book or web address; kept as text)</span></span>
          <input value={form.source} onChange={set('source')} maxLength={300} />
        </label>
        <div className="photo-field">
          <RecipePhoto recipe={{ title: form.title, photoId }} />
          <div className="stack-tight">
            <label className="btn file-btn">
              {photoBusy ? 'Saving photo…' : photoId ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/*" onChange={onPhoto} disabled={photoBusy} className="visually-hidden" />
            </label>
            {photoId && <button type="button" className="btn small ghost" onClick={() => { if (photoId !== existing?.photoId) deletePhoto(photoId); setPhotoId(null); }}>Remove photo</button>}
            <p className="small muted">Resized on this device and stored only in this browser.</p>
          </div>
        </div>
      </div>

      <div className="sticky-actions">
        <button type="button" className="btn" onClick={cancel}>Cancel</button>
        <button type="submit" className="btn primary">{existing ? 'Save changes' : 'Save recipe'}</button>
      </div>
    </form>
  );
}
