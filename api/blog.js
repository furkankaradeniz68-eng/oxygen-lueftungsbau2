// Vercel function behind /blog and /blog/<slug> (see rewrites in vercel.json).
// Articles live in api/_blog/artikel; rendering in api/_blog/render.js.
const { renderIndex, renderArticle, renderNotFound } = require('./_blog/render.js');

module.exports = function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  const slug = new URL(req.url, 'http://localhost').searchParams.get('slug') || (req.query && req.query.slug) || '';
  const now = new Date();
  const html = slug ? renderArticle(String(slug), now) : renderIndex(now);
  res.statusCode = html ? 200 : 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // five minutes at the edge: a scheduled article shows up shortly after its
  // time; misses are never cached so it can't be pinned as "not found"
  res.setHeader('Cache-Control', html ? 'public, max-age=0, s-maxage=300' : 'no-store');
  res.end(req.method === 'HEAD' ? undefined : html || renderNotFound());
};
