import BlogForm from "@/components/dashboard/blog/Blogform";
import { requireAdmin } from "@/lib/requireAdmin";
import { getBlogForAdmin } from "@/utility/getBlogsAdmin";
import { notFound } from "next/navigation";

export default async function BlogEdit({ params }) {
  await requireAdmin();
  const { id } = await params;
  const blog = await getBlogForAdmin(id);
  if (!blog) notFound();
  return <BlogForm key={blog._id} blog={blog} />;
}
