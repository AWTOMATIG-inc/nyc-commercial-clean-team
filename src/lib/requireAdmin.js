import "server-only";
import { verifyToken } from "@/lib/jwt";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// For pages that show private data. The dashboard layout also checks the login,
// but a layout alone doesn't protect the page's own data requests.
export async function requireAdmin() {
  const token = (await cookies()).get("token")?.value;
  const admin = token ? await verifyToken(token) : null;
  if (!admin) redirect("/login");
  return admin;
}
