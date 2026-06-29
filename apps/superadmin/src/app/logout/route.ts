import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SUPERADMIN_COOKIE } from "@/lib/session";

export async function GET() {
  const cookieStore = await cookies();
  cookieStore.delete(SUPERADMIN_COOKIE);
  redirect("/login");
}
