import { ActivityLogModel } from "@/database/models/activityLogModel";
import { verifyToken } from "@/lib/jwt";
import { escapeHtml } from "@/lib/sanitize";
import { transporter } from "@/lib/transporter";

// The admin making the request, from the login cookie. JWT carries id, name, email.
export async function getAdmin(request) {
  const token = request.cookies.get("token")?.value;
  const payload = token ? await verifyToken(token) : null;
  if (!payload) return null;
  return {
    id: String(payload.id ?? ""),
    name: String(payload.name ?? ""),
    email: String(payload.email ?? ""),
  };
}

// nginx (nyccleantinc.com site) sets X-Real-IP $remote_addr, which the client
// can't override. If that is ever missing, take the LAST X-Forwarded-For entry:
// that one is added by the proxy, the earlier ones can be faked by the client.
export function getClientIp(request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "unknown";
}

export function formatNewYorkTime(date = new Date()) {
  return new Date(date).toLocaleString("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

// Writes one audit row. Throws if the write fails, so callers that must not
// proceed without a record (permanent delete) can abort.
export async function logActivity({
  request,
  admin,
  action,
  entityType,
  entityId,
  entityLabel = "",
  snapshot = null,
}) {
  return ActivityLogModel.create({
    action,
    entityType,
    entityId: String(entityId),
    entityLabel,
    snapshot,
    actor: admin
      ? { id: admin.id, name: admin.name, email: admin.email }
      : { id: "", name: "unknown", email: "" },
    ip: getClientIp(request),
    userAgent: (request.headers.get("user-agent") || "").slice(0, 500),
  });
}

// Same as logActivity, but a failure is only logged to the console. Use when
// the change already happened and the response should not fail because of the log.
export async function tryLogActivity(args) {
  try {
    await logActivity(args);
  } catch (error) {
    console.error("Activity log write failed:", error);
  }
}

export const bookingLabel = (b) =>
  `#${b?.bookingId ?? "?"} ${[b?.firstName, b?.lastName].filter(Boolean).join(" ")}`.trim();

export const quoteLabel = (q) =>
  `${q?.fullName || "Unknown"}${q?.email ? ` (${q.email})` : ""}`;

// Emails the site admin about a booking or quote delete. Never throws:
// a mail failure must not fail the delete.
export async function sendDeleteAlert({
  request,
  admin,
  entityType,
  entityLabel,
  permanent = false,
}) {
  try {
    const kind = entityType === "quote" ? "Quote" : "Booking";
    const what = permanent ? "permanently deleted" : "moved to Trash";
    const adminText = admin
      ? `${admin.name || "Unknown"} (${admin.email || "no email"})`
      : "Unknown";
    const html = `
      <div>
      <p>Hello Admin,</p>
      <p>A ${kind.toLowerCase()} was ${what} in the dashboard.</p>
      <ul style="padding-left:20px;">
      <li><strong>${kind}:</strong> ${escapeHtml(entityLabel)}</li>
      <li><strong>By:</strong> ${escapeHtml(adminText)}</li>
      <li><strong>Time:</strong> ${escapeHtml(formatNewYorkTime())}</li>
      <li><strong>IP:</strong> ${escapeHtml(getClientIp(request))}</li>
      </ul>
      ${
        permanent
          ? "<p>This cannot be undone. A copy of the record is kept in the Activity Log.</p>"
          : "<p>It can be restored from the Trash tab in the dashboard.</p>"
      }
      <p>If you did not expect this, check the Activity Log in the dashboard.</p>
      </div>
    `;
    await transporter.sendMail({
      from: process.env.EMAIL,
      to: process.env.EMAIL,
      subject: `${kind} ${what}: ${entityLabel}`.replace(/[\r\n]+/g, " "),
      html,
    });
  } catch (error) {
    console.error("Delete alert email failed:", error);
  }
}
