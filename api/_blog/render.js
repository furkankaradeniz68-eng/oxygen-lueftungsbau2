// Blog: reads the Markdown articles in ./artikel and renders index, article
// pages and the sitemap. Everything is decided at request time, so an article
// with a future "erscheint_am" stays a 404 until that moment and then goes
// live without a new deployment.
//
// shell.html and site.json are written by the page generator (header, footer,
// chat, schema.org base data). Do not edit them by hand.
const fs = require('fs');
const path = require('path');
const { Marked } = require('marked');

const DIR = path.join(__dirname, 'artikel');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const berlin = (d, opt) => new Intl.DateTimeFormat('de-DE', Object.assign({ timeZone: 'Europe/Berlin' }, opt)).format(d);
const dateLong = d => berlin(d, { day: 'numeric', month: 'long', year: 'numeric' });
const dateWeekday = d => berlin(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function slugify(s) {
  return s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function frontmatter(raw) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split('\n')) {
    const k = line.match(/^([a-z_]+):\s*(.*)$/);
    if (k) meta[k[1]] = k[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { meta, body: raw.slice(m[0].length) };
}

// Needs an explicit offset ("2026-12-23T08:00:00+01:00"). Anything else is
// invalid, and an article without a valid date is never shown.
function parseDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(s || '')) return null;
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

let cache;
function articles() {
  if (cache) return cache;
  cache = fs.readdirSync(DIR).filter(f => f.endsWith('.md') && !f.startsWith('.')).map(f => {
    const fm = frontmatter(fs.readFileSync(path.join(DIR, f), 'utf8'));
    const meta = fm && fm.meta;
    const date = meta && parseDate(meta.erscheint_am);
    if (!date || !meta.title || !meta.description || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.slug || '')) {
      console.error('blog: skipped', f, '(frontmatter incomplete)');
      return null;
    }
    const updated = parseDate(meta.aktualisiert_am);
    return Object.assign({}, meta, {
      date, updated: updated && updated > date ? updated : null, body: fm.body,
      minutes: Math.max(1, Math.round(fm.body.split(/\s+/).length / 200)),
      bild: meta.bild || '/assets/phase9/hero-einsatzmodelle.webp',
      // the cover doubles as preview image; site images bring a 1200x630 cut
      og: meta.og || meta.bild || '/assets/og/startseite.jpg',
      size: /^\/assets\/blog\//.test(meta.bild || '') ? [1600, 900] : [1920, 1080],
    });
  }).filter(Boolean).sort((a, b) => b.date - a.date);
  return cache;
}
const published = now => articles().filter(a => a.date <= now);

function markdown(body, site) {
  const toc = [];
  const used = {};
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const text = html.replace(/<[^>]+>/g, '');
        let id = slugify(text) || 'abschnitt';
        used[id] = (used[id] || 0) + 1;
        if (used[id] > 1) id += '-' + used[id];
        if (depth === 2) toc.push({ id, text });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const ext = /^https?:\/\//.test(href) && !href.startsWith(site);
        return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });
  const html = marked.parse(body)
    .replace(/<table>/g, '<div class="article__table" tabindex="0" role="region" aria-label="Tabelle"><table>').replace(/<\/table>/g, '</table></div>');
  return { html, toc };
}

function page({ site, title, desc, path: p, ogType = 'website', og, ogSize = [1200, 630], robots = 'index, follow, max-image-preview:large', crumbs = [], nodes = [], extra = '', main }) {
  const url = site.SITE + p;
  const img = site.SITE + (og || '/assets/og/startseite.jpg');
  const graph = [site.ORG, site.WEBSITE, {
    '@type': p === '/blog' ? 'CollectionPage' : 'WebPage', '@id': url + '#webpage', url, name: title, description: desc,
    inLanguage: 'de-DE', isPartOf: { '@id': site.SITE + '/#website' }, primaryImageOfPage: img,
  }, {
    '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
    itemListElement: [{ name: 'Startseite', path: '/' }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: site.SITE + c.path })),
  }, ...nodes];
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${robots}">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="OXYGEN Lüftungsbau">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="${ogSize[0]}">
<meta property="og:image:height" content="${ogSize[1]}">
${extra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}
</script>`;
  // function replacers: article text may contain "$&" and the like
  return read('shell.html').replace('<!--blog:head-->', () => head).replace('<!--blog:main-->', () => main);
}

const ARROW = '<svg aria-hidden="true"><use href="#ic-arrow"></use></svg>';
const CALENDAR = '<span class="icon-box"><svg aria-hidden="true"><use href="#ic-calendar"></use></svg></span>';

function card(a, heading = 'h2') {
  return `<a class="post-card" href="/blog/${a.slug}">
        <span class="post-card__media"><img src="${esc(a.bild)}" alt="" loading="lazy" width="${a.size[0]}" height="${a.size[1]}"></span>
        <span class="post-card__body">
          <span class="post-card__meta"><time datetime="${a.date.toISOString()}">${dateLong(a.date)}</time> · ${a.minutes} Min. Lesezeit</span>
          <${heading} class="post-card__title">${esc(a.title)}</${heading}>
          <span class="post-card__text">${esc(a.description)}</span>
          <span class="post-card__more">Artikel lesen ${ARROW}</span>
        </span>
      </a>`;
}

function renderIndex(now) {
  const site = JSON.parse(read('site.json'));
  const posts = published(now);
  const next = articles().filter(a => a.date > now).pop();
  const desc = 'Praxiswissen aus Lüftungsbau und TGA: Bauleitung, Objektüberwachung, Dokumentation, Planung und Abnahme. Verständlich erklärt von OXYGEN Lüftungsbau.';
  const list = posts.length
    ? `<div class="post-grid${posts.length === 1 ? ' post-grid--single' : ''}">
      ${posts.map(a => card(a)).join('\n      ')}
    </div>`
    : `<div class="post-empty">
      ${CALENDAR}
      <div>
        <h2>${next ? `Der erste Artikel erscheint am ${dateWeekday(next.date)}` : 'Die ersten Artikel sind in Arbeit'}</h2>
        <p>Bis dahin finden Sie auf unseren Leistungsseiten, wie wir Projekte übernehmen und begleiten.</p>
        <p class="post-empty__links"><a class="text-link" href="/einsatzmodelle">Einsatzmodelle ansehen ${ARROW}</a><a class="text-link" href="/leistungen">Alle Leistungen ${ARROW}</a></p>
      </div>
    </div>`;
  return page({
    site, title: 'Blog: Praxiswissen Lüftungsbau & TGA | OXYGEN', desc, path: '/blog',
    robots: posts.length ? undefined : 'noindex, follow',
    crumbs: [{ name: 'Blog', path: '/blog' }],
    nodes: [{
      '@type': 'Blog', '@id': site.SITE + '/blog#blog', url: site.SITE + '/blog', name: 'Blog von OXYGEN Lüftungsbau', inLanguage: 'de-DE',
      publisher: { '@id': site.SITE + '/#organization' },
      blogPost: posts.slice(0, 20).map(a => ({ '@id': `${site.SITE}/blog/${a.slug}#article` })),
    }],
    main: `  <div class="sc-wrap page-hero blog-hero">
    <span class="sc-label">Blog</span>
    <h1 class="sc-display sc-display--md">Praxiswissen aus Lüftungsbau und TGA</h1>
    <p class="sc-lede">Antworten auf Fragen, die auf der Baustelle und in der Projektleitung aufkommen: verständlich erklärt und mit Quellen belegt.</p>
  </div>
  <section class="sc-wrap blog-list" aria-label="Artikel">
    ${list}
  </section>`,
  });
}

function renderArticle(slug, now) {
  const posts = published(now);
  const a = posts.find(x => x.slug === slug);
  if (!a) return null;
  const site = JSON.parse(read('site.json'));
  const url = `${site.SITE}/blog/${a.slug}`;
  const { html, toc } = markdown(a.body, site.SITE);
  const others = posts.filter(x => x !== a).slice(0, 3);
  const seo = a.seo_title || (a.title.length <= 51 ? a.title + ' | OXYGEN' : a.title);
  const alt = a.bild_alt || '';
  return page({
    site, title: seo, desc: a.description, path: `/blog/${a.slug}`, ogType: 'article', og: a.og, ogSize: a.og === a.bild ? a.size : undefined,
    crumbs: [{ name: 'Blog', path: '/blog' }, { name: a.title, path: `/blog/${a.slug}` }],
    extra: `<meta property="article:published_time" content="${a.date.toISOString()}">\n${a.updated ? `<meta property="article:modified_time" content="${a.updated.toISOString()}">\n` : ''}`,
    nodes: [{
      '@type': 'BlogPosting', '@id': url + '#article', headline: a.title, description: a.description, url, inLanguage: 'de-DE',
      mainEntityOfPage: { '@id': url + '#webpage' }, image: [site.SITE + a.og],
      datePublished: a.date.toISOString(), dateModified: (a.updated || a.date).toISOString(),
      author: { '@id': site.SITE + '/#organization' }, publisher: { '@id': site.SITE + '/#organization' },
    }],
    main: `  <article class="article">
    <header class="sc-wrap article__head">
      <nav class="article__crumbs" aria-label="Brotkrumen"><a href="/">Startseite</a><span aria-hidden="true">/</span><a href="/blog">Blog</a></nav>
      <h1 class="article__title">${esc(a.title)}</h1>
      <p class="article__meta">OXYGEN Lüftungsbau · <time datetime="${a.date.toISOString()}">${dateLong(a.date)}</time>${a.updated ? ` · aktualisiert am <time datetime="${a.updated.toISOString()}">${dateLong(a.updated)}</time>` : ''} · ${a.minutes} Min. Lesezeit</p>
    </header>
    <figure class="sc-wrap article__figure"><img class="article__img" src="${esc(a.bild)}" alt="${esc(alt)}" width="${a.size[0]}" height="${a.size[1]}" fetchpriority="high">${a.bild_nachweis ? `<figcaption>${esc(a.bild_nachweis)}</figcaption>` : ''}</figure>
    <div class="sc-wrap article__grid">
      ${toc.length > 2 ? `<aside class="article__aside">
        <details class="article__toc" open>
          <summary>Inhalt</summary>
          <ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol>
        </details>
      </aside>` : ''}
      <div class="article__body">
${html}
      </div>
    </div>
  </article>
${others.length ? `  <section class="sc-wrap blog-more">
    <h2>Weitere Artikel</h2>
    <div class="post-grid">
      ${others.map(x => card(x, 'h3')).join('\n      ')}
    </div>
  </section>` : ''}`,
  });
}

function renderNotFound() {
  const site = JSON.parse(read('site.json'));
  return page({
    site, title: 'Artikel nicht gefunden | OXYGEN', desc: 'Dieser Artikel ist nicht verfügbar.', path: '/blog', robots: 'noindex, follow',
    crumbs: [{ name: 'Blog', path: '/blog' }],
    main: `  <div class="sc-wrap page-hero blog-hero">
    <span class="sc-label">Blog</span>
    <h1 class="sc-display sc-display--md">Diesen Artikel gibt es nicht</h1>
    <p class="sc-lede">Vielleicht hat sich die Adresse geändert. Alle Artikel stehen in der Übersicht.</p>
    <p><a class="text-link" href="/blog">Zum Blog ${ARROW}</a></p>
  </div>`,
  });
}

function renderSitemap(now) {
  const site = JSON.parse(read('site.json'));
  const posts = published(now);
  const urls = site.PAGES.map(p => ({ loc: p.path, lastmod: p.lastmod }));
  if (posts.length) {
    const day = d => d.toISOString().slice(0, 10);
    const last = a => a.updated || a.date;
    urls.push({ loc: '/blog', lastmod: day(new Date(Math.max(...posts.map(last)))) });
    posts.forEach(a => urls.push({ loc: '/blog/' + a.slug, lastmod: day(last(a)) }));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${site.SITE}${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
}

module.exports = { renderIndex, renderArticle, renderNotFound, renderSitemap };
