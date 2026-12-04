# FREAKISTAN: fast frontend + hidden API (Vercel)

## Folder structure
```
api/            serverless backend (Node, Vercel Functions)
  _lib.js         upstream fetch, parsing, guard
  feed.js         GET /api/feed   -> slim list of videos (page, search, tags, categories)
  terms.js        GET /api/terms  -> popular tags/categories for the chips
src/            frontend source
  index.html      9 KB (pehle 2.4 MB tha)
  style.css, app.js
  assets/         girl.bin (3D model), girl.jpg, three.min.js, gsap.min.js
build.mjs       src -> dist (files ke naam me hash, 1 saal cache)
vercel.json     build, region, cache + security headers
.env.example    environment variables
```

## Deploy (5 steps)
1. Is folder ko GitHub repo me push karo (ya `vercel` CLI se).
2. Vercel -> **Add New Project** -> repo select. Framework Preset: **Other** (baaki settings `vercel.json` se aa jaati hain).
3. **Settings -> Environment Variables** me daalo:
   - `UPSTREAM_URL` = `https://<tumhari-source-site>/wp-json/wp/v2`  (end me `/` nahi)
   - `UPSTREAM_KEY` = token (sirf agar chahiye, warna khaali)
4. Deploy.
5. Custom domain lagao to `ALLOWED_ORIGINS=your-domain.com` bhi daal do (optional).

Local test: `npm i -g vercel` -> `.env` banao (`.env.example` se) -> `vercel dev`.

## Kya fast hua
| | Pehle | Ab |
|---|---|---|
| Pehla HTML | 2.4 MB (1.6 MB gzip) | 9 KB (4 KB gzip) |
| Page chalane ke liye zaroori | ~2.4 MB + three.js + gsap | ~60 KB gzip (HTML + CSS + JS + gsap) |
| 3D (three.js + model, ~2 MB) | page block karta tha | page chalne ke **baad** load hota hai |
| Model decode | 1.4 MB base64 `atob` loop (main thread atakta tha) | seedha binary file |
| Feed | browser me 24 posts ka poora HTML + har post ki saari images download | server slim JSON deta hai (~20 KB), Vercel CDN cache karta hai |
| Card images | sab ek saath (background-image) | `loading="lazy"`, sirf jo screen ke paas ho, aur chhota size |
| Video duration | har video ka metadata download | sirf jis card pe hover karo |
| Loader | 1.6 s fixed intro | 0.8 s |
| Feed request | JS load hone ke baad | `<head>` me hi shuru, JS se pehle |
| Static files | har baar check | hash naam + `immutable` (dubara download nahi) |

**Weak phone / data-saver / kam RAM** par automatic "lite" mode:
blur (backdrop-filter) layers band, grain animation band, 3D 1x resolution aur 30 fps, aur jab player ya modal poori screen cover kare to 3D draw hi nahi hota. Data-saver ya <=2 GB RAM par 3D load hi nahi hota.

## API kitni private hai (sach)
- Source site ka URL aur token **sirf Vercel env vars** me hai. Browser, page source, DevTools Network, kahin nahi dikhta. Browser sirf `/api/feed` aur `/api/terms` dekhta hai.
- `/api` sirf tumhari apni site ke fetch ko jawab deta hai (same-origin check). Address bar me kholne, curl ya doosri site se call karne par 403.
- Ye check CDN cache hit par chalta nahi (cache hit me function chalta hi nahi), isliye ise **soft guard** samjho. Strong protection ke liye Vercel Dashboard -> Firewall me `/api/*` par rate limit lagao.
- **Limit:** video/image ki files (`.mp4`, `.jpg`) ka link browser ko milna hi padta hai, warna play nahi hogi. Matlab media wale host ka naam dikhega, API endpoints nahi. Poora chhupana ho to media apne CDN/storage (Cloudflare R2, Bunny) par rakho. Video ko Vercel se proxy mat karna, bandwidth bahut mehenga padega.

## Ek aur tip
Source WordPress site par cache plugin (LiteSpeed / WP Rocket) aur REST ke liye object cache lagao. Vercel CDN pehli request ke baad cache serve karta hai, par cache miss par source ki speed hi chalti hai.
