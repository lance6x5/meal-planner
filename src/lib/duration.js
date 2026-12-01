// Cooking durations: ISO 8601 ("PT1H30M", "P0DT0H20M") from schema.org, and loose text ("1 hr 15 mins").

const ISO_RE = /^P(?:(\d+(?:[.,]\d+)?)Y)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)W)?(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i;

const num = (s) => (s ? Number(String(s).replace(',', '.')) : 0);

/**
 * Parse an ISO 8601 duration into whole minutes. Returns null if it isn't one.
 * Years and months are approximated (365 and 30 days); nobody simmers that long.
 */
export function parseIsoDuration(value) {
  const s = String(value ?? '').trim();
  if (!s || s === 'P' || s === 'PT') return null;
  const m = ISO_RE.exec(s);
  if (!m) return null;
  const [, y, mo, w, d, h, mi, sec] = m.map(num);
  const minutes = y * 525600 + mo * 43200 + w * 10080 + d * 1440 + h * 60 + mi + sec / 60;
  return Number.isFinite(minutes) ? Math.round(minutes) : null;
}

/** Parse loose text like "1 hr 15 mins", "45 minutes", "1 1/2 hours", "90". */
export function parseTextDuration(value) {
  const s = String(value ?? '').toLowerCase().replace(/½/g, ' 1/2').trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return Number(s);
  let total = 0;
  let found = false;
  const re = /(\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?|s|secs?|seconds?)\b/g;
  let m;
  while ((m = re.exec(s))) {
    found = true;
    const parts = m[1].split(/\s+/);
    let n = 0;
    for (const p of parts) n += p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : num(p);
    const u = m[2][0];
    total += u === 'd' ? n * 1440 : u === 'h' ? n * 60 : u === 's' ? n / 60 : n;
  }
  return found ? Math.round(total) : null;
}

/** ISO first, then text. */
export function parseDuration(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  return parseIsoDuration(value) ?? parseTextDuration(value);
}

/** 75 -> "1 h 15 min" */
export function formatMinutes(min) {
  const n = Number(min);
  if (!(n > 0)) return '';
  const h = Math.floor(n / 60);
  const m = Math.round(n % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
