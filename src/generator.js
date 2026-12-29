const sharp = require('sharp');
const escapeXml = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function wrapText(text, maxChars = 29) {
  const words = String(text).split(/\\s+/), lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (next.length > maxChars && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
async function makeVintageImage(post) {
  const quoteLines = wrapText(post.excerpt, 29).slice(0, 12);
  const startY = Math.max(570, Math.min(850, 960 - quoteLines.length * 41));
  const quoteSvg = quoteLines.map((line, i) => `<text x="540" y="${startY + i * 82}" text-anchor="middle" class="quote">${escapeXml(line)}</text>`).join('');
  const titleSvg = wrapText(post.title, 38).slice(0, 2).map((line, i) => `<text x="540" y="${330 + i * 48}" text-anchor="middle" class="smallTitle">${escapeXml(line)}</text>`).join('');
  const host = new URL(post.url).hostname.toUpperCase();
  const svg = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .10"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
  <style>.quote{font-family:Georgia,'Times New Roman',serif;font-size:58px;fill:#34271f}.smallTitle{font-family:Georgia,serif;font-size:29px;letter-spacing:2px;fill:#78624e}.meta{font-family:Arial,sans-serif;font-size:23px;letter-spacing:4px;fill:#806b56}.author{font-family:Georgia,serif;font-size:38px;font-style:italic;fill:#4b382a}.tiny{font-family:Arial,sans-serif;font-size:19px;letter-spacing:3px;fill:#8d7862}</style></defs>
  <rect width="1080" height="1920" fill="#e9dfca"/><rect x="42" y="42" width="996" height="1836" fill="none" stroke="#a58b6b" stroke-width="2"/><rect x="58" y="58" width="964" height="1804" fill="none" stroke="#c2ad8e"/>
  <g opacity=".18" filter="url(#grain)"><rect width="1080" height="1920" fill="#9b8060"/></g>
  <text x="540" y="190" text-anchor="middle" class="meta">A NOTE FROM SUBSTACK</text><path d="M330 235 H750" stroke="#a58b6b" stroke-width="2"/>
  ${titleSvg}<text x="540" y="470" text-anchor="middle" class="tiny">✦  EXCERPT  ✦</text>${quoteSvg}
  <path d="M390 1450 H690" stroke="#a58b6b" stroke-width="2"/><text x="540" y="1530" text-anchor="middle" class="author">${escapeXml(post.author)}</text>
  <text x="540" y="1600" text-anchor="middle" class="tiny">ORIGINAL WRITING · READ THE FULL POST</text><text x="540" y="1690" text-anchor="middle" class="tiny">SUBSTACK</text><text x="540" y="1760" text-anchor="middle" class="tiny">SOURCE: ${escapeXml(host)}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
module.exports = { makeVintageImage };
