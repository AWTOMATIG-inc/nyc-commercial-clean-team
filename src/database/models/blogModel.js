import mongoose, { models } from "mongoose";

// Drafts only need a title. This runs on create only. The API checks updates and
// minimum lengths (publishError in src/utility/blogRules.js).
const requiredWhenPublic = [
  function () {
    return this.status !== "draft";
  },
  "{PATH} is required",
];

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
    },
    slug: {
      type: String,
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: requiredWhenPublic,
      trim: true,
    },
    shortDescription: {
      type: String,
      required: requiredWhenPublic,
      trim: true,
      maxlength: 150,
    },
    image: {
      type: String,
      required: requiredWhenPublic,
    },
    // Alt text for the featured image. Optional: older posts don't have it
    // and the page falls back to the title.
    imageAlt: {
      type: String,
      trim: true,
      maxlength: 125,
      default: "",
    },
    // Text for Google. Optional: the page falls back to the title and the
    // short description.
    metaTitle: { type: String, trim: true, maxlength: 70 },
    metaDescription: { type: String, trim: true, maxlength: 160 },
    // No default on purpose: older posts have no status and count as published.
    // Public queries must use PUBLIC_BLOG from src/utility/blogRules.js.
    status: { type: String, enum: ["draft", "published"] },
    // Set once, when the post first goes live.
    publishedAt: { type: Date },
    // URLs this post had while it was public. They redirect to the current one.
    previousSlugs: { type: [String], default: undefined },

    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
  },
  { timestamps: true },
);
export const BlogModel = models.Blog || mongoose.model("Blog", blogSchema);
