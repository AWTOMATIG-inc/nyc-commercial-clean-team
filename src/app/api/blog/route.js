import { db_connect } from "@/database";
import { BlogModel } from "@/database/models/blogModel";
import { freeSlug, isSlugTaken, readBlogForm, revalidateBlog } from "@/lib/blogInput";
import { uploadBlogImage } from "@/lib/blogImage";
import { deleteFile } from "@/lib/deleteFile";
import { UPLOAD_ERROR } from "@/lib/fileuploader";
import { verifyToken } from "@/lib/jwt";
import {
  blogFieldError,
  newestFirst,
  publishError,
  slugError,
  titleToSlug,
} from "@/utility/blogRules";
import { NextResponse } from "next/server";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request) {
  const user = await verifyToken(request.cookies.get("token")?.value);
  if (!user) return fail("Unauthorized", 401);

  let savedImage;
  try {
    const { data, status, image } = readBlogForm(await request.formData());
    const draft = status === "draft";

    const invalid =
      blogFieldError(data) ||
      (data.slug && slugError(data.slug)) ||
      (!draft && publishError({ ...data, image }));
    if (invalid) return fail(invalid);

    await db_connect();
    if (data.slug && (await isSlugTaken(data.slug))) {
      return fail("Another article already uses this URL, or used it before", 409);
    }

    if (image) {
      savedImage = (await uploadBlogImage(image))?.filename;
      if (!savedImage) return fail(UPLOAD_ERROR);
    }

    // Empty optional fields are left out, so a draft has no blank values.
    const fields = Object.fromEntries(Object.entries(data).filter(([, value]) => value));
    const blog = await BlogModel.create({
      ...fields,
      slug: data.slug || (await freeSlug(titleToSlug(data.title))),
      ...(savedImage && { image: savedImage }),
      status: draft ? "draft" : "published",
      ...(!draft && { publishedAt: new Date() }),
      author: user.id,
    });

    if (!draft) revalidateBlog(blog.slug);
    return NextResponse.json(blog);
  } catch (error) {
    console.log(error);
    if (savedImage) deleteFile("blog", savedImage);
    return fail("something went wrong", 500);
  }
}

export async function GET(request) {
  try {
    await db_connect();
    // Admin list, drafts included. The article body isn't needed there.
    const blog = await BlogModel.find().select("-content").lean();
    blog.sort(newestFirst);
    return NextResponse.json(blog, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
