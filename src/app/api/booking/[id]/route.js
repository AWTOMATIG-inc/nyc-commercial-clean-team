import { db_connect } from "@/database";
import { BookingModel } from "@/database/models/bookingModel";
import { escapeHtml } from "@/lib/sanitize";
import {
  bookingLabel,
  getAdmin,
  isValidId,
  logActivity,
  sendDeleteAlert,
  tryLogActivity,
} from "@/lib/audit";
import { UserModel } from "@/database/models/userModel";
import { transporter } from "@/lib/transporter";
import { GetTime } from "@/utility/GetTime";
import { NextResponse } from "next/server";
export async function GET(request, context) {
  const { id } = await context.params;
  console.log(UserModel);
  try {
    await db_connect();
    const booking = await BookingModel.findById(id).populate("author");

    if (!booking) {
      return new NextResponse("Booking not found", { status: 404 });
    }

    return NextResponse.json(booking, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json("something went wrong", { status: 500 });
  }
}
const notFound = () =>
  NextResponse.json({ error: "Booking not found" }, { status: 404 });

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
      const trashed = await BookingModel.findOne({
        _id: id,
        deletedAt: { $ne: null },
      }).lean();
      if (!trashed) {
        const live = await BookingModel.exists({ _id: id });
        if (live) {
          return NextResponse.json(
            { error: "Move the booking to Trash before deleting it forever" },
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
          action: "booking.purge",
          entityType: "booking",
          entityId: id,
          entityLabel: bookingLabel(trashed),
          snapshot: trashed,
        });
      } catch (error) {
        console.error("Audit write failed, booking not deleted:", error);
        return NextResponse.json(
          { error: "Could not record the delete, nothing was deleted" },
          { status: 500 },
        );
      }

      const removed = await BookingModel.findOneAndDelete({
        _id: id,
        deletedAt: { $ne: null },
      });
      if (!removed) return notFound();

      await sendDeleteAlert({
        request,
        admin,
        entityType: "booking",
        entityLabel: bookingLabel(trashed),
        permanent: true,
      });
      return NextResponse.json(
        { message: "Booking deleted forever" },
        { status: 200 },
      );
    }

    const booking = await BookingModel.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date(), deletedBy: admin },
      { new: true },
    ).lean();
    if (!booking) return notFound();

    await tryLogActivity({
      request,
      admin,
      action: "booking.delete",
      entityType: "booking",
      entityId: id,
      entityLabel: bookingLabel(booking),
      snapshot: booking,
    });
    await sendDeleteAlert({
      request,
      admin,
      entityType: "booking",
      entityLabel: bookingLabel(booking),
    });
    return NextResponse.json(
      { message: "Booking moved to Trash" },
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
export async function PUT(request, context) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!status) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }
  if (!isValidId(id)) return notFound();
  try {
    await db_connect();
    const editBooking = await BookingModel.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { status },
      { runValidators: true },
    );
    if (!editBooking) {
      const trashed = await BookingModel.exists({ _id: id });
      if (trashed) {
        return NextResponse.json(
          { error: "This booking is in the Trash. Restore it first." },
          { status: 409 },
        );
      }
      return notFound();
    }
    let statusMessage = "";

    if (status === "pending") {
      statusMessage =
        "Your booking is currently pending review. We will update you soon.";
    } else if (status === "confirmed") {
      statusMessage =
        "Great news! Your booking has been confirmed successfully.";
    } else if (status === "cancelled") {
      statusMessage =
        "We regret to inform you that your booking has been cancelled. Please contact us for more information.";
    }
    const mail_html = `
          <div>
          <p>Dear ${escapeHtml(editBooking.firstName + " " + editBooking.lastName)}</p>
          <p> Your booking status has been updated. Please check the latest details below: </p>
          <h3 style="margin-top:20px;">Booking Information:</h3>
          <ul style="padding-left:20px;">
          <li><strong>Booking ID:</strong> ${editBooking.bookingId}</li>
          <li><strong>Booking Date:</strong> ${GetTime(editBooking.createdAt)}</li>
          <li><strong>Status:</strong> ${status}</li>
          </ul>
          <p>${statusMessage}</p>
          </div>
        `;
    const mailOptions = {
      from: process.env.EMAIL,
      to: editBooking.email,
      subject: `Your Booking Status Has Been Updated Form NYC`,
      html: mail_html,
    };

    await transporter.sendMail(mailOptions);
    return NextResponse.json(
      { message: "Booking updated successfully" },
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
