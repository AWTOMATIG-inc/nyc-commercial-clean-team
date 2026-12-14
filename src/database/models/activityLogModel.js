import mongoose, { Schema } from "mongoose";

export const ACTIVITY_ACTIONS = [
  "booking.delete",
  "booking.restore",
  "booking.purge",
  "quote.delete",
  "quote.restore",
  "quote.purge",
  "user.delete",
];

// Append-only audit trail. There is no API to update or delete these rows.
const activityLogSchema = new Schema(
  {
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ["booking", "quote", "user"],
      required: true,
    },
    entityId: {
      type: String,
      required: true,
    },
    // Human-readable name of the record, e.g. "#014 Jane Doe".
    entityLabel: {
      type: String,
      default: "",
    },
    // Copy of the record at the time of the action.
    snapshot: {
      type: Schema.Types.Mixed,
      default: null,
    },
    actor: {
      id: String,
      name: String,
      email: String,
    },
    ip: {
      type: String,
      default: "unknown",
    },
    userAgent: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

activityLogSchema.index({ createdAt: -1 });

export const ActivityLogModel =
  mongoose.models.ActivityLog ||
  mongoose.model("ActivityLog", activityLogSchema);
