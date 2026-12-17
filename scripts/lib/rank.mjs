// The ranking rules live here and nowhere else. Both the README renderer and the tag
// documents call these, so "the 5th recommended item" cannot drift between two files.

export const RECOMMEND_COUNT = 5;
export const RANK_RENDER_LIMIT = 100;

function byStars(a, b) {
  const d = Number(b.stars || 0) - Number(a.stars || 0);
  if (d !== 0) return d;
  return String(a.full_name).localeCompare(String(b.full_name));
}

export function sortByStars(entries) {
  return entries.slice().sort(byStars);
}

/**
 * Split a catalog into the five README sections.
 *
 * featured    -- human-curated, listed only
 * recommended -- non-featured with stars > 0, top 5, numbered 1..n
 * ranked      -- everything else, numbered by its 1-based position in the pool
 *                (so the first ranked item is #6 even when fewer than 5 were recommended)
 * rest        -- beyond RANK_RENDER_LIMIT, rendered to a separate document
 */
export function buildRanking(entries, featuredNames, options) {
  const opts = options || {};
  const recommendCount = opts.recommendCount === undefined ? RECOMMEND_COUNT : opts.recommendCount;
  const limit = opts.limit === undefined ? RANK_RENDER_LIMIT : opts.limit;
  const featuredSet = new Set((featuredNames || []).map((n) => String(n).toLowerCase()));

  const featured = sortByStars(entries.filter((e) => featuredSet.has(String(e.full_name).toLowerCase())));
  const pool = sortByStars(entries.filter((e) => !featuredSet.has(String(e.full_name).toLowerCase())));

  const withStars = pool.filter((e) => Number(e.stars || 0) > 0);
  const recommended = withStars.slice(0, recommendCount).map((e, i) => ({ entry: e, rank: i + 1 }));
  // Numbering follows the pool position, and the split is by how many were ACTUALLY
  // recommended rather than by the configured 5. A catalog with only 2 starred repos
  // must still show its third entry, at #3 -- not drop it because 3 <= 5.
  const numbered = pool.map((e, i) => ({ entry: e, rank: i + 1 }));
  const rankedAll = numbered.slice(recommended.length);

  const complete = recommended.concat(rankedAll);
  const visible = complete.slice(0, limit);
  return {
    featured,
    recommended,
    ranked: visible.slice(recommended.length),
    all: complete,
    rest: complete.slice(limit),
    total: entries.length
  };
}

/** Entries carrying a given tag, ordered by stars. */
export function byTag(entries, tagId) {
  return sortByStars(entries.filter((e) => (e.tags || []).includes(tagId)));
}

/** Counts per tag, for the TAGS overview page. */
export function tagCounts(entries) {
  const counts = new Map();
  for (const e of entries) {
    for (const t of e.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return counts;
}