// Zero-dependency build: src/ -> dist/
// Every file under /assets gets a content hash in its name, so the browser can cache it forever
// ("immutable") and a new deploy automatically busts the cache.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname, basename } from 'node:path';

const SRC = 'src', OUT = 'dist';
const hash = buf => createHash('sha1').update(buf).digest('hex').slice(0, 10);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });

const map = {};                                   // '/assets/girl.bin' -> '/assets/girl.1a2b3c4d5e.bin'
const emit = (name, buf, publicName) => {
  const ext = extname(name), stem = basename(name, ext);
  const out = `${stem}.${hash(buf)}${ext}`;
  writeFileSync(join(OUT, 'assets', out), buf);
  map[publicName] = '/assets/' + out;
};
const rewrite = (str) => Object.entries(map).reduce((s, [from, to]) => s.split(from).join(to), str);

// 1) binary / library assets
for (const f of readdirSync(join(SRC, 'assets'))) emit(f, readFileSync(join(SRC, 'assets', f)), '/assets/' + f);

// 2) css + js (may point at assets)
emit('style.css', Buffer.from(rewrite(readFileSync(join(SRC, 'style.css'), 'utf8'))), '/style.css');
emit('app.js', Buffer.from(rewrite(readFileSync(join(SRC, 'app.js'), 'utf8'))), '/app.js');

// 3) html
writeFileSync(join(OUT, 'index.html'), rewrite(readFileSync(join(SRC, 'index.html'), 'utf8')));

// 4) plain files
for (const f of ['robots.txt']) { try { copyFileSync(join(SRC, f), join(OUT, f)); } catch {} }

console.log('built ->', OUT);
for (const [k, v] of Object.entries(map)) console.log('  ', k.padEnd(22), '->', v);
