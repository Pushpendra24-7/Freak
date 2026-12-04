'use strict';
const { upstream, guard, send, text } = require('./_lib');

/* most popular tags + categories, merged and de-duplicated, for the category chips */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method_not_allowed' });
  if (!guard(req)) return send(res, 403, { error: 'forbidden' });

  const get = async kind => {
    try {
      const r = await upstream('/' + kind, { per_page: 40, orderby: 'count', order: 'desc', hide_empty: 'true', _fields: 'id,name,count' });
      return (r.json || []).map(x => ({ k: kind, id: x.id, name: text(x.name), count: x.count || 0 }));
    } catch (e) { return []; }
  };

  try {
    const all = (await Promise.all([get('tags'), get('categories')])).flat()
      .filter(x => x.name && x.name.length > 1 && x.count > 0 && !/^uncategori[sz]ed$/i.test(x.name))
      .sort((a, b) => b.count - a.count);
    const by = new Map();
    all.forEach(x => { const k = x.name.toLowerCase(); if (!by.has(k)) by.set(k, x); });
    return send(res, 200, [...by.values()].slice(0, 24), 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
  } catch (e) {
    return send(res, 502, { error: 'upstream_unavailable' });
  }
};
