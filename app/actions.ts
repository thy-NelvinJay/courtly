"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { courtly, SESSION_COOKIE } from "@/lib/courtly";

export async function tryDemo() {
  const { secret, expire } = await courtly((c) => c.startDemo());
  (await cookies()).set(SESSION_COOKIE, secret, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expire),
  });
  redirect("/courts");
}
