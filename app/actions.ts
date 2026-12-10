"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Achievement, ActivityPage, Reading } from "@/lib/core";
import { clearSessionCookie, courtly, requireViewer, sessionSecret, setSessionCookie } from "@/lib/courtly";

/**
 * Where sign-ins return. Appwrite accepts only registered hostnames, so production always uses
 * its main domain (deployment URLs aren't registered); localhost uses the request's origin.
 */
async function origin() {
  if (process.env.VERCEL_ENV === "production") return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const h = await headers();
  return h.get("origin") ?? `http://${h.get("host")}`;
}

export async function tryDemo() {
  await setSessionCookie(await courtly((c) => c.startDemo(new Date())));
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
  const secret = await sessionSecret();
  if (secret) await courtly((c) => c.signOut(secret));
  await clearSessionCookie();
  redirect("/");
}

/** `reading` is the device's fresh GPS fix; the Demo Player sends none. */
export async function checkIn(courtId: string, reading?: Reading) {
  const viewer = await requireViewer();
  // Untrusted input: core rejects garbled or NaN readings, so coercing to numbers is enough.
  const coerced = reading && { lat: Number(reading.lat), lng: Number(reading.lng), accuracy: Number(reading.accuracy) };
  const result = await courtly((c) => c.checkIn(viewer, String(courtId), coerced, new Date()));
  if ("ok" in result) refresh();
  return result;
}

export async function checkOut() {
  const viewer = await requireViewer();
  await courtly((c) => c.checkOut(viewer, new Date()));
  refresh();
}

export type CreateGameState = { ok: true; earned: Achievement[] } | { error: "invalid-input" } | null;

export async function createGame(_previous: CreateGameState, form: FormData): Promise<CreateGameState> {
  const viewer = await requireViewer();
  const text = (key: string) => String(form.get(key) ?? "");
  const input = {
    courtId: text("courtId"),
    date: text("date"),
    time: text("time"),
    maxPlayers: Number(text("maxPlayers")), // "" becomes 0, which core rejects
    skillLevel: text("skillLevel") || undefined, // "Any" sends ""
  };
  const result = await courtly((c) => c.createGame(viewer, input, new Date()));
  if ("ok" in result) refresh();
  return result;
}

export type ProfileState = { ok: true } | { error: "invalid-input" } | null;

export async function updateProfile(_previous: ProfileState, form: FormData): Promise<ProfileState> {
  const viewer = await requireViewer();
  const text = (key: string) => String(form.get(key) ?? "");
  const input = { displayName: text("displayName"), position: text("position"), skill: text("skill"), homeCourtId: text("homeCourtId") };
  const result = await courtly((c) => c.updateProfile(viewer, input));
  if ("ok" in result) refresh();
  return result;
}

/** Hides the Player's Check-ins from other Players (`hide` true) or shows them again. */
export async function setHideCheckIns(hide: boolean) {
  const viewer = await requireViewer();
  await courtly((c) => c.setHideCheckIns(viewer, hide === true)); // untrusted input: anything else shows them
  refresh();
}

/** `photo` is the browser-resized JPEG; core checks it is one. */
export async function uploadPhoto(form: FormData) {
  const viewer = await requireViewer();
  const photo = form.get("photo");
  if (!(photo instanceof File)) return { error: "invalid-input" } as const;
  const result = await courtly((c) => c.replacePhoto(viewer, photo));
  if ("ok" in result) refresh();
  return result;
}

async function changeGame(gameId: string, change: "joinGame" | "leaveGame" | "cancelGame") {
  const viewer = await requireViewer();
  const result = await courtly((c) => c[change](viewer, String(gameId), new Date()));
  if ("ok" in result) refresh();
  return result;
}

export async function joinGame(gameId: string) {
  return changeGame(gameId, "joinGame");
}

export async function leaveGame(gameId: string) {
  return changeGame(gameId, "leaveGame");
}

export async function cancelGame(gameId: string) {
  return changeGame(gameId, "cancelGame");
}

/** The next page of the feed, or of one Player's Activity when `playerId` is given. */
export async function moreActivity(cursor: string, playerId?: string): Promise<ActivityPage> {
  const viewer = await requireViewer();
  if (typeof cursor !== "string" || Number.isNaN(Date.parse(cursor)) || (playerId !== undefined && typeof playerId !== "string"))
    return { activities: [], nextCursor: null };
  return courtly((c) => (playerId ? c.playerActivity(viewer, playerId, cursor) : c.feedPage(viewer, cursor)));
}
