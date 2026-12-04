// Imports 5-star Google reviews (Apify "Google Maps Reviews Scraper" JSON) into the
// Feedback collection, replacing everything that is there.
//
//   node scripts/import-google-reviews.mjs <file.json>            dry run, touches nothing
//   node scripts/import-google-reviews.mjs <file.json> --commit   real run
//
// --commit must run on the machine that serves the site: avatars are saved to
// ./uploads/feedback, which is where /api/uploads/feedback/<file> reads from, and the
// DB it writes to is whatever DATABASE_URL in .env points at. Run it from the repo root.
// Order of a real run: download every avatar -> back up old reviews -> insert new
// ones -> delete old ones and their images. Any failed download stops it before the
// DB is touched.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const commit = args.includes("--commit");
if (!file) {
  console.error("Usage: node scripts/import-google-reviews.mjs <file.json> [--commit]");
  process.exit(1);
}

const rows = JSON.parse(fs.readFileSync(file, "utf8"));
const picked = rows
  .filter(
    (r) =>
      r.stars === 5 &&
      typeof r.text === "string" &&
      r.text.trim().length >= 5 &&
      r.originalLanguage === "en" &&
      r.reviewerPhotoUrl &&
      r.name
  )
  .map((r) => ({
    clientName: r.name.trim().length >= 3 ? r.name.trim() : `${r.name.trim()} .`,
    feedback: r.text.trim(),
    rating: 5,
    date: new Date(r.publishedAtDate),
    photo: r.reviewerPhotoUrl.replace(/=s\d+(-[^=]*)?$/, "=s128-c"),
  }))
  .sort((a, b) => b.date - a.date);

console.log(`${rows.length} rows in file, ${picked.length} will be imported:\n`);
for (const p of picked) {
  console.log(
    `${p.date.toISOString().slice(0, 10)}  ${p.clientName.padEnd(22)} ${String(p.feedback.length).padStart(4)} chars`
  );
}

if (!commit) {
  console.log("\nDry run: nothing downloaded, nothing written. Add --commit to run for real.");
  process.exit(0);
}

dotenv.config();
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing from .env");
  process.exit(1);
}

const imageExtension = (b) => {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return ".png";
  if (b.toString("latin1", 0, 4) === "GIF8") return ".gif";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return ".webp";
  return null;
};

const dir = path.join(process.cwd(), "uploads", "feedback");
fs.mkdirSync(dir, { recursive: true });

// 1. Download all avatars first.
const saved = [];
let failed = 0;
for (const p of picked) {
  try {
    const res = await fetch(p.photo);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const ext = imageExtension(buf);
    if (!ext) throw new Error("not an image");
    const name = crypto.randomUUID() + ext;
    fs.writeFileSync(path.join(dir, name), buf);
    saved.push(name);
    p.image = name;
  } catch (e) {
    failed++;
    console.error(`Photo failed for ${p.clientName}: ${e.message}`);
  }
}
if (failed) {
  saved.forEach((n) => fs.unlinkSync(path.join(dir, n)));
  console.error(`\n${failed} photo(s) failed. Removed the ${saved.length} downloaded, DB untouched. Re-run.`);
  process.exit(1);
}
console.log(`\nDownloaded ${saved.length} avatars to ${dir}`);

// 2-4. DB work.
await mongoose.connect(process.env.DATABASE_URL);
const col = mongoose.connection.collection("feedbacks");
try {
  const old = await col.find({}).toArray();
  fs.mkdirSync("backups", { recursive: true });
  const backup = path.join("backups", `feedback-${new Date().toISOString().slice(0, 10)}.json`);
  fs.writeFileSync(backup, JSON.stringify(old, null, 2));
  console.log(`Backed up ${old.length} old reviews to ${backup}`);

  await col.insertMany(
    picked.map((p) => ({
      clientName: p.clientName,
      feedbackDate: p.date.toISOString().slice(0, 10),
      rating: p.rating,
      feedback: p.feedback,
      image: p.image,
      createdAt: p.date,
      updatedAt: p.date,
      __v: 0,
    }))
  );
  console.log(`Inserted ${picked.length} new reviews`);

  const oldIds = old.map((o) => o._id);
  if (oldIds.length) await col.deleteMany({ _id: { $in: oldIds } });
  for (const o of old) {
    if (typeof o.image === "string" && !/[\/]/.test(o.image)) {
      fs.rmSync(path.join(dir, o.image), { force: true });
    }
  }
  console.log(`Deleted ${old.length} old reviews and their images`);
} finally {
  await mongoose.disconnect();
}
console.log("\nDone. The site reads reviews per request, so reload / and /about to check. If a page still shows old data, restart: pm2 restart nyc-clean");
