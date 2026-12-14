import { db_connect } from "@/database";
import { BookingModel } from "@/database/models/bookingModel";
import { bookingLabel, getAdmin, isValidId, tryLogActivity } from "@/lib/audit";
import { NextResponse } from "next/server";

// Admin only: not in PUBLIC_ROUTES in src/proxy.js.
export async function POST(request, context) {
  const { id } = await context.params;
  if (!isValidId(id)) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await db_connect();

    const booking = await BookingModel.findOneAndUpdate(
      { _id: id, deletedAt: { $ne: null } },
      { $set: { deletedAt: null }, $unset: { deletedBy: 1 } },
      { new: true },
    ).lean();
    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found in Trash" },
        { status: 404 },
      );
    }

    await tryLogActivity({
      request,
      admin,
      action: "booking.restore",
      entityType: "booking",
      entityId: id,
      entityLabel: bookingLabel(booking),
    });
    return NextResponse.json(
      { message: "Booking restored", data: booking },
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
