import { Router } from 'express';
import { getCars, getNewsArticles } from '../repositories/store.js';

const router = Router();

router.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/files/license/',
      'Sitemap: https://autolux.vn/sitemap.xml'
    ].join('\n')
  );
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [cars, news] = await Promise.all([getCars(), getNewsArticles()]);
    const base = 'https://autolux.vn';
    const staticPages = ['', '/xe', '/du-toan-lan-banh', '/tra-gop', '/so-sanh', '/lai-thu', '/thu-cu-doi-moi', '/showroom'];

    const urls = [
      ...staticPages.map((p) => `<url><loc>${base}${p}</loc><changefreq>daily</changefreq></url>`),
      ...cars.map((c) => `<url><loc>${base}/xe/${c.Slug}</loc><changefreq>weekly</changefreq></url>`),
      ...news.map((n) => `<url><loc>${base}/tin-tuc/${n.Slug}</loc><changefreq>monthly</changefreq></url>`)
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    return res.type('application/xml').send(xml);
  } catch (err) {
    return next(err);
  }
});

export default router;
