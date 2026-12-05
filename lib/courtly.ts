import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appwriteDeps } from "./appwrite.ts";
import { createCore, isProjectPaused } from "./core/index.ts";

export const SESSION_COOKIE = "courtly-session";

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

/** Keeps an Appwrite session secret in the httpOnly session cookie. Server Actions and Route Handlers only. */
export async function setSessionCookie({ secret, expire }: { secret: string; expire: string }) {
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
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  const viewer = secret ? await courtly((c) => c.viewer(secret)) : null;
  if (!viewer) redirect("/");
  return viewer;
}
