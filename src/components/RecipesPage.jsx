// Recipe box: search, tag filter, sort, and entry points to add or import recipes.
import { useMemo, useState } from 'react';
import { matchesQuery, totalMinutes } from '../lib/recipe.js';
import { formatMinutes } from '../lib/duration.js';
import { RecipePhoto } from './common.jsx';
import { Icon, Spot } from './icons.jsx';

export default function RecipesPage({ app }) {
  const { state } = app;
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState('az');

  const tags = useMemo(() => {
    const counts = new Map();
    for (const r of state.recipes) for (const t of r.tags) counts.set(t, (counts.get(t) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 16).map(([t]) => t);
  }, [state.recipes]);

  const list = useMemo(() => {
    const out = state.recipes.filter((r) => matchesQuery(r, q) && (!tag || r.tags.includes(tag)));
    if (sort === 'az') out.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'new') out.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    else if (sort === 'quick') out.sort((a, b) => (totalMinutes(a) || 999) - (totalMinutes(b) || 999));
    else if (sort === 'fav') out.sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title));
    return out;
  }, [state.recipes, q, tag, sort]);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Recipe box</h1>
        <div className="actions">
          <a className="btn primary" href="#/new"><Icon name="plus" size={18} /> New recipe</a>
          <a className="btn" href="#/import">Paste or import</a>
        </div>
      </div>

      <div className="filters">
        <label className="field grow">
          <span className="visually-hidden">Search recipes</span>
          <input type="search" placeholder="Search by name, ingredient or tag" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="field">
          <span className="visually-hidden">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="az">A–Z</option>
            <option value="new">Recently edited</option>
            <option value="quick">Quickest first</option>
            <option value="fav">Favourites first</option>
          </select>
        </label>
      </div>
      {tags.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by tag">
          <button type="button" className={`chip${!tag ? ' on' : ''}`} aria-pressed={!tag} onClick={() => setTag('')}>All</button>
          {tags.map((t) => (
            <button key={t} type="button" className={`chip${tag === t ? ' on' : ''}`} aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>
              {t}
            </button>
          ))}
        </div>
      )}

      <p className="small muted" aria-live="polite">{list.length} of {state.recipes.length} recipes</p>
      {list.length ? (
        <ul className="recipe-grid">
          {list.map((r) => (
            <li key={r.id}>
              <a className="recipe-card" href={`#/recipe/${r.id}`}>
                <RecipePhoto recipe={r} />
                <span className="recipe-card-body">
                  <span className="recipe-card-title">{r.favorite && <span className="fav-star"><Icon name="star" size={16} label="Favourite" /></span>}{r.title}</span>
                  <span className="small muted">
                    Serves {r.servings}
                    {totalMinutes(r) ? ` · ${formatMinutes(totalMinutes(r))}` : ''}
                    {r.ingredients.length ? ` · ${r.ingredients.filter((i) => !i.header).length} ingredients` : ''}
                  </span>
                  {r.tags.length > 0 && <span className="tag-line small">{r.tags.slice(0, 4).join(' · ')}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="first-run">
          <span className="first-run-art" aria-hidden="true"><Spot name={state.recipes.length ? 'whisk' : 'pot'} size={56} /></span>
          <div className="first-run-text">
          <h2>{state.recipes.length ? 'No recipes match' : 'Your recipe box is empty'}</h2>
          <p>{state.recipes.length ? 'Try another word, or show every tag.' : 'Type a family recipe in, or paste one from anywhere and Simmer sorts out the ingredients and steps.'}</p>
          <div className="actions">
            <a className="btn primary" href="#/new">Add a recipe</a>
            <a className="btn" href="#/import">Paste a recipe</a>
            {state.recipes.length > 0 && (q || tag) && <button type="button" className="btn" onClick={() => { setQ(''); setTag(''); }}>Show all recipes</button>}
            {!state.recipes.length && <a className="btn" href="#/data">Add the sample recipes</a>}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
