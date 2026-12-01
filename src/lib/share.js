// Share a grocery list as a link. The list is compressed with lz-string into the URL *hash*
// (#/shared/<data>), which browsers never send to a server: opening the link decodes it on the device,
// and it works offline once the app is cached.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

export const SHARE_VERSION = 1;
export const MAX_SHARE_ITEMS = 300;
const MAX_ENCODED = 60000; // keep links well under browser URL limits

/**
 * Encode a list.
 * @param {{ title?: string, groups: { aisle: string, items: { name: string, amount?: string }[] }[] }} list
 * @returns {string} URI-safe payload
 */
export function encodeList({ title = '', groups }) {
  const items = [];
  for (const g of groups || []) {
    for (const it of g.items || []) {
      if (items.length >= MAX_SHARE_ITEMS) break;
      items.push([String(it.name || '').slice(0, 120), String(it.amount || '').slice(0, 60), String(g.aisle || '').slice(0, 40)]);
    }
  }
  const payload = JSON.stringify({ v: SHARE_VERSION, t: String(title || '').slice(0, 80), i: items });
  return compressToEncodedURIComponent(payload);
}

/**
 * Decode a payload from a shared link. Returns null for anything malformed.
 * @returns {{ title: string, groups: { aisle: string, items: { name: string, amount: string }[] }[] } | null}
 */
export function decodeList(data) {
  try {
    if (typeof data !== 'string' || !data || data.length > MAX_ENCODED) return null;
    const json = decompressFromEncodedURIComponent(data);
    if (!json) return null;
    const obj = JSON.parse(json);
    if (!obj || obj.v !== SHARE_VERSION || !Array.isArray(obj.i)) return null;
    const groups = [];
    const byAisle = new Map();
    for (const row of obj.i.slice(0, MAX_SHARE_ITEMS)) {
      if (!Array.isArray(row)) continue;
      const name = String(row[0] ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!name) continue;
      const amount = String(row[1] ?? '').slice(0, 60);
      const aisle = String(row[2] ?? '').trim().slice(0, 40) || 'Other';
      if (!byAisle.has(aisle)) {
        const g = { aisle, items: [] };
        byAisle.set(aisle, g);
        groups.push(g);
      }
      byAisle.get(aisle).items.push({ name, amount });
    }
    return { title: String(obj.t ?? '').slice(0, 80), groups };
  } catch {
    return null;
  }
}

/** Full share URL for the current site. */
export function shareUrl(payload, base = typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '') {
  return `${base}#/shared/${payload}`;
}

export function fitsInLink(payload) {
  return payload.length <= MAX_ENCODED;
}
