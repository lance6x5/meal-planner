// A grocery list someone shared as a link (#/shared/<data>). It is decoded on this device from the link itself;
// tick items off here, or copy them into your own list.
import { useMemo, useState } from 'react';
import { decodeList } from '../lib/share.js';
import { manualItem } from '../lib/grocery.js';
import { Spot, spotForAisle } from './icons.jsx';

export default function SharedList({ app, data }) {
  const { state, update, go, notify } = app;
  const list = useMemo(() => decodeList(data), [data]);
  const [ticked, setTicked] = useState(() => new Set());

  if (!list) {
    return (
      <div className="first-run narrow">
        <h1>Shared list</h1>
        <p>This link doesn't contain a readable grocery list. It may have been cut off when it was copied.</p>
        <a className="btn" href="#/list">Open my grocery list</a>
      </div>
    );
  }

  const total = list.groups.reduce((n, g) => n + g.items.length, 0);
  const toggle = (k) =>
    setTicked((t) => {
      const n = new Set(t);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  function saveToMine() {
    const items = [];
    list.groups.forEach((g, gi) =>
      g.items.forEach((it, ii) => {
        if (ticked.has(`${gi}:${ii}`)) return;
        const m = manualItem(it.amount ? `${it.name} (${it.amount})` : it.name, { aisleMap: state.aisleMap, aisles: state.aisles });
        if (m) items.push({ ...m, aisle: state.aisles.includes(g.aisle) ? g.aisle : m.aisle, checked: false });
      })
    );
    update((s) => ({ ...s, grocery: { ...s.grocery, manual: [...s.grocery.manual, ...items].slice(-300) } }));
    notify(`Added ${items.length} items to your list.`);
    go('list');
  }

  return (
    <div className="list-tab shared">
      <h1>{list.title || 'Shared grocery list'}</h1>
      <p className="small muted">Shared with Simmer · {total - ticked.size} of {total} to get. This list came inside the link; nothing was downloaded.</p>
      <div className="notepad">
      <div className="pad-top" aria-hidden="true" />
      <div className="pad-sheet">
      {list.groups.map((g, gi) => (
        <section key={`${g.aisle}-${gi}`} className="aisle" aria-label={g.aisle}>
          <h2 className="aisle-name"><Spot name={spotForAisle(g.aisle)} size={26} /><span>{g.aisle}</span></h2>
          <ul className="grocery-items">
            {g.items.map((it, ii) => {
              const k = `${gi}:${ii}`;
              const on = ticked.has(k);
              return (
                <li key={k} className={on ? 'checked' : ''}>
                  <button type="button" className="grocery-row" role="checkbox" aria-checked={on} onClick={() => toggle(k)}>
                    <span className="box" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="24" height="24"><path className="tick" d="M4.5 12.5l4.5 4.5L19.5 6.5" /></svg>
                    </span>
                    <span className="g-text">
                      <span className="g-name">{it.name}</span>
                      {it.amount && <span className="g-amount">{it.amount}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      </div>
      </div>
      <div className="grocery-bar no-print">
        <div className="bar-buttons">
          <button type="button" className="btn primary" onClick={saveToMine}>Add {ticked.size ? 'unticked items' : 'all'} to my list</button>
          <a className="btn" href="#/list">My list</a>
        </div>
      </div>
    </div>
  );
}
