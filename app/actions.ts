"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { courtly, SESSION_COOKIE, setSessionCookie } from "@/lib/courtly";

/** This deployment's origin, for sign-in return URLs; Appwrite accepts only registered hostnames. */
async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

export async function tryDemo() {
  await setSessionCookie(await courtly((c) => c.startDemo()));
  redirect("/courts");
}

export async function signInWithGoogle() {
  const base = await origin();
  redirect(await courtly((c) => c.googleSignInUrl(`${base}/auth/callback`, `${base}/auth/failed`)));
}

export type MagicLinkState = { sent: string } | { error: "invalid-input" } | null;

export async function sendMagicLink(_previous: MagicLinkState, form: FormData): Promise<MagicLinkState> {
  const email = String(form.get("email") ?? "").trim();
  const base = await origin();
  const result = await courtly((c) => c.sendMagicLink(email, `${base}/auth/callback`));
  return "error" in result ? result : { sent: email };
}

export async function signOut() {
  const cookieStore = await cookies();
  const secret = cookieStore.get(SESSION_COOKIE)?.value;
  if (secret) await courtly((c) => c.signOut(secret));
  cookieStore.delete(SESSION_COOKIE);
  redirect("/");
}
