import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadState, saveState } from './lib/db.js';
import { defaultState, sanitizeState } from './lib/state.js';
import { prunePlan, startOfWeek, toISODate } from './lib/plan.js';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import PlanPage from './components/PlanPage.jsx';
import RecipesPage from './components/RecipesPage.jsx';
import RecipeView from './components/RecipeView.jsx';
import RecipeEditor from './components/RecipeEditor.jsx';
import ImportPage from './components/ImportPage.jsx';
import GroceryPage from './components/GroceryPage.jsx';
import SharedList from './components/SharedList.jsx';
import DataPage from './components/DataPage.jsx';

/** #/name/arg -> { name, arg } (hash routing so refreshes never 404 on GitHub Pages). */
function parseRoute() {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace(/^#\/?/, '');
  const [name = '', ...rest] = h.split('/');
  let arg = rest.join('/');
  try {
    arg = decodeURIComponent(arg);
  } catch {
    /* keep raw */
  }
  return { name, arg };
}

export function go(path) {
  location.hash = `#/${path}`;
}

export default function App() {
  const [state, setState] = useState(null);
  const [route, setRoute] = useState(parseRoute);
  const [saveError, setSaveError] = useState(false);
  const [toast, setToast] = useState(null); // { msg, undo?, key }
  const [draft, setDraft] = useState(null); // imported recipe waiting in the editor
  const [weekStart, setWeekStart] = useState(null);
  const saveTimer = useRef(null);
  const toastTimer = useRef(null);
  const today = toISODate(new Date());

  useEffect(() => {
    let alive = true;
    loadState()
      .then((raw) => {
        let s;
        try {
          s = raw ? sanitizeState(raw) : defaultState();
        } catch {
          s = defaultState();
        }
        s = { ...s, plan: prunePlan(s.plan, today) };
        if (alive) setState(s);
      })
      .catch(() => alive && setState(defaultState()));
    const onHash = () => {
      setRoute(parseRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      alive = false;
      window.removeEventListener('hashchange', onHash);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced save of every change.
  useEffect(() => {
    if (!state) return undefined;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveState(state).then((ok) => setSaveError(!ok));
    }, 250);
    return () => clearTimeout(saveTimer.current);
  }, [state]);

  // Save immediately when the page is hidden (e.g. switching apps in the store).
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden' && state) saveState(state);
    };
    document.addEventListener('visibilitychange', flush);
    return () => document.removeEventListener('visibilitychange', flush);
  }, [state]);

  const update = useCallback((fn) => setState((s) => (typeof fn === 'function' ? fn(s) : { ...s, ...fn })), []);

  // Status message at the foot of the screen. Pass `undo` to offer an Undo button for a few seconds.
  const notify = useCallback((msg, undo) => {
    setToast({ msg, undo: typeof undo === 'function' ? undo : null, key: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), undo ? 7000 : 4000);
  }, []);

  function runUndo() {
    const fn = toast?.undo;
    clearTimeout(toastTimer.current);
    setToast(null);
    if (fn) {
      fn();
      notify('Undone.');
    }
  }

  const recipesById = useMemo(() => new Map((state?.recipes || []).map((r) => [r.id, r])), [state?.recipes]);
  const ws = state?.settings.weekStart ?? 1;
  const currentWeek = startOfWeek(today, ws);
  const week = weekStart && startOfWeek(weekStart, ws) === weekStart ? weekStart : currentWeek;

  if (!state) {
    return (
      <div className="loading" role="status">
        Warming up the kitchen…
      </div>
    );
  }

  const app = { state, update, recipesById, today, go, notify, draft, setDraft, week, setWeek: setWeekStart, currentWeek };
  let view;
  switch (route.name) {
    case 'recipes':
      view = <RecipesPage app={app} />;
      break;
    case 'recipe':
      view = <RecipeView app={app} id={route.arg} />;
      break;
    case 'new':
      view = <RecipeEditor key="new" app={app} />;
      break;
    case 'edit':
      view = <RecipeEditor key={route.arg} app={app} id={route.arg} />;
      break;
    case 'import':
      view = <ImportPage app={app} />;
      break;
    case 'list':
      view = <GroceryPage app={app} tab={route.arg || 'list'} />;
      break;
    case 'shared':
      view = <SharedList app={app} data={route.arg} />;
      break;
    case 'data':
      view = <DataPage app={app} />;
      break;
    default:
      view = <PlanPage app={app} />;
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <Header route={route.name} />
      <main id="main" tabIndex={-1} className={`page-${route.name || 'plan'}`}>
        {saveError && (
          <p className="banner warn" role="alert">
            Couldn't save to this browser's storage. Export a backup from the Data page to keep your recipes.
          </p>
        )}
        {view}
      </main>
      <Footer />
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <p className="toast" key={toast.key}>
            <span>{toast.msg}</span>
            {toast.undo && (
              <button type="button" className="toast-undo" onClick={runUndo}>
                Undo
              </button>
            )}
          </p>
        )}
      </div>
    </>
  );
}
