import { normalize } from './match.mjs';

// Which character a repository belongs to. Weighted so a repo named after her wins over
// one that merely mentions her in the README: the name is a deliberate choice, a README
// mention often is not.
const WEIGHTS = { name: 5, owner: 3, desc: 3, topics: 3, readme: 1 };

function hits(haystack, terms) {
  if (!haystack) return 0;
  const text = normalize(haystack);
  let n = 0;
  for (const term of terms) {
    const needle = normalize(term);
    if (needle && text.includes(needle)) n += 1;
  }
  return n;
}

export function scoreCharacter(entry, character, readmeText) {
  const terms = [character.id, character.zh, character.en].concat(character.aliases || []).filter(Boolean);
  // The owner is a deliberate choice too: an org called luotianyi-dev publishes about her.
  const owner = entry.owner || String(entry.full_name || '').split('/')[0] || '';
  return (
    hits(entry.name || String(entry.full_name || '').split('/')[1], terms) * WEIGHTS.name +
    hits(owner, terms) * WEIGHTS.owner +
    hits(entry.desc || '', terms) * WEIGHTS.desc +
    hits((entry.topics || []).join(' '), terms) * WEIGHTS.topics +
    hits(readmeText || '', terms) * WEIGHTS.readme
  );
}

/**
 * Pick the owning character. Ties resolve to roster order, which is stable and
 * reviewable; 'other' is only returned when nothing matched at all.
 */
// A single README mention is not enough to claim a repo for a character: a Vsinger-wide
// project mentions all six in passing. Requiring 3 means the name, description, topics or
// owner has to point at her, or the README has to mention her repeatedly.
export const MIN_CHARACTER_SCORE = 3;

export function assignCharacter(entry, charactersConfig, readmeText) {
  const roster = (charactersConfig && charactersConfig.characters) || [];
  let best = null;
  let tied = false;
  for (const c of roster) {
    const score = scoreCharacter(entry, c, readmeText);
    if (score < MIN_CHARACTER_SCORE) continue;
    if (!best || score > best.score) { best = { id: c.id, score }; tied = false; }
    else if (score === best.score) tied = true;
  }
  // A tie means we cannot tell which character owns the repo -- e.g. a Vsinger-wide gacha
  // plugin that names three characters equally. "other" is the honest answer.
  if (best && !tied) return best.id;
  return (charactersConfig && charactersConfig.other && charactersConfig.other.id) || 'other';
}

export function characterById(charactersConfig, id) {
  const roster = (charactersConfig && charactersConfig.characters) || [];
  const hit = roster.find((c) => c.id === id);
  if (hit) return hit;
  if (charactersConfig && charactersConfig.other && charactersConfig.other.id === id) return charactersConfig.other;
  if (charactersConfig && charactersConfig.general && charactersConfig.general.id === id) return charactersConfig.general;
  return null;
}

export function allCharacterIds(charactersConfig) {
  const roster = (charactersConfig && charactersConfig.characters) || [];
  const ids = roster.map((c) => c.id);
  if (charactersConfig && charactersConfig.other) ids.push(charactersConfig.other.id);
  if (charactersConfig && charactersConfig.general) ids.push(charactersConfig.general.id);
  return ids;
}