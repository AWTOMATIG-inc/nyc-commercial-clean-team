import { db_connect } from "@/database";
import { QuoteModel, QUOTE_STATUSES } from "@/database/models/quoteModel";
import {
  getAdmin,
  isValidId,
  logActivity,
  quoteLabel,
  sendDeleteAlert,
  tryLogActivity,
} from "@/lib/audit";
import { NextResponse } from "next/server";

const notFound = () =>
  NextResponse.json({ error: "Quote not found" }, { status: 404 });

// Auth is enforced for every non-public /api route in src/proxy.js.
export async function PATCH(request, context) {
  const { id } = await context.params;
  if (!isValidId(id)) return notFound();

  try {
    const body = await request.json();
    const status = body?.status;
    if (!QUOTE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    await db_connect();
    const quote = await QuoteModel.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { status },
      { new: true, runValidators: true },
    );
    if (!quote) {
      const trashed = await QuoteModel.exists({ _id: id });
      if (trashed) {
        return NextResponse.json(
          { error: "This quote is in the Trash. Restore it first." },
          { status: 409 },
        );
      }
      return notFound();
    }
    return NextResponse.json({ success: true, data: quote }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}

// Default: move to Trash. ?permanent=true: delete for good, only from the Trash.
export async function DELETE(request, context) {
  const { id } = await context.params;
  if (!isValidId(id)) return notFound();
  const permanent = request.nextUrl.searchParams.get("permanent") === "true";

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await db_connect();

    if (permanent) {
      const trashed = await QuoteModel.findOne({
        _id: id,
        deletedAt: { $ne: null },
      }).lean();
      if (!trashed) {
        const live = await QuoteModel.exists({ _id: id });
        if (live) {
          return NextResponse.json(
            { error: "Move the quote to Trash before deleting it forever" },
            { status: 409 },
          );
        }
        return notFound();
      }

      // Keep a full copy first. If that fails, don't delete.
      try {
        await logActivity({
          request,
          admin,
          action: "quote.purge",
          entityType: "quote",
          entityId: id,
          entityLabel: quoteLabel(trashed),
          snapshot: trashed,
        });
      } catch (error) {
        console.error("Audit write failed, quote not deleted:", error);
        return NextResponse.json(
          { error: "Could not record the delete, nothing was deleted" },
          { status: 500 },
        );
      }

      const removed = await QuoteModel.findOneAndDelete({
        _id: id,
        deletedAt: { $ne: null },
      });
      if (!removed) return notFound();

      await sendDeleteAlert({
        request,
        admin,
        entityType: "quote",
        entityLabel: quoteLabel(trashed),
        permanent: true,
      });
      return NextResponse.json(
        { message: "Quote deleted forever" },
        { status: 200 },
      );
    }

    const quote = await QuoteModel.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date(), deletedBy: admin },
      { new: true },
    ).lean();
    if (!quote) return notFound();

    await tryLogActivity({
      request,
      admin,
      action: "quote.delete",
      entityType: "quote",
      entityId: id,
      entityLabel: quoteLabel(quote),
      snapshot: quote,
    });
    await sendDeleteAlert({
      request,
      admin,
      entityType: "quote",
      entityLabel: quoteLabel(quote),
    });
    return NextResponse.json(
      { message: "Quote moved to Trash" },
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
