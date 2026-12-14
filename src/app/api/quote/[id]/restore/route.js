import { db_connect } from "@/database";
import { QuoteModel } from "@/database/models/quoteModel";
import { quoteLabel, getAdmin, isValidId, tryLogActivity } from "@/lib/audit";
import { NextResponse } from "next/server";

// Admin only: not in PUBLIC_ROUTES in src/proxy.js.
export async function POST(request, context) {
  const { id } = await context.params;
  if (!isValidId(id)) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await db_connect();

    const quote = await QuoteModel.findOneAndUpdate(
      { _id: id, deletedAt: { $ne: null } },
      { $set: { deletedAt: null }, $unset: { deletedBy: 1 } },
      { new: true },
    ).lean();
    if (!quote) {
      return NextResponse.json(
        { error: "Quote not found in Trash" },
        { status: 404 },
      );
    }

    await tryLogActivity({
      request,
      admin,
      action: "quote.restore",
      entityType: "quote",
      entityId: id,
      entityLabel: quoteLabel(quote),
    });
    return NextResponse.json(
      { message: "Quote restored", data: quote },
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
