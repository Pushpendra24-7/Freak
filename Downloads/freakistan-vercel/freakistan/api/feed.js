'use strict';
const { upstream, guard, send, intIn, intList, normalize } = require('./_lib');

const EMBED = { _embed: 'wp:featuredmedia,wp:term', _fields: 'id,title,content,categories,tags,_embedded' };

async function fetchPosts(params, page) {
  try {
    return await upstream('/posts', params);
  } catch (e) {
    if (e.code === 'rest_post_invalid_page_number') return { json: [], pages: Math.max(0, page - 1), total: 0 };  // past the last page
    if (e.status === 400) {                                           // very old WordPress: no _fields / partial _embed
      const p = { ...params }; delete p._fields; p._embed = '1';
      return await upstream('/posts', p);
    }
    throw e;
  }
}

/* videos whose TAG matches the search words (e.g. searching "drama" also finds everything tagged Drama) */
async function tagMatches(search, per) {
  const t = await upstream('/tags', { search, per_page: 3, _fields: 'id' });
  const ids = (t.json || []).map(x => x.id).filter(Number.isInteger);
  if (!ids.length) return [];
  const r = await fetchPosts({ per_page: per, page: 1, tags: ids.join(','), ...EMBED }, 1);
  return r.json || [];
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method_not_allowed' });
  if (!guard(req)) return send(res, 403, { error: 'forbidden' });

  const q = new URL(req.url, 'http://local').searchParams;
  const page = intIn(q.get('page'), 1, 500, 1);
  const per = intIn(q.get('per'), 1, 30, 24);
  const search = (q.get('search') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const tags = intList(q.get('tags'));
  const categories = intList(q.get('categories'));
  const exclude = intList(q.get('exclude'));

  const params = { per_page: per, page, ...EMBED };
  if (search) params.search = search;
  if (tags) params.tags = tags;
  if (categories) params.categories = categories;
  if (exclude) params.exclude = exclude;

  try {
    const extraP = (search.length >= 2 && page === 1) ? tagMatches(search, per).catch(() => []) : Promise.resolve([]);
    const [main, extra] = await Promise.all([fetchPosts(params, page), extraP]);

    const seen = new Set(), items = [];
    for (const p of [...(main.json || []), ...extra]) {
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      items.push(normalize(p));
    }
    const cache = search
      ? 'public, max-age=30, s-maxage=300, stale-while-revalidate=3600'
      : 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400';
    return send(res, 200, { items, page, pages: main.pages, total: main.total }, cache);
  } catch (e) {
    return send(res, e.status === 504 ? 504 : 502, { error: 'upstream_unavailable' });
  }
};
