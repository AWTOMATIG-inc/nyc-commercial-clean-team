import { db_connect } from "@/database";
import { BookingModel } from "@/database/models/bookingModel";
import { escapeHtml, pickStrings } from "@/lib/sanitize";
import { transporter } from "@/lib/transporter";
import { GetTime } from "@/utility/GetTime";
import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";

// Customer-supplied fields only. status and bookingId are set by the server.
const BOOKING_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "companyName",
  "jobTitle",
  "facilityType",
  "facilitySize",
  "numberOfFloors",
  "propertyAddress",
  "area",
  "zipCode",
  "cleaningSchedule",
  "preferredStartDate",
  "preferredTime",
  "facilityAccess",
  "currentlyUsingCleaner",
  "notes",
  "termAndCondition",
];

const parseServices = (value) => {
  try {
    const services = JSON.parse(value);
    const isValid =
      Array.isArray(services) &&
      services.length <= 30 &&
      services.every((s) => typeof s === "string" && s.length <= 200);
    return isValid ? services : null;
  } catch {
    return null;
  }
};

const serializedNumber = (number) => {
  let newNum;
  if (number < 10) {
    newNum = "00" + number;
  } else if (number < 100) {
    newNum = "0" + number;
  } else {
    newNum = number;
  }
  return newNum;
};
// Highest numeric bookingId so far, trashed bookings included, so a permanent
// delete can never free up an id for reuse.
const highestBookingNumber = async () => {
  const [row] = await BookingModel.aggregate([
    {
      $group: {
        _id: null,
        max: {
          $max: {
            $convert: {
              input: "$bookingId",
              to: "int",
              onError: 0,
              onNull: 0,
            },
          },
        },
      },
    },
  ]);
  return row?.max || 0;
};

export async function POST(request) {
  const formData = await request.formData();
  const rawFormData = Object.fromEntries(formData);
  const bookingFormData = pickStrings(rawFormData, BOOKING_FIELDS);
  const services = parseServices(rawFormData.services);
  if (!services) {
    return NextResponse.json(
      { error: "Invalid services selection" },
      { status: 400 },
    );
  }
  const firstName = escapeHtml(bookingFormData.firstName);
  const lastName = escapeHtml(bookingFormData.lastName);
  const email = escapeHtml(bookingFormData.email);
  const phone = escapeHtml(bookingFormData.phone);
  const notes = escapeHtml(bookingFormData.notes);
  try {
    await db_connect();
    const bookingData = await BookingModel.create({
      ...bookingFormData,
      services,
      bookingId: serializedNumber((await highestBookingNumber()) + 1),
    });
    if (!bookingData) {
      return NextResponse.json(
        { error: "booking creation failed" },
        { status: 500 },
      );
    }
    const mail_html = `
      <div>
      <p>Hello Admin,</p>
      <p>A new booking has been submitted by a customer. Please review the details below:</p>
      <h3 style="margin-top:20px;">Customer Information:</h3>
      <ul style="padding-left:20px;">
      <li><strong>Name:</strong> ${firstName} ${lastName}</li>
      <li><strong>Email:</strong> ${email}</li>
      <li><strong>Phone:</strong> ${phone}</li>
      </ul>
      <h3 style="margin-top:20px;">Booking Details:</h3>
      <ul style="padding-left:20px;">
      <li><strong>Booking ID:</strong> ${bookingData.bookingId}</li>
      <li><strong>Booking Date:</strong> ${GetTime(bookingData.createdAt)}</li>
      <li><strong>Message:</strong> ${notes}</li>
      </ul>
      <p style="margin-top:20px;"> Please log in to the admin panel to manage this booking. </p> <p>Regards,<br />Booking System</p> </div>
    `;
    const mailOptions = {
      from: process.env.EMAIL,
      to: process.env.EMAIL,
      subject: `New Booking Submission Received from ${bookingFormData.firstName} ${bookingFormData.lastName}`.replace(/[\r\n]+/g, " "),
      html: mail_html,
    };

    // Sent after the response. The booking is already saved, so a mail failure
    // is only logged and the customer isn't told to book again.
    after(async () => {
      try {
        await transporter.sendMail(mailOptions);
      } catch (error) {
        console.error(
          `Booking alert email failed for booking ${bookingData.bookingId}:`,
          error,
        );
      }
    });

    const paths = ["/", "/dashboard/bookings"];
    paths.forEach((p) => revalidatePath(p));
    return NextResponse.json(bookingData, {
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
  // Live list by default, only trashed bookings with ?deleted=true.
  const searchQuery = showTrash
    ? { deletedAt: { $ne: null } }
    : { deletedAt: null };
  if (query.status && query.status !== "all") {
    searchQuery.status = query.status;
  }
  try {
    await db_connect();
    const bookings = await BookingModel.find(searchQuery)
      .skip(skip)
      .limit(limit)
      .sort(showTrash ? { deletedAt: -1 } : { createdAt: -1 });

    const total = await BookingModel.countDocuments(searchQuery);
    const bookingData = {
      success: true,
      data: bookings,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
      message: "All booking fetched successfully",
    };
    return NextResponse.json(bookingData, {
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
