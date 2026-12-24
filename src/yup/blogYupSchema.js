import {
  BLOG_IMAGE_MAX_BYTES,
  BLOG_LIMITS,
  plainText,
  slugError,
} from "@/utility/blogRules";
import * as yup from "yup";

const SUPPORTED_FORMATS = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const maxText = (label, max) =>
  yup.string().trim().max(max, `${label} must be at most ${max} characters`);

// The rules for a public article. "Save draft" checks only some fields.
// currentSlug: the saved URL. It isn't checked again unless it changes.
export const blogYupSchema = ({ hasImage, currentSlug }) =>
  yup.object({
    title: yup
      .string()
      .trim()
      .required("Title is required")
      .min(3, "Title must be at least 3 characters"),
    slug: yup
      .string()
      .trim()
      .test("slug", (value, ctx) => {
        // A new article may leave it empty: the URL is then made from the title.
        if (value === currentSlug || (!value && !currentSlug)) return true;
        const message = slugError(value);
        return message ? ctx.createError({ message }) : true;
      }),
    metaTitle: maxText("SEO title", BLOG_LIMITS.metaTitle).test(
      "not-title",
      "Must differ from the article title (Semrush reports duplicates)",
      (value, ctx) => !value || value !== ctx.parent.title?.trim(),
    ),
    metaDescription: maxText("Meta description", BLOG_LIMITS.metaDescription),
    content: yup
      .string()
      .test("text", "Write at least 10 characters", (value) => plainText(value).length >= 10),
    shortDescription: maxText("Short description", BLOG_LIMITS.shortDescription)
      .required("Short description is required")
      .min(5, "Short description must be at least 5 characters"),
    imageAlt: maxText("Alt text", BLOG_LIMITS.imageAlt),
    image: yup
      .mixed()
      .test("required", "Image is required", (value) => hasImage || value?.length > 0)
      .test(
        "fileSize",
        "The image must be 8 MB or smaller",
        (value) => !value?.[0] || value[0].size <= BLOG_IMAGE_MAX_BYTES,
      )
      .test(
        "fileFormat",
        "Use a JPG, PNG, WebP, GIF or AVIF image",
        (value) => !value?.[0] || SUPPORTED_FORMATS.includes(value[0].type),
      ),
  });
