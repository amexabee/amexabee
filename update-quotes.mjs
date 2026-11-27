import { readFileSync, writeFileSync } from "node:fs";

const quoteSize = 34;
const authorSize = 23;
const width = 560;
const padding = 20;

const file = name => new URL(name, import.meta.url);
const quotes = JSON.parse(readFileSync(file("quotes.json"), "utf8"));
const readme = readFileSync(file("README.md"), "utf8");
const section = /<!-- quotes:start -->[\s\S]*?<!-- quotes:end -->/;

if (!section.test(readme)) {
  throw new Error("Add the quote markers to README.md first.");
}
if (quotes.length === 0) {
  throw new Error("Add at least one quote to quotes.json.");
}

// Shuffle the collection each time you generate the banner.
for (let i = quotes.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [quotes[i], quotes[j]] = [quotes[j], quotes[i]];
}

function escapeXml(text) {
  return text.replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function wrap(text, limit) {
  const lines = [];
  let line = "";

  for (const word of text.split(/\s+/)) {
    if (line && line.length + 1 + word.length > limit) {
      lines.push(line);
      line = "";
    }
    line = line ? `${line} ${word}` : word;
  }

  if (line) lines.push(line);
  return lines;
}

// Monospace characters occupy about 0.6 times their font size.
const maxChars = Math.floor((width - 2 * padding) / (quoteSize * 0.61));
const lineHeight = Math.ceil(quoteSize * 1.25);
const cards = quotes.map(({ quote, author }) => ({
  lines: wrap(`“${quote}”`, maxChars),
  author,
  seconds: Math.max(5, 2 + quote.length / 12)
}));

const maxLines = Math.max(...cards.map(card => card.lines.length));
const height = maxLines * lineHeight + authorSize + 2 * padding;
const cycle = cards.reduce((total, card) => total + card.seconds, 0);
let start = 0;

const groups = cards.map(({ lines, author, seconds }, index) => {
  const begin = start;
  start += seconds;
  const top = padding + (maxLines - lines.length) * lineHeight / 2;
  const authorY = top + lines.length * lineHeight + authorSize;

  const rows = lines.map((line, row) => {
    const y = top + row * lineHeight;
    const id = `reveal-${index}-${row}`;

    return `
      <clipPath id="${id}">
        <rect x="0" y="${y}" width="${width}" height="${lineHeight}">
          <animate attributeName="width" from="0" to="${width}" dur="0.65s"
            begin="clock.begin+${begin + row * 0.55}s" fill="freeze" />
        </rect>
      </clipPath>
      <text x="50%" y="${y + quoteSize}" clip-path="url(#${id})"
        font-size="${quoteSize}">${escapeXml(line)}</text>`;
  }).join("");

  return `
    <g visibility="${index === 0 ? "visible" : "hidden"}">
      <set attributeName="visibility" to="hidden" begin="clock.begin" />
      <set attributeName="visibility" to="visible"
        begin="clock.begin+${begin}s" dur="${seconds}s" />
      ${rows}
      <text x="50%" y="${authorY}" font-size="${authorSize}"
        fill="#9675CF">— ${escapeXml(author)}</text>
    </g>`;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <title>Random Philosophy Quotes</title>
  <desc>${escapeXml(cards[0].lines.join(" "))} — ${escapeXml(cards[0].author)}</desc>
  <rect width="0" height="0">
    <animate id="clock" attributeName="opacity" from="0" to="0"
      dur="${cycle}s" begin="0s;clock.end" />
  </rect>
  <g text-anchor="middle" font-family="monospace" fill="#9566DF">
    ${groups}
  </g>
</svg>`;

const banner = `<!-- quotes:start -->
<p align="center">
  <img src="./quotes.svg" width="${width}" alt="Rotating philosophy quotes" />
</p>
<!-- quotes:end -->`;

writeFileSync(file("quotes.svg"), svg);
writeFileSync(file("README.md"), readme.replace(section, () => banner));
console.log(`Generated quotes.svg with ${cards.length} quotes.`);