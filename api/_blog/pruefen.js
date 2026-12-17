// Checks every article the way the website reads it. Run before each push:
//   npm ci && node api/_blog/pruefen.js
// Exit 1 as soon as one article would not appear or points to a missing file.
const fs = require('fs');
const path = require('path');
const { renderArticle, renderSitemap } = require('./render.js');

const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(__dirname, 'artikel');
const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.json'), 'utf8'));
const pages = new Set(site.PAGES.map(p => p.path).concat('/blog'));
const far = new Date('2999-01-01');
const slugs = new Map();
let errors = 0;
const fail = (f, m) => { errors++; console.log('FEHLER  ', f + ':', m); };

for (const f of fs.readdirSync(DIR).filter(n => n.endsWith('.md') && !n.startsWith('.'))) {
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8');
  const get = k => ((raw.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')) || [])[1] || '').trim().replace(/^"(.*)"$/, '$1');
  const slug = get('slug');
  if (slug + '.md' !== f) fail(f, `Dateiname und slug (${slug}) sind verschieden`);
  if (slugs.has(slug)) fail(f, 'slug doppelt: ' + slugs.get(slug));
  slugs.set(slug, f);
  const html = renderArticle(slug, far);
  if (!html) { fail(f, 'wird nicht angezeigt: title, description, slug oder erscheint_am (mit +01:00/+02:00) fehlt oder ist ungültig'); continue; }
  const at = new Date(get('erscheint_am'));
  if (renderArticle(slug, new Date(at - 1000))) fail(f, 'wäre schon vor dem Termin sichtbar');
  const local = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(at);
  for (const k of ['bild', 'og']) {
    const v = get(k);
    if (k === 'og' && !v && get('bild').startsWith('/assets/blog/')) continue;
    if (!v || !fs.existsSync(path.join(ROOT, v))) fail(f, `${k} fehlt oder Datei nicht vorhanden: ${v}`);
  }
  if (!get('bild_alt')) fail(f, 'bild_alt fehlt');
  if (!get('bild_nachweis')) fail(f, 'bild_nachweis fehlt ("Symbolbild, mit KI erstellt")');
  const main = html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
  const ids = new Set([...main.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  for (const [, href] of main.matchAll(/href="([^"]+)"/g)) {
    if (href.startsWith('#')) { if (!href.startsWith('#ic-') && !ids.has(href.slice(1))) fail(f, 'Sprungziel fehlt: ' + href); continue; }
    if (!href.startsWith('/')) continue;
    const p = href.split(/[#?]/)[0];
    const m = p.match(/^\/blog\/(.+)$/);
    if (m ? !fs.existsSync(path.join(DIR, m[1] + '.md')) : p !== '/' && !pages.has(p)) fail(f, 'interner Link ins Leere: ' + href);
  }
  console.log('OK      ', f, '→', local, 'Uhr');
}
if (!renderSitemap(far).includes('/blog/')) fail('sitemap', 'enthält keine Artikel');
console.log(errors ? errors + ' Fehler' : 'Alles in Ordnung');
process.exit(errors ? 1 : 0);
