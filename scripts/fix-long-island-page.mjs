// Replaces the placeholder text on the live Long Island restroom supply page with the
// reviewed copy from content-74-pages.md. Only these fields change: title, subTitle,
// shortDescription, features, contentTitle, contentBody. Images, stats, before/after
// items and the slug stay as they are.
//
//   node scripts/fix-long-island-page.mjs            dry run: shows current vs new, writes nothing
//   node scripts/fix-long-island-page.mjs --commit   backs up the page, then updates it
import crypto from "node:crypto";
import fs from "node:fs";
import dotenv from "dotenv";
import mongoose from "mongoose";

const commit = process.argv.includes("--commit");
const NEW = {
  "slug": "restroom-supply-management-long-island",
  "title": "Long Island Restroom Supply Management",
  "subTitle": "Restroom Supply Management for Long Island Office Parks, Malls and School Buildings",
  "shortDescription": "Long Island restroom supply management for office parks, shopping centers and schools with many restrooms spread over large sites.",
  "features": [
    "Multi-Building Site Coverage",
    "Office Park Restrooms",
    "School and Mall Restrooms",
    "Organized Supply Rounds"
  ],
  "contentTitle": "Restroom Supplies Across Large Nassau and Suffolk Sites",
  "contentBody": "Properties on Long Island tend to be spread out. An office park in Hauppauge may have several buildings and dozens of restrooms. A shopping center in Garden City has public restrooms on different corridors. A school campus in Suffolk County has restrooms in classroom wings, gyms and cafeterias. Restocking all of those by hand takes time, and the work is easy to leave until a complaint arrives.\n\nWe organize the work into rounds. A team member follows a set route through the site. Each restroom gets fresh soap, towels, tissue and liners, and dispensers are checked along the way. The route is designed so that no restroom is skipped and the busiest ones are visited more often. Anything broken or running low is reported to you after the round, which makes it easy to follow up with maintenance or to change the order for the next visit.\n\nSchools and malls benefit from a plan that matches their calendars. A school can have heavier restocking before the term starts and during busy periods, with lighter visits in the holidays. A mall may need extra visits on weekends and before holidays. Office parks usually fit a steady weekly pattern. In each case, we agree on the schedule and product list in writing and review it after a few weeks.\n\nProperty managers can request one plan for several buildings, with a single list of products so every restroom on the site matches. Our number is 631-381-7252, and the quote form on this page works as well. Share a site plan or a list of buildings and we will outline a route and schedule that suits the size of your property."
};

dotenv.config();
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing from .env");
  process.exit(1);
}
await mongoose.connect(process.env.DATABASE_URL);
const col = mongoose.connection.collection("pages");
try {
  const docs = await col.find({ pageName: NEW.slug }).toArray();
  if (docs.length !== 1) {
    console.error(`Expected 1 page named ${NEW.slug}, found ${docs.length}. Nothing changed.`);
    process.exit(1);
  }
  const doc = docs[0];
  const update = {
    title: NEW.title,
    subTitle: NEW.subTitle,
    shortDescription: NEW.shortDescription,
    features: NEW.features.map((name) => ({ id: crypto.randomUUID(), name })),
    contentTitle: NEW.contentTitle,
    contentBody: NEW.contentBody,
  };
  for (const k of ["title", "subTitle", "shortDescription", "contentTitle"]) {
    console.log(`\n${k}\n  now: ${JSON.stringify(doc[k])}\n  new: ${JSON.stringify(update[k])}`);
  }
  console.log(`\nfeatures\n  now: ${JSON.stringify((doc.features || []).map((f) => f.name))}\n  new: ${JSON.stringify(NEW.features)}`);
  console.log(`\ncontentBody\n  now: ${(doc.contentBody || "").length} chars: ${JSON.stringify((doc.contentBody || "").slice(0, 120))}\n  new: ${update.contentBody.length} chars`);
  console.log(`\nbefore/after captions kept as is: ${JSON.stringify((doc.facilities || []).map((f) => f.title))}`);

  if (!commit) {
    console.log("\nDry run: nothing written. Add --commit to apply.");
  } else {
    fs.mkdirSync("backups", { recursive: true });
    const backup = `backups/page-${NEW.slug}-${new Date().toISOString().slice(0, 10)}.json`;
    fs.writeFileSync(backup, JSON.stringify(doc, null, 2));
    await col.updateOne({ _id: doc._id }, { $set: { ...update, updatedAt: new Date() } });
    console.log(`\nBacked up the old page to ${backup} and updated it. Reload /${NEW.slug}. If it looks unchanged: pm2 restart nyc-clean`);
  }
} finally {
  await mongoose.disconnect();
}
