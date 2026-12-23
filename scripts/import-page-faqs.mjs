// Loads FAQs into the CMS landing pages (PageModel). Sets ONLY the faqs field,
// and only on pages that have no FAQs yet. Never overwrites existing FAQs and
// never touches any other field.
//
//   node scripts/import-page-faqs.mjs scripts/data/page-faqs.json            dry run, reads only
//   node scripts/import-page-faqs.mjs scripts/data/page-faqs.json --commit   real run
//   add --env .env.local to use the local test DB (default: .env)
//
// Run it from the repo root. On the VPS, back up first with ~/bin/mongodump.
import fs from "node:fs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { normalizeFaqs } from "../src/utility/pageFaqs.js";

const args = process.argv.slice(2);
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--env");
const commit = args.includes("--commit");
const envIndex = args.indexOf("--env");
const envFile = envIndex >= 0 ? args[envIndex + 1] : ".env";
if (!file) {
  console.error("Usage: node scripts/import-page-faqs.mjs <file.json> [--commit] [--env <file>]");
  process.exit(1);
}

// Check every page's FAQs before connecting. Any bad entry stops the run.
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const plan = [];
const bad = [];
for (const [pageName, raw] of Object.entries(data)) {
  const { faqs, error } = normalizeFaqs(raw);
  if (error || faqs.length === 0) bad.push(`${pageName}: ${error || "no FAQs"}`);
  else plan.push({ pageName, faqs });
}
if (bad.length) {
  console.error("Invalid FAQ data, nothing done:\n  " + bad.join("\n  "));
  process.exit(1);
}

dotenv.config({ path: envFile, quiet: true });
const url = process.env.DATABASE_URL;
if (!url) {
  console.error(`DATABASE_URL is missing from ${envFile}`);
  process.exit(1);
}
const host = (url.match(/@([^/?]+)/) || url.match(/\/\/([^/?]+)/) || [])[1] || "?";
console.log(`Env file: ${envFile}\nDatabase host: ${host}\n`);

await mongoose.connect(url);
const col = mongoose.connection.collection("pages");
try {
  const existing = new Map(
    (await col.find({}, { projection: { pageName: 1, faqs: 1 } }).toArray()).map((d) => [
      d.pageName,
      d.faqs,
    ]),
  );
  const count = { set: 0, has: 0, missing: 0 };
  for (const p of plan) {
    const current = existing.get(p.pageName);
    p.status = !existing.has(p.pageName)
      ? "missing"
      : Array.isArray(current) && current.length
        ? "has"
        : "set";
    count[p.status]++;
    const label = { set: "will set", has: "already has FAQs, skipped", missing: "page not in DB, skipped" };
    console.log(`  ${p.pageName.padEnd(46)} ${label[p.status]}`);
  }
  console.log(`\n${count.set} to set, ${count.has} already have FAQs, ${count.missing} not in DB.`);

  if (!commit) {
    console.log("Dry run: nothing written. Add --commit to run for real.");
  } else {
    let written = 0;
    for (const p of plan.filter((x) => x.status === "set")) {
      // The filter re-checks "no FAQs yet", so a page edited meanwhile is left alone.
      const res = await col.updateOne(
        { pageName: p.pageName, $or: [{ faqs: { $exists: false } }, { faqs: null }, { faqs: { $size: 0 } }] },
        { $set: { faqs: p.faqs.map((f) => ({ ...f, _id: new mongoose.Types.ObjectId() })) } },
      );
      written += res.modifiedCount;
    }
    console.log(`Done. FAQs written to ${written} page(s). updatedAt was not changed.`);
  }
} finally {
  await mongoose.disconnect();
}
