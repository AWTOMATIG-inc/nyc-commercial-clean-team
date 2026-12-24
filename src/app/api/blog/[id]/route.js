import { db_connect } from "@/database";
import { BlogModel } from "@/database/models/blogModel";
import "@/database/models/commentModel";
import { isSlugTaken, readBlogForm, revalidateBlog } from "@/lib/blogInput";
import { uploadBlogImage } from "@/lib/blogImage";
import { deleteFile } from "@/lib/deleteFile";
import { UPLOAD_ERROR } from "@/lib/fileuploader";
import { blogFieldError, isDraft, publishError, slugError } from "@/utility/blogRules";
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function GET(request, context) {
  const { id } = await context.params;
  try {
    await db_connect();
    const blog = await BlogModel.findById(id).populate({
      path: "comments",
      model: "Comment",
    });

    if (!blog) {
      return new NextResponse("blog not found", { status: 404 });
    }

    return NextResponse.json(blog, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json("something went wrong", { status: 500 });
  }
}
export async function DELETE(request, context) {
  const { id } = await context.params;
  if (!isValidObjectId(id)) return fail("Article not found", 404);
  try {
    await db_connect();
    const blog = await BlogModel.findByIdAndDelete(id);
    if (!blog) return fail("Article not found", 404);
    deleteFile("blog", blog.image);
    revalidateBlog(blog.slug);
    return NextResponse.json({ message: "blog deleted successfully" });
  } catch (error) {
    console.log(error);
    return fail("something went wrong", 500);
  }
}

export async function PUT(request, context) {
  const { id } = await context.params;
  if (!isValidObjectId(id)) return fail("Article not found", 404);

  let savedImage;
  try {
    const { data, status, image } = readBlogForm(await request.formData());
    await db_connect();
    const current = await BlogModel.findById(id).lean();
    if (!current) return fail("Article not found", 404);

    const wasDraft = isDraft(current);
    if (status === "draft" && !wasDraft) {
      return fail("A published article can't go back to draft", 409);
    }
    const draft = wasDraft && status !== "published";

    // Check the article as it will be after this save.
    const next = { ...current, ...data, image: image || current.image };
    const invalid = blogFieldError(next) || (!draft && publishError(next));
    if (invalid) return fail(invalid);

    const update = { ...data };
    if (data.slug !== undefined && data.slug !== current.slug) {
      const badSlug = slugError(data.slug);
      if (badSlug) return fail(badSlug);
      if (await isSlugTaken(data.slug, id)) {
        return fail("Another article already uses this URL, or used it before", 409);
      }
      // The old URL redirects from now on. A draft's URL was never public.
      if (!wasDraft) {
        update.previousSlugs = [
          ...new Set([...(current.previousSlugs || []), current.slug]),
        ].filter((slug) => slug !== data.slug);
      }
    } else {
      delete update.slug;
    }
    if (wasDraft && !draft) {
      update.status = "published";
      update.publishedAt = new Date();
    }

    if (image) {
      savedImage = (await uploadBlogImage(image))?.filename;
      if (!savedImage) return fail(UPLOAD_ERROR);
      update.image = savedImage;
    }

    const blog = await BlogModel.findByIdAndUpdate(id, { $set: update }, { returnDocument: "after" });
    if (!blog) {
      if (savedImage) deleteFile("blog", savedImage);
      return fail("Article not found", 404);
    }
    if (savedImage) deleteFile("blog", current.image);
    if (!draft) revalidateBlog(current.slug, blog.slug);
    return NextResponse.json(blog);
  } catch (error) {
    console.log(error);
    if (savedImage) deleteFile("blog", savedImage);
    return fail("something went wrong", 500);
  }
}
