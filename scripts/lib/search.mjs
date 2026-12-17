// Client-side search for the Pages site. Kept dependency-free and pure so it can be
// unit-tested in Node and shipped to the browser unchanged.

export function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();
}

/** True when every character of `needle` appears in `hay` in order. */
export function subsequence(needle, hay) {
  let i = 0;
  for (const ch of hay) {
    if (ch === needle[i]) i += 1;
    if (i >= needle.length) return true;
  }
  return needle.length === 0;
}

export function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

function scoreToken(token, item) {
  const name = normalize(item.n);
  const desc = normalize(item.d);
  const tags = normalize((item.t || []).join(' '));
  const chars = normalize(item.c || '');
  if (name.startsWith(token)) return 100;
  if (name.includes(token)) return 80;
  if (tags.includes(token)) return 60;
  if (chars.includes(token)) return 50;
  if (desc.includes(token)) return 40;
  // Fuzzy only kicks in when nothing matched exactly, and only for longer tokens, so a
  // two-letter query cannot turn into a flood of unrelated hits.
  if (token.length >= 4 && subsequence(token, name)) return 20;
  if (token.length >= 4 && editDistance(token, name) <= 1) return 15;
  return 0;
}

/**
 * Search over {n,d,t,c,s,u} records. All tokens must match (AND).
 * Empty query returns everything sorted by stars, so the page is useful without JS input.
 */
export function search(items, query) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (!tokens.length) return items.slice().sort((a, b) => (b.s || 0) - (a.s || 0));
  const scored = [];
  for (const item of items) {
    let total = 0;
    let ok = true;
    for (const token of tokens) {
      const s = scoreToken(token, item);
      if (s === 0) { ok = false; break; }
      total += s;
    }
    if (ok) scored.push({ item, total });
  }
  scored.sort((a, b) => (b.total - a.total) || ((b.item.s || 0) - (a.item.s || 0)) || String(a.item.n).localeCompare(String(b.item.n)));
  return scored.map((x) => x.item);
}

export function filterBy(items, filters) {
  const f = filters || {};
  let out = items;
  if (f.tag) out = out.filter((i) => (i.t || []).includes(f.tag));
  if (f.char) out = out.filter((i) => (i.c || '') === f.char);
  return out;
}