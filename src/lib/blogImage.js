import sharp from "sharp";
import { readImageFile, saveUpload } from "@/lib/fileuploader";

const MAX_WIDTH = 1920;

// Saves a blog image as a web-sized WebP: turned upright, at most 1920 px wide,
// without camera data such as GPS. GIFs are kept as they are, or they would stop
// moving. Returns { filename, width, height }, or null for a bad file.
export async function uploadBlogImage(file) {
  const image = await readImageFile(file);
  if (!image) return null;
  try {
    if (image.extension === ".gif") {
      const { width, height } = await sharp(image.buffer).metadata();
      return { filename: saveUpload("blog", image.buffer, ".gif"), width, height };
    }
    const { data, info } = await sharp(image.buffer)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return { filename: saveUpload("blog", data, ".webp"), width: info.width, height: info.height };
  } catch (error) {
    console.error("Blog image could not be processed:", error.message);
    return null;
  }
}
