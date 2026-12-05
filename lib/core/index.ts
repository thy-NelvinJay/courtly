// Courtly core: the app's use cases. Server Actions and Server Components stay thin and
// call these with the viewer and inputs; core gets the Appwrite admin services injected.
// Server-side only, but no `server-only` import: the seed script and Vitest run it on plain
// Node. The Next.js boundary is lib/courtly.ts.
import { Query, type Models } from "node-appwrite";

export type Deps = {
  tablesDB: {
    listRows(p: { databaseId: string; tableId: string; queries?: string[] }): Promise<Models.RowList<Models.DefaultRow>>;
    upsertRow(p: { databaseId: string; tableId: string; rowId: string; data?: Record<string, unknown> }): Promise<Models.DefaultRow>;
  };
  users: {
    get(p: { userId: string }): Promise<Models.User<Models.Preferences>>;
    create(p: { userId: string; name?: string }): Promise<Models.User<Models.Preferences>>;
    deleteSessions(p: { userId: string }): Promise<object>;
    createSession(p: { userId: string }): Promise<Models.Session>;
  };
  /** Session client for one cookie secret; used only to identify the Player. */
  accountFor(secret: string): { get(): Promise<Models.User<Models.Preferences>> };
  log(message: string, error?: unknown): void;
};

export type Court = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  hoops: number;
  indoor: boolean;
  timeZone: string;
};

export type Viewer = { id: string; name: string };

const DB = "courtly";
export const DEMO_PLAYER_ID = "demo-player";
const DEMO_NAME = "Demo Player";

const errorCode = (e: unknown) => (e as { code?: number } | undefined)?.code;

/** Appwrite Free pauses idle projects; every call then fails with `403 project_paused`. */
export const isProjectPaused = (e: unknown) =>
  (e as { type?: string } | undefined)?.type === "project_paused";

/** Parses one CSV line; quoted fields may hold commas and "" escapes. */
function csvFields(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') field += line[++i];
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      fields.push(field);
      field = "";
    }
    else field += ch;
  }
  return [...fields, field];
}

function isTimeZone(timeZone: string | undefined) {
  try {
    return !!timeZone && !!new Intl.DateTimeFormat("en", { timeZone });
  } catch {
    return false;
  }
}

function parseCourts(csv: string): Court[] {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const keys = csvFields(header);
  return lines.map((line, i) => {
    const f = Object.fromEntries(csvFields(line).map((value, col) => [keys[col], value.trim()]));
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    const valid =
      f.name &&
      f.address &&
      f.lat &&
      f.lng &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      Number.isInteger(Number(f.hoops)) &&
      Number(f.hoops) >= 1 &&
      (f.indoor === "true" || f.indoor === "false") &&
      isTimeZone(f.timeZone);
    if (!valid) throw new Error(`Invalid Court on line ${i + 2}: ${line}`);
    return {
      id: f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36),
      name: f.name,
      address: f.address,
      lat,
      lng,
      hoops: Number(f.hoops),
      indoor: f.indoor === "true",
      timeZone: f.timeZone,
    };
  });
}

export function createCore(deps: Deps) {
  const { tablesDB, users } = deps;
  return {
    /** Writes the seed Courts (idempotent: fixed IDs from the Court name). */
    async seed(csv: string) {
      for (const { id, lat, lng, ...court } of parseCourts(csv))
        await tablesDB.upsertRow({
          databaseId: DB,
          tableId: "courts",
          rowId: id,
          data: { ...court, location: [lng, lat] }, // Appwrite points are [longitude, latitude]
        });
      // No email: Appwrite would send session alerts for every demo visitor.
      await users.get({ userId: DEMO_PLAYER_ID }).catch((e) => {
        if (errorCode(e) !== 404) throw e;
        return users.create({ userId: DEMO_PLAYER_ID, name: DEMO_NAME });
      });
      await tablesDB.upsertRow({
        databaseId: DB,
        tableId: "players",
        rowId: DEMO_PLAYER_ID,
        data: { displayName: DEMO_NAME },
      });
    },

    /** Signs a visitor in as the shared Demo Player, signing out earlier demo visitors. */
    async startDemo(): Promise<{ secret: string; expire: string }> {
      await users.deleteSessions({ userId: DEMO_PLAYER_ID });
      const { secret, expire } = await users.createSession({ userId: DEMO_PLAYER_ID });
      return { secret, expire };
    },

    /** The signed-in Player for a session secret, or null if the session is not valid. */
    async viewer(secret: string): Promise<Viewer | null> {
      try {
        const user = await deps.accountFor(secret).get();
        return { id: user.$id, name: user.name };
      } catch (e) {
        if (errorCode(e) === 401) return null;
        throw e;
      }
    },

    /** Signed-in only: the Viewer argument makes callers resolve the session first. */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the argument is the gate
    async listCourts(_viewer: Viewer): Promise<Court[]> {
      const { rows } = await tablesDB.listRows({
        databaseId: DB,
        tableId: "courts",
        queries: [Query.orderAsc("name"), Query.limit(100)],
      });
      return rows.map((r) => ({
        id: r.$id,
        name: r.name,
        address: r.address,
        lat: r.location[1],
        lng: r.location[0],
        hoops: r.hoops,
        indoor: r.indoor,
        timeZone: r.timeZone,
      }));
    },
  };
}
