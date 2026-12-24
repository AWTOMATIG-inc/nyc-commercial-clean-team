import "server-only";

import { db_connect } from "@/database";
import { BlogModel } from "@/database/models/blogModel";
import { CommentModel } from "@/database/models/commentModel"; 
import { UserModel } from "@/database/models/userModel";
import { newestFirst, PUBLIC_BLOG } from "@/utility/blogRules";

// Everything here is public: drafts are never returned. For dashboard reads use
// getBlogsAdmin.js.
export const getBlogs = async () => {
  try {
    await db_connect();
    const blogs = await BlogModel.find(PUBLIC_BLOG).lean();
    blogs.sort(newestFirst);
    return JSON.parse(JSON.stringify(blogs));
  } catch (err) {
    console.error(err);
    throw err;
  }
};
// Titles and slugs only, for internal links (skips the heavy post body).
export const getBlogLinks = async () => {
  try {
    await db_connect();
    const blogs = await BlogModel.find(PUBLIC_BLOG, {
      title: 1,
      slug: 1,
      createdAt: 1,
      publishedAt: 1,
    }).lean();
    blogs.sort(newestFirst);
    return JSON.parse(JSON.stringify(blogs));
  } catch (err) {
    console.error(err);
    throw err;
  }
};
export const getBlogById = async (id) => {
  try {
    console.log(CommentModel);
    await db_connect();
    const blogs = await BlogModel.findOne({ _id: id, ...PUBLIC_BLOG }).populate("comments").lean();
    return JSON.parse(JSON.stringify(blogs));
  } catch (err) {
    console.error(err);
    throw err;
  }
};
export const getBlogBySlug = async (slug) => {
  try {
    console.log(CommentModel);
    await db_connect();
    const blogs = await BlogModel.findOne({ slug, ...PUBLIC_BLOG }).populate("comments").lean();
    return JSON.parse(JSON.stringify(blogs));
  } catch (err) {
    console.error(err);
    throw err;
  }
};
export const getBlogByAuthorId = async (id) => {
  try {
    await db_connect();
    const user = await UserModel.findById(id);
    if (!user) {
      throw new Error("User not found!");
      return;
    }
    const blogs = await BlogModel.find({
      author: id,
      ...PUBLIC_BLOG,
    }).lean();
    const blogAndUserObj = {
      user: JSON.parse(JSON.stringify(user)),
      blogs: JSON.parse(JSON.stringify(blogs)),
    };
    return blogAndUserObj;
  } catch (err) {
    console.error(err);
    throw err;
  }
};
// The current slug of the post that used this URL before, or null.
export const getRenamedBlogSlug = async (oldSlug) => {
  await db_connect();
  const blog = await BlogModel.findOne({ previousSlugs: oldSlug, ...PUBLIC_BLOG })
    .select("slug")
    .lean();
  return blog?.slug ?? null;
};
