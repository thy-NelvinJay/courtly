import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appwriteDeps } from "./appwrite.ts";
import { createCore, isProjectPaused, type Session } from "./core/index.ts";

const SESSION_COOKIE = "courtly-session";

type Core = ReturnType<typeof createCore>;
let core: Core | undefined;

/** Runs a core use case; a paused Appwrite project sends the visitor to the "Demo is asleep" page. */
export async function courtly<T>(run: (core: Core) => Promise<T>): Promise<T> {
  core ??= createCore(appwriteDeps());
  try {
    return await run(core);
  } catch (e) {
    if (isProjectPaused(e)) redirect("/asleep");
    throw e;
  }
}

/** Server Actions and Route Handlers only. */
export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The session secret from the httpOnly session cookie, if any. */
export async function sessionSecret() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Keeps an Appwrite session in the httpOnly session cookie. Server Actions and Route Handlers only. */
export async function setSessionCookie({ secret, expire }: Session) {
  (await cookies()).set(SESSION_COOKIE, secret, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expire),
  });
}

/** The signed-in Player; signed-out visitors go to the landing page. */
export async function requireViewer() {
  const secret = await sessionSecret();
  const viewer = secret ? await courtly((c) => c.viewer(secret)) : null;
  if (!viewer) redirect("/");
  return viewer;
}
