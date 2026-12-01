import { describe, it, expect } from 'vitest';
import { encodeList, decodeList, shareUrl, MAX_SHARE_ITEMS } from '../src/lib/share.js';

const groups = [
  { aisle: 'Produce', items: [{ name: 'Onion', amount: '3' }, { name: 'Jalapeño 🌶', amount: '2' }] },
  { aisle: 'Dairy & eggs', items: [{ name: 'Milk', amount: '4 cups' }] }
];

describe('share list via URL hash', () => {
  it('round-trips a list, including non-ASCII text', () => {
    const data = encodeList({ title: 'Week of 30 Nov', groups });
    expect(data).toMatch(/^[A-Za-z0-9+\-$]+$/); // URI-safe, no "/" so it fits in one hash segment
    const back = decodeList(data);
    expect(back.title).toBe('Week of 30 Nov');
    expect(back.groups).toEqual(groups);
  });

  it('rejects malformed or foreign payloads', () => {
    expect(decodeList('')).toBeNull();
    expect(decodeList('%%%')).toBeNull();
    expect(decodeList(null)).toBeNull();
    expect(decodeList('x'.repeat(70000))).toBeNull();
  });

  it('caps the number of items', () => {
    const many = [{ aisle: 'Other', items: Array.from({ length: MAX_SHARE_ITEMS + 50 }, (_, i) => ({ name: `Item ${i}` })) }];
    expect(decodeList(encodeList({ groups: many })).groups[0].items).toHaveLength(MAX_SHARE_ITEMS);
  });

  it('builds links that keep the data in the hash', () => {
    expect(shareUrl('abc', 'https://lance6x5.github.io/meal-planner/')).toBe('https://lance6x5.github.io/meal-planner/#/shared/abc');
  });
});
