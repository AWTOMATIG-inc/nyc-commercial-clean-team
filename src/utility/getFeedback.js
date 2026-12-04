"use server";
import { db_connect } from "@/database";
import { FeedbackModel } from "@/database/models/feedbackModel";

// Small stable string hash (FNV-1a), so the same seed always gives the same order.
const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

// No seed: the newest reviews. With a seed (a page slug): a stable sample that
// differs from page to page, so pages don't all show the same testimonials.
export const getFeedback = async (seed, limit = 12) => {
  try {
    await db_connect();
    const all = JSON.parse(
      JSON.stringify(await FeedbackModel.find().sort({ createdAt: -1 }).lean())
    );
    if (!seed) return all.slice(0, limit);
    return all
      .map((item) => ({ item, key: hash(`${seed}:${item._id}`) }))
      .sort((a, b) => a.key - b.key)
      .slice(0, limit)
      .map(({ item }) => item);
  } catch (err) {
    console.error(err);
    throw err;
  }
};
