// One recipe: scale servings, switch units, tick off ingredients while cooking, add to the plan, print a card.
import { useState } from 'react';
import { scaleFactor, scaleIngredient, formatIngredient } from '../lib/ingredients.js';
import { convertTemperatures } from '../lib/units.js';
import { formatMinutes } from '../lib/duration.js';
import { isStepHeader, stepHeaderText, totalMinutes, newId } from '../lib/recipe.js';
import { SLOTS, SLOT_LABELS, addEntry, makeEntry, weekDates, dayLabel, removeRecipeFromPlan } from '../lib/plan.js';
import { deletePhoto } from '../lib/db.js';
import { RecipePhoto, Stepper, UnitToggle } from './common.jsx';

export default function RecipeView({ app, id }) {
  const { update, recipesById, go, notify, week, today } = app;
  const recipe = recipesById.get(id);
  const [servings, setServings] = useState(recipe?.servings || 4);
  const [mode, setMode] = useState('original');
  const [done, setDone] = useState(() => new Set());
  const [planDate, setPlanDate] = useState(() => (weekDates(week).includes(today) ? today : week));
  const [planSlot, setPlanSlot] = useState('dinner');

  if (!recipe) {
    return (
      <div className="card callout">
        <h1>Recipe not found</h1>
        <p>It may have been deleted. <a href="#/recipes">Back to your recipes</a>.</p>
      </div>
    );
  }

  const factor = scaleFactor(recipe.servings, servings);
  const toggle = (i) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  let stepNo = 0;

  function addToPlan() {
    update((s) => ({ ...s, plan: addEntry(s.plan, planDate, planSlot, makeEntry({ recipeId: recipe.id, servings })) }));
    notify(`Added to ${dayLabel(planDate)} ${SLOT_LABELS[planSlot].toLowerCase()}.`);
  }

  function remove() {
    if (!window.confirm(`Delete “${recipe.title}”? It will also be removed from your meal plan.`)) return;
    if (recipe.photoId) deletePhoto(recipe.photoId);
    update((s) => ({ ...s, recipes: s.recipes.filter((r) => r.id !== recipe.id), plan: removeRecipeFromPlan(s.plan, recipe.id) }));
    notify('Recipe deleted.');
    go('recipes');
  }

  function duplicate() {
    const now = new Date().toISOString();
    const copy = { ...recipe, id: newId('r'), title: `${recipe.title} (copy)`.slice(0, 120), photoId: null, sample: false, createdAt: now, updatedAt: now };
    update((s) => ({ ...s, recipes: [...s.recipes, copy] }));
    go(`edit/${copy.id}`);
  }

  return (
    <article className="recipe-view">
      <div className="no-print back-row">
        <a href="#/recipes">‹ All recipes</a>
      </div>
      <header className="recipe-head">
        <RecipePhoto recipe={recipe} size="hero" />
        <div className="recipe-head-text">
          <h1>{recipe.title}</h1>
          <p className="meta">
            {recipe.prepMin ? <span>Prep {formatMinutes(recipe.prepMin)}</span> : null}
            {recipe.cookMin ? <span>Cook {formatMinutes(recipe.cookMin)}</span> : null}
            {totalMinutes(recipe) ? <span>Total {formatMinutes(totalMinutes(recipe))}</span> : null}
            <span>Makes {recipe.servings} servings</span>
          </p>
          {recipe.tags.length > 0 && <p className="tag-line">{recipe.tags.join(' · ')}</p>}
          <div className="actions no-print">
            <a className="btn" href={`#/edit/${recipe.id}`}>Edit</a>
            <button type="button" className="btn" onClick={() => window.print()}>Print card</button>
            <button type="button" className="btn" aria-pressed={recipe.favorite} onClick={() => update((s) => ({ ...s, recipes: s.recipes.map((r) => (r.id === recipe.id ? { ...r, favorite: !r.favorite } : r)) }))}>
              {recipe.favorite ? '★ Favourite' : '☆ Favourite'}
            </button>
            <button type="button" className="btn" onClick={duplicate}>Duplicate</button>
            <button type="button" className="btn danger" onClick={remove}>Delete</button>
          </div>
        </div>
      </header>

      <div className="recipe-controls card no-print">
        <Stepper label="Servings" value={servings} onChange={setServings} />
        <UnitToggle value={mode} onChange={setMode} />
        {factor !== 1 && <button type="button" className="btn small ghost" onClick={() => setServings(recipe.servings)}>Reset</button>}
      </div>
      {factor !== 1 && <p className="print-only">Scaled to {servings} servings.</p>}

      <div className="recipe-body">
        <section className="ingredients">
          <h2>Ingredients <span className="small muted">for {servings}</span></h2>
          <ul className="ing-list">
            {recipe.ingredients.map((ing, i) =>
              ing.header ? (
                <li key={i} className="ing-header">{ing.header}</li>
              ) : (
                <li key={i}>
                  <label className={`ing-check${done.has(i) ? ' done' : ''}`}>
                    <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
                    <span>{formatIngredient(scaleIngredient(ing, factor), mode)}</span>
                  </label>
                </li>
              )
            )}
          </ul>
        </section>

        <section className="steps">
          <h2>Method</h2>
          {recipe.steps.length ? (
            <ol className="step-list">
              {recipe.steps.map((s, i) =>
                isStepHeader(s) ? (
                  <li key={i} className="step-header">{stepHeaderText(s)}</li>
                ) : (
                  <li key={i} data-n={++stepNo}>{convertTemperatures(s, mode)}</li>
                )
              )}
            </ol>
          ) : (
            <p className="muted">No steps yet. <a href={`#/edit/${recipe.id}`}>Add some</a>.</p>
          )}
          {recipe.notes && (
            <>
              <h2>Notes</h2>
              <p className="notes">{recipe.notes}</p>
            </>
          )}
          {recipe.source && <p className="small muted">Source: {recipe.source}</p>}
        </section>
      </div>

      <section className="card plan-add no-print" aria-label="Add to meal plan">
        <h2 className="h3">Add to the meal plan</h2>
        <div className="dialog-row">
          <label className="field">
            <span>Day</span>
            <select value={planDate} onChange={(e) => setPlanDate(e.target.value)}>
              {[...weekDates(week), ...weekDates(weekDates(week)[6]).slice(1)].map((d) => (
                <option key={d} value={d}>{dayLabel(d)}{d === today ? ' (today)' : ''}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Meal</span>
            <select value={planSlot} onChange={(e) => setPlanSlot(e.target.value)}>
              {SLOTS.map((s) => <option key={s} value={s}>{SLOT_LABELS[s]}</option>)}
            </select>
          </label>
          <button type="button" className="btn primary" onClick={addToPlan}>Add for {servings}</button>
        </div>
      </section>
      <p className="print-only small">Printed from Simmer · lance6x5.github.io/meal-planner</p>
    </article>
  );
}
