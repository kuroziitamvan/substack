const axios = require('axios');
const cheerio = require('cheerio');
const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
function findAuthorJson($) {
  let found = '';
  $('script[type="application/ld+json"]').each((_, node) => {
    try {
      const data = JSON.parse($(node).contents().text());
      for (const item of (Array.isArray(data) ? data : [data])) {
        const author = item.author || item.creator;
        const name = Array.isArray(author) ? author[0]?.name : author?.name;
        if (name) found = name;
      }
    } catch {}
  });
  return found;
}
async function getSubstackPost(url) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error('Link tidak valid.'); }
  if (!['http:', 'https:'].includes(parsed.protocol) || !/(^|\.)substack\.com$/i.test(parsed.hostname)) throw new Error('Kirim link post atau Notes Substack yang publik.');
  const response = await axios.get(parsed.toString(), { timeout: 20000, maxRedirects: 5, headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36' } });
  const $ = cheerio.load(response.data);
  const meta = name => clean($('meta[property="' + name + '"]').attr('content') || $('meta[name="' + name + '"]').attr('content'));
  const title = meta('og:title') || clean($('h1').first().text()) || 'Substack Note';
  let author = meta('article:author') || meta('author') || findAuthorJson($) || clean($('[rel="author"]').first().text()) || clean($('[class*="author-name"]').first().text());
  let handle = '';
  const profile = $('a[href*="/@"]').filter((_, el) => clean($(el).text())).first();
  if (profile.length) { handle = clean(profile.text()); if (!author) author = handle.replace(/^@/, ''); }
  if (!author) author = 'Substack author';
  const canonical = $('link[rel="canonical"]').attr('href') || parsed.toString();
  let paragraphs = [];
  for (const selector of ['.body.markup p','.available-content p','.post-content p','[data-testid*="note"] p','article p','main p']) {
    paragraphs = $(selector).toArray().map(el => clean($(el).text())).filter(t => t.length > 25);
    if (paragraphs.length) break;
  }
  if (!paragraphs.length) { const desc = meta('og:description') || meta('description'); if (desc) paragraphs = [desc]; }
  if (!paragraphs.length) throw new Error('Teks tidak ditemukan. Notes mungkin perlu login atau halaman membatasi akses bot.');
  const excerpt = paragraphs.sort((a,b) => b.length-a.length)[0];
  return { title:title.slice(0,150), author:author.slice(0,80), handle:handle.slice(0,80), excerpt:excerpt.slice(0,360), url:canonical };
}
module.exports = { getSubstackPost };
