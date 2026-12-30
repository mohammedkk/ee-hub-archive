// Shrinks the public copy of the site (scripts/make_site.sh): every script file, sw.js, and the scripts and styles written inside the pages.
// Names seen by other files or by onclick="…" stay as they are (toplevel is off). Whatever does not shrink cleanly is kept as it is and counted.
//   node scripts/minify_site.mjs <folder>
import {readFileSync, writeFileSync, readdirSync} from "node:fs";
import {join, relative} from "node:path";
import {minify} from "terser";
const dir = process.argv[2], skip = /(^|\/)(lib|pdfjs)\/|\.min\.m?js$/, OPT = {compress: {passes: 1}, mangle: true, format: {comments: false, inline_script: true}};
const walk = d => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const js = async (s, module) => { const r = await minify(s, {...OPT, module: false, toplevel: false, ...(module ? {parse: {module: true}} : {})}); return r.code || (s.trim() ? null : ""); };
let files = 0, blocks = 0, before = 0, after = 0; const kept = [];
export const page = async (html, name = "") => { let out = "", at = 0;
  // scripts, styles, texts kept word for word, and comments: found in one pass, so a "<!--" inside a script is never taken for a comment
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>|<(style|pre|textarea)\b[^>]*>[\s\S]*?<\/\3>|<!--(?!\[if)[\s\S]*?-->/gi)) { out += html.slice(at, m.index); at = m.index + m[0].length;
    if (m[0].startsWith("<!--")) continue;
    const type = m[1] === undefined ? null : ((/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1]) || [])[1] || "").toLowerCase();
    if (type === null || /\bsrc\s*=/i.test(m[1]) || !m[2].trim() || !/^(|module|(text|application)\/javascript)$/.test(type)) { out += m[0]; continue; }
    try { const c = await js(m[2], type === "module"); if (c === null || /<\/script/i.test(c)) throw new Error("not clean"); out += `<script${m[1]}>${c}</script>`; blocks++; } catch (e) { kept.push(name + " (inside)"); out += m[0]; } }
  return out + html.slice(at); };
if (dir) { for (const f of walk(dir)) { const n = relative(dir, f); if (skip.test(n) || !/\.(js|html)$/.test(n)) continue; const s = readFileSync(f, "utf8"); let o = s;
    if (n.endsWith(".js")) { try { const c = await js(s); if (c) { o = c; files++; } else kept.push(n); } catch (e) { kept.push(n); } } else o = await page(s, n);
    before += s.length; after += o.length; if (o !== s) writeFileSync(f, o); }
  console.log(`minified ${files} scripts and ${blocks} scripts inside pages, ${Math.round(before / 1024)} → ${Math.round(after / 1024)} KB; kept as they were: ${kept.length ? kept.join(", ") : "none"}`); }
