import BlogArticle from "@/components/blogs/BlogArticle";
import { requireAdmin } from "@/lib/requireAdmin";
import { isDraft } from "@/utility/blogRules";
import { getBlogForAdmin } from "@/utility/getBlogsAdmin";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Draft preview",
  robots: { index: false, follow: false },
};

// Outside the (dashboard) group so the article shows at full width, without the
// sidebar. That layout's login check doesn't apply here: requireAdmin() does it.
export default async function BlogPreview({ params }) {
  await requireAdmin();
  const { id } = await params;
  const blog = await getBlogForAdmin(id);
  if (!blog) notFound();
  return (
    <main>
      <div className="sticky top-0 z-50 bg-slate text-white px-4 py-3 flex items-center justify-center gap-4 text-sm">
        <span>
          {isDraft(blog)
            ? "Draft preview. Only logged-in admins can see this page."
            : "This article is live."}
        </span>
        <Link href={`/dashboard/blog/edit/${blog._id}`} className="underline font-semibold">
          Back to editing
        </Link>
      </div>
      <section className="container my-8 sm:my-16">
        <BlogArticle blog={blog} />
      </section>
    </main>
  );
}
