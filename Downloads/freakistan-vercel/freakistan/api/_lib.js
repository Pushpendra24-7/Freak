'use strict';
/* Shared helpers for the serverless API.
   The real data source (UPSTREAM_URL / UPSTREAM_KEY) lives ONLY in Vercel environment variables:
   the browser never sees it, and neither does the page source. */

const UP = (process.env.UPSTREAM_URL || '').replace(/\/+$/, '');   // e.g. https://example.com/wp-json/wp/v2
const KEY = process.env.UPSTREAM_KEY || '';
const ALLOW = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
let ORIGIN = 'https://invalid.invalid';
try { ORIGIN = new URL(UP).origin; } catch (e) {}

class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}

/* ---------- upstream fetch (timeout + one retry) ---------- */
async function upstream(path, params, tries = 2) {
  if (!UP) throw new HttpError(500, 'UPSTREAM_URL is not configured');
  const url = UP + path + '?' + new URLSearchParams(params).toString();
  let last;
  for (let i = 0; i < tries; i++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 8000);
    try {
      const r = await fetch(url, {
        signal: ac.signal,
        headers: {
          accept: 'application/json',
          'user-agent': 'Mozilla/5.0 (compatible; EdgeProxy/1.0)',
          ...(KEY ? { authorization: 'Bearer ' + KEY } : {})
        }
      });
      if (!r.ok) {
        let code = '';
        try { code = (await r.json()).code || ''; } catch (e) {}
        if (r.status >= 500 && i < tries - 1) { last = new HttpError(502, 'upstream ' + r.status); continue; }
        throw new HttpError(r.status === 400 ? 400 : 502, 'upstream ' + r.status, code);
      }
      return {
        json: await r.json(),
        pages: parseInt(r.headers.get('x-wp-totalpages') || '1', 10) || 1,
        total: parseInt(r.headers.get('x-wp-total') || '0', 10) || 0
      };
    } catch (e) {
      if (e instanceof HttpError) throw e;
      last = new HttpError(504, 'upstream unreachable');
    } finally { clearTimeout(timer); }
  }
  throw last || new HttpError(502, 'upstream failed');
}

/* ---------- soft guard: only our own pages may call the API ---------- */
function guard(req) {
  const h = req.headers;
  const host = String(h['x-forwarded-host'] || h.host || '').toLowerCase();
  const sfs = h['sec-fetch-site'];
  if (sfs) {                                           // every modern browser sends this
    if (h['sec-fetch-mode'] === 'navigate') return false;   // typing the /api URL in the address bar
    if (sfs === 'same-origin') return true;
    return false;
  }
  const o = h.origin || h.referer;                      // older browsers
  if (!o) return false;                                 // curl / scripts without any headers
  try { const oh = new URL(o).host.toLowerCase(); return oh === host || ALLOW.includes(oh); } catch (e) { return false; }
}

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

/* ---------- input cleaning ---------- */
const intIn = (v, min, max, def) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const intList = v => { v = String(v || ''); return /^\d+(,\d+){0,19}$/.test(v) ? v : ''; };

/* ---------- html helpers (no DOM on the server, plain regex) ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const decode = s => String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') {
    const c = (e[1] === 'x' || e[1] === 'X') ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    try { return String.fromCodePoint(c); } catch (x) { return m; }
  }
  const v = ENT[e.toLowerCase()]; return v === undefined ? m : v;
});
const text = s => decode(String(s || '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => {
  const m = tag.match(new RegExp('(?:^|[\\s"\'])' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
  return m ? decode(m[1] !== undefined ? m[1] : m[2]) : '';
};
function abs(u) {
  u = String(u || '').trim();
  if (!u || /^(data|blob|javascript):/i.test(u)) return '';
  try {
    const x = new URL(u.startsWith('//') ? 'https:' + u : u, ORIGIN);
    if (x.protocol !== 'https:' && x.protocol !== 'http:') return '';
    return x.href.replace(/'/g, '%27');
  } catch (e) { return ''; }
}
const JUNK = /logo|icon|avatar|gravatar|emoji|sprite|wp-includes|spinner|loading|minion/i;
const IMG_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i;
const VID_RE = /(?:src|href)\s*=\s*["']([^"']+\.(?:mp4|webm|m3u8|ogv)(?:\?[^"']*)?)["']/gi;
const baseKey = u => u.replace(/[?#].*$/, '').replace(/-(scaled|\d+x\d+)(?=\.\w+$)/i, '').toLowerCase();

function pickSrcset(set, minW) {
  if (!set) return '';
  const c = set.split(',').map(x => x.trim().split(/\s+/)).filter(a => a[0]).map(a => ({ u: a[0], w: parseInt(a[1], 10) || 0 }));
  if (!c.length) return '';
  c.sort((a, b) => a.w - b.w);
  return (c.find(x => x.w >= minW) || c[c.length - 1]).u;
}

/* one WordPress post  ->  the slim object the browser needs */
function normalize(p) {
  const raw = (p.content && p.content.rendered) || '';

  const v = [];
  let m;
  VID_RE.lastIndex = 0;
  while ((m = VID_RE.exec(raw))) { const u = abs(decode(m[1])); if (u && !v.includes(u)) v.push(u); }

  const photoMap = new Map();
  (raw.match(/<img\b[^>]*>/gi) || []).forEach(tag => {
    const s = abs(attr(tag, 'data-src') || attr(tag, 'data-lazy-src') || attr(tag, 'src'));
    if (!s) return;
    let path = s; try { path = new URL(s).pathname; } catch (e) {}
    if (!IMG_EXT.test(path) || JUNK.test(s)) return;
    const w = parseInt(attr(tag, 'width'), 10) || 0;
    if (w && w < 150) return;
    const thumb = abs(pickSrcset(attr(tag, 'srcset') || attr(tag, 'data-srcset'), 400)) || s;
    const k = baseKey(s), prev = photoMap.get(k);
    if (!prev || s.length > prev.full.length) photoMap.set(k, { full: s, thumb });
  });
  const photos = [...photoMap.values()].slice(0, 60);

  /* cover image: smallest size that is still sharp at card size, big one for the modal */
  const emb = p._embedded || {};
  const fm = emb['wp:featuredmedia'] && emb['wp:featuredmedia'][0];
  let i = '', l = '';
  if (fm && fm.source_url) {
    const md = fm.media_details || {};
    const cands = Object.values(md.sizes || {}).filter(s => s && s.source_url)
      .map(s => ({ u: s.source_url, w: s.width || 0, h: s.height || 0 }));
    cands.push({ u: fm.source_url, w: md.width || 99999, h: md.height || 99999 });
    cands.sort((a, b) => a.w - b.w);
    const thumb = cands.find(c => c.h >= 360) || cands[cands.length - 1];
    const big = cands.find(c => c.w >= 700) || cands[cands.length - 1];
    i = abs(thumb.u); l = abs(big.u);
  }
  if (!i && photos[0]) { i = photos[0].thumb; l = photos[0].full; }

  const terms = [];
  (emb['wp:term'] || []).forEach(grp => (grp || []).forEach(x => {
    if (!x || !x.id || !x.name) return;
    const k = x.taxonomy === 'category' ? 'c' : x.taxonomy === 'post_tag' ? 't' : null;
    if (!k) return;
    const name = text(x.name);
    if (!name || /^uncategori[sz]ed$/i.test(name)) return;
    if (terms.length < 12) terms.push([k, x.id, name]);
  }));

  const out = { id: p.id, t: text(p.title && p.title.rendered) || 'Untitled' };
  if (i) out.i = i;
  if (l) out.l = l;
  if (v.length) out.v = v.slice(0, 12);
  if (photos.length) { out.p = photos.map(x => x.full); out.pt = photos.map(x => x.thumb); }
  if (p.categories && p.categories.length) out.c = p.categories;
  if (p.tags && p.tags.length) out.g = p.tags;
  if (terms.length) out.m = terms;
  return out;
}

module.exports = { upstream, guard, send, HttpError, intIn, intList, normalize, text };
