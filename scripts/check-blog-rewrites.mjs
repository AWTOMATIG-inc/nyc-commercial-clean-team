// Checks the rewritten blog articles in blog-rewrites/posts.
//   node scripts/check-blog-rewrites.mjs            every post
//   node scripts/check-blog-rewrites.mjs <slug>...  only these posts
import fs from "node:fs";
import path from "node:path";

const dir = "blog-rewrites";
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
const bySlug = new Map(manifest.map((p) => [p.slug, p]));
const only = process.argv.slice(2);

// Posts restored from web archives, at their original URLs.
const restored = [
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
const brief = fs.readFileSync(path.join(dir, "style-brief.md"), "utf8");
const pages = new Set(["/contact", ...brief.match(/^(?:Service pages|Boroughs): .*$/gm).join(" ").match(/\/[a-z0-9/-]+/g)]);

const banned = [
  "additionally", "moreover", "furthermore", "crucial", "vital", "pivotal", "essential", "essentially",
  "comprehensive", "seamless", "seamlessly", "robust", "delve", "testament", "underscores?", "foster", "elevate",
  "leverage", "ever-evolving", "fast-paced", "bustling", "pristine", "spotless", "peace of mind", "game-changer",
  "look no further", "when it comes to", "in today's", "important to note", "at the end of the day",
  "in conclusion", "experts say", "studies show", "in our experience", "not just", "whether you're",
  "within 24 hours", "24.48 hours", "ensuring", "highlighting",
];

const posts = [];
for (const f of fs.readdirSync(path.join(dir, "posts")).filter((f) => f.endsWith(".md"))) {
  const raw = fs.readFileSync(path.join(dir, "posts", f), "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  posts.push({ slug: f.slice(0, -3), front: m?.[1], body: m?.[2].trim() });
}

const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*#]/g, "");
const shingles = (s) => {
  const w = plain(s).toLowerCase().match(/[a-z0-9']+/g) || [];
  return w.slice(0, -7).map((_, i) => w.slice(i, i + 8).join(" "));
};
const seen = new Map();
for (const p of posts) {
  if (!p.body) continue;
  for (const s of new Set(shingles(p.body))) seen.set(s, [...(seen.get(s) || []), p.slug]);
}

let failed = 0;
for (const p of posts.filter((p) => !only.length || only.includes(p.slug))) {
  const err = [];
  const rec = bySlug.get(p.slug);
  if (!rec) err.push("slug is not in manifest.json");
  if (!p.front) err.push("front matter is missing");
  else {
    if (!p.front.includes(`slug: ${p.slug}\n`)) err.push("front matter slug is wrong");
    if (rec && !p.front.includes(`title: ${rec.title}\n`)) err.push(`title must be exactly: ${rec.title}`);
    if (!/^question: \S/m.test(p.front)) err.push("question is missing");
    if (!/^sources: none$/m.test(p.front) && !/^ {2}- https?:\/\//m.test(p.front)) err.push("sources are missing");
  }
  const b = p.body || "";
  const words = (plain(b).match(/\S+/g) || []).length;
  if (words < 600 || words > 1400) err.push(`${words} words, expected 700 to 1,200`);
  if (/^# /m.test(b)) err.push("H1 is not allowed");
  if (/^#{4,} /m.test(b)) err.push("only ## and ### headings are allowed");
  if (/^[ \t]*\|/m.test(b)) err.push("tables are not allowed");
  if (/<[a-z/!]/i.test(b)) err.push("HTML is not allowed");
  if (/^(>|---|\*\*\*|```|!\[|\* |\+ )/m.test(b)) err.push("blockquote, rule, code, image or wrong bullet found");
  if (/^[ \t]+(-|\d+\.) /m.test(b)) err.push("nested or indented list found");
  for (const l of b.match(/^(?:- |\d+\. ).*$/gm) || []) if (/\]\(|\*\*/.test(l)) err.push(`link or bold in list item: ${l.slice(0, 60)}`);
  if (/[–—]/.test(b)) err.push("en or em dash found");
  if (/[‘’“”]/.test(b)) err.push("curly quote found");
  const text = plain(b);
  for (const w of banned) {
    const hit = text.match(new RegExp(`.{0,25}\\b${w}\\b.{0,25}`, "i"));
    if (hit) err.push(`banned: "${hit[0].trim()}"`);
  }
  const links = [...b.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  const internal = links.filter((l) => l.startsWith("/"));
  for (const l of internal) {
    const s = l.startsWith("/blogs/") ? l.slice(7) : null;
    if (s ? !(bySlug.has(s) || restored.includes(s)) : !pages.has(l)) err.push(`unknown link ${l}`);
    if (s === p.slug) err.push("links to itself");
  }
  for (const l of links) if (!/^(\/|https:\/\/)/.test(l)) err.push(`bad link ${l}`);
  if (internal.length < 3 || internal.length > 6) err.push(`${internal.length} internal links, expected 3 to 5`);
  if (!internal.includes("/contact")) err.push("no link to /contact");
  const shared = new Map();
  for (const s of new Set(shingles(b))) for (const o of seen.get(s) || []) if (o !== p.slug) shared.set(o, [...(shared.get(o) || []), s]);
  for (const [o, list] of shared) if (list.length >= 6) err.push(`repeats text from ${o}: "${list[0]}" (${list.length} matches)`);
  if (err.length) failed++;
  console.log(`${err.length ? "FAIL" : "ok  "} ${String(words).padStart(5)} words  ${p.slug}`);
  for (const e of err) console.log(`       - ${e}`);
}
for (const s of only) if (!posts.some((p) => p.slug === s)) { console.log(`FAIL  no file for ${s}`); failed++; }
console.log(`\n${posts.length} of ${manifest.length} posts written, ${failed} failing.`);
process.exit(failed ? 1 : 0);
