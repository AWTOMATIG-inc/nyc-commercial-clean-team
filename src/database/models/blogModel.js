import mongoose, { models } from "mongoose";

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
      required: true,
      trim: true,
      minlength: 10,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150,
    },
    image: {
      type: String,
      required: true,
    },
    // Alt text for the featured image. Optional: older posts don't have it
    // and the page falls back to the title.
    imageAlt: {
      type: String,
      trim: true,
      maxlength: 125,
      default: "",
    },

    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
  },
  { timestamps: true },
);
export const BlogModel = models.Blog || mongoose.model("Blog", blogSchema);
