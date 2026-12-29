const axios = require('axios');
const cheerio = require('cheerio');
const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
const useful = value => {
  const s = clean(value);
  return s && !/^(substack|subscribe|share|comment|restack|like)$/i.test(s);
};

function walkAuthors(value, found = []) {
  if (!value || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    for (const item of value) walkAuthors(item, found);
    return found;
  }
  const type = String(value['@type'] || '').toLowerCase();
  const name = typeof value.name === 'string' ? clean(value.name) : '';
  if ((type === 'person' || value.username || value.handle) && name && !/substack/i.test(name)) {
    found.push({ name, handle: clean(value.handle || value.username || '') });
  }
  for (const item of Object.values(value)) walkAuthors(item, found);
  return found;
}

async function getSubstackPost(url) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error('Link tidak valid.'); }
  if (!['http:', 'https:'].includes(parsed.protocol) || !/(^|\.)substack\.com$/i.test(parsed.hostname)) {
    throw new Error('Kirim link post atau Notes Substack yang publik.');
  }

  const response = await axios.get(parsed.toString(), {
    timeout: 20000,
    maxRedirects: 5,
    headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36' }
  });
  const $ = cheerio.load(response.data);
  const meta = name => clean($('meta[property="' + name + '"]').attr('content') || $('meta[name="' + name + '"]').attr('content'));

  let author = '';
  let handle = '';
  const jsonAuthors = [];
  $('script[type="application/ld+json"]').each((_, node) => {
    try { walkAuthors(JSON.parse($(node).contents().text()), jsonAuthors); } catch {}
  });
  if (jsonAuthors.length) {
    author = jsonAuthors[0].name;
    handle = jsonAuthors[0].handle;
  }

  const profileLinks = $('a[href*="/@"]').toArray();
  for (const node of profileLinks) {
    const href = $(node).attr('href') || '';
    const match = href.match(/\/@([^/?#]+)/);
    const visible = useful($(node).text());
    if (match && !handle) handle = '@' + match[1];
    if (match && visible && !/^(home|profile|subscribe)$/i.test(visible)) {
      if (!author || /substack/i.test(author)) author = visible.replace(/^@/, '');
      if (!handle) handle = '@' + match[1];
      break;
    }
  }

  const authorSelectors = [
    '[data-testid="author-name"]', '.post-header .author-name',
    '.author-name', '[class*="publication-header"] [class*="name"]',
    'a[rel="author"]', '[rel="author"]'
  ];
  for (const selector of authorSelectors) {
    const value = useful($(selector).first().text());
    if (value && !/substack/i.test(value)) { author = value; break; }
  }
  if (!author || /substack/i.test(author)) author = handle ? handle.replace(/^@/, '') : 'Substack author';

  const title = meta('og:title') || clean($('h1').first().text()) || 'Substack Note';
  const canonical = $('link[rel="canonical"]').attr('href') || parsed.toString();

  let paragraphs = [];
  const selectors = [
    '.body.markup p', '.available-content p', '.post-content p',
    '[data-testid*="note"] p', 'article p', 'main p'
  ];
  for (const selector of selectors) {
    const found = $(selector).toArray().map(el => clean($(el).text()))
      .filter(t => t.length > 12 && !paragraphs.includes(t));
    if (found.length > paragraphs.length) paragraphs = found;
  }

  let excerpt = paragraphs.join('\n\n');
  if (!excerpt) excerpt = meta('og:description') || meta('description');
  if (!excerpt) throw new Error('Teks tidak ditemukan. Notes mungkin perlu login atau halaman membatasi akses bot.');

  return {
    title: title.slice(0, 150),
    author: author.slice(0, 80),
    handle: handle.slice(0, 80),
    excerpt: excerpt.slice(0, 650),
    url: canonical
  };
}
module.exports = { getSubstackPost };
