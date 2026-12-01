// Tiny, dependency-free HTML helpers that also run in plain Node (for tests).
// Used only on text the user pasted; the result is always rendered as text by React, never as HTML.

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', frac13: '⅓',
  frac23: '⅔', frac18: '⅛', times: '×', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', aacute: 'á',
  iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', ccedil: 'ç', uuml: 'ü', ouml: 'ö', auml: 'ä', copy: '©',
  reg: '®', trade: '™', bull: '•', middot: '·', minus: '−', shy: ''
};

/** Decode HTML entities (named, decimal and hex). Unknown entities are left as-is. */
export function decodeEntities(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    const v = NAMED[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

/** Strip tags and decode entities, collapsing whitespace: "<p>Mix &amp; stir</p>" -> "Mix & stir". */
export function cleanText(s) {
  return decodeEntities(
    String(s ?? '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert an HTML document or fragment to plain text lines, keeping block structure
 * (paragraphs, list items, headings and line breaks become new lines). Scripts and styles are removed.
 */
export function htmlToText(html) {
  const s = String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|tr|section|article|header|footer|blockquote|figure|figcaption|table|dt|dd)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '');
  return decodeEntities(s)
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join('\n')
    .trim();
}

/** Looks like HTML rather than plain text? */
export function looksLikeHtml(s) {
  return /<(html|body|div|p|li|script|span|section|article|ul|ol|h[1-6])\b[^>]*>/i.test(String(s ?? ''));
}
