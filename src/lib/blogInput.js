import { BlogModel } from "@/database/models/blogModel";
import { revalidatePath } from "next/cache";

const TEXT_FIELDS = [
  "title",
  "content",
  "shortDescription",
  "imageAlt",
  "metaTitle",
  "metaDescription",
  "slug",
];

// Only the fields the form sent, so an older client can't wipe the others.
export function readBlogForm(formData) {
  const data = {};
  for (const key of TEXT_FIELDS) {
    if (formData.has(key)) data[key] = String(formData.get(key)).trim();
  }
  if (data.imageAlt) data.imageAlt = data.imageAlt.slice(0, 125);
  const image = formData.get("image");
  return {
    data,
    status: formData.get("status"),
    image: image && typeof image === "object" && image.size > 0 ? image : null,
  };
}

// True when another post uses this URL now or used it before.
export async function isSlugTaken(slug, exceptId) {
  const query = { $or: [{ slug }, { previousSlugs: slug }] };
  if (exceptId) query._id = { $ne: exceptId };
  return Boolean(await BlogModel.exists(query));
}

export async function freeSlug(base, exceptId) {
  let slug = base;
  for (let n = 2; await isSlugTaken(slug, exceptId); n++) slug = `${base}-${n}`;
  return slug;
}

export function revalidateBlog(...slugs) {
  ["/", "/blogs", ...slugs.filter(Boolean).map((s) => `/blogs/${s}`)].forEach((p) =>
    revalidatePath(p),
  );
}
