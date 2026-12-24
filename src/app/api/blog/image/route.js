import { fileuploader, UPLOAD_ERROR } from "@/lib/fileuploader";
import { NextResponse } from "next/server";

// Images placed inside an article. Admin only: src/proxy.js checks the login.
export async function POST(request) {
  try {
    const filename = await fileuploader((await request.formData()).get("image"), "blog");
    if (!filename) return NextResponse.json({ error: UPLOAD_ERROR }, { status: 400 });
    return NextResponse.json({ src: `/api/uploads/blog/${filename}` });
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
