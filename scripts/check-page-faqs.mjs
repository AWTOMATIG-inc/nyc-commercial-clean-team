// Checks scripts/data/page-faqs.json before it is loaded. Read-only.
//   node scripts/check-page-faqs.mjs [scripts/data/page-faqs.json]
import fs from "node:fs";
import { FAQ_COUNT, normalizeFaqs } from "../src/utility/pageFaqs.js";

const file = process.argv[2] || "scripts/data/page-faqs.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const EXPECTED_PAGES = 74;
const BANNED = /[\u2014\u2013;!()[\]]/; // em dash, en dash, semicolon, !, brackets

const errors = [];
const slugs = Object.keys(data);
if (slugs.length !== EXPECTED_PAGES) errors.push(`expected ${EXPECTED_PAGES} pages, found ${slugs.length}`);

const seen = new Map(); // question -> slugs
for (const slug of slugs) {
  const { faqs, error } = normalizeFaqs(data[slug]);
  if (error) {
    errors.push(`${slug}: ${error}`);
    continue;
  }
  if (faqs.length !== FAQ_COUNT) errors.push(`${slug}: needs ${FAQ_COUNT} FAQs`);
  const qs = new Set();
  for (const { question, answer } of faqs) {
    if (qs.has(question)) errors.push(`${slug}: question repeated on the page: ${question}`);
    qs.add(question);
    for (const text of [question, answer]) {
      if (BANNED.test(text)) errors.push(`${slug}: banned character in: ${text.slice(0, 60)}`);
    }
    seen.set(question, [...(seen.get(question) || []), slug]);
  }
}

const shared = [...seen].filter(([, s]) => s.length > 1);
console.log(`${slugs.length} pages, ${seen.size} different questions, ${shared.length} used on more than one page:`);
for (const [q, s] of shared) console.log(`  ${String(s.length).padStart(2)}x  ${q}`);

if (errors.length) {
  console.error(`\n${errors.length} error(s):\n  ` + errors.join("\n  "));
  process.exit(1);
}
console.log("\nOK: no errors.");
