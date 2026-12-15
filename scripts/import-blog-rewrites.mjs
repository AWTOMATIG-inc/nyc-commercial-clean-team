// Adds the rewritten blog posts to the blogs collection, at their original id, URL, image and date.
//
//   node scripts/import-blog-rewrites.mjs <folder>            dry run, touches nothing
//   node scripts/import-blog-rewrites.mjs <folder> --commit   real run
//
// <folder> holds manifest.json and posts/<slug>.md. Run it from the app folder: images must
// already be in ./uploads/blog. DATABASE_URL comes from the environment, else ./.env.
// The author is the first admin. Posts whose slug or id already exists are skipped.
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";

const args = process.argv.slice(2);
const folder = args.find((a) => !a.startsWith("--"));
const commit = args.includes("--commit");
if (!folder) {
  console.error("Usage: node scripts/import-blog-rewrites.mjs <folder> [--commit]");
  process.exit(1);
}

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) =>
  escapeHtml(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) =>
      url.startsWith("/")
        ? `<a href="${url}">${text}</a>`
        : `<a href="${url}" rel="noopener noreferrer" target="_blank">${text}</a>`,
    )
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

// Only the Markdown that check-blog-rewrites.mjs allows: ##, ###, paragraphs, bold, links, flat lists.
export function toHtml(md) {
  const out = [];
  let list = null;
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
    para = [];
    list = null;
  };
  for (const raw of md.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^(##|###) (.+)$/);
    const item = line.match(/^(-|\d+\.) (.+)$/);
    if (!line) flush();
    else if (heading) {
      flush();
      out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);
    } else if (item) {
      const tag = item[1] === "-" ? "ul" : "ol";
      if (para.length || (list && list.tag !== tag)) flush();
      list ??= { tag, items: [] };
      list.items.push(item[2]);
    } else {
      if (list) flush();
      para.push(line);
    }
  }
  flush();
  return out.join("");
}

const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
const posts = [];
const problems = [];
for (const p of manifest) {
  const file = path.join(folder, "posts", `${p.slug}.md`);
  if (!fs.existsSync(file)) continue;
  const body = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/)?.[1];
  if (!body?.trim()) problems.push(`${p.slug}: no article text`);
  if (!fs.existsSync(path.join("uploads", "blog", p.image))) problems.push(`${p.slug}: image not found ${p.image}`);
  if (p.summary.length < 5 || p.summary.length > 150) problems.push(`${p.slug}: summary must be 5 to 150 characters`);
  posts.push({ ...p, content: toHtml(body || "") });
}
if (problems.length) {
  console.error("Nothing done:\n  " + problems.join("\n  "));
  process.exit(1);
}

dotenv.config({ quiet: true });
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing.");
  process.exit(1);
}
await mongoose.connect(process.env.DATABASE_URL);
const db = mongoose.connection;
console.log(`Database: ${db.host}/${db.name}`);
try {
  const admin = await db.collection("users").findOne({ role: "admin" }, { sort: { createdAt: 1 } });
  if (!admin) throw new Error("No admin user found. Create and promote an admin first.");
  const existing = await db.collection("blogs").find({}, { projection: { slug: 1 } }).toArray();
  const taken = new Set(existing.flatMap((b) => [b.slug, String(b._id)]));
  const todo = posts.filter((p) => !taken.has(p.slug) && !taken.has(p.id));
  console.log(`${posts.length} of ${manifest.length} articles written, ${todo.length} to create, ${existing.length} posts in the database now.\n`);
  for (const p of todo) console.log(`  ${p.createdAt.slice(0, 10)}  ${p.title}`);
  if (!commit) console.log("\nDry run: nothing written. Add --commit to run for real.");
  else if (todo.length) {
    await db.collection("blogs").insertMany(
      todo.map((p) => ({
        _id: new mongoose.Types.ObjectId(p.id),
        title: p.title,
        slug: p.slug,
        author: admin._id,
        content: p.content,
        shortDescription: p.summary,
        image: p.image,
        comments: [],
        createdAt: new Date(p.createdAt),
        updatedAt: new Date(),
        __v: 0,
      })),
    );
    console.log(`\nCreated ${todo.length} posts. Rebuild the app so the cached Blogs page shows them.`);
  }
} finally {
  await mongoose.disconnect();
}
