// Small shared pieces: recipe photo (from IndexedDB), servings stepper, unit-system toggle, week switcher.
import { useEffect, useState } from 'react';
import { getPhoto } from '../lib/db.js';
import { addDays, weekLabel } from '../lib/plan.js';
import { Icon, Spot, spotForRecipe } from './icons.jsx';

/** Shows a recipe photo stored locally, or a halftone plate with a drawing that suits the dish. */
export function RecipePhoto({ recipe, className = '', size = 'thumb' }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    let objectUrl = null;
    setUrl(null);
    if (recipe?.photoId) {
      getPhoto(recipe.photoId).then((blob) => {
        if (!alive || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      });
    }
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [recipe?.photoId]);
  if (url) return <img className={`recipe-photo ${size} ${className}`} src={url} alt="" />;
  const tone = [...(recipe?.title || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 2;
  return (
    <span className={`recipe-photo placeholder tone-${tone} ${size} ${className}`} aria-hidden="true">
      <Spot name={spotForRecipe(recipe)} size={size === 'hero' ? 96 : 40} />
    </span>
  );
}

/** − n + control. */
export function Stepper({ value, onChange, min = 1, max = 100, label, unit = '' }) {
  const set = (n) => onChange(Math.max(min, Math.min(max, Math.round(Number(n) || min))));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="btn icon" onClick={() => set(value - 1)} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
        <Icon name="minus" />
      </button>
      <input type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => set(e.target.value)} aria-label={label} />
      {unit && <span className="stepper-unit">{unit}</span>}
      <button type="button" className="btn icon" onClick={() => set(value + 1)} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

/** Original / Metric / US units segmented control. */
export function UnitToggle({ value, onChange, allowOriginal = true }) {
  const opts = [...(allowOriginal ? [['original', 'As written']] : []), ['metric', 'Metric'], ['us', 'US']];
  return (
    <div className="seg" role="group" aria-label="Units">
      {opts.map(([v, label]) => (
        <button key={v} type="button" aria-pressed={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** ‹ Week of … › with a "This week" shortcut. */
export function WeekSwitcher({ week, currentWeek, onChange }) {
  return (
    <div className="week-switcher">
      <button type="button" className="btn icon" onClick={() => onChange(addDays(week, -7))} aria-label="Previous week">
        <Icon name="chevron-left" />
      </button>
      <h2 className="week-label" aria-live="polite">{weekLabel(week)}</h2>
      <button type="button" className="btn icon" onClick={() => onChange(addDays(week, 7))} aria-label="Next week">
        <Icon name="chevron-right" />
      </button>
      {week !== currentWeek && (
        <button type="button" className="btn small" onClick={() => onChange(currentWeek)}>Back to this week</button>
      )}
    </div>
  );
}
