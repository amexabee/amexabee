import { readFileSync, writeFileSync } from "node:fs";

const quotesFile = new URL("./quotes.json", import.meta.url);
const readmeFile = new URL("./README.md", import.meta.url);

const quotes = JSON.parse(readFileSync(quotesFile, "utf8"));
const lines = quotes.map(({ quote, author }) => `“${quote}” — ${author}`);

const params = new URLSearchParams({
  font: "Fira Code",
  size: "22",
  color: "9966DD",
  center: "true",
  vCenter: "true",
  width: String(Math.max(...lines.map(line => line.length)) * 14),
  height: "75",
  duration: "3500",
  pause: "4000",
  random: "true",
  repeat: "true",
  separator: "|",
  lines: lines.join("|")
});

const src = `https://readme-typing-svg.demolab.com/?${params}`;
const banner = `<!-- quotes:start -->
<p align="center">
  <img
    src="${src.replaceAll("&", "&amp;")}"
    alt="A rotating collection of philosophical quotes"
    width="100%"
  />
</p>
<!-- quotes:end -->`;

const readme = readFileSync(readmeFile, "utf8");
const section = /<!-- quotes:start -->[\s\S]*?<!-- quotes:end -->/;

if (!section.test(readme)) {
  throw new Error("Add the quote markers from step 2 to README.md first.");
}

writeFileSync(readmeFile, readme.replace(section, () => banner));
console.log(`Updated the README banner with ${quotes.length} quotes.`);
