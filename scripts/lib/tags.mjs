import { normalize } from './match.mjs';

export const MIN_TAGS = 2;
export const MAX_TAGS = 5;

function orderOf(tagsConfig, id) {
  const t = (tagsConfig.tags || []).find((x) => x.id === id);
  return t ? t.order : 999;
}

function validIds(tagsConfig) {
  return new Set((tagsConfig.tags || []).map((t) => t.id));
}

/**
 * Assign 2-5 tags to an entry, deterministically.
 *
 * Order matters because the first tag is the entry's primary grouping:
 *   1. data/tags.manual.json wins outright when it names this repo
 *   2. the entry's category is always the first tag
 *   3. keyword matches against name + description + topics, in tag order
 *   4. pad with 'other' when still under MIN_TAGS
 *   5. truncate to MAX_TAGS by tag order
 */
export function assignTags(entry, tagsConfig, manual) {
  const valid = validIds(tagsConfig);
  const manualEntry = (manual && manual[String(entry.full_name).toLowerCase()]) || null;
  if (manualEntry && Array.isArray(manualEntry) && manualEntry.length >= MIN_TAGS) {
    const picked = manualEntry.filter((t) => valid.has(t)).slice(0, MAX_TAGS);
    if (picked.length >= MIN_TAGS) return picked;
  }

  const picked = [];
  const add = (id) => {
    if (picked.length >= MAX_TAGS) return;
    if (!valid.has(id) || picked.includes(id)) return;
    picked.push(id);
  };

  if (entry.category) add(entry.category);

  const haystack = normalize([
    entry.full_name || '',
    entry.desc || '',
    (entry.topics || []).join(' ')
  ].join(' '));

  const matched = [];
  for (const tag of tagsConfig.tags || []) {
    if (!tag.keywords || !tag.keywords.length) continue;
    for (const kw of tag.keywords) {
      const needle = normalize(kw);
      if (needle && haystack.includes(needle)) { matched.push(tag); break; }
    }
  }
  matched.sort((a, b) => a.order - b.order);
  for (const tag of matched) add(tag.id);

  if (picked.length < MIN_TAGS) add('other');
  // Sort the tail but keep the category first: it is the entry's primary grouping and the
  // README relies on it staying in position 0.
  const primary = picked.length ? [picked[0]] : [];
  const rest = picked.slice(1).sort((a, b) => orderOf(tagsConfig, a) - orderOf(tagsConfig, b));
  return primary.concat(rest);
}

export function validateTags(entry, tagsConfig) {
  const valid = validIds(tagsConfig);
  const problems = [];
  const tags = entry.tags || [];
  if (tags.length < MIN_TAGS) problems.push('needs at least ' + MIN_TAGS + ' tags');
  if (tags.length > MAX_TAGS) problems.push('has ' + tags.length + ' tags, max ' + MAX_TAGS);
  for (const t of tags) if (!valid.has(t)) problems.push('unknown tag ' + t);
  return problems;
}