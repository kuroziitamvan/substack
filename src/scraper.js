const axios = require('axios');
const cheerio = require('cheerio');
const clean = value => String(value || '').replace(/\s+/g, ' ').trim();

async function getSubstackPost(url) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error('Link tidak valid.'); }
  if (!['http:', 'https:'].includes(parsed.protocol) || !/(^|\.)substack\.com$/i.test(parsed.hostname)) {
    throw new Error('Kirim link post dari domain Substack.');
  }
  const response = await axios.get(parsed.toString(), {
    timeout: 20000, maxRedirects: 5,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VintageQuoteBot/1.0)' }
  });
  const $ = cheerio.load(response.data);
  const meta = name => clean($('meta[property="' + name + '"]').attr('content') || $('meta[name="' + name + '"]').attr('content'));
  const title = meta('og:title') || clean($('h1').first().text()) || 'Untitled';
  const author = meta('article:author') || clean($('[rel="author"]').first().text()) || clean($('[class*="author-name"]').first().text()) || 'Substack author';
  const canonical = $('link[rel="canonical"]').attr('href') || parsed.toString();
  let paragraphs = [];
  for (const selector of ['.body.markup p', '.available-content p', '.post-content p', 'article p']) {
    paragraphs = $(selector).toArray().map(el => clean($(el).text())).filter(t => t.length > 35);
    if (paragraphs.length) break;
  }
  if (!paragraphs.length) {
    const desc = meta('og:description') || meta('description');
    if (desc) paragraphs = [desc];
  }
  if (!paragraphs.length) throw new Error('Tulisan tidak berhasil dibaca. Pastikan post publik.');
  const excerpt = paragraphs.find(t => t.length >= 70) || paragraphs[0];
  return { title: title.slice(0, 180), author: author.slice(0, 90), excerpt: excerpt.slice(0, 420), url: canonical };
}
module.exports = { getSubstackPost };
