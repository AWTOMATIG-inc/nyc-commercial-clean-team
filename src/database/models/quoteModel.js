import mongoose, { Schema } from "mongoose";

export const QUOTE_STATUSES = ["pending", "reviewed", "approved"];

const quoteSchema = new Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      minlength: [3, "Full name must be at least 3 characters"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Email is invalid"],
    },

    phone: {
      type: String,
      required: [true, "Phone number is required"],
      minlength: [10, "Phone number must be at least 10 digits"],
      trim: true,
    },
    facilityType: {
      type: String,
      required: [true, "Facility type is required"],
      trim: true,
    },
    zipCode: {
      type: String,
      required: [true, "Zip code is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: QUOTE_STATUSES,
      default: "pending",
    },
    // Trash: null means live. Old docs have no field, which { deletedAt: null } also matches.
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    deletedBy: {
      id: String,
      name: String,
      email: String,
    },
  },
  {
    timestamps: true,
  },
);

export const QuoteModel =
  mongoose.models.Quote || mongoose.model("Quote", quoteSchema);
