import { db_connect } from "@/database";
import { BlogModel } from "@/database/models/blogModel";
import { UserModel } from "@/database/models/userModel";
import { deleteFile } from "@/lib/deleteFile";
import { fileuploader, UPLOAD_ERROR } from "@/lib/fileuploader";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
export async function GET(request, context) {
  const { id } = await context.params;
  console.log(UserModel);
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
  console.log(UserModel);

  try {
    await db_connect();
    const deleteBlog = await BlogModel.findByIdAndDelete(id);
    if (!deleteBlog) {
      return new NextResponse(
        { error: "blog deletion failed" },
        { status: 500 },
      );
    }
    deleteFile("blog", deleteBlog.image);
    const paths = ["/", "/blogs", "/blog/" + deleteBlog.slug];
    paths.forEach((p) => revalidatePath(p));
    return NextResponse.json(
      { message: "blog deleted successfully" },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
export async function PUT(request, context) {
  const { id } = await context.params;
  const formData = await request.formData();
  const { image, title, content, shortDescription, existingImage, imageAlt } =
    Object.fromEntries(formData);

  if (
    !formData.has("title") ||
    !formData.has("content") ||
    !formData.has("shortDescription") ||
    (!formData.has("image") && !existingImage)
  ) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }
  let blogData;
  try {
    // The slug is left out on purpose: an edit must never change a live URL.
    if (image) {
      const filename = await fileuploader(image, "blog");
      if (!filename) {
        return NextResponse.json({ error: UPLOAD_ERROR }, { status: 400 });
      }
      blogData = {
        title,
        content,
        shortDescription,
        image: filename,
      };
    } else {
      blogData = {
        title,
        content,
        shortDescription,
        image: existingImage,
      };
    }
    // Only touch imageAlt when the form sent it, so an older client can't
    // wipe it.
    if (formData.has("imageAlt")) {
      blogData.imageAlt = String(imageAlt || "").trim().slice(0, 125);
    }

    await db_connect();
    const editBlog = await BlogModel.findByIdAndUpdate(id, blogData);
    if (!editBlog) {
      return new NextResponse(
        { error: "blog deletion failed" },
        { status: 500 },
      );
    }
    if (image) {
      deleteFile("blog", existingImage);
    }
    const paths = ["/", "/blogs"];
    paths.forEach((p) => revalidatePath(p));
    return NextResponse.json(
      { message: "blog updated successfully" },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
