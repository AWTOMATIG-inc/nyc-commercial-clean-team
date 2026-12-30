import { db_connect } from "@/database";
import { QuoteModel } from "@/database/models/quoteModel";
import { sendQuoteEmails } from "@/lib/quoteEmails";
import { pickStrings } from "@/lib/sanitize";
import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";

const QUOTE_FIELDS = [
  "fullName",
  "email",
  "phone",
  "facilityType",
  "zipCode",
  "category",
];

export async function POST(request) {
  const formData = await request.formData();
  const quoteFormData = pickStrings(Object.fromEntries(formData), QUOTE_FIELDS);
  try {
    await db_connect();
    const quoteData = await QuoteModel.create(quoteFormData);
    if (!quoteData) {
      return NextResponse.json(
        { error: "quote creation failed" },
        { status: 500 },
      );
    }

    // Sent after the response, so the customer never waits for Gmail and a mail
    // failure can't turn a saved quote into an error.
    after(() => sendQuoteEmails(quoteData));

    const paths = ["/", "/dashboard/quotes"];
    paths.forEach((p) => revalidatePath(p));
    return NextResponse.json(quoteData, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const query = Object.fromEntries(searchParams);
  const page = Number(query?.page) || 1;
  const limit = Number(query?.limit) || 10;
  const skip = (page - 1) * limit;
  const showTrash = query.deleted === "true";
  // Live quotes by default, only trashed ones with ?deleted=true.
  const conditions = [
    showTrash ? { deletedAt: { $ne: null } } : { deletedAt: null },
  ];
  if (query.status && query.status !== "all") {
    // Older quotes have no status field; they count as pending.
    conditions.push(
      query.status === "pending"
        ? { $or: [{ status: "pending" }, { status: { $exists: false } }] }
        : { status: query.status },
    );
  }
  const searchQuery = { $and: conditions };
  try {
    await db_connect();
    const quotes = await QuoteModel.find(searchQuery)
      .skip(skip)
      .limit(limit)
      .sort(showTrash ? { deletedAt: -1 } : { createdAt: -1 });

    const total = await QuoteModel.countDocuments(searchQuery);
    const quoteData = {
      success: true,
      data: quotes,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
      message: "All quotes fetched successfully",
    };
    return NextResponse.json(quoteData, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
