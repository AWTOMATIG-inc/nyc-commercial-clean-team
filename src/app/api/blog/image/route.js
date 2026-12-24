import { uploadBlogImage } from "@/lib/blogImage";
import { UPLOAD_ERROR } from "@/lib/fileuploader";
import { NextResponse } from "next/server";

// Images placed inside an article. Admin only: src/proxy.js checks the login.
export async function POST(request) {
  try {
    const image = await uploadBlogImage((await request.formData()).get("image"));
    if (!image) return NextResponse.json({ error: UPLOAD_ERROR }, { status: 400 });
    return NextResponse.json({
      src: `/api/uploads/blog/${image.filename}`,
      width: image.width,
      height: image.height,
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
