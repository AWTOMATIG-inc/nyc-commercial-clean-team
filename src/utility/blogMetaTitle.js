// Browser title for a blog post. Semrush flags titles over 70 chars and
// titles identical to the H1 (the post title), so the result must stay
// within 70 chars and never equal the post title.
const MAX = 70;
const BRAND = " | nyccleantinc";
const SHORT = " | NYC";

export function blogMetaTitle(title) {
  if (title.length + BRAND.length <= MAX) return title + BRAND;
  if (title.length + SHORT.length <= MAX) return title + SHORT;
  // Too long for any suffix: shorten, which also makes it differ from the H1.
  const beforeColon = title.split(":")[0];
  if (beforeColon.length <= 60) return beforeColon;
  return title
    .slice(0, 60)
    .replace(/\s+\S*$/, "")
    .replace(/(\s+(and|or|of|a|an|the|to|for|in|on|what|how|why|vs))+$/i, "")
    .replace(/[\s,;-]+$/, "");
}
