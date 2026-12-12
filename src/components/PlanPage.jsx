// Weekly meal planner, laid out like a kitchen calendar: days across, breakfast/lunch/dinner/snacks down, and each
// meal a magnet you can drag. Drag recipes from the tray (mouse), or tap a recipe and then a meal's "+" (touch and
// keyboard). Every magnet opens a small sheet to change servings, mark leftovers, move it or take it off.
// On phones the calendar shows one day at a time under a strip of the seven days.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SLOTS, SLOT_LABELS, weekDates, dayOf, addEntry, removeEntry, updateEntry, moveEntry, addLeftovers, copyWeek,
  clearWeek, weekIsEmpty, makeEntry, addDays, dayLabel, weekEntries, dayCounts, calendarDay
} from '../lib/plan.js';
import { samplePlan } from '../lib/seed.js';
import { matchesQuery } from '../lib/recipe.js';
import { WeekSwitcher, Stepper } from './common.jsx';
import { Icon, Spot, SLOT_SPOTS } from './icons.jsx';

const DND_RECIPE = 'application/x-simmer-recipe';
const DND_ENTRY = 'application/x-simmer-entry';

/** The days of one week as they were, so a whole-week change can be undone. */
function snapshotWeek(plan, week) {
  return weekDates(week).map((d) => [d, plan[d]]);
}
function restoreWeek(plan, snap) {
  const next = { ...plan };
  for (const [d, day] of snap) {
    if (day) next[d] = day;
    else delete next[d];
  }
  return next;
}

export default function PlanPage({ app }) {
  const { state, update, recipesById, week, setWeek, currentWeek, notify, today } = app;
  const [selected, setSelected] = useState(null); // recipe id chosen in the tray (tap-to-place)
  const [adding, setAdding] = useState(null); // { date, slot } for the add sheet
  const [editing, setEditing] = useState(null); // { date, slot, id } for the magnet sheet
  const [dropTarget, setDropTarget] = useState(null);
  const [dayPick, setDayPick] = useState(null);
  const [fresh, setFresh] = useState(null); // id of the magnet that was just placed (snaps in)
  const freshTimer = useRef(null);
  const dates = weekDates(week);
  const setPlan = (fn) => update((s) => ({ ...s, plan: fn(s.plan) }));
  const empty = weekIsEmpty(state.plan, week);
  const lastWeek = addDays(week, -7);
  const lastWeekEmpty = weekIsEmpty(state.plan, lastWeek);
  const count = weekEntries(state.plan, week).length;
  const counts = dayCounts(state.plan, week);
  const shownDay = dates.includes(dayPick) ? dayPick : dates.includes(today) ? today : dates[0];

  useEffect(() => () => clearTimeout(freshTimer.current), []);

  function snap(id) {
    setFresh(id);
    clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => setFresh(null), 700);
  }

  function place(recipeId, date, slot) {
    const r = recipesById.get(recipeId);
    if (!r) return;
    const entry = makeEntry({ recipeId, servings: r.servings });
    setPlan((p) => addEntry(p, date, slot, entry));
    snap(entry.id);
    notify(`${r.title} is on ${dayLabel(date)} ${SLOT_LABELS[slot].toLowerCase()}.`, () => setPlan((p) => removeEntry(p, date, slot, entry.id)));
  }

  function repeatLastWeek() {
    if (lastWeekEmpty) return;
    const before = snapshotWeek(state.plan, week);
    setPlan((p) => copyWeek(p, lastWeek, week));
    notify(empty ? "Copied last week's meals into this week." : "Replaced this week's meals with last week's.", () => setPlan((p) => restoreWeek(p, before)));
  }

  function clearThisWeek() {
    const before = snapshotWeek(state.plan, week);
    setPlan((p) => clearWeek(p, week));
    notify(`Cleared ${count} ${count === 1 ? 'meal' : 'meals'} from this week.`, () => setPlan((p) => restoreWeek(p, before)));
  }

  function trySample() {
    setPlan((p) => samplePlan(p, week));
    notify('Planned a sample week. Open the grocery list to see it merged by aisle.');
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
        snap(f.id);
      } catch {
        /* ignore foreign drops */
      }
    }
  }

  const editEntry = editing ? dayOf(state.plan, editing.date)[editing.slot]?.find((x) => x.id === editing.id) : null;

  return (
    <div className="plan-page">
      <div className="page-head no-print">
        <h1>Meal plan</h1>
        <WeekSwitcher week={week} currentWeek={currentWeek} onChange={setWeek} />
        <div className="actions">
          <button type="button" className="btn" onClick={repeatLastWeek} disabled={lastWeekEmpty} title={lastWeekEmpty ? 'Last week has no meals' : undefined}>
            <Icon name="repeat" /> Repeat last week
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Icon name="print" /> Print
          </button>
          {!empty && (
            <button type="button" className="btn ghost" onClick={clearThisWeek}>
              Clear week
            </button>
          )}
          <a className="btn primary" href="#/list">
            <Icon name="notepad" /> Grocery list{count ? ` (${count})` : ''}
          </a>
        </div>
      </div>
      <h1 className="print-only">Meal plan · week of {dayLabel(week)}</h1>

      {empty && (
        <div className="first-run no-print">
          <span className="first-run-art" aria-hidden="true"><Spot name="pot" size={64} /></span>
          <div className="first-run-text">
            <h2>Nothing on the calendar this week</h2>
            <p>
              Drag a recipe onto a day, or tap a recipe and then a meal's <strong>+</strong>. Your grocery list fills itself in
              as you plan.
            </p>
            <div className="actions">
              {state.recipes.some((r) => r.sample) && (
                <button type="button" className="btn primary" onClick={trySample}>Try a sample week</button>
              )}
              {!lastWeekEmpty && <button type="button" className="btn" onClick={repeatLastWeek}><Icon name="repeat" /> Repeat last week</button>}
              {!state.recipes.length && <a className="btn" href="#/new">Add your first recipe</a>}
            </div>
          </div>
        </div>
      )}

      <div className="plan-layout">
        <RecipeTray app={app} selected={selected} onSelect={setSelected} />

        <div className="calendar">
          <div className="day-strip no-print" role="group" aria-label="Choose a day">
            {counts.map(({ date, count: n, slots }) => {
              const cd = calendarDay(date);
              return (
                <button
                  key={date}
                  type="button"
                  className={`strip-day${date === shownDay ? ' on' : ''}${date === today ? ' today' : ''}`}
                  aria-pressed={date === shownDay}
                  aria-label={`${dayLabel(date)}${date === today ? ', today' : ''}: ${n ? `${n} ${n === 1 ? 'meal' : 'meals'}` : 'nothing planned'}`}
                  onClick={() => setDayPick(date)}
                >
                  <span className="strip-weekday">{cd.weekday}</span>
                  <span className="strip-num">{cd.day}</span>
                  <span className="strip-dots" aria-hidden="true">
                    {SLOTS.map((s) => <span key={s} className={slots[s] ? 'dot on' : 'dot'} />)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="week-grid" aria-label={`Meals for the week of ${dayLabel(week)}`}>
            <div className="slot-rail" aria-hidden="true">
              <span className="rail-corner" />
              {SLOTS.map((slot) => (
                <span key={slot} className="rail-label">
                  <Spot name={SLOT_SPOTS[slot]} size={26} />
                  {SLOT_LABELS[slot]}
                </span>
              ))}
            </div>
            {dates.map((date) => {
              const day = dayOf(state.plan, date);
              const cd = calendarDay(date);
              return (
                <section
                  key={date}
                  className={`day-col${date === today ? ' today' : ''}${date === shownDay ? ' is-shown' : ''}`}
                  aria-label={dayLabel(date)}
                >
                  <h3 className="day-head">
                    <span className="day-weekday" aria-hidden="true">{cd.weekday}</span>
                    <span className="day-num" aria-hidden="true">{cd.day}</span>
                    <span className="visually-hidden">{dayLabel(date)}</span>
                    {date === today && <span className="badge">Today</span>}
                  </h3>
                  {SLOTS.map((slot) => {
                    const key = `${date}|${slot}`;
                    const list = day[slot];
                    return (
                      <div
                        key={slot}
                        className={`slot${dropTarget === key ? ' drop' : ''}${list.length ? '' : ' empty'}`}
                        onDragOver={(e) => { e.preventDefault(); if (dropTarget !== key) setDropTarget(key); }}
                        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget((t) => (t === key ? null : t)); }}
                        onDrop={(e) => onDrop(e, date, slot)}
                      >
                        <span className="slot-name"><Spot name={SLOT_SPOTS[slot]} size={20} />{SLOT_LABELS[slot]}</span>
                        {list.length > 0 && (
                          <ul className="magnets">
                            {list.map((entry) => (
                              <Magnet
                                key={entry.id}
                                entry={entry}
                                recipe={recipesById.get(entry.recipeId)}
                                fresh={fresh === entry.id}
                                onOpen={() => setEditing({ date, slot, id: entry.id })}
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(DND_ENTRY, JSON.stringify({ date, slot, id: entry.id }));
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                              />
                            ))}
                          </ul>
                        )}
                        <button
                          type="button"
                          className={`slot-add${selected ? ' armed' : ''}`}
                          aria-label={selected ? `Add ${recipesById.get(selected)?.title} to ${dayLabel(date)} ${SLOT_LABELS[slot]}` : `Add a meal to ${dayLabel(date)} ${SLOT_LABELS[slot]}`}
                          onClick={() => (selected ? place(selected, date, slot) : setAdding({ date, slot }))}
                        >
                          <Icon name="plus" size={18} />
                          <span className="slot-add-text" aria-hidden="true">{selected ? 'Put here' : 'Add'}</span>
                        </button>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </div>
      </div>

      {adding && (
        <AddMealSheet
          app={app}
          target={adding}
          onClose={() => setAdding(null)}
          onAdd={(entry) => {
            setPlan((p) => addEntry(p, adding.date, adding.slot, entry));
            snap(entry.id);
            setAdding(null);
          }}
        />
      )}

      {editing && editEntry && (
        <MagnetSheet
          entry={editEntry}
          recipe={recipesById.get(editEntry.recipeId)}
          at={editing}
          dates={[...dates, ...weekDates(dates[6]).slice(1)]}
          today={today}
          onClose={() => setEditing(null)}
          onChange={(patch) => setPlan((p) => updateEntry(p, editing.date, editing.slot, editing.id, patch))}
          onMove={(to) => {
            setPlan((p) => moveEntry(p, editing, to));
            setEditing(null);
            snap(editing.id);
            notify(`Moved to ${dayLabel(to.date)} ${SLOT_LABELS[to.slot].toLowerCase()}.`);
          }}
          onLeftovers={() => {
            setPlan((p) => addLeftovers(p, editing.date, editEntry));
            setEditing(null);
            notify(`Planned leftovers for ${dayLabel(addDays(editing.date, 1))} lunch.`);
          }}
          onRemove={() => {
            const { date, slot } = editing;
            const removed = editEntry;
            const index = dayOf(state.plan, date)[slot].findIndex((x) => x.id === removed.id);
            setPlan((p) => removeEntry(p, date, slot, removed.id));
            setEditing(null);
            notify(`Took ${recipesById.get(removed.recipeId)?.title || removed.title || 'the meal'} off ${dayLabel(date)}.`, () =>
              setPlan((p) => {
                const restored = addEntry(p, date, slot, removed);
                const list = restored[date][slot].filter((x) => x.id !== removed.id);
                list.splice(Math.max(0, index), 0, removed);
                return { ...restored, [date]: { ...restored[date], [slot]: list } };
              })
            );
          }}
        />
      )}
    </div>
  );
}

/** One planned meal on the calendar: a magnet you can drag, or tap to change. */
function Magnet({ entry, recipe, fresh, onOpen, onDragStart }) {
  const title = recipe?.title || entry.title || 'Meal';
  const kind = entry.leftovers ? ' leftovers' : recipe ? '' : ' free';
  const meta = entry.leftovers ? 'Leftovers' : `Serves ${entry.servings}`;
  return (
    <li className={`magnet${kind}${fresh ? ' fresh' : ''}`} draggable onDragStart={onDragStart}>
      <button type="button" className="magnet-btn" aria-haspopup="dialog" onClick={onOpen}>
        <span className="magnet-pin" aria-hidden="true" />
        <span className="magnet-body">
          <span className="magnet-title">{title}</span>
          <span className="magnet-meta">{meta}</span>
        </span>
      </button>
    </li>
  );
}

/** A native modal dialog: focus moves in and is kept there, Esc and the backdrop close it. */
function Sheet({ labelledBy, onClose, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
    return () => d?.open && d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}

function MagnetSheet({ entry, recipe, at, dates, today, onClose, onChange, onMove, onLeftovers, onRemove }) {
  const title = recipe?.title || entry.title || 'Meal';
  const [toDate, setToDate] = useState(at.date);
  const [toSlot, setToSlot] = useState(at.slot);
  const moved = toDate !== at.date || toSlot !== at.slot;
  return (
    <Sheet labelledBy="magnet-title" onClose={onClose}>
      <div className="sheet-head">
        <div>
          <p className="sheet-kicker">{dayLabel(at.date)} · {SLOT_LABELS[at.slot]}</p>
          <h2 id="magnet-title" className="h3">{title}</h2>
        </div>
        <button type="button" className="btn icon ghost" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
      </div>
      {recipe && (
        <div className="sheet-row">
          <span className="sheet-label">Servings</span>
          <Stepper label="Servings" value={entry.servings} onChange={(n) => onChange({ servings: n })} />
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={entry.leftovers} onChange={(e) => onChange({ leftovers: e.target.checked })} />
        Leftovers (left off the grocery list)
      </label>
      <fieldset className="sheet-move">
        <legend>Move to</legend>
        <div className="dialog-row">
          <label className="field">
            <span>Day</span>
            <select value={toDate} onChange={(e) => setToDate(e.target.value)}>
              {dates.map((d) => <option key={d} value={d}>{dayLabel(d)}{d === today ? ' (today)' : ''}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Meal</span>
            <select value={toSlot} onChange={(e) => setToSlot(e.target.value)}>
              {SLOTS.map((s) => <option key={s} value={s}>{SLOT_LABELS[s]}</option>)}
            </select>
          </label>
          <button type="button" className="btn" disabled={!moved} onClick={() => onMove({ date: toDate, slot: toSlot })}>Move</button>
        </div>
      </fieldset>
      <div className="sheet-actions">
        {recipe && <a className="btn" href={`#/recipe/${recipe.id}`}><Icon name="book" size={18} /> Open recipe</a>}
        {recipe && !entry.leftovers && <button type="button" className="btn" onClick={onLeftovers}>Plan leftovers tomorrow</button>}
        <button type="button" className="btn danger" onClick={onRemove}><Icon name="trash" /> Take off the plan</button>
        <button type="button" className="btn primary" onClick={onClose}>Done</button>
      </div>
    </Sheet>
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
        <h2 className="h3">Recipe magnets</h2>
        <button type="button" className="btn small tray-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide' : 'Show'} recipes <Icon name="chevron-down" size={16} className={open ? 'flip' : ''} />
        </button>
      </div>
      {sel && (
        <p className="tray-selected" role="status">
          <span>Tap <strong>Put here</strong> on any meal to add <strong>{sel.title}</strong>.</span>
          <button type="button" className="btn small" onClick={() => onSelect(null)}>Done</button>
        </p>
      )}
      <div className="tray-body">
        <label className="field">
          <span className="visually-hidden">Search recipes</span>
          <input type="search" placeholder="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <p className="tray-hint">Drag one onto the calendar, or tap it and then a meal.</p>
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
                <span className="magnet-pin" aria-hidden="true" />
                <span className="tray-item-text">
                  {r.title}
                  <span className="tray-item-meta">serves {r.servings}</span>
                </span>
              </button>
            </li>
          ))}
          {!list.length && (
            <li className="tray-none">
              {state.recipes.length ? 'No recipes match.' : 'Your recipe box is empty.'} <a href="#/new">Add a recipe</a>
            </li>
          )}
        </ul>
      </div>
    </aside>
  );
}

/** Sheet for a meal's "+": pick a recipe or type something ("Eat out", "Pizza night"). */
function AddMealSheet({ app, target, onClose, onAdd }) {
  const { state } = app;
  const [q, setQ] = useState('');
  const [servings, setServings] = useState(state.settings.defaultServings);
  const [touched, setTouched] = useState(false);
  const [leftovers, setLeftovers] = useState(false);
  const list = state.recipes.filter((r) => matchesQuery(r, q)).sort((a, b) => a.title.localeCompare(b.title)).slice(0, 50);
  return (
    <Sheet labelledBy="add-meal-title" onClose={onClose}>
      <div className="sheet-head">
        <div>
          <p className="sheet-kicker">Add a meal</p>
          <h2 id="add-meal-title" className="h3">{dayLabel(target.date)} · {SLOT_LABELS[target.slot]}</h2>
        </div>
        <button type="button" className="btn icon ghost" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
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
            <button type="button" className="pick-item free" onClick={() => onAdd(makeEntry({ title: q.trim(), servings, leftovers }))}>
              <Icon name="plus" size={18} /> Add “{q.trim()}” without a recipe
            </button>
          </li>
        )}
        {list.map((r) => (
          <li key={r.id}>
            <button type="button" className="pick-item" onClick={() => onAdd(makeEntry({ recipeId: r.id, servings: touched ? servings : r.servings, leftovers }))}>
              <span className="magnet-pin" aria-hidden="true" />
              <span>{r.title} <span className="pick-meta">serves {r.servings}</span></span>
            </button>
          </li>
        ))}
        {!list.length && !q.trim() && <li className="pick-none">No recipes yet. Type a meal above, or <a href="#/new">add a recipe</a>.</li>}
      </ul>
    </Sheet>
  );
}
