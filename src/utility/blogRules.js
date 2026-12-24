// Rules for blog posts, shared by the API, the dashboard form and the pages.
import { makeSlug } from "./makeSlug";

// Filter for every public blog query. Posts from before drafts existed have no
// status field, so this must stay "not a draft", never `status: "published"`.
export const PUBLIC_BLOG = { status: { $ne: "draft" } };
export const isDraft = (blog) => blog?.status === "draft";

// A post's public date. Older posts have no publishedAt.
export const blogDate = (blog) => blog.publishedAt || blog.createdAt;
export const newestFirst = (a, b) => new Date(blogDate(b)) - new Date(blogDate(a));

export const BLOG_LIMITS = {
  slug: 120,
  metaTitle: 70,
  metaDescription: 160,
  imageAlt: 125,
  shortDescription: 150,
};
export const BLOG_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

// Returns an error message, or null when the slug is fine.
export function slugError(slug) {
  if (!slug) return "URL is required";
  if (slug.length > BLOG_LIMITS.slug) return `URL must be at most ${BLOG_LIMITS.slug} characters`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use lowercase letters, numbers and single hyphens only";
  }
  // next.config.mjs redirects /blogs/<number> to /blogs (old WordPress paging).
  if (/^\d+$/.test(slug)) return "URL can't be only numbers";
  return null;
}

// A valid slug for a title. Long titles are cut at a whole word.
export function titleToSlug(title) {
  let slug = makeSlug(title || "");
  if (slug.length > BLOG_LIMITS.slug) {
    slug = slug.slice(0, BLOG_LIMITS.slug + 1).replace(/-[^-]*$/, "").slice(0, BLOG_LIMITS.slug);
  }
  slug = slug.replace(/^-+|-+$/g, "");
  return slugError(slug) ? `post-${slug}`.replace(/-+$/, "") : slug;
}

export const plainText = (html) =>
  (html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// Checks that apply to drafts and published posts alike.
export function blogFieldError(blog) {
  const { title, metaTitle, metaDescription, shortDescription, content } = blog;
  if (!title || title.length < 3) return "Title must be at least 3 characters";
  if (metaTitle?.length > BLOG_LIMITS.metaTitle) {
    return `SEO title must be at most ${BLOG_LIMITS.metaTitle} characters`;
  }
  if (metaTitle && metaTitle === title) return "SEO title must differ from the article title";
  if (metaDescription?.length > BLOG_LIMITS.metaDescription) {
    return `Meta description must be at most ${BLOG_LIMITS.metaDescription} characters`;
  }
  if (shortDescription?.length > BLOG_LIMITS.shortDescription) {
    return `Short description must be at most ${BLOG_LIMITS.shortDescription} characters`;
  }
  if (/<img[^>]+src=["']?data:/i.test(content || "")) {
    return "An image is pasted inside the text. Remove it and add it with the image button";
  }
  return null;
}

// What a post needs before the public can see it.
export function publishError(blog) {
  if (plainText(blog.content).length < 10) return "Content must be at least 10 characters";
  if (!blog.shortDescription || blog.shortDescription.length < 5) {
    return "Short description must be at least 5 characters";
  }
  if (!blog.image) return "Featured image is required";
  return null;
}
