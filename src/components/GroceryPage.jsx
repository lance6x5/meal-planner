// Grocery list for the selected week, built from the meal plan (merged, scaled, grouped by aisle), plus your own
// items, written on a notepad sheet torn from the pad. Designed for one hand in a store: full-width rows you tap to
// tick off, a running count of what's in the basket, and the controls in a bar at the bottom of the screen.
// Everything works offline; ticks are saved on the device as you go.
import { useMemo, useState } from 'react';
import { buildGroceryList, groupByAisle, listToText, manualItem, basketProgress } from '../lib/grocery.js';
import { DEFAULT_AISLES, moveAisle, sanitizeAisles } from '../lib/aisles.js';
import { pantryItem } from '../lib/state.js';
import { encodeList, shareUrl, fitsInLink } from '../lib/share.js';
import { weekLabel } from '../lib/plan.js';
import { WeekSwitcher } from './common.jsx';
import { Icon, Spot, spotForAisle } from './icons.jsx';

const PANTRY_SUGGESTIONS = ['Olive oil', 'Vegetable oil', 'All-purpose flour', 'Sugar', 'Brown sugar', 'Rice', 'Soy sauce', 'Baking soda', 'Baking powder', 'Ground cumin', 'Ground cinnamon', 'Dried oregano', 'Vanilla extract', 'Butter', 'Garlic'];

export default function GroceryPage({ app, tab }) {
  const { state, update, week, setWeek, currentWeek } = app;
  const tabs = [['list', 'List'], ['pantry', 'Pantry'], ['aisles', 'Aisles']];
  return (
    <div className="grocery-page">
      <div className="page-head no-print">
        <h1>Groceries</h1>
        <nav className="tabs" aria-label="Grocery sections">
          {tabs.map(([t, label]) => (
            <a key={t} href={`#/list/${t === 'list' ? '' : t}`} aria-current={tab === t ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
      </div>
      {tab === 'pantry' ? (
        <PantryTab app={app} />
      ) : tab === 'aisles' ? (
        <AislesTab app={app} />
      ) : (
        <ListTab app={app} state={state} update={update} week={week} setWeek={setWeek} currentWeek={currentWeek} />
      )}
    </div>
  );
}

function ListTab({ app, state, update, week, setWeek, currentWeek }) {
  const { recipesById, notify } = app;
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const hide = state.grocery.hideChecked;
  const checked = state.grocery.checked[week] || {};
  const pantry = useMemo(() => new Set(state.pantry.map((p) => p.key)), [state.pantry]);

  const list = useMemo(
    () => buildGroceryList({ plan: state.plan, weekStart: week, recipes: recipesById, pantry, aisleMap: state.aisleMap, aisles: state.aisles, system: state.settings.system }),
    [state.plan, week, recipesById, pantry, state.aisleMap, state.aisles, state.settings.system]
  );

  // Generated items + manual items in one list of rows.
  const rows = useMemo(() => {
    const gen = list.items.map((i) => ({ ...i, id: `g:${i.key}`, checked: Boolean(checked[i.key]), manual: false }));
    const man = state.grocery.manual.map((m) => ({ ...m, key: null, amount: '', sources: [], manual: true }));
    return [...gen, ...man];
  }, [list.items, checked, state.grocery.manual]);
  const visible = hide ? rows.filter((r) => !r.checked) : rows;
  const groups = groupByAisle(visible, state.aisles);
  const progress = basketProgress(rows);
  const doneCount = progress.done;

  const setGrocery = (fn) => update((s) => ({ ...s, grocery: fn(s.grocery) }));

  function toggle(row) {
    if (row.manual) {
      setGrocery((g) => ({ ...g, manual: g.manual.map((m) => (m.id === row.id ? { ...m, checked: !m.checked } : m)) }));
    } else {
      setGrocery((g) => {
        const wk = { ...(g.checked[week] || {}) };
        if (wk[row.key]) delete wk[row.key];
        else wk[row.key] = true;
        // keep only recent weeks
        const all = { ...g.checked, [week]: wk };
        const keys = Object.keys(all).sort().slice(-12);
        return { ...g, checked: Object.fromEntries(keys.map((k) => [k, all[k]])) };
      });
    }
  }

  function addManual(e) {
    e.preventDefault();
    const names = text.split(/\n|,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean).slice(0, 50);
    const items = names.map((n) => manualItem(n, { aisleMap: state.aisleMap, aisles: state.aisles })).filter(Boolean);
    if (!items.length) return;
    setGrocery((g) => ({ ...g, manual: [...g.manual, ...items.map((i) => ({ ...i, checked: false }))].slice(-300) }));
    setText('');
    notify(items.length === 1 ? `Added ${items[0].name}.` : `Added ${items.length} items.`);
  }

  function clearChecked() {
    const before = { checked: state.grocery.checked[week], manual: state.grocery.manual };
    setGrocery((g) => ({ ...g, checked: { ...g.checked, [week]: {} }, manual: g.manual.filter((m) => !m.checked) }));
    notify(`Cleared ${doneCount} ticked ${doneCount === 1 ? 'item' : 'items'}.`, () =>
      setGrocery((g) => ({ ...g, checked: { ...g.checked, [week]: before.checked || {} }, manual: before.manual }))
    );
  }

  function setAisle(row, aisle) {
    if (row.manual) setGrocery((g) => ({ ...g, manual: g.manual.map((m) => (m.id === row.id ? { ...m, aisle } : m)) }));
    else update((s) => ({ ...s, aisleMap: { ...s.aisleMap, [row.key]: aisle } }));
  }

  function toPantry(row) {
    const p = pantryItem(row.name);
    if (!p) return;
    const had = state.pantry.some((x) => x.key === row.key);
    update((s) => ({ ...s, pantry: s.pantry.some((x) => x.key === row.key) ? s.pantry : [...s.pantry, { key: row.key, name: row.name }] }));
    notify(`${row.name} is in your pantry now, so it's left off the list.`, had ? undefined : () => update((s) => ({ ...s, pantry: s.pantry.filter((x) => x.key !== row.key) })));
  }

  const title = `Groceries · ${weekLabel(week)}`;
  const shareGroups = groupByAisle(rows.filter((r) => !r.checked), state.aisles);

  async function shareText() {
    const body = listToText(shareGroups, title);
    try {
      if (navigator.share) {
        await navigator.share({ title, text: body });
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    copy(body, 'List copied as text.');
  }

  async function copy(value, msg) {
    try {
      await navigator.clipboard.writeText(value);
      notify(msg);
    } catch {
      window.prompt('Copy this:', value);
    }
  }

  function shareLink() {
    const payload = encodeList({ title, groups: shareGroups });
    if (!fitsInLink(payload)) {
      notify('This list is too long for a link. Share it as text instead.');
      return;
    }
    const url = shareUrl(payload);
    if (navigator.share) navigator.share({ title, url }).catch(() => copy(url, 'Link copied.'));
    else copy(url, 'Link copied. Anyone who opens it sees this list (it lives in the link itself).');
  }

  return (
    <div className="list-tab">
      <div className="no-print">
        <WeekSwitcher week={week} currentWeek={currentWeek} onChange={setWeek} />
        <p className="list-summary">
          {list.recipeCount ? `From ${list.recipeCount} planned ${list.recipeCount === 1 ? 'meal' : 'meals'}` : 'No recipes planned this week'}
          {list.leftoverCount ? ` (+${list.leftoverCount} leftovers)` : ''}
          {' · '}<a href="#/">Edit plan</a>
        </p>
      </div>
      <h1 className="print-only">{title}</h1>

      <div className="notepad">
        <div className="pad-top" aria-hidden="true" />
        <div className="pad-sheet">
          {rows.length > 0 && (
            <div className={`basket no-print${progress.complete ? ' complete' : ''}`}>
              <p className="basket-count" aria-live="polite">
                {progress.complete
                  ? 'Everything is in the basket.'
                  : `${progress.done} of ${progress.total} in the basket · ${progress.left} to get`}
              </p>
              <span className="basket-bar" aria-hidden="true"><span style={{ transform: `scaleX(${progress.ratio})` }} /></span>
              {progress.complete && (
                <span className="basket-stamp" aria-hidden="true"><Spot name="bag" size={30} /> All done</span>
              )}
            </div>
          )}

          {!rows.length && (
            <div className="pad-empty">
              <Spot name="bag" size={56} />
              <h2>Nothing on the list yet</h2>
              <p>Plan some meals for this week and their ingredients land here, merged and sorted by aisle. You can also jot items down below.</p>
              <a className="btn primary" href="#/">Plan this week</a>
            </div>
          )}

          {groups.map((g) => {
            const left = g.items.filter((r) => !r.checked).length;
            const headId = `aisle-${g.aisle.replace(/[^\w-]+/g, '-')}`;
            return (
              <section key={g.aisle} className="aisle" aria-labelledby={headId}>
                <h2 className="aisle-name" id={headId}>
                  <Spot name={spotForAisle(g.aisle)} size={26} />
                  <span>{g.aisle}</span>
                  <span className="aisle-left">{left ? `${left} to get` : 'done'}</span>
                </h2>
                <ul className="grocery-items">
                  {g.items.map((row) => (
                    <li key={row.id} className={row.checked ? 'checked' : ''}>
                      <button type="button" className="grocery-row" role="checkbox" aria-checked={row.checked} onClick={() => toggle(row)}>
                        <span className="box" aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="24" height="24"><path className="tick" d="M4.5 12.5l4.5 4.5L19.5 6.5" /></svg>
                        </span>
                        <span className="g-text">
                          <span className="g-name">{row.name}</span>
                          {row.amount && <span className="g-amount">{row.amount}</span>}
                          {row.sources.length > 0 && <span className="g-sources">{row.sources.join(', ')}</span>}
                        </span>
                      </button>
                      {editing && (
                        <div className="row-edit no-print">
                          <label className="field inline">
                            <span className="visually-hidden">Aisle for {row.name}</span>
                            <select value={row.aisle} onChange={(e) => setAisle(row, e.target.value)}>
                              {state.aisles.map((a) => <option key={a} value={a}>{a}</option>)}
                            </select>
                          </label>
                          {row.manual ? (
                            <button type="button" className="btn small danger" onClick={() => setGrocery((gr) => ({ ...gr, manual: gr.manual.filter((m) => m.id !== row.id) }))}>Remove</button>
                          ) : (
                            <button type="button" className="btn small" onClick={() => toPantry(row)}>I have this</button>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {hide && doneCount > 0 && <p className="pad-note no-print">{doneCount} ticked {doneCount === 1 ? 'item is' : 'items are'} hidden.</p>}
        </div>
      </div>

      {list.skipped.length > 0 && (
        <section className="skipped no-print">
          <button type="button" className="btn ghost small" aria-expanded={showSkipped} onClick={() => setShowSkipped((v) => !v)}>
            <Icon name="chevron-down" size={16} className={showSkipped ? 'flip' : 'turn'} /> Left off because they're in your pantry ({list.skipped.length})
          </button>
          {showSkipped && (
            <ul className="plain-list">
              {list.skipped.map((i) => (
                <li key={i.key} className="row-between">
                  <span>{i.name} <span className="small muted">{i.amount}</span></span>
                  <button type="button" className="btn small" onClick={() => update((s) => ({ ...s, pantry: s.pantry.filter((p) => p.key !== i.key) }))}>Need it</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="list-tools no-print">
        <button type="button" className="btn small" aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
          <Icon name="edit" size={18} /> {editing ? 'Done editing' : 'Move aisles & pantry'}
        </button>
        {doneCount > 0 && <button type="button" className="btn small" onClick={clearChecked}>Clear ticked</button>}
        <button type="button" className="btn small" onClick={() => window.print()}><Icon name="print" size={18} /> Print</button>
      </div>

      {/* Bottom bar: within thumb reach on a phone. */}
      <div className="grocery-bar no-print">
        {shareOpen && (
          <div className="share-menu" role="group" aria-label="Share list">
            <button type="button" className="btn" onClick={() => { setShareOpen(false); shareText(); }}>Share as text</button>
            <button type="button" className="btn" onClick={() => { setShareOpen(false); shareLink(); }}>Share as link</button>
            <p className="small muted">Shares the items still to get. A link carries the list inside itself; nothing is uploaded.</p>
          </div>
        )}
        <form className="add-item" onSubmit={addManual}>
          <label className="visually-hidden" htmlFor="add-item">Add an item</label>
          <input id="add-item" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add items, e.g. paper towels, limes" maxLength={500} enterKeyHint="done" autoComplete="off" />
          <button type="submit" className="btn primary" disabled={!text.trim()}>Add</button>
        </form>
        <div className="bar-buttons">
          <button type="button" className="btn" aria-pressed={hide} onClick={() => setGrocery((g) => ({ ...g, hideChecked: !g.hideChecked }))}>
            <Icon name="eye" size={18} /> {hide ? 'Show ticked' : 'Hide ticked'}
          </button>
          <button type="button" className="btn" aria-expanded={shareOpen} onClick={() => setShareOpen((v) => !v)}>
            <Icon name="share" size={18} /> Share
          </button>
        </div>
      </div>
    </div>
  );
}

function PantryTab({ app }) {
  const { state, update, notify } = app;
  const [text, setText] = useState('');
  const keys = new Set(state.pantry.map((p) => p.key));
  function add(name) {
    const p = pantryItem(name);
    if (!p || keys.has(p.key)) return;
    update((s) => ({ ...s, pantry: [...s.pantry, p].slice(0, 500) }));
    notify(`${p.name} added to your pantry.`);
  }
  return (
    <div className="stack narrow">
      <p>Staples you always have. They're left off the grocery list (you can still see them under “Left off”).</p>
      <form className="add-item inline-form" onSubmit={(e) => { e.preventDefault(); text.split(',').forEach(add); setText(''); }}>
        <label className="visually-hidden" htmlFor="pantry-add">Add a staple</label>
        <input id="pantry-add" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. olive oil, rice" maxLength={300} />
        <button type="submit" className="btn primary" disabled={!text.trim()}>Add</button>
      </form>
      {state.pantry.length ? (
        <ul className="pantry-list">
          {[...state.pantry].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
            <li key={p.key}>
              <span>{p.name}</span>
              <button type="button" className="btn small ghost" aria-label={`Remove ${p.name} from pantry`} onClick={() => update((s) => ({ ...s, pantry: s.pantry.filter((x) => x.key !== p.key) }))}>Remove</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No staples yet.</p>
      )}
      <div>
        <h2 className="h3">Quick add</h2>
        <div className="chips">
          {PANTRY_SUGGESTIONS.filter((n) => !keys.has(pantryItem(n).key)).map((n) => (
            <button key={n} type="button" className="chip" onClick={() => add(n)}><Icon name="plus" size={16} /> {n}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function AislesTab({ app }) {
  const { state, update, notify } = app;
  const [name, setName] = useState('');
  const overrides = Object.entries(state.aisleMap);
  const setAisles = (aisles) => update((s) => ({ ...s, aisles: sanitizeAisles(aisles) }));
  function remove(a) {
    if (a === 'Other') return;
    update((s) => {
      const aisles = sanitizeAisles(s.aisles.filter((x) => x !== a));
      const aisleMap = Object.fromEntries(Object.entries(s.aisleMap).filter(([, v]) => v !== a));
      const manual = s.grocery.manual.map((m) => (m.aisle === a ? { ...m, aisle: 'Other' } : m));
      return { ...s, aisles, aisleMap, grocery: { ...s.grocery, manual } };
    });
    notify(`Removed the ${a} aisle. Its items now go under Other.`);
  }
  return (
    <div className="stack narrow">
      <p>Put the aisles in the order you walk your store. The list follows this order.</p>
      <ol className="aisle-list">
        {state.aisles.map((a, i) => (
          <li key={a}>
            <span className="aisle-row-name"><Spot name={spotForAisle(a)} size={24} />{a}</span>
            <span className="actions">
              <button type="button" className="btn icon" disabled={i === 0} aria-label={`Move ${a} up`} onClick={() => setAisles(moveAisle(state.aisles, a, -1))}><Icon name="up" /></button>
              <button type="button" className="btn icon" disabled={i === state.aisles.length - 1} aria-label={`Move ${a} down`} onClick={() => setAisles(moveAisle(state.aisles, a, 1))}><Icon name="down" /></button>
              {a !== 'Other' && <button type="button" className="btn icon" aria-label={`Remove ${a}`} onClick={() => remove(a)}><Icon name="close" /></button>}
            </span>
          </li>
        ))}
      </ol>
      <form className="add-item inline-form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setAisles([...state.aisles.filter((x) => x !== 'Other'), name, 'Other']); setName(''); } }}>
        <label className="visually-hidden" htmlFor="aisle-add">New aisle name</label>
        <input id="aisle-add" value={name} onChange={(e) => setName(e.target.value)} placeholder="New aisle, e.g. Deli" maxLength={40} />
        <button type="submit" className="btn primary" disabled={!name.trim()}>Add aisle</button>
      </form>
      <button type="button" className="btn ghost small" onClick={() => setAisles(DEFAULT_AISLES)}>Restore default aisles</button>

      <h2 className="h3">Items you moved</h2>
      {overrides.length ? (
        <ul className="plain-list">
          {overrides.sort().map(([k, v]) => (
            <li key={k} className="row-between">
              <span>{k} <span className="muted">goes in</span> {v}</span>
              <button type="button" className="btn small ghost" onClick={() => update((s) => { const m = { ...s.aisleMap }; delete m[k]; return { ...s, aisleMap: m }; })}>Reset</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">None yet. On the list, choose “Move aisles & pantry” to move an item to another aisle; Simmer remembers it.</p>
      )}
    </div>
  );
}
