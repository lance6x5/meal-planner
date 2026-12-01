// Weekly meal planner: 7 days x breakfast/lunch/dinner/snacks. Drag recipes from the tray (mouse), or tap a
// recipe and then a meal's "+" (touch and keyboard). Entries can be dragged between meals, resized (servings),
// marked as leftovers (not shopped for) and copied forward with "Repeat last week".
import { useMemo, useState } from 'react';
import {
  SLOTS, SLOT_LABELS, weekDates, dayOf, addEntry, removeEntry, updateEntry, moveEntry, addLeftovers, copyWeek,
  clearWeek, weekIsEmpty, makeEntry, addDays, dayLabel, weekEntries
} from '../lib/plan.js';
import { samplePlan } from '../lib/seed.js';
import { matchesQuery } from '../lib/recipe.js';
import { WeekSwitcher, Stepper } from './common.jsx';

const DND_RECIPE = 'application/x-simmer-recipe';
const DND_ENTRY = 'application/x-simmer-entry';

export default function PlanPage({ app }) {
  const { state, update, recipesById, week, setWeek, currentWeek, notify, today } = app;
  const [selected, setSelected] = useState(null); // recipe id chosen in the tray (tap-to-place)
  const [adding, setAdding] = useState(null); // { date, slot } for the add dialog
  const [openEntry, setOpenEntry] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const dates = weekDates(week);
  const setPlan = (fn) => update((s) => ({ ...s, plan: fn(s.plan) }));
  const empty = weekIsEmpty(state.plan, week);
  const lastWeek = addDays(week, -7);
  const lastWeekEmpty = weekIsEmpty(state.plan, lastWeek);
  const count = weekEntries(state.plan, week).length;

  function place(recipeId, date, slot) {
    const r = recipesById.get(recipeId);
    if (!r) return;
    setPlan((p) => addEntry(p, date, slot, makeEntry({ recipeId, servings: r.servings })));
    notify(`Added ${r.title} to ${dayLabel(date)} ${SLOT_LABELS[slot].toLowerCase()}.`);
  }

  function repeatLastWeek() {
    if (lastWeekEmpty) return;
    if (!empty && !window.confirm('Replace this week\'s meals with last week\'s?')) return;
    setPlan((p) => copyWeek(p, lastWeek, week));
    notify('Copied last week\'s meals into this week.');
  }

  function onDrop(e, date, slot) {
    e.preventDefault();
    setDropTarget(null);
    const rid = e.dataTransfer.getData(DND_RECIPE);
    const from = e.dataTransfer.getData(DND_ENTRY);
    if (rid) place(rid, date, slot);
    else if (from) {
      try {
        const f = JSON.parse(from);
        setPlan((p) => moveEntry(p, f, { date, slot }));
      } catch {
        /* ignore foreign drops */
      }
    }
  }

  return (
    <div className="plan-page">
      <div className="page-head no-print">
        <h1>Meal plan</h1>
        <WeekSwitcher week={week} currentWeek={currentWeek} onChange={setWeek} />
        <div className="actions">
          <button type="button" className="btn" onClick={repeatLastWeek} disabled={lastWeekEmpty} title={lastWeekEmpty ? 'Last week has no meals' : undefined}>
            Repeat last week
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>Print</button>
          {!empty && (
            <button type="button" className="btn ghost" onClick={() => { if (window.confirm('Clear every meal this week?')) setPlan((p) => clearWeek(p, week)); }}>
              Clear week
            </button>
          )}
          <a className="btn primary" href="#/list">Grocery list{count ? ` (${count})` : ''}</a>
        </div>
      </div>
      <h1 className="print-only">Meal plan · week of {dayLabel(week)}</h1>

      {empty && (
        <div className="card callout no-print">
          <p><strong>Nothing planned for this week yet.</strong> Drag a recipe onto a meal, or tap a recipe below and then a meal's <strong>+</strong>.</p>
          <div className="actions">
            {!lastWeekEmpty && <button type="button" className="btn" onClick={repeatLastWeek}>Repeat last week</button>}
            {state.recipes.some((r) => r.sample) && (
              <button type="button" className="btn" onClick={() => { setPlan((p) => samplePlan(p, week)); notify('Added a sample week of meals.'); }}>
                Try a sample week
              </button>
            )}
          </div>
        </div>
      )}

      <div className="plan-layout">
        <RecipeTray app={app} selected={selected} onSelect={setSelected} />

        <div className="week-grid" aria-label={`Meals for the week of ${dayLabel(week)}`}>
          {dates.map((date) => {
            const day = dayOf(state.plan, date);
            return (
              <section key={date} className={`day-card${date === today ? ' today' : ''}`} aria-label={dayLabel(date)}>
                <h3 className="day-title">{dayLabel(date)}{date === today && <span className="badge">Today</span>}</h3>
                {SLOTS.map((slot) => {
                  const target = dropTarget === `${date}|${slot}`;
                  return (
                    <div
                      key={slot}
                      className={`slot${target ? ' drop' : ''}${day[slot].length ? '' : ' empty'}`}
                      onDragOver={(e) => { e.preventDefault(); setDropTarget(`${date}|${slot}`); }}
                      onDragLeave={() => setDropTarget((t) => (t === `${date}|${slot}` ? null : t))}
                      onDrop={(e) => onDrop(e, date, slot)}
                    >
                      <div className="slot-head">
                        <span className="slot-name">{SLOT_LABELS[slot]}</span>
                        <button
                          type="button"
                          className={`btn icon add${selected ? ' armed' : ''}`}
                          aria-label={selected ? `Add ${recipesById.get(selected)?.title} to ${dayLabel(date)} ${SLOT_LABELS[slot]}` : `Add a meal to ${dayLabel(date)} ${SLOT_LABELS[slot]}`}
                          onClick={() => (selected ? place(selected, date, slot) : setAdding({ date, slot }))}
                        >
                          +
                        </button>
                      </div>
                      {day[slot].length > 0 && (
                        <ul className="entries">
                          {day[slot].map((entry) => (
                            <EntryChip
                              key={entry.id}
                              entry={entry}
                              recipe={recipesById.get(entry.recipeId)}
                              open={openEntry === entry.id}
                              onToggle={() => setOpenEntry((o) => (o === entry.id ? null : entry.id))}
                              onDragStart={(e) => {
                                e.dataTransfer.setData(DND_ENTRY, JSON.stringify({ date, slot, id: entry.id }));
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onChange={(patch) => setPlan((p) => updateEntry(p, date, slot, entry.id, patch))}
                              onRemove={() => setPlan((p) => removeEntry(p, date, slot, entry.id))}
                              onLeftovers={() => {
                                setPlan((p) => addLeftovers(p, date, entry));
                                notify(`Planned leftovers for ${dayLabel(addDays(date, 1))} lunch.`);
                              }}
                            />
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      </div>

      {adding && (
        <AddMealDialog
          app={app}
          target={adding}
          onClose={() => setAdding(null)}
          onAdd={(entry) => {
            setPlan((p) => addEntry(p, adding.date, adding.slot, entry));
            setAdding(null);
          }}
        />
      )}
    </div>
  );
}

function EntryChip({ entry, recipe, open, onToggle, onDragStart, onChange, onRemove, onLeftovers }) {
  const title = recipe?.title || entry.title || 'Meal';
  return (
    <li className={`entry${entry.leftovers ? ' leftovers' : ''}${open ? ' open' : ''}`} draggable onDragStart={onDragStart}>
      <div className="entry-row">
        {recipe ? <a href={`#/recipe/${recipe.id}`} className="entry-title">{title}</a> : <span className="entry-title">{title}</span>}
        {entry.leftovers && <span className="badge leftover">Leftovers</span>}
        <button type="button" className="btn icon tiny" aria-expanded={open} aria-label={`Options for ${title}`} onClick={onToggle}>⋯</button>
      </div>
      {open && (
        <div className="entry-options">
          {recipe && <Stepper label="Servings" value={entry.servings} onChange={(n) => onChange({ servings: n })} />}
          <label className="check">
            <input type="checkbox" checked={entry.leftovers} onChange={(e) => onChange({ leftovers: e.target.checked })} />
            Leftovers (not added to the grocery list)
          </label>
          <div className="actions">
            {recipe && !entry.leftovers && <button type="button" className="btn small" onClick={onLeftovers}>Plan leftovers tomorrow</button>}
            <button type="button" className="btn small danger" onClick={onRemove}>Remove</button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Recipe list to drag from (desktop) or tap to select (touch/keyboard). */
function RecipeTray({ app, selected, onSelect }) {
  const { state, recipesById } = app;
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const list = useMemo(
    () => state.recipes.filter((r) => matchesQuery(r, q)).sort((a, b) => a.title.localeCompare(b.title)),
    [state.recipes, q]
  );
  const sel = selected ? recipesById.get(selected) : null;
  return (
    <aside className={`recipe-tray no-print${open ? ' open' : ''}`} aria-label="Recipes to plan">
      <div className="tray-head">
        <h2 className="h3">Recipes</h2>
        <button type="button" className="btn small tray-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide' : 'Show'} recipes
        </button>
      </div>
      {sel && (
        <p className="tray-selected" role="status">
          Tap <strong>+</strong> on any meal to add <strong>{sel.title}</strong>.{' '}
          <button type="button" className="btn small" onClick={() => onSelect(null)}>Done</button>
        </p>
      )}
      <div className="tray-body">
        <label className="field">
          <span className="visually-hidden">Search recipes</span>
          <input type="search" placeholder="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <p className="small muted">Drag onto a meal, or tap one and then a meal's +.</p>
        <ul className="tray-list">
          {list.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className={`tray-item${selected === r.id ? ' on' : ''}`}
                aria-pressed={selected === r.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DND_RECIPE, r.id);
                  e.dataTransfer.setData('text/plain', r.title);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => onSelect(selected === r.id ? null : r.id)}
              >
                {r.title}
                <span className="small muted"> · serves {r.servings}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="muted small">No recipes match. <a href="#/new">Add one</a>.</li>}
        </ul>
      </div>
    </aside>
  );
}

/** Dialog for the "+" on a meal: pick a recipe or type something ("Eat out", "Pizza night"). */
function AddMealDialog({ app, target, onClose, onAdd }) {
  const { state } = app;
  const [q, setQ] = useState('');
  const [servings, setServings] = useState(state.settings.defaultServings);
  const [touched, setTouched] = useState(false);
  const [leftovers, setLeftovers] = useState(false);
  const list = state.recipes.filter((r) => matchesQuery(r, q)).sort((a, b) => a.title.localeCompare(b.title)).slice(0, 50);
  return (
    <div className="dialog-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="dialog card" role="dialog" aria-modal="true" aria-labelledby="add-meal-title">
        <div className="row-between">
          <h2 id="add-meal-title" className="h3">{dayLabel(target.date)} · {SLOT_LABELS[target.slot]}</h2>
          <button type="button" className="btn icon" onClick={onClose} aria-label="Close">×</button>
        </div>
        <label className="field">
          <span>Find a recipe, or type a meal</span>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. chili, or Eat out" maxLength={120} />
        </label>
        <div className="dialog-row">
          <Stepper label="Servings" value={servings} onChange={(n) => { setServings(n); setTouched(true); }} />
          <label className="check"><input type="checkbox" checked={leftovers} onChange={(e) => setLeftovers(e.target.checked)} /> Leftovers</label>
        </div>
        <ul className="pick-list">
          {q.trim() && (
            <li>
              <button type="button" className="pick-item" onClick={() => onAdd(makeEntry({ title: q.trim(), servings, leftovers }))}>
                Add “{q.trim()}” (no recipe)
              </button>
            </li>
          )}
          {list.map((r) => (
            <li key={r.id}>
              <button type="button" className="pick-item" onClick={() => onAdd(makeEntry({ recipeId: r.id, servings: touched ? servings : r.servings, leftovers }))}>
                {r.title} <span className="small muted">· serves {r.servings}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
