import { db_connect } from "@/database";
import { ActivityLogModel } from "@/database/models/activityLogModel";
import { NextResponse } from "next/server";

// Read only, admin only (not in PUBLIC_ROUTES in src/proxy.js).
// The activity log has no update or delete API on purpose.
const TYPE_ACTIONS = {
  delete: ["booking.delete", "quote.delete", "user.delete"],
  restore: ["booking.restore", "quote.restore"],
  purge: ["booking.purge", "quote.purge"],
};

export async function GET(request) {
  const query = Object.fromEntries(request.nextUrl.searchParams);
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (TYPE_ACTIONS[query.type]) {
    filter.action = { $in: TYPE_ACTIONS[query.type] };
  }

  try {
    await db_connect();
    const [rows, total] = await Promise.all([
      ActivityLogModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLogModel.countDocuments(filter),
    ]);
    return NextResponse.json(
      {
        success: true,
        data: rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
