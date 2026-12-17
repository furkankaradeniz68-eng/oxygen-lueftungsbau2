// Vercel function behind /sitemap.xml: static pages plus published articles.
const { renderSitemap } = require('./_blog/render.js');

module.exports = function handler(req, res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.end(renderSitemap(new Date()));
};
