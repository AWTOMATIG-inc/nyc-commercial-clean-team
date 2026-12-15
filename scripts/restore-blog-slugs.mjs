// Puts the original URLs back on the 9 posts restored from web archives (Dec 2026).
// Saving a post in the dashboard used to change its slug, so the original URLs 404.
//
//   node scripts/restore-blog-slugs.mjs            dry run, touches nothing
//   node scripts/restore-blog-slugs.mjs --commit   real run
//
// Run it from the app folder. DATABASE_URL comes from the environment, else ./.env.
// Deploy the "keep the slug unchanged" fix first, or the next edit changes them again.
import dotenv from "dotenv";
import mongoose from "mongoose";

const commit = process.argv.includes("--commit");
const originals = [
  "a-strategic-investment-how-office-cleaning-and-maintenance-in-nyc-protects-your-brand-1",
  "commercial-washing-machine-cleaning-in-nyc-why-it-matters-for-your-business-and-how-to-get-it-right",
  "how-often-should-an-office-be-professionally-cleaned-a-guide-for-nyc-businesses",
  "the-top-10-benefits-of-hiring-a-professional-commercial-cleaning-service",
  "the-ultimate-guide-to-choosing-the-right-commercial-cleaning-company",
  "why-businesses-change-commercial-cleaning-companies-and-how-to-avoid-making-the-wrong-choice",
  "why-commercial-dryer-vent-cleaning-in-nyc-is-a-safety-and-compliance-must-for-every-business-1",
  "why-deep-cleaning-is-essential-for-your-commercial-space-tips-and-tricks",
  "why-property-managers-outsource-commercial-cleaning-instead-of-building-in-house-teams",
];
const base = (slug) => slug.replace(/-\d+$/, "");

dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing.");
  process.exit(1);
}
await mongoose.connect(process.env.DATABASE_URL);
console.log(`Database: ${mongoose.connection.host}/${mongoose.connection.name}\n`);
const blogs = mongoose.connection.collection("blogs");
try {
  const all = await blogs.find({}, { projection: { slug: 1 } }).toArray();
  const todo = [];
  const problems = [];
  for (const want of originals) {
    const found = all.filter((b) => base(b.slug) === base(want));
    if (found.length !== 1) problems.push(`${want}: expected 1 matching post, found ${found.length}`);
    else if (found[0].slug !== want) todo.push({ _id: found[0]._id, from: found[0].slug, to: want });
  }
  if (problems.length) {
    console.error("Nothing done:\n  " + problems.join("\n  "));
    process.exitCode = 1;
  } else {
    for (const t of todo) console.log(`  ${t.from}\n    -> ${t.to}`);
    console.log(`\n${todo.length} to change, ${originals.length - todo.length} already right.`);
    if (!commit) console.log("Dry run: nothing written. Add --commit to run for real.");
    else {
      for (const t of todo) await blogs.updateOne({ _id: t._id, slug: t.from }, { $set: { slug: t.to } });
      console.log("Done. Rebuild the app so cached pages show the new links.");
    }
  }
} finally {
  await mongoose.disconnect();
}
