// Settings and your data: units, week start, export/import (JSON), sample recipes and "Reset all data".
import { useRef, useState } from 'react';
import { buildBackup, parseBackup, mergeRecipes, downloadFile, blobToDataUrl, dataUrlToBlob } from '../lib/backup.js';
import { allPhotoIds, getPhoto, putPhoto, clearAll } from '../lib/db.js';
import { defaultState, addMissingSamples } from '../lib/state.js';

export default function DataPage({ app }) {
  const { state, update, notify, today } = app;
  const [withPhotos, setWithPhotos] = useState(true);
  const [pending, setPending] = useState(null); // parsed backup awaiting a choice
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);
  const setSetting = (k, v) => update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));

  async function exportData() {
    const photos = {};
    if (withPhotos) {
      const used = new Set(state.recipes.map((r) => r.photoId).filter(Boolean));
      for (const id of await allPhotoIds()) {
        if (!used.has(id)) continue;
        const blob = await getPhoto(id);
        if (blob) photos[id] = await blobToDataUrl(blob);
      }
    }
    downloadFile(`simmer-backup-${today}.json`, buildBackup(state, photos), 'application/json');
    notify('Backup downloaded.');
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    setError('');
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setError('That file is too large to be a Simmer backup.');
      return;
    }
    try {
      setPending(parseBackup(await file.text()));
    } catch (err) {
      setError(err.message || "Couldn't read that file.");
    }
  }

  async function restorePhotos(photos) {
    for (const [id, url] of Object.entries(photos)) {
      try {
        await putPhoto(id, dataUrlToBlob(url));
      } catch {
        /* skip a bad photo */
      }
    }
  }

  async function applyImport(mode) {
    const { state: incoming, photos } = pending;
    await restorePhotos(photos);
    if (mode === 'replace') {
      update(incoming);
      notify(`Imported ${incoming.recipes.length} recipes and your plan, list and settings.`);
    } else {
      const res = mergeRecipes(state, incoming);
      update((s) => ({ ...s, recipes: res.state.recipes }));
      notify(res.added ? `Added ${res.added} recipes.` : 'No new recipes in that backup.');
    }
    setPending(null);
  }

  async function reset() {
    await clearAll();
    update(defaultState());
    setConfirmReset(false);
    notify('All data deleted. Simmer is back to its first-run state.');
  }

  return (
    <div className="stack narrow">
      <h1>Settings & data</h1>

      <section className="card stack">
        <h2 className="h3">Settings</h2>
        <fieldset className="field">
          <legend>Grocery list units</legend>
          <label className="check"><input type="radio" name="system" checked={state.settings.system === 'us'} onChange={() => setSetting('system', 'us')} /> US (cups, oz, lb)</label>
          <label className="check"><input type="radio" name="system" checked={state.settings.system === 'metric'} onChange={() => setSetting('system', 'metric')} /> Metric (ml, l, g, kg)</label>
          <span className="small muted">Used when amounts in different units are added together. Recipes can switch units on their own page.</span>
        </fieldset>
        <label className="field">
          <span>Week starts on</span>
          <select value={state.settings.weekStart} onChange={(e) => setSetting('weekStart', Number(e.target.value))}>
            <option value={1}>Monday</option>
            <option value={0}>Sunday</option>
            <option value={6}>Saturday</option>
          </select>
        </label>
        <label className="field">
          <span>Default servings for new meals</span>
          <input type="number" min="1" max="50" value={state.settings.defaultServings} onChange={(e) => setSetting('defaultServings', Math.max(1, Math.min(50, Math.round(Number(e.target.value) || 1))))} />
        </label>
      </section>

      <section className="card stack">
        <h2 className="h3">Back up and move your data</h2>
        <p>Everything lives in this browser only. Export a JSON file to keep a backup or move to another device.</p>
        <label className="check"><input type="checkbox" checked={withPhotos} onChange={(e) => setWithPhotos(e.target.checked)} /> Include recipe photos</label>
        <div className="actions">
          <button type="button" className="btn primary" onClick={exportData}>Export JSON</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Import JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="visually-hidden" onChange={onFile} tabIndex={-1} aria-hidden="true" />
        </div>
        {error && <p className="banner warn" role="alert">{error}</p>}
        {pending && (
          <div className="banner info stack-tight" role="alert">
            <p>
              This backup has {pending.state.recipes.length} recipes, {Object.keys(pending.state.plan).length} planned days and {pending.state.pantry.length} pantry items.
            </p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={() => applyImport('merge')}>Add its recipes to mine</button>
              <button type="button" className="btn danger" onClick={() => applyImport('replace')}>Replace everything</button>
              <button type="button" className="btn ghost" onClick={() => setPending(null)}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <section className="card stack">
        <h2 className="h3">Sample recipes</h2>
        <p>Simmer comes with 10 original sample recipes. Deleted some? Add back any that are missing.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => { const r = addMissingSamples(state); update((s) => ({ ...s, recipes: r.state.recipes })); notify(r.added ? `Added ${r.added} sample recipes.` : 'All sample recipes are already here.'); }}>
            Add missing samples
          </button>
          <button type="button" className="btn ghost" onClick={() => { if (window.confirm('Remove all unedited sample recipes?')) update((s) => ({ ...s, recipes: s.recipes.filter((r) => !r.sample) })); }}>
            Remove samples
          </button>
        </div>
      </section>

      <section className="card stack danger-zone">
        <h2 className="h3">Reset all data</h2>
        <p>Deletes every recipe, photo, meal plan, list, pantry item and setting stored by Simmer in this browser. This can't be undone, so export a backup first.</p>
        {confirmReset ? (
          <div className="actions" role="alert">
            <strong>Delete everything?</strong>
            <button type="button" className="btn danger" onClick={reset}>Yes, delete all my data</button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="btn danger" onClick={() => setConfirmReset(true)}>Reset all data…</button>
        )}
      </section>

      <section className="card stack">
        <h2 className="h3">Privacy</h2>
        <p className="small">
          Simmer has no account and no server. Your recipes, photos, plans and lists never leave this device unless you
          export or share them yourself; a shared list link carries the list inside the link. The only outside request
          is an anonymous visit count (skipped with Do Not Track or Global Privacy Control).
        </p>
      </section>
    </div>
  );
}
