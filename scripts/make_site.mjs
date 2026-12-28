// Shrinks the site's own code in the public copy (called by scripts/make_site.sh): every script file, every script inside
// a page, and the comments of pages and style sheets. Names shared between scripts of a page are kept, because pages call them.
// It stops with an error, and nothing is published, when a script does not shrink cleanly.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(path.join(process.env.TERSER_FROM || process.cwd(), 'x.js')); const { minify } = req('terser');
const out = process.argv[2]; if (!out) { console.error('usage: make_site.mjs <folder>'); process.exit(2); }
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]);
const opt = { compress: true, mangle: true, format: { comments: false } };   // no "toplevel": globals keep their names
const css = t => t.replace(/("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\([^)]*\))|\/\*[\s\S]*?\*\//g, (m, keep) => keep || '');
let n = 0, inl = 0, bad = [], before = 0, after = 0;
const js = async (code, where) => { try { return (await minify(code, opt)).code; } catch (e) { bad.push(where + ': ' + e.message); return code; } };
for (const f of files(out)) {
  const r = path.relative(out, f).split(path.sep).join('/'); if (/(^|\/)lib\//.test(r) || /\.min\.(js|css)$/.test(r)) continue;
  const ext = path.extname(f); if (!['.js', '.css', '.html'].includes(ext)) continue;
  const t = fs.readFileSync(f, 'utf8'); let u = t;
  if (ext === '.js') { u = await js(t, r); n++; }
  else if (ext === '.css') u = css(t);
  else {
    const parts = t.split(/(<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<(?:pre|textarea)\b[^>]*>[\s\S]*?<\/(?:pre|textarea)>)/i);
    u = ''; let k = 0;
    for (const p of parts) {
      let m;
      if (p.startsWith('<!--') && p.endsWith('-->')) continue;
      if ((m = p.match(/^(<script\b([^>]*)>)([\s\S]*?)(<\/script>)$/i)) && m[3].trim() && !/\bsrc=|json|importmap|text\/template/i.test(m[2])) { k++; inl++; u += m[1] + await js(m[3], r + ' script ' + k) + m[4]; }
      else if ((m = p.match(/^(<style\b[^>]*>)([\s\S]*?)(<\/style>)$/i))) u += m[1] + css(m[2]) + m[3];
      else u += p;
    }
  }
  before += Buffer.byteLength(t); after += Buffer.byteLength(u); if (u !== t) fs.writeFileSync(f, u);
}
// The offline copy (sw.js) checks each file against a stamp of its content (SUM, in the order of PRE): the stamps are taken again from the
// shrunk files. Without this no page or script would be kept for work without internet.
{
  const { createHash } = await import('node:crypto'); const f = path.join(out, 'sw.js'); let s = fs.readFileSync(f, 'utf8');
  const src = fs.readFileSync('sw.js', 'utf8'), list = k => JSON.parse(src.match(new RegExp('^const ' + k + '=(\\[.*?\\]);?$', 'm'))[1]);
  const PRE = list('PRE'), SUM = list('SUM'); if (PRE.length !== SUM.length) throw new Error('sw.js: PRE and SUM differ in length');
  const stamp = b => createHash('sha1').update(b).digest('hex').slice(0, 8);
  const at = (root, u) => { const p = u.split('?')[0]; return path.join(root, p.endsWith('/') ? p + 'index.html' : p); };
  let changed = 0;
  const now = PRE.map((u, i) => { if (!/^[0-9a-f]{8}$/.test(SUM[i])) return SUM[i];
    if (stamp(fs.readFileSync(at('.', u))) !== SUM[i]) throw new Error('sw.js is older than ' + u + ': run scripts/build_pages.py first');
    const h = stamp(fs.readFileSync(at(out, u))); if (h !== SUM[i]) changed++; return h; });
  s = src.replace(/^const SUM=\[.*?\];?$/m, 'const SUM=' + JSON.stringify(now) + ';'); fs.writeFileSync(f, (await minify(s, opt)).code);
  console.log(`offline stamps: ${PRE.length}, taken again: ${changed}`);
}
console.log(`${n} script files, ${inl} scripts inside pages; pages, scripts and styles ${(before / 1e6).toFixed(2)} MB -> ${(after / 1e6).toFixed(2)} MB`);
if (bad.length) { console.error('not shrunk:\n' + bad.join('\n')); process.exit(1); }
