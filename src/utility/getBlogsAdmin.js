import "server-only";
import { db_connect } from "@/database";
import { BlogModel } from "@/database/models/blogModel";
import { isValidObjectId } from "mongoose";

// Returns drafts too. Call requireAdmin() before using it in a page.
export async function getBlogForAdmin(id) {
  if (!isValidObjectId(id)) return null;
  await db_connect();
  const blog = await BlogModel.findById(id).select("-comments").lean();
  return blog ? JSON.parse(JSON.stringify(blog)) : null;
}
