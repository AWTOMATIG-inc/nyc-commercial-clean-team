import BlogArticle from "@/components/blogs/BlogArticle";
import CommentForm from "@/components/blogs/CommentForm";
import { getBlogBySlug, getBlogLinks, getRenamedBlogSlug } from "@/utility/getBlogs";
import { blogMetaTitle } from "@/utility/blogMetaTitle";
import { blogDate } from "@/utility/blogRules";
import { timeAgo } from "@/utility/timeAgo";
import { Icon } from "@iconify/react";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";

const SITE_URL = "https://nyccleantinc.com";
const SITE_NAME = "New York Commercial Clean Team Inc.";

const getCachedBlog = cache(async (slug) => getBlogBySlug(slug));

const postUrl = (slug) => `${SITE_URL}/blogs/${slug}`;
const imageUrl = (blog) => `${SITE_URL}/api/uploads/blog/${blog.image}`;
const metaDescription = (blog) => blog.metaDescription || blog.shortDescription;
const imageAlt = (blog) => blog.imageAlt || blog.title;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await getCachedBlog(slug);
  if (!blog) return {};
  const description = metaDescription(blog);
  const shareTitle = blog.metaTitle || blog.title;
  return {
    title: blog.metaTitle || blogMetaTitle(blog.title),
    description,
    alternates: { canonical: postUrl(slug) },
    openGraph: {
      type: "article",
      title: shareTitle,
      description,
      url: postUrl(slug),
      siteName: SITE_NAME,
      locale: "en_US",
      publishedTime: blogDate(blog),
      modifiedTime: blog.updatedAt,
      images: [{ url: imageUrl(blog), alt: imageAlt(blog) }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [imageUrl(blog)],
    },
  };
}

// Article + breadcrumb structured data for Google. "<" is escaped so a title
// from the DB can never close the script tag.
function BlogJsonLd({ blog, slug }) {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: blog.title,
      description: metaDescription(blog),
      image: [imageUrl(blog)],
      datePublished: blogDate(blog),
      dateModified: blog.updatedAt,
      author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon.png` },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": postUrl(slug) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blogs", item: `${SITE_URL}/blogs` },
        { "@type": "ListItem", position: 3, name: blog.title, item: postUrl(slug) },
      ],
    },
  ];
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export default async function BlogDetails({ params }) {
  const { slug } = await params;
  const [blog, blogLinks] = await Promise.all([
    getCachedBlog(slug),
    getBlogLinks(),
  ]);
  if (!blog) {
    // The post may have had this URL before it was renamed.
    const newSlug = await getRenamedBlogSlug(slug);
    if (newSlug) permanentRedirect(`/blogs/${newSlug}`);
    notFound();
  }
  const moreBlogs = blogLinks.filter((b) => b.slug !== slug).slice(0, 5);
  return (
    <main>
      <BlogJsonLd blog={blog} slug={slug} />
      <section className="container my-8 sm:my-16">
        <div>
          <BlogArticle blog={blog} />
          {blog.comments.length > 0 && (
            <div className="mt-8 sm:mt-16">
              <h2 className="heading-2">{blog.comments.length} Comments</h2>
              <div className="mt-10 space-y-6 body-text">
                {blog.comments.map((comment) => (
                  <div
                    key={comment._id}
                    className="max-w-180.5 flex flex-col sm:flex-row sm:items-start  gap-4 border-b pb-10"
                  >
                    <div className="bg-[#F78E8E] size-20 rounded-full flex items-center justify-center text-white">
                      <Icon
                        icon="clarity:avatar-solid"
                        width="50"
                        height="50"
                      />
                    </div>
                    <div className="flex-1">
                      <h6 className="heading-6 font-semibold capitalize">
                        {comment.name}
                      </h6>
                      <p className="text-sm sm:text-sm lg:text-[15px] font-light">
                        {timeAgo(comment.createdAt)}
                      </p>
                      <p className="font-light mt-1 text-base">
                        {comment.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 sm:mt-16">
            <CommentForm blogId={blog._id} />
          </div>
        </div>
      </section>
      {moreBlogs.length > 0 && (
        <section className="container mb-10 sm:mb-16">
          <h2 className="text-slate text-2xl font-bold">More from our blog</h2>
          <ul className="mt-4 space-y-3">
            {moreBlogs.map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/blogs/${b.slug}`}
                  className="text-light-blue hover:underline hover:text-blue-500"
                >
                  {b.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
