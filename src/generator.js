const sharp = require('sharp');
const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const FONTS = {
  sf: '"Helvetica Neue", Arial, sans-serif',
  avenir: 'Avenir, "Helvetica Neue", Arial, sans-serif',
  georgia: 'Georgia, serif',
  baskerville: '"Baskerville", "Times New Roman", serif',
  garamond: '"Garamond", Georgia, serif',
  courier: '"Courier New", monospace'
};
function wrap(text, max = 31) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = []; let line = '';
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (candidate.length > max && line) { lines.push(line); line = word; }
    else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}
async function makeVintageImage(post, fontKey = 'garamond') {
  const family = FONTS[fontKey] || FONTS.garamond;
  const lines = wrap(String(post.excerpt || '').slice(0, 360), 31).slice(0, 13);
  const font = lines.length > 10 ? 43 : lines.length > 7 ? 48 : 54;
  const height = font * 1.55;
  const start = Math.round(960 - lines.length * height / 2 + font);
  const quote = lines.map((line, i) => '<text x="540" y="' + (start + i * height) + '" text-anchor="middle" class="quote" font-size="' + font + '">' + esc(line) + '</text>').join('');
  const title = wrap(post.title || '', 42).slice(0, 2).map((line, i) => '<text x="540" y="' + (365 + i * 42) + '" text-anchor="middle" class="title">' + esc(line) + '</text>').join('');
  const handle = post.handle ? '<text x="540" y="1580" text-anchor="middle" class="handle">' + esc(post.handle) + '</text>' : '';
  const svg = '<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer></filter>' +
  '<style>.mast{font-family:Arial,sans-serif;font-size:22px;letter-spacing:6px;fill:#806d55}.title{font-family:Arial,sans-serif;font-size:27px;letter-spacing:1px;fill:#79664f}.quote{font-family:' + family + ';fill:#33271e}.author{font-family:Georgia,serif;font-size:39px;font-style:italic;fill:#493629}.handle{font-family:Arial,sans-serif;font-size:21px;letter-spacing:2px;fill:#88745b}.foot{font-family:Arial,sans-serif;font-size:18px;letter-spacing:4px;fill:#88745b}</style></defs>' +
  '<rect width="1080" height="1920" fill="#e8ddc7"/><rect x="44" y="44" width="992" height="1832" fill="none" stroke="#ad9878" stroke-width="2"/><rect x="59" y="59" width="962" height="1802" fill="none" stroke="#c8b797"/><rect width="1080" height="1920" filter="url(#paper)" opacity=".24"/>' +
  '<text x="540" y="190" text-anchor="middle" class="mast">SUBSTACK / NOTES</text><path d="M300 240 H780" stroke="#ad9878" stroke-width="2"/>' + title +
  '<text x="540" y="490" text-anchor="middle" class="foot">A THOUGHT TO KEEP</text>' + quote +
  '<path d="M390 1450 H690" stroke="#ad9878" stroke-width="2"/><text x="540" y="1530" text-anchor="middle" class="author">' + esc(post.author || 'Unknown author') + '</text>' + handle +
  '<text x="540" y="1690" text-anchor="middle" class="foot">WORDS FROM SUBSTACK</text><text x="540" y="1760" text-anchor="middle" class="foot">SOURCE LINK IN CAPTION</text></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}
async function makeScreenshotImage(post, fontKey = 'sf') {
  const family = FONTS[fontKey] || FONTS.sf;
  const lines = wrap(String(post.excerpt || '').slice(0, 650), fontKey === 'courier' ? 29 : 36).slice(0, 14);
  const font = lines.length > 11 ? 39 : lines.length > 8 ? 43 : 47;
  const lineHeight = Math.round(font * (fontKey === 'courier' ? 1.55 : 1.48));
  const contentHeight = lines.length * lineHeight;
  const contentTop = Math.max(590, Math.min(920, Math.round(970 - contentHeight / 2)));
  const textSvg = lines.map((line, i) => '<text x="105" y="' + (contentTop + i * lineHeight) + '" class="postText">' + esc(line) + '</text>').join('');
  const author = esc(post.author || 'Substack author');
  const handle = esc(post.handle || '');
  const svg = '<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#111111"/><stop offset=".52" stop-color="#292929"/><stop offset="1" stop-color="#101010"/></linearGradient>' +
  '<filter id="blur"><feGaussianBlur stdDeviation="75"/></filter><filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="22"/><feOffset dy="18"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<style>.postText{font-family:' + family + ';font-size:' + font + 'px;fill:#f4f3f2}.author{font-family:Arial,sans-serif;font-size:33px;font-weight:600;fill:#f5f4f3}.handle{font-family:Arial,sans-serif;font-size:23px;fill:#a6a5a7}.small{font-family:Arial,sans-serif;font-size:20px;letter-spacing:2px;fill:#aaa8a5}.micro{font-family:Arial,sans-serif;font-size:17px;letter-spacing:5px;fill:#777}</style></defs>' +
  '<rect width="1080" height="1920" fill="url(#bg)"/><g filter="url(#blur)" opacity=".72"><circle cx="120" cy="500" r="230" fill="#414141"/><circle cx="920" cy="820" r="280" fill="#353535"/><circle cx="560" cy="1570" r="260" fill="#4a4a4a"/><circle cx="900" cy="180" r="190" fill="#303030"/></g><rect width="1080" height="1920" fill="#080808" opacity=".24"/>' +
  '<text x="70" y="72" font-family="Arial,sans-serif" font-size="30" fill="#fff">9:41</text>' +
  '<g transform="translate(815 42)" fill="#fff"><rect x="0" y="25" width="9" height="17" rx="3"/><rect x="16" y="18" width="9" height="24" rx="3"/><rect x="32" y="10" width="9" height="32" rx="3"/><path d="M75 23 Q101 -2 127 23 L101 49 Z"/><rect x="151" y="10" width="56" height="32" rx="8" fill="none" stroke="#fff" stroke-width="3"/><rect x="155" y="14" width="42" height="24" rx="4"/><rect x="209" y="20" width="5" height="12" rx="2"/></g>' +
  '<text x="70" y="150" font-family="Arial,sans-serif" font-size="25" fill="#d5d4d3" letter-spacing="3">SUBSTACK</text>' +
  '<g filter="url(#shadow)"><rect x="48" y="205" width="984" height="1460" rx="42" fill="#242424" stroke="#383838" stroke-width="2"/><circle cx="111" cy="292" r="31" fill="#bdbdbd"/><text x="163" y="287" class="author">' + author + '</text><text x="163" y="326" class="handle">' + handle + '</text><circle cx="945" cy="282" r="5" fill="#a8a8a8"/><circle cx="965" cy="282" r="5" fill="#a8a8a8"/><circle cx="985" cy="282" r="5" fill="#a8a8a8"/><path d="M88 375 H992" stroke="#414141" stroke-width="2"/>' +
  '<text x="105" y="455" class="micro">A NOTE TO KEEP</text><path d="M105 485 H975" stroke="#414141" stroke-width="1"/>' + textSvg +
  '<path d="M88 1510 H992" stroke="#414141" stroke-width="2"/><text x="100" y="1570" class="small">SUBSTACK NOTE</text><text x="100" y="1615" class="small">ORIGINAL POST · LINK IN CAPTION</text></g><rect x="438" y="1850" width="204" height="9" rx="5" fill="#f5f5f5" opacity=".9"/></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function makeMonoEditorialImage(post, fontKey = 'baskerville') {
  const family = FONTS[fontKey] || FONTS.baskerville;
  const lines = wrap(String(post.excerpt || '').slice(0, 650), fontKey === 'courier' ? 29 : 37).slice(0, 14);
  const font = lines.length > 11 ? 39 : lines.length > 8 ? 44 : 49;
  const lineHeight = Math.round(font * (fontKey === 'courier' ? 1.5 : 1.43));
  const total = lines.length * lineHeight;
  const start = Math.max(660, Math.min(890, Math.round(960 - total / 2)));
  const body = lines.map((line, i) => '<text x="105" y="' + (start + i * lineHeight) + '" class="body">' + esc(line) + '</text>').join('');
  const titleLines = wrap(post.title || 'A NOTE', 34).slice(0, 2);
  const title = titleLines.map((line, i) => '<text x="105" y="' + (355 + i * 49) + '" class="title">' + esc(line) + '</text>').join('');
  const author = esc(post.author || 'Unknown author');
  const handle = esc(post.handle || '');
  const svg = '<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5f5f3"/><stop offset="1" stop-color="#dededb"/></linearGradient>' +
  '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .055"/></feComponentTransfer></filter>' +
  '<style>.label{font-family:Arial,sans-serif;font-size:19px;letter-spacing:6px;fill:#555}.title{font-family:Arial,sans-serif;font-size:43px;font-weight:700;letter-spacing:-1px;fill:#111}.body{font-family:' + family + ';font-size:' + font + 'px;fill:#171717}.author{font-family:Arial,sans-serif;font-size:29px;font-weight:700;fill:#111}.handle{font-family:Arial,sans-serif;font-size:21px;fill:#666}.foot{font-family:Arial,sans-serif;font-size:17px;letter-spacing:4px;fill:#555}</style></defs>' +
  '<rect width="1080" height="1920" fill="url(#paper)"/><rect width="1080" height="1920" filter="url(#grain)"/>' +
  '<rect x="56" y="56" width="968" height="1808" fill="none" stroke="#111" stroke-width="2"/>' +
  '<rect x="56" y="56" width="968" height="190" fill="#111"/><text x="100" y="135" class="label" fill="#fff" style="fill:#fff">THE SUBSTACK JOURNAL</text><text x="980" y="135" text-anchor="end" class="label" style="fill:#fff">NO. 01</text>' +
  '<text x="100" y="310" class="label">NOTES / SELECTED WORDS</text><path d="M100 330 H980" stroke="#111" stroke-width="2"/>' + title +
  '<path d="M100 470 H980" stroke="#999" stroke-width="1"/><text x="100" y="535" class="label">A PASSAGE TO REMEMBER</text>' + body +
  '<path d="M100 1505 H980" stroke="#111" stroke-width="2"/><text x="100" y="1580" class="author">' + author + '</text><text x="100" y="1620" class="handle">' + handle + '</text>' +
  '<text x="100" y="1745" class="foot">SUBSTACK NOTE</text><text x="100" y="1790" class="foot">READ THE ORIGINAL · SOURCE IN CAPTION</text>' +
  '<text x="980" y="1810" text-anchor="end" font-family="Georgia,serif" font-size="70" fill="#111">✳</text></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

module.exports = { makeVintageImage, makeScreenshotImage, makeMonoEditorialImage };
