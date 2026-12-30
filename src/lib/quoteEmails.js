import { contactInfoCards } from "@/constant/contact";
import { QuoteModel } from "@/database/models/quoteModel";
import { escapeHtml, isSingleEmail } from "@/lib/sanitize";
import { transporter } from "@/lib/transporter";
import { formatNewYorkTime } from "@/utility/nyTime";

// Anyone can post a quote with someone else's address, so confirmations are
// capped. They share the Gmail sending quota with the booking emails.
const CONFIRMATION_WINDOW_MS = 60 * 60 * 1000;
const MAX_CONFIRMATIONS_PER_WINDOW = 30;

// A first name made only of letters. Anything else could be a message or link
// that a stranger wants us to deliver, so the email just says "Hello,".
const FIRST_NAME_PATTERN = /^\p{L}[\p{L}'’-]{0,29}$/u;

const oneLine = (text) => text.replace(/[\r\n]+/g, " ").slice(0, 200);

async function sendTeamAlert(quote) {
  const rows = [
    ["Name", quote.fullName],
    ["Email", quote.email],
    ["Phone", quote.phone],
    ["Facility type", quote.facilityType],
    ["Zip code", quote.zipCode],
    ["Came from", quote.category],
    ["Received", formatNewYorkTime(quote.createdAt)],
  ];
  const html = `
    <div>
    <p>Hello Admin,</p>
    <p>A customer asked for a quote on the website.</p>
    <ul style="padding-left:20px;">
    ${rows
      .map(
        ([label, value]) =>
          `<li><strong>${label}:</strong> ${escapeHtml(value)}</li>`,
      )
      .join("\n    ")}
    </ul>
    <p>Reply to this email to write to the customer. The request is also in the dashboard under Quote Requests.</p>
    </div>
  `;
  await transporter.sendMail({
    from: process.env.EMAIL,
    to: process.env.EMAIL,
    // An address object is never split into several recipients.
    ...(isSingleEmail(quote.email) && {
      replyTo: { name: "", address: quote.email },
    }),
    subject: oneLine(`New quote request from ${quote.fullName}`),
    html,
  });
}

async function canSendConfirmation(quote) {
  if (!isSingleEmail(quote.email)) return false;

  const recent = {
    deletedAt: null,
    createdAt: { $gte: new Date(Date.now() - CONFIRMATION_WINDOW_MS) },
  };
  const [earlierFromAddress, total] = await Promise.all([
    QuoteModel.countDocuments({
      ...recent,
      email: quote.email,
      _id: { $lt: quote._id },
    }),
    QuoteModel.countDocuments(recent),
  ]);
  return earlierFromAddress === 0 && total <= MAX_CONFIRMATIONS_PER_WINDOW;
}

async function sendCustomerConfirmation(quote) {
  if (!(await canSendConfirmation(quote))) {
    console.log("Quote confirmation email skipped: limit or invalid address");
    return;
  }

  const firstName = quote.fullName.trim().split(/\s+/)[0];
  const greeting = FIRST_NAME_PATTERN.test(firstName)
    ? `Hi ${escapeHtml(firstName)},`
    : "Hello,";
  const phone = contactInfoCards.find((c) => c.id === 1)?.value;
  const email = contactInfoCards.find((c) => c.id === 2)?.value;

  const html = `
    <div>
    <p>${greeting}</p>
    <p>Thank you for contacting New York Commercial Clean Team. We received your quote request.</p>
    <p>Our team will contact you to talk about your facility. After a walkthrough, we send a written quote within 24 to 48 hours.</p>
    <p>Questions in the meantime? Call us at ${phone} or email ${email}.</p>
    <p>Regards,<br />New York Commercial Clean Team Inc.</p>
    <p style="color:#666;font-size:12px;">If you did not ask for a quote, you can ignore this email.</p>
    </div>
  `;
  await transporter.sendMail({
    from: { name: "New York Commercial Clean Team", address: process.env.EMAIL },
    to: { name: "", address: quote.email },
    subject: "We received your quote request",
    html,
  });
}

// Never throws: the quote is already saved, so a mail failure is only logged.
export async function sendQuoteEmails(quote) {
  const results = await Promise.allSettled([
    sendTeamAlert(quote),
    sendCustomerConfirmation(quote),
  ]);
  ["Team alert", "Customer confirmation"].forEach((name, index) => {
    const { status, reason } = results[index];
    if (status === "rejected") {
      console.error(`${name} email failed for quote ${quote._id}:`, reason);
    }
  });
}
