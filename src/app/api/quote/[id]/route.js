import { db_connect } from "@/database";
import { QuoteModel, QUOTE_STATUSES } from "@/database/models/quoteModel";
import { NextResponse } from "next/server";

// Auth is enforced for every non-public /api route in src/proxy.js.
export async function PATCH(request, context) {
  const { id } = await context.params;

  try {
    const body = await request.json();
    const status = body?.status;
    if (!QUOTE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    await db_connect();
    const quote = await QuoteModel.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );
    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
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

export async function DELETE(request, context) {
  const { id } = await context.params;

  try {
    await db_connect();
    const deleteQuote = await QuoteModel.findByIdAndDelete(id);
    if (!deleteQuote) {
      return new NextResponse(
        { error: "Quote deletion failed" },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { message: "Quote deleted successfully" },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}

