const sharp = require('sharp');
const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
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
async function makeVintageImage(post) {
  const lines = wrap(String(post.excerpt || '').slice(0, 360), 31).slice(0, 13);
  const font = lines.length > 10 ? 43 : lines.length > 7 ? 48 : 54;
  const height = font * 1.55;
  const start = Math.round(960 - lines.length * height / 2 + font);
  const quote = lines.map((line, i) => '<text x="540" y="' + (start + i * height) + '" text-anchor="middle" class="quote" font-size="' + font + '">' + esc(line) + '</text>').join('');
  const title = wrap(post.title || '', 42).slice(0, 2).map((line, i) => '<text x="540" y="' + (365 + i * 42) + '" text-anchor="middle" class="title">' + esc(line) + '</text>').join('');
  const handle = post.handle ? '<text x="540" y="1580" text-anchor="middle" class="handle">' + esc(post.handle) + '</text>' : '';
  const svg = '<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer></filter>' +
  '<style>.mast{font-family:Arial,sans-serif;font-size:22px;letter-spacing:6px;fill:#806d55}.title{font-family:Georgia,serif;font-size:27px;letter-spacing:1px;fill:#79664f}.quote{font-family:Georgia,Times New Roman,serif;fill:#33271e}.author{font-family:Georgia,serif;font-size:39px;font-style:italic;fill:#493629}.handle{font-family:Arial,sans-serif;font-size:21px;letter-spacing:2px;fill:#88745b}.foot{font-family:Arial,sans-serif;font-size:18px;letter-spacing:4px;fill:#88745b}</style></defs>' +
  '<rect width="1080" height="1920" fill="#e8ddc7"/><rect x="44" y="44" width="992" height="1832" fill="none" stroke="#ad9878" stroke-width="2"/><rect x="59" y="59" width="962" height="1802" fill="none" stroke="#c8b797"/><rect width="1080" height="1920" filter="url(#paper)" opacity=".24"/>' +
  '<text x="540" y="190" text-anchor="middle" class="mast">SUBSTACK / NOTES</text><path d="M300 240 H780" stroke="#ad9878" stroke-width="2"/>' + title +
  '<text x="540" y="490" text-anchor="middle" class="foot">A THOUGHT TO KEEP</text>' + quote +
  '<path d="M390 1450 H690" stroke="#ad9878" stroke-width="2"/><text x="540" y="1530" text-anchor="middle" class="author">' + esc(post.author || 'Unknown author') + '</text>' + handle +
  '<text x="540" y="1690" text-anchor="middle" class="foot">WORDS FROM SUBSTACK</text><text x="540" y="1760" text-anchor="middle" class="foot">SOURCE LINK IN CAPTION</text></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}
module.exports = { makeVintageImage };
