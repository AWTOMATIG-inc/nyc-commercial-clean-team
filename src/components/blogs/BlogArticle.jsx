import { blogDate } from "@/utility/blogRules";
import { GetTime } from "@/utility/GetTime";
import Image from "next/image";

const contentHtml = (html) =>
  (html || "")
    // Some posts were pasted from the old local WordPress build and still link to
    // http://localhost/wordpress/. Point those at the homepage so crawlers don't
    // report broken external links.
    .replace(/href="https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?[^"]*"/gi, 'href="/"')
    // The old editor added target="_blank" to every link. Links to our own pages
    // should open in the same tab.
    .replace(
      /<a\s[^>]*href="(?:\/(?!\/)|https?:\/\/(?:www\.)?nyccleantinc\.com)[^"]*"[^>]*>/gi,
      (tag) => tag.replace(/\s+target="_blank"/i, "").replace(/\s+rel="noopener noreferrer"/i, ""),
    )
    .replace(/<img /gi, '<img loading="lazy" decoding="async" ')
    .replace(/&nbsp;/g, " ")
    .replace(/<p><\/p>/g, "");

// The article itself. Used by the live page and the draft preview, so both look
// the same. A draft may still miss its image, text and dates.
export default function BlogArticle({ blog }) {
  const published = blogDate(blog);
  return (
    <>
      <div className="relative">
        {blog.image ? (
          <Image
            src={`/api/uploads/blog/${blog.image}`}
            alt={blog.imageAlt || blog.title}
            width={1920}
            height={1080}
            className="aspect-video w-full rounded-xl"
          />
        ) : (
          <div className="aspect-video w-full rounded-xl bg-slate-200 flex items-center justify-center text-slate-600">
            No featured image yet
          </div>
        )}
        <div className="max-w-42 sm:max-w-40 h-12 px-2  md:h-21.5 bg-[#F78E8E] flex items-center justify-center text-center rounded-xl absolute bottom-0 right-0">
          <h6 className="heading-6 ">{GetTime(published)}</h6>
        </div>
      </div>
      <div className="mt-8 sm:mt-16">
        <h1 className="heading-2 capitalize">{blog.title}</h1>
        <p className="mt-3 text-sm text-slate-600">
          Published <time dateTime={published}>{GetTime(published)}</time>
          {" · "}Last Updated <time dateTime={blog.updatedAt}>{GetTime(blog.updatedAt)}</time>
        </p>
        <div
          className="mt-6 post-content body-text"
          dangerouslySetInnerHTML={{ __html: contentHtml(blog.content) }}
        />
      </div>
    </>
  );
}
