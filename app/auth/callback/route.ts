import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { courtly, setSessionCookie } from "@/lib/courtly";

/** Google and magic-link sign-ins both return here with `userId` and `secret`. */
export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");
  const secret = request.nextUrl.searchParams.get("secret");
  const session = userId && secret ? await courtly((c) => c.finishSignIn(userId, secret)) : null;
  if (!session) redirect("/auth/failed");
  await courtly((c) => c.refreshWorldIfStale(new Date()));
  await setSessionCookie(session);
  redirect("/courts");
}
