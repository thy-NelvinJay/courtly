// Courtly core: the app's use cases. Server Actions and Server Components stay thin and
// call these with the viewer and inputs; core gets the Appwrite admin services injected.
// Server-side only, but no `server-only` import: the seed script and Vitest run it on plain
// Node. The Next.js boundary is lib/courtly.ts.
import { ID, OAuthProvider, Query, type Models } from "node-appwrite";
import { WORLD } from "../../scripts/world.ts";

export type Deps = {
  tablesDB: {
    listRows(p: { databaseId: string; tableId: string; queries?: string[] }): Promise<Models.RowList<Models.DefaultRow>>;
    upsertRow(p: { databaseId: string; tableId: string; rowId: string; data?: Record<string, unknown> }): Promise<Models.DefaultRow>;
    getRow(p: { databaseId: string; tableId: string; rowId: string }): Promise<Models.DefaultRow>;
    createRow(p: { databaseId: string; tableId: string; rowId: string; data: Record<string, unknown> }): Promise<Models.DefaultRow>;
    updateRow(p: { databaseId: string; tableId: string; rowId: string; data: Record<string, unknown> }): Promise<Models.DefaultRow>;
    updateRows(p: { databaseId: string; tableId: string; data: Record<string, unknown>; queries?: string[] }): Promise<Models.RowList<Models.DefaultRow>>;
    createRows(p: { databaseId: string; tableId: string; rows: object[] }): Promise<Models.RowList<Models.DefaultRow>>;
    deleteRows(p: { databaseId: string; tableId: string; queries?: string[] }): Promise<Models.RowList<Models.DefaultRow>>;
    createTransaction(p?: { ttl?: number }): Promise<Models.Transaction>;
    createOperations(p: { transactionId: string; operations?: object[] }): Promise<Models.Transaction>;
    updateTransaction(p: { transactionId: string; commit?: boolean; rollback?: boolean }): Promise<Models.Transaction>;
  };
  users: {
    get(p: { userId: string }): Promise<Models.User<Models.Preferences>>;
    create(p: { userId: string; name?: string }): Promise<Models.User<Models.Preferences>>;
    deleteSessions(p: { userId: string }): Promise<object>;
    createSession(p: { userId: string }): Promise<Models.Session>;
    updatePrefs(p: { userId: string; prefs: object }): Promise<object>;
  };
  /** Admin-client Account: sign-in tokens and exchanging them for sessions. */
  account: {
    createOAuth2Token(p: { provider: OAuthProvider; success: string; failure: string }): Promise<string>;
    createMagicURLToken(p: { userId: string; email: string; url?: string }): Promise<Models.Token>;
    createSession(p: { userId: string; secret: string }): Promise<Models.Session>;
  };
  /** Session client for one cookie secret: identifies the Player and ends their own session, nothing else. */
  accountFor(secret: string): {
    get(): Promise<Models.User<Models.Preferences>>;
    deleteSession(p: { sessionId: string }): Promise<object>;
  };
  /** Admin-client Storage: profile photos. */
  storage: {
    createFile(p: { bucketId: string; fileId: string; file: File }): Promise<Models.File>;
    deleteFile(p: { bucketId: string; fileId: string }): Promise<object>;
  };
  /** A Storage file's public `view` URL, for a plain `<img>`. */
  fileViewUrl(bucketId: string, fileId: string): string;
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

/** `photoUrl` is null until the Player uploads a profile photo. */
export type Player = { id: string; displayName: string; photoUrl: string | null };

/**
 * What a Player says about themselves; position and skill are null until they set them.
 * `hideCheckIns` is their choice to hide their Check-ins from other Players.
 */
export type Profile = Player & {
  position: Position | null;
  skill: SkillLevel | null;
  homeCourt: Pick<Court, "id" | "name"> | null;
  hideCheckIns: boolean;
};

/** A profile edit form's input; an empty or missing position, skill or home Court clears it. */
export type ProfileInput = { displayName: string; position?: string; skill?: string; homeCourtId?: string };

/** An Appwrite session secret and when it expires, for the session cookie. */
export type Session = { secret: string; expire: string };

/**
 * A feed entry: a Check-in, a Pickup Game created, a Join (never the Host's own), or an Achievement
 * earned. `at` is when it happened; `game` is null for a Check-in.
 */
export type Activity = { id: string; at: string; player: Player } & (
  | {
      kind: "check-in" | "created" | "joined";
      court: Pick<Court, "id" | "name" | "timeZone">;
      game: { id: string; startsAt: string; cancelled: boolean } | null;
    }
  | { kind: "achievement"; achievement: Achievement }
);

/** A milestone from the fixed catalogue, awarded once and never revoked. */
export type Achievement = { key: string; name: string; description: string };

/**
 * An Achievement as shown on a profile: `earnedAt` is when it was awarded (null if not yet), and
 * `progress` the Player's count toward it, such as "7/10 Check-ins"; `count` (capped at `target`)
 * and `target` are the same in numbers.
 */
export type AchievementProgress = Achievement & { earnedAt: string | null; progress: string; count: number; target: number };

/** A seeded Player's profile, written once by the seed and never refreshed. */
export type SeededPlayer = { id: string; displayName: string; position?: Position; skill?: SkillLevel; homeCourtId?: string };

/**
 * The demo world, rewritten relative to now by each refresh, with fixed row IDs. A Check-in started
 * `minutesAgo` and runs its 2h. A Pickup Game starts `day` Court-local days from today at `time`
 * ("HH:MM"), or "on-now" (30 to 60 minutes ago); it was created `createdHoursBefore` hours before
 * its start or now, whichever is earlier, and `joinedBy` join in order after the Host. `demo` is the
 * Demo Player's starting history, restored on every "Try demo": Check-ins as above, and Joins on
 * past seeded Pickup Games by ID.
 */
export type WorldTemplate = {
  players: SeededPlayer[];
  checkIns: { id: string; playerId: string; courtId: string; minutesAgo: number }[];
  games: {
    id: string;
    courtId: string;
    hostId: string;
    start: { day: number; time: string } | "on-now";
    createdHoursBefore: number;
    maxPlayers: number;
    skillLevel?: SkillLevel;
    cancelled?: boolean;
    joinedBy: string[];
  }[];
  demo: { checkIns: { id: string; courtId: string; minutesAgo: number }[]; joins: string[] };
};

/** One page of Activity, newest first; pass `nextCursor` back for the next page (null on the last). */
export type ActivityPage = { activities: Activity[]; nextCursor: string | null };

export type Location = { lat: number; lng: number };

/** A device GPS fix; `accuracy` is the browser's reported radius in metres. */
export type Reading = Location & { accuracy: number };

/**
 * Who's at a Court now, as one Player sees it: `hereNow` counts everyone; Players hiding their
 * Check-ins are left out of `named` (except to themselves) and counted in `hiddenCount`.
 */
export type HereNow = { hereNow: number; named: Player[]; hiddenCount: number; checkedIn: boolean };

/** A Pickup Game form's input; `date` and `time` are the Court's local "YYYY-MM-DD" and "HH:MM". */
export type NewGame = { courtId: string; date: string; time: string; maxPlayers: number; skillLevel?: string };

/**
 * An upcoming or on-now Pickup Game as one Player sees it; `startsAt` is UTC ISO. `joined` is true
 * when the viewer has a Join (the Host always does), `hosting` when they are its Host.
 */
export type Game = {
  id: string;
  startsAt: string;
  maxPlayers: number;
  spotsTaken: number;
  skillLevel: SkillLevel | null;
  state: "upcoming" | "on-now";
  cancelled: boolean;
  joined: boolean;
  hosting: boolean;
};

/** The outcome of a Join, leave or cancel; a Join lists the Achievements it earned. */
export type GameResult = { ok: true; earned?: Achievement[] } | { error: GameError };

/** Why a Join, leave or cancel was refused. */
export type GameError =
  | "invalid-input"
  | "game-started"
  | "game-cancelled"
  | "game-full"
  | "already-joined"
  | "not-host"
  | "host-cannot-leave";

/** A Pickup Game with its Players, the Host first. */
export type GameWithRoster = Game & { roster: (Player & { isHost: boolean })[] };

/**
 * A Court with its distance in metres from the Player (null when their location is unknown)
 * and its next upcoming or on-now Pickup Game.
 */
export type NearbyCourt = Court & HereNow & { distance: number | null; nextGame: Game | null };

const DB = "courtly";
/** The profile photo bucket. */
const PHOTOS = "photos";
/** Under the 1 MB Server Action body limit, leaving room for the rest of the form. */
const PHOTO_MAX_BYTES = 1_000_000;
/** Every JPEG starts with these bytes; the declared type alone is the client's word. */
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
export const DEMO_PLAYER_ID = "demo-player";
const DEMO_NAME = "Demo Player";
/** The Demo Player's profile as seeded and as every "Try demo" restores it. */
const DEMO_PROFILE = { displayName: DEMO_NAME, photoFileId: null, position: null, skill: null, homeCourtId: null, hideCheckIns: false };
/** The Demo Player's fake location: a seeded Court they have not visited (ticket 11). */
const DEMO_COURT_ID = "estefania-covered-court";

const isDemo = (viewer: Viewer) => viewer.id === DEMO_PLAYER_ID;

/** Query for Check-ins still running at `now`; ended ones have `endsAt <= now`. */
const running = (now: Date) => Query.greaterThan("endsAt", now.toISOString());

const HOUR_MS = 3600_000;
/** A world older than this is rewritten at the next "Try demo" or sign-in. */
const WORLD_MAX_AGE_MS = HOUR_MS;

const CHECK_IN_HOURS = 2;
/** Both the furthest a Player may be from the Court and the worst GPS accuracy accepted. */
export const CHECK_IN_METRES = 200;

/** A Pickup Game is "on now" for this long after it starts, then past. */
const GAME_HOURS = 2;
const GAME_MAX_DAYS_AHEAD = 14;
const MAX_PLAYERS = 20;
const PAGE_SIZE = 20;
const SKILL_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];
const POSITIONS = ["guard", "forward", "center"] as const;
export type Position = (typeof POSITIONS)[number];

/** What an Achievement counts, across the Player's full history. */
type Count = "checkIns" | "courts" | "joins" | "hosted";
const COUNT_UNITS: Record<Count, string> = {
  checkIns: "Check-ins",
  courts: "Courts",
  joins: "Joins",
  hosted: "Pickup Games hosted",
};
/** Distinct Courts are counted only up to this, the most any Achievement needs. */
const COURTS_TO_HOP = 3;
/** The Achievement catalogue; earned once `count` reaches `target`. */
const ACHIEVEMENTS: (Achievement & { count: Count; target: number })[] = [
  { key: "first-bucket", name: "First Bucket", description: "Checked in for the first time", count: "checkIns", target: 1 },
  { key: "regular", name: "Regular", description: "Checked in 10 times", count: "checkIns", target: 10 },
  { key: "court-hopper", name: "Court Hopper", description: "Checked in at 3 different Courts", count: "courts", target: COURTS_TO_HOP },
  { key: "next-up", name: "Next Up", description: "Joined your first Pickup Game", count: "joins", target: 1 },
  { key: "run-it-back", name: "Run It Back", description: "Joined 10 Pickup Games", count: "joins", target: 10 },
  { key: "shot-caller", name: "Shot Caller", description: "Hosted your first Pickup Game", count: "hosted", target: 1 },
];
const toAchievement = ({ key, name, description }: Achievement): Achievement => ({ key, name, description });

/** The UTC start of a Court-local "YYYY-MM-DD" date and "HH:MM" time, or null if either is malformed or not a real date. */
function localStart(date: string, time: string, timeZone: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  try {
    // Wall-clock times skipped or repeated by daylight saving resolve as Temporal's "compatible" default.
    return new Date(Temporal.PlainDateTime.from(`${date}T${time}`, { overflow: "reject" }).toZonedDateTime(timeZone).epochMilliseconds);
  } catch {
    return null; // RangeError: e.g. 30 February or 25:00
  }
}

/** The Court-local "YYYY-MM-DD" date at a moment. */
const localDate = (at: Date, timeZone: string) =>
  Temporal.Instant.fromEpochMilliseconds(at.getTime()).toZonedDateTimeISO(timeZone).toPlainDate().toString();

/** Something a Player did that an Achievement counts, at epoch milliseconds `at`. */
type Action = { playerId: string; at: number; count: Count; courtId?: string };

const iso = (ms: number) => new Date(ms).toISOString();

/** A template Check-in's row as of `nowMs`: started `minutesAgo`, running its 2h. */
function checkInRow({ id, playerId, courtId, minutesAgo }: { id: string; playerId: string; courtId: string; minutesAgo: number }, nowMs: number) {
  const at = nowMs - minutesAgo * 60_000;
  return { $id: id, $createdAt: iso(at), playerId, courtId, endsAt: iso(at + CHECK_IN_HOURS * HOUR_MS), hidden: false };
}

const checkInAction = (row: ReturnType<typeof checkInRow>): Action =>
  ({ playerId: row.playerId, at: Date.parse(row.$createdAt), count: "checkIns", courtId: row.courtId });

/**
 * A Player's Achievement rows from their actions: each earned at the action that first reaches its
 * target, a millisecond after it as when earned live, so the feed shows it above the action.
 */
function achievementRows(playerId: string, actions: Action[]) {
  const counts: Record<Count, number> = { checkIns: 0, courts: 0, joins: 0, hosted: 0 };
  const courts = new Set<string>();
  const earned = new Set<string>();
  return actions
    .filter((a) => a.playerId === playerId)
    .sort((a, b) => a.at - b.at)
    .flatMap((a) => {
      counts[a.count]++;
      if (a.courtId) counts.courts = courts.add(a.courtId).size;
      return ACHIEVEMENTS.filter((x) => !earned.has(x.key) && counts[x.count] >= x.target).map((x) => {
        earned.add(x.key);
        return { $id: `${playerId}-${x.key}`, $createdAt: iso(a.at + 1), playerId, achievementKey: x.key };
      });
    });
}

/**
 * The world template's rows as of `now`, its seeded Players' Achievements included; `timeZones` maps
 * each Pickup Game's Court to its IANA time zone.
 */
function worldRows(now: Date, timeZones: Map<string, string>) {
  const nowMs = now.getTime();
  const checkIns = WORLD.checkIns.map((c) => checkInRow(c, nowMs));
  const actions: Action[] = checkIns.map(checkInAction);

  const games: object[] = [];
  const joins: object[] = [];
  for (const g of WORLD.games) {
    const timeZone = timeZones.get(g.courtId);
    const halfHour = HOUR_MS / 2;
    const startsAt =
      g.start === "on-now"
        ? Math.floor(nowMs / halfHour) * halfHour - halfHour // on the half hour, Court-local too in whole- and half-hour zones
        : timeZone &&
          localStart(Temporal.PlainDate.from(localDate(now, timeZone)).add({ days: g.start.day }).toString(), g.start.time, timeZone)?.getTime();
    if (!timeZone || !startsAt) throw new Error(`World Pickup Game ${g.id}: Court not seeded or start time malformed`);
    const until = Math.min(startsAt, nowMs);
    const createdAt = until - g.createdHoursBefore * HOUR_MS;
    games.push({
      $id: g.id,
      $createdAt: iso(createdAt),
      courtId: g.courtId,
      hostId: g.hostId,
      startsAt: iso(startsAt),
      maxPlayers: g.maxPlayers,
      skillLevel: g.skillLevel,
      cancelled: !!g.cancelled,
      spotsTaken: 1 + g.joinedBy.length,
    });
    actions.push({ playerId: g.hostId, at: createdAt, count: "hosted" });
    const players = [g.hostId, ...g.joinedBy];
    players.forEach((playerId, i) => {
      // The Host joins as they create it; the rest spread evenly until it starts (or now).
      const at = createdAt + Math.round((i / players.length) * (until - createdAt));
      joins.push({ $id: i ? `${g.id}-j${i}` : `${g.id}-host`, $createdAt: iso(at), gameId: g.id, playerId, isHost: i === 0 });
      actions.push({ playerId, at, count: "joins" });
    });
  }

  const achievements = WORLD.players.flatMap(({ id }) => achievementRows(id, actions));
  return { checkIns, games, joins, achievements };
}

/** The Demo Player's starting rows as of `now`; `games` are the past seeded Pickup Games they joined. */
function demoRows(now: Date, games: Models.DefaultRow[]) {
  const nowMs = now.getTime();
  const checkIns = WORLD.demo.checkIns.map((c) => checkInRow({ ...c, playerId: DEMO_PLAYER_ID }, nowMs));
  const joins = games.map((g) => {
    const at = Math.round((Date.parse(g.$createdAt) + Math.min(Date.parse(g.startsAt), nowMs)) / 2); // halfway from creation to start
    return { $id: `${g.$id}-demo`, $createdAt: iso(at), gameId: g.$id, playerId: DEMO_PLAYER_ID, isHost: false };
  });
  const actions: Action[] = [
    ...checkIns.map(checkInAction),
    ...joins.map((j): Action => ({ playerId: DEMO_PLAYER_ID, at: Date.parse(j.$createdAt), count: "joins" })),
  ];
  return { checkIns, joins, achievements: achievementRows(DEMO_PLAYER_ID, actions) };
}

/** False for NaN and out-of-range coordinates. */
const onEarth = ({ lat, lng }: Location) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/** Great-circle (haversine) distance in metres. */
function metresBetween(a: Location, b: Location) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** The `displayName` column size. */
const DISPLAY_NAME_MAX = 64;

/** The name on a Player's account: Google name, else the email's local part; capped at the `displayName` column size. */
const accountName = (user: { name: string; email: string }) =>
  (user.name.trim() || user.email.split("@")[0]).slice(0, DISPLAY_NAME_MAX);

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
      onEarth({ lat, lng }) &&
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
  const { tablesDB, users, account, storage } = deps;

  const toPlayer = (row: Models.DefaultRow): Player => ({
    id: row.$id,
    displayName: row.displayName,
    photoUrl: row.photoFileId ? deps.fileViewUrl(PHOTOS, row.photoFileId) : null,
  });

  /** Creates the Player's `players` row on first sign-in; email is never stored. */
  async function ensurePlayer(
    user: Pick<Models.User<Models.Preferences>, "$id" | "name" | "email">,
  ): Promise<Player> {
    const at = { databaseId: DB, tableId: "players", rowId: user.$id };
    const row = await tablesDB.getRow(at).catch((e) => {
      if (errorCode(e) !== 404) throw e;
      return tablesDB.createRow({ ...at, data: { displayName: accountName(user) } }).catch((e) => {
        if (errorCode(e) !== 409) throw e;
        return tablesDB.getRow(at); // a simultaneous first sign-in created it
      });
    });
    return toPlayer(row);
  }

  /** Deletes every row matching `filter`, 100 per request (Appwrite Free's bulk limit). */
  async function deleteAll(tableId: string, filter: string) {
    for (;;) {
      const { total } = await tablesDB.deleteRows({ databaseId: DB, tableId, queries: [filter, Query.limit(100)] });
      if (total < 100) return;
    }
  }

  /**
   * Rewrites the world template relative to now when the last refresh (the Demo Player's prefs
   * `lastRefreshAt`) is over an hour old. Failures are logged, never raised: sign-in goes on.
   */
  async function refreshWorldIfStale(now: Date): Promise<void> {
    try {
      const { prefs } = await users.get({ userId: DEMO_PLAYER_ID });
      const last = Date.parse((prefs as { lastRefreshAt?: string }).lastRefreshAt ?? ""); // NaN, so stale, if never refreshed
      if (now.getTime() - last < WORLD_MAX_AGE_MS) return;
      const courts = await rowsByIds("courts", WORLD.games.map((g) => g.courtId));
      const rows = worldRows(now, new Map(courts.map((c) => [c.$id, c.timeZone])));
      const seeded = WORLD.players.map((p) => p.id);
      // Every Join on a seeded Pickup Game goes, real Players' too, so its spots match the template again.
      await deleteAll("joins", Query.equal("gameId", WORLD.games.map((g) => g.id)));
      await deleteAll("games", Query.equal("hostId", seeded));
      await deleteAll("checkIns", Query.equal("playerId", seeded));
      await deleteAll("achievements", Query.equal("playerId", seeded));
      for (const [tableId, list] of Object.entries(rows))
        for (let i = 0; i < list.length; i += 100)
          await tablesDB.createRows({ databaseId: DB, tableId, rows: list.slice(i, i + 100) });
      await users.updatePrefs({ userId: DEMO_PLAYER_ID, prefs: { ...prefs, lastRefreshAt: now.toISOString() } });
    } catch (e) {
      deps.log("Demo world refresh failed", e);
    }
  }

  /** Moves `spotsTaken` by one on each of these Pickup Games that still exists, in one transaction. */
  async function stepSpots(gameIds: string[], action: "increment" | "decrement") {
    const games = await rowsByIds("games", gameIds);
    if (!games.length) return;
    const { $id: transactionId } = await tablesDB.createTransaction();
    await tablesDB.createOperations({
      transactionId,
      operations: games.map((g) => ({
        action,
        databaseId: DB,
        tableId: "games",
        rowId: g.$id,
        data: { column: "spotsTaken", value: 1, ...(action === "increment" ? { max: g.maxPlayers } : { min: 1 }) },
      })),
    });
    await tablesDB.updateTransaction({ transactionId, commit: true });
  }

  /** Deletes a profile photo file; one already gone is fine, and a failure only leaves a stray file. */
  async function deletePhoto(fileId: string) {
    await storage.deleteFile({ bucketId: PHOTOS, fileId }).catch((e) => {
      if (errorCode(e) !== 404) deps.log(`Could not delete photo ${fileId}`, e);
    });
  }

  /** Puts the Demo Player back in its starting state (the template's `demo`). Failures are logged, never raised. */
  async function resetDemoPlayer(now: Date) {
    const me = DEMO_PLAYER_ID;
    try {
      // Pickup Games they hosted go, with every Join on them.
      for (;;) {
        const { rows } = await tablesDB.listRows({ databaseId: DB, tableId: "games", queries: [Query.equal("hostId", me), Query.limit(100)] });
        if (!rows.length) break;
        const ids = rows.map((g) => g.$id);
        await deleteAll("joins", Query.equal("gameId", ids));
        await deleteAll("games", Query.equal("$id", ids));
      }
      // Their Joins on other Pickup Games go too, giving the spots back.
      // shortcut: gives back spots for the first 100 Joins only, page through them if a visitor ever has more.
      const [{ rows: joins }, games] = await Promise.all([
        tablesDB.listRows({ databaseId: DB, tableId: "joins", queries: [Query.equal("playerId", me), Query.limit(100)] }),
        rowsByIds("games", WORLD.demo.joins),
      ]);
      const rows = demoRows(now, games);
      // A spot moves only where the Join comes or goes; usually none do, which saves two transactions.
      const was = new Set(joins.map((j) => j.gameId));
      const will = new Set(rows.joins.map((j) => j.gameId));
      const refill = async (tableId: keyof typeof rows) => {
        await deleteAll(tableId, Query.equal("playerId", me));
        if (rows[tableId].length) await tablesDB.createRows({ databaseId: DB, tableId, rows: rows[tableId] });
      };
      const at = { databaseId: DB, tableId: "players", rowId: me };
      // Each step touches different rows, so they run together: every call is a round trip to Appwrite.
      await Promise.all([
        refill("joins"),
        refill("checkIns"),
        refill("achievements"),
        stepSpots([...was].filter((id) => !will.has(id)), "decrement"),
        stepSpots([...will].filter((id) => !was.has(id)), "increment"),
        tablesDB.getRow(at).then(async ({ photoFileId }) => {
          await tablesDB.updateRow({ ...at, data: DEMO_PROFILE });
          if (photoFileId) await deletePhoto(photoFileId);
        }),
      ]);
    } catch (e) {
      deps.log("Demo Player reset failed", e);
    }
  }

  /** The Player's running Check-ins: at most one, barring a double-tap race. */
  async function runningCheckIns(viewer: Viewer, now: Date) {
    const { rows } = await tablesDB.listRows({
      databaseId: DB,
      tableId: "checkIns",
      queries: [Query.equal("playerId", viewer.id), running(now)],
    });
    return rows;
  }

  async function endCheckIns(checkIns: Models.DefaultRow[], now: Date) {
    for (const { $id } of checkIns)
      await tablesDB.updateRow({ databaseId: DB, tableId: "checkIns", rowId: $id, data: { endsAt: now.toISOString() } });
  }

  const toCourt = (r: Models.DefaultRow): Court => ({
    id: r.$id,
    name: r.name,
    address: r.address,
    lat: r.location[1], // Appwrite points are [longitude, latitude]
    lng: r.location[0],
    hoops: r.hoops,
    indoor: r.indoor,
    timeZone: r.timeZone,
  });

  /** The row, or null for an unknown ID (404) or a malformed one from a hand-made request (400). */
  async function getRowOrNull(tableId: string, rowId: string) {
    return tablesDB.getRow({ databaseId: DB, tableId, rowId }).catch((e) => {
      if (errorCode(e) === 404 || errorCode(e) === 400) return null;
      throw e;
    });
  }

  async function findCourt(courtId: string): Promise<Court | null> {
    const row = await getRowOrNull("courts", courtId);
    return row && toCourt(row);
  }

  /** Rows by ID (duplicates fine, missing ones left out), skipping the read when there are none. */
  async function rowsByIds(tableId: string, ids: string[]) {
    const unique = [...new Set(ids)];
    const chunks = [];
    for (let i = 0; i < unique.length; i += 100) chunks.push(unique.slice(i, i + 100)); // Appwrite takes 100 values per query
    const pages = await Promise.all(
      chunks.map((chunk) =>
        tablesDB.listRows({ databaseId: DB, tableId, queries: [Query.equal("$id", chunk), Query.limit(chunk.length)] }),
      ),
    );
    return pages.flatMap(({ rows }) => rows);
  }

  async function playersByIds(ids: string[]): Promise<Player[]> {
    return (await rowsByIds("players", ids)).map(toPlayer);
  }

  /** The Player's `achievements` rows (at most one per catalogue key). */
  async function earnedRows(playerId: string) {
    const { rows } = await tablesDB.listRows({ databaseId: DB, tableId: "achievements", queries: [Query.equal("playerId", playerId)] });
    return rows;
  }

  /** Everything Achievements count, from the Player's full history; Joins include the Host's own and cancelled Pickup Games. */
  async function countsOf(playerId: string): Promise<Record<Count, number>> {
    const total = (tableId: string, column: string) =>
      tablesDB
        .listRows({ databaseId: DB, tableId, queries: [Query.equal(column, playerId), Query.limit(1)] })
        .then((r) => r.total);
    // Each probe finds a Court not seen yet, so this counts distinct Courts up to COURTS_TO_HOP.
    async function countCourts() {
      const seen: string[] = [];
      while (seen.length < COURTS_TO_HOP) {
        const { rows } = await tablesDB.listRows({
          databaseId: DB,
          tableId: "checkIns",
          // One notEqual per Court, ANDed: Appwrite's notEqual may take a single value only.
          queries: [Query.equal("playerId", playerId), ...seen.map((id) => Query.notEqual("courtId", id)), Query.limit(1)],
        });
        if (!rows.length) break;
        seen.push(rows[0].courtId);
      }
      return seen.length;
    }
    const [checkIns, joins, hosted, distinctCourts] = await Promise.all([
      total("checkIns", "playerId"),
      total("joins", "playerId"),
      total("games", "hostId"),
      countCourts(),
    ]);
    return { checkIns, courts: distinctCourts, joins, hosted };
  }

  /**
   * Awards every Achievement the Player has newly reached and returns them. Runs after each Check-in,
   * Join and Pickup Game created; as counts cover the full history, a failed attempt is caught up by the next.
   */
  async function awardAchievements(playerId: string): Promise<Achievement[]> {
    try {
      const earned = await earnedRows(playerId);
      const unearned = ACHIEVEMENTS.filter((a) => !earned.some((r) => r.achievementKey === a.key));
      if (!unearned.length) return [];
      const counts = await countsOf(playerId);
      const awarded: Achievement[] = [];
      for (const a of unearned) {
        if (counts[a.count] < a.target) continue;
        try {
          await tablesDB.createRow({ databaseId: DB, tableId: "achievements", rowId: ID.unique(), data: { playerId, achievementKey: a.key } });
          awarded.push(toAchievement(a));
        } catch (e) {
          if (errorCode(e) !== 409) throw e; // a simultaneous action awarded it
        }
      }
      return awarded;
    } catch (e) {
      // The action itself succeeded, so don't fail it.
      deps.log(`Awarding Achievements to ${playerId} failed`, e);
      return [];
    }
  }

  /**
   * A page of Activity, everyone's or one Player's (`playerId`). Each kind is its own query, newest
   * first; merged, the newest PAGE_SIZE are kept. Check-ins hidden by their Player show only to that Player.
   */
  async function activityPage(viewer: Viewer, cursor: string | undefined, playerId?: string): Promise<ActivityPage> {
    const list = (tableId: string, ...queries: string[]) =>
      tablesDB
        .listRows({
          databaseId: DB,
          tableId,
          // One extra row per kind tells whether another page exists.
          queries: [...queries, ...(cursor ? [Query.lessThan("$createdAt", cursor)] : []), Query.orderDesc("$createdAt"), Query.limit(PAGE_SIZE + 1)],
        })
        .then(({ rows }) => rows);
    const by = (column: string) => (playerId ? [Query.equal(column, playerId)] : []);
    const shownCheckIns =
      playerId === viewer.id ? [] : playerId ? [Query.equal("hidden", false)] : [Query.or([Query.equal("hidden", false), Query.equal("playerId", viewer.id)])];
    const [checkIns, created, joins, achievements] = await Promise.all([
      list("checkIns", ...by("playerId"), ...shownCheckIns),
      list("games", ...by("hostId")),
      list("joins", ...by("playerId"), Query.equal("isHost", false)), // the Host's Join is the "created" Activity
      list("achievements", ...by("playerId")), // shown even when earned by a hidden Check-in
    ]);
    const merged = [
      ...checkIns.map((r) => ({ kind: "check-in" as const, row: r, playerId: r.playerId, courtId: r.courtId, gameId: null })),
      ...created.map((r) => ({ kind: "created" as const, row: r, playerId: r.hostId, courtId: r.courtId, gameId: r.$id })),
      ...joins.map((r) => ({ kind: "joined" as const, row: r, playerId: r.playerId, courtId: null, gameId: r.gameId })),
      ...achievements.map((r) => ({ kind: "achievement" as const, row: r, playerId: r.playerId, courtId: null, gameId: null })),
    ].sort((a, b) => Date.parse(b.row.$createdAt) - Date.parse(a.row.$createdAt));
    const items = merged.slice(0, PAGE_SIZE);

    const games = new Map(created.map((g) => [g.$id, g]));
    const missingGames = items.flatMap((i) => (i.gameId && !games.has(i.gameId) ? [i.gameId] : []));
    for (const g of await rowsByIds("games", missingGames)) games.set(g.$id, g);
    const courtOf = (i: (typeof items)[number]) => i.courtId ?? games.get(i.gameId!)?.courtId;
    const [players, courts] = await Promise.all([
      playersByIds(items.map((i) => i.playerId)),
      rowsByIds("courts", items.flatMap((i) => courtOf(i) ?? [])),
    ]);
    const activities = items.flatMap((i): Activity[] => {
      const player = players.find((p) => p.id === i.playerId);
      if (i.kind === "achievement") {
        const a = ACHIEVEMENTS.find((a) => a.key === i.row.achievementKey);
        if (!player || !a) return [];
        return [{ id: `${i.kind}:${i.row.$id}`, kind: i.kind, at: i.row.$createdAt, player, achievement: toAchievement(a) }];
      }
      const court = courts.find((c) => c.$id === courtOf(i));
      const game = i.gameId ? (games.get(i.gameId) ?? "gone") : null;
      if (!player || !court || game === "gone") return []; // a row whose Player, Court or Pickup Game is gone
      return [
        {
          id: `${i.kind}:${i.row.$id}`,
          kind: i.kind,
          at: i.row.$createdAt,
          player,
          court: { id: court.$id, name: court.name, timeZone: court.timeZone },
          game: game && { id: game.$id, startsAt: new Date(game.startsAt).toISOString(), cancelled: game.cancelled },
        },
      ];
    });
    // shortcut: Activities stamped in the same millisecond across a page edge can be skipped, switch to a (time, ID) cursor if that is ever seen.
    return { activities, nextCursor: merged.length > PAGE_SIZE ? items[PAGE_SIZE - 1].row.$createdAt : null };
  }

  /** The full Achievement catalogue for one Player, in catalogue order. */
  async function achievementsOf(playerId: string): Promise<AchievementProgress[]> {
    const [earned, counts] = await Promise.all([earnedRows(playerId), countsOf(playerId)]);
    return ACHIEVEMENTS.map((a) => {
      const count = Math.min(counts[a.count], a.target);
      return {
        ...toAchievement(a),
        earnedAt: earned.find((r) => r.achievementKey === a.key)?.$createdAt ?? null,
        progress: `${count}/${a.target} ${COUNT_UNITS[a.count]}`,
        count,
        target: a.target,
      };
    });
  }

  /** Looks up who's here now at a Court, as `viewer` sees it; `onlyAt` limits the read to one Court. */
  async function whoIsHere(viewer: Viewer, now: Date, onlyAt?: string): Promise<(courtId: string) => HereNow> {
    // shortcut: only the first 100 Check-ins here now count; page through them if that's ever exceeded.
    const { rows: active } = await tablesDB.listRows({
      databaseId: DB,
      tableId: "checkIns",
      queries: [running(now), ...(onlyAt ? [Query.equal("courtId", onlyAt)] : []), Query.limit(100)],
    });
    const shown = (c: Models.DefaultRow) => !c.hidden || c.playerId === viewer.id;
    const players = await playersByIds(active.filter(shown).map((c) => c.playerId));
    return (id) => {
      const here = active.filter((c) => c.courtId === id);
      const named = players.filter((p) => here.some((c) => c.playerId === p.id && shown(c)));
      // Count Players, not rows: a double-tap race can leave one Player with two Check-ins.
      const hereNow = new Set(here.map((c) => c.playerId)).size;
      return { hereNow, named, hiddenCount: hereNow - named.length, checkedIn: here.some((c) => c.playerId === viewer.id) };
    };
  }

  /** Join, leave and cancel are open until a Pickup Game starts or is cancelled. */
  const isOpen = (game: Models.DefaultRow, now: Date) => !game.cancelled && new Date(game.startsAt) > now;

  /** The Pickup Game row if Join, leave and cancel are still open on it, else why not. */
  async function openGame(gameId: string, now: Date): Promise<Models.DefaultRow | GameError> {
    const game = await getRowOrNull("games", gameId);
    if (!game) return "invalid-input";
    if (!isOpen(game, now)) return game.cancelled ? "game-cancelled" : "game-started";
    return game;
  }

  /** Upcoming and on-now Pickup Games rows (at every Court, or only at `onlyAt`), soonest first. */
  async function currentGames(now: Date, onlyAt?: string) {
    const { rows } = await tablesDB.listRows({
      databaseId: DB,
      tableId: "games",
      queries: [
        ...(onlyAt ? [Query.equal("courtId", onlyAt)] : []),
        Query.greaterThan("startsAt", new Date(now.getTime() - GAME_HOURS * 3600_000).toISOString()),
        Query.orderAsc("startsAt"),
        // shortcut: the first 100 current Pickup Games across all Courts; query per Court if a city ever has more.
        Query.limit(100),
      ],
    });
    return rows;
  }

  const toGame = (g: Models.DefaultRow, now: Date, viewer: Viewer, joined: boolean): Game => ({
    id: g.$id,
    startsAt: new Date(g.startsAt).toISOString(),
    maxPlayers: g.maxPlayers,
    spotsTaken: g.spotsTaken,
    skillLevel: g.skillLevel ?? null,
    state: new Date(g.startsAt) <= now ? "on-now" : "upcoming",
    cancelled: g.cancelled,
    joined,
    hosting: g.hostId === viewer.id,
  });

  /** A Court's upcoming and on-now Pickup Games, soonest first, with rosters. */
  async function gamesAt(courtId: string, now: Date, viewer: Viewer): Promise<GameWithRoster[]> {
    const games = await currentGames(now, courtId);
    if (!games.length) return [];
    const { rows: joins } = await tablesDB.listRows({
      databaseId: DB,
      tableId: "joins",
      queries: [Query.equal("gameId", games.map((g) => g.$id)), Query.orderAsc("$createdAt"), Query.limit(100 * MAX_PLAYERS)],
    });
    const players = await playersByIds(joins.map((j) => j.playerId));
    const joined = (g: Models.DefaultRow) => joins.some((j) => j.gameId === g.$id && j.playerId === viewer.id);
    // A cancelled Pickup Game is news only to its Host and the Players who joined it (the Host has a Join too).
    return games.filter((g) => !g.cancelled || joined(g)).map((g) => ({
      ...toGame(g, now, viewer, joined(g)),
      roster: joins
        .filter((j) => j.gameId === g.$id)
        .sort((a, b) => Number(b.isHost) - Number(a.isHost))
        .flatMap((j) => {
          const p = players.find((p) => p.id === j.playerId);
          return p ? [{ ...p, isHost: j.isHost }] : [];
        }),
    }));
  }

  return {
    /** Writes the seed Courts, seeded Players and the Demo Player (idempotent: fixed IDs). */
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
        data: DEMO_PROFILE,
      });
      for (const { id, ...profile } of WORLD.players)
        await tablesDB.upsertRow({ databaseId: DB, tableId: "players", rowId: id, data: profile });
    },

    /** Signs a visitor in as the shared Demo Player, signing out earlier demo visitors. */
    async startDemo(now: Date): Promise<Session> {
      // The session doesn't wait on the reset: they touch different things.
      const [{ secret, expire }] = await Promise.all([
        users.deleteSessions({ userId: DEMO_PLAYER_ID }).then(() => users.createSession({ userId: DEMO_PLAYER_ID })),
        refreshWorldIfStale(now).then(() => resetDemoPlayer(now)),
      ]);
      return { secret, expire };
    },

    ensurePlayer,

    refreshWorldIfStale,

    /** Google's consent page; Google returns to `callbackUrl` with `userId` and `secret`, or to `failureUrl`. */
    googleSignInUrl(callbackUrl: string, failureUrl: string): Promise<string> {
      return account.createOAuth2Token({ provider: OAuthProvider.Google, success: callbackUrl, failure: failureUrl });
    },

    /** Emails a sign-in link that returns to `callbackUrl` with `userId` and `secret`. */
    async sendMagicLink(email: string, callbackUrl: string): Promise<{ ok: true } | { error: "invalid-input" }> {
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "invalid-input" };
      // Appwrite creates the user on first use and ignores this ID for a known email.
      try {
        await account.createMagicURLToken({ userId: ID.unique(), email, url: callbackUrl });
      } catch (e) {
        if (errorCode(e) === 400) return { error: "invalid-input" }; // Appwrite's own email check is stricter
        throw e;
      }
      return { ok: true };
    },

    /** Exchanges a Google or magic-link token for a session, creating the Player on first sign-in. */
    async finishSignIn(userId: string, secret: string): Promise<Session | null> {
      // 401: used, expired or made-up token; 400: malformed IDs from a hand-edited URL.
      const session = await account.createSession({ userId, secret }).catch((e) => {
        if (errorCode(e) === 401 || errorCode(e) === 400) return null;
        throw e;
      });
      if (!session) return null;
      await ensurePlayer(await users.get({ userId }));
      return { secret: session.secret, expire: session.expire };
    },

    /** Ends this session only; one that has already ended is fine. */
    async signOut(secret: string): Promise<void> {
      await deps
        .accountFor(secret)
        .deleteSession({ sessionId: "current" })
        .catch((e) => {
          if (errorCode(e) !== 401) throw e;
        });
    },

    /** The signed-in Player for a session secret, or null if the session is not valid. */
    async viewer(secret: string): Promise<Viewer | null> {
      try {
        const user = await deps.accountFor(secret).get();
        return { id: user.$id, name: accountName(user) };
      } catch (e) {
        if (errorCode(e) === 401) return null;
        throw e;
      }
    },

    /** Courts nearest first. The Demo Player is always at the demo Court, so the demo makes sense anywhere. */
    // `usesDeviceLocation` tells the page whether to ask the browser for GPS.
    async courtsOverview(
      viewer: Viewer,
      location: Location | undefined,
      now: Date,
    ): Promise<{ courts: NearbyCourt[]; usesDeviceLocation: boolean }> {
      const [{ rows }, hereAt, games] = await Promise.all([
        tablesDB.listRows({ databaseId: DB, tableId: "courts", queries: [Query.orderAsc("name"), Query.limit(100)] }),
        whoIsHere(viewer, now),
        currentGames(now),
      ]);
      // A row's next Pickup Game is one the viewer can still Join: not started, not cancelled.
      const nextByCourt = new Map<string, Models.DefaultRow>();
      for (const g of games) if (isOpen(g, now) && !nextByCourt.has(g.courtId)) nextByCourt.set(g.courtId, g); // soonest first
      const nextIds = [...nextByCourt.values()].map((g) => g.$id);
      const { rows: myJoins } = nextIds.length
        ? await tablesDB.listRows({
            databaseId: DB,
            tableId: "joins",
            queries: [Query.equal("playerId", viewer.id), Query.equal("gameId", nextIds), Query.limit(nextIds.length)],
          })
        : { rows: [] };
      const courts = rows.map((r) => {
        const next = nextByCourt.get(r.$id);
        const joined = !!next && myJoins.some((j) => j.gameId === next.$id);
        return { ...toCourt(r), ...hereAt(r.$id), nextGame: next ? toGame(next, now, viewer, joined) : null };
      });
      const demo = isDemo(viewer);
      const from = demo ? courts.find((c) => c.id === DEMO_COURT_ID) : location;
      if (demo && !from) deps.log(`Demo Court "${DEMO_COURT_ID}" is not seeded; listing Courts by name`);
      // Appwrite has no distance sort, so sort here; without a location keep name order.
      const nearby: NearbyCourt[] =
        from && onEarth(from)
          ? courts.map((c) => ({ ...c, distance: metresBetween(from, c) })).sort((a, b) => a.distance - b.distance)
          : courts.map((c) => ({ ...c, distance: null }));
      return { courts: nearby, usesDeviceLocation: !demo };
    },

    /** The global Activity feed, newest first; `cursor` is the previous page's `nextCursor`. */
    feedPage(viewer: Viewer, cursor?: string): Promise<ActivityPage> {
      return activityPage(viewer, cursor);
    },

    /** One Player's Activity as `viewer` sees it, newest first. */
    playerActivity(viewer: Viewer, playerId: string, cursor?: string): Promise<ActivityPage> {
      return activityPage(viewer, cursor, playerId);
    },

    /** Any Player's profile with their Achievement catalogue and first page of Activity, as `viewer` sees it; null for an unknown Player. */
    async profile(
      viewer: Viewer,
      playerId: string,
    ): Promise<(Profile & { achievements: AchievementProgress[]; activity: ActivityPage }) | null> {
      const [row, achievements, activity] = await Promise.all([
        getRowOrNull("players", playerId),
        achievementsOf(playerId),
        activityPage(viewer, undefined, playerId),
      ]);
      if (!row) return null;
      const court = row.homeCourtId ? await findCourt(row.homeCourtId) : null;
      return {
        ...toPlayer(row),
        position: row.position ?? null,
        skill: row.skill ?? null,
        homeCourt: court && { id: court.id, name: court.name },
        hideCheckIns: row.hideCheckIns,
        achievements,
        activity,
      };
    },

    /** Saves the Player's own profile edits. */
    async updateProfile(viewer: Viewer, input: ProfileInput): Promise<{ ok: true } | { error: "invalid-input" }> {
      const displayName = input.displayName.trim();
      const position = input.position || null;
      const skill = input.skill || null;
      const homeCourtId = input.homeCourtId || null;
      if (!displayName || displayName.length > DISPLAY_NAME_MAX) return { error: "invalid-input" };
      if (position && !(POSITIONS as readonly string[]).includes(position)) return { error: "invalid-input" };
      if (skill && !(SKILL_LEVELS as readonly string[]).includes(skill)) return { error: "invalid-input" };
      if (homeCourtId && !(await findCourt(homeCourtId))) return { error: "invalid-input" };
      await tablesDB.updateRow({
        databaseId: DB,
        tableId: "players",
        rowId: viewer.id,
        data: { displayName, position, skill, homeCourtId },
      });
      return { ok: true };
    },

    /**
     * Hides the Player's Check-ins, past and future, from other Players, or shows them again. The flag
     * goes first so a Check-in made meanwhile copies the new value; a failure part-way is put right by
     * toggling again.
     */
    async setHideCheckIns(viewer: Viewer, hide: boolean): Promise<void> {
      await tablesDB.updateRow({ databaseId: DB, tableId: "players", rowId: viewer.id, data: { hideCheckIns: hide } });
      // 100 per request (Appwrite Free's bulk limit); updated rows stop matching, so each request takes the next ones.
      for (;;) {
        const { total } = await tablesDB.updateRows({
          databaseId: DB,
          tableId: "checkIns",
          data: { hidden: hide },
          queries: [Query.equal("playerId", viewer.id), Query.equal("hidden", !hide), Query.limit(100)],
        });
        if (total < 100) return;
      }
    },

    /** Sets the Player's profile photo and deletes the one it replaces. */
    async replacePhoto(viewer: Viewer, file: File): Promise<{ ok: true } | { error: "invalid-input" }> {
      const head = await file.slice(0, JPEG_SIGNATURE.length).bytes();
      if (file.type !== "image/jpeg" || file.size > PHOTO_MAX_BYTES || !JPEG_SIGNATURE.every((byte, i) => head[i] === byte))
        return { error: "invalid-input" };
      const at = { databaseId: DB, tableId: "players", rowId: viewer.id };
      const { photoFileId: previous } = await tablesDB.getRow(at);
      const fileId = ID.unique();
      // Our own file name, so the bucket's jpg/jpeg extension rule never trips on the client's.
      await storage.createFile({ bucketId: PHOTOS, fileId, file: new File([file], "photo.jpg", { type: "image/jpeg" }) });
      await tablesDB.updateRow({ ...at, data: { photoFileId: fileId } });
      if (previous) await deletePhoto(previous); // the new photo is saved either way
      return { ok: true };
    },

    /** Every Court a Player may pick as their home Court, by name. */
    async homeCourtChoices(): Promise<Pick<Court, "id" | "name">[]> {
      const { rows } = await tablesDB.listRows({ databaseId: DB, tableId: "courts", queries: [Query.orderAsc("name"), Query.limit(100)] });
      return rows.map((r) => ({ id: r.$id, name: r.name }));
    },

    /** One Court and who's here now; null for an unknown Court. */
    async courtPage(
      viewer: Viewer,
      courtId: string,
      now: Date,
    ): Promise<{
      court: Court & HereNow;
      games: GameWithRoster[];
      /** Court-local "YYYY-MM-DD" bounds for a new Pickup Game's date picker. */
      newGameDates: { min: string; max: string };
      usesDeviceLocation: boolean;
    } | null> {
      const [court, hereAt, games] = await Promise.all([
        findCourt(courtId),
        whoIsHere(viewer, now, courtId),
        gamesAt(courtId, now, viewer),
      ]);
      if (!court) return null;
      const latest = new Date(now.getTime() + GAME_MAX_DAYS_AHEAD * 24 * 3600_000);
      return {
        court: { ...court, ...hereAt(court.id) },
        games,
        newGameDates: { min: localDate(now, court.timeZone), max: localDate(latest, court.timeZone) },
        usesDeviceLocation: !isDemo(viewer),
      };
    },

    /** Takes a spot in a Pickup Game; the spot count can't pass `maxPlayers`, even under simultaneous Joins. */
    async joinGame(viewer: Viewer, gameId: string, now: Date): Promise<GameResult> {
      const game = await openGame(gameId, now);
      if (typeof game === "string") return { error: game };
      const { $id: transactionId } = await tablesDB.createTransaction();
      await tablesDB.createOperations({
        transactionId,
        // Join first: replayed in order, so an existing Join reports already-joined before a full Pickup Game reports game-full.
        operations: [
          {
            action: "create",
            databaseId: DB,
            tableId: "joins",
            rowId: ID.unique(),
            data: { gameId, playerId: viewer.id, isHost: false },
          },
          {
            action: "increment",
            databaseId: DB,
            tableId: "games",
            rowId: gameId,
            data: { column: "spotsTaken", value: 1, max: game.maxPlayers },
          },
        ],
      });
      try {
        await tablesDB.updateTransaction({ transactionId, commit: true });
      } catch (e) {
        // Checked against the live project: the joins unique index fails a commit as 409 transaction_conflict,
        // the spot bound as 400 attribute_limit_exceeded.
        if (errorCode(e) === 409) return { error: "already-joined" };
        if ((e as { type?: string }).type === "attribute_limit_exceeded") return { error: "game-full" };
        throw e;
      }
      return { ok: true, earned: await awardAchievements(viewer.id) };
    },

    /** Gives up the Player's spot; not leaving is fine. The Host can't leave, only cancel. */
    async leaveGame(viewer: Viewer, gameId: string, now: Date): Promise<GameResult> {
      const game = await openGame(gameId, now);
      if (typeof game === "string") return { error: game };
      if (game.hostId === viewer.id) return { error: "host-cannot-leave" };
      const { rows } = await tablesDB.listRows({
        databaseId: DB,
        tableId: "joins",
        queries: [Query.equal("gameId", gameId), Query.equal("playerId", viewer.id), Query.limit(1)],
      });
      if (!rows.length) return { ok: true };
      const { $id: transactionId } = await tablesDB.createTransaction();
      try {
        await tablesDB.createOperations({
          transactionId,
          operations: [
            { action: "delete", databaseId: DB, tableId: "joins", rowId: rows[0].$id }, // no `data`: live Appwrite rejects an object here
            {
              action: "decrement",
              databaseId: DB,
              tableId: "games",
              rowId: gameId,
              data: { column: "spotsTaken", value: 1, min: 1 }, // the Host's spot stays taken
            },
          ],
        });
        await tablesDB.updateTransaction({ transactionId, commit: true });
      } catch (e) {
        // A simultaneous leave already deleted the Join (live reports it when staging or committing); nothing was written.
        if (errorCode(e) !== 404) throw e;
      }
      return { ok: true };
    },

    /** Calls off a Pickup Game before it starts; Host only. Joins stay (they still count toward Achievements). */
    async cancelGame(viewer: Viewer, gameId: string, now: Date): Promise<GameResult> {
      const game = await openGame(gameId, now);
      if (typeof game === "string") return { error: game };
      if (game.hostId !== viewer.id) return { error: "not-host" };
      await tablesDB.updateRow({ databaseId: DB, tableId: "games", rowId: gameId, data: { cancelled: true } });
      return { ok: true };
    },

    /** Creates a Pickup Game with the Player as Host and first Join, in one transaction. */
    async createGame(viewer: Viewer, input: NewGame, now: Date): Promise<{ ok: true; earned: Achievement[] } | { error: "invalid-input" }> {
      const { maxPlayers, skillLevel } = input;
      if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > MAX_PLAYERS) return { error: "invalid-input" };
      if (skillLevel !== undefined && !(SKILL_LEVELS as readonly string[]).includes(skillLevel))
        return { error: "invalid-input" };
      const court = await findCourt(input.courtId);
      const startsAt = court && localStart(input.date, input.time, court.timeZone);
      const latest = now.getTime() + GAME_MAX_DAYS_AHEAD * 24 * 3600_000;
      if (!startsAt || startsAt <= now || startsAt.getTime() > latest) return { error: "invalid-input" };
      const gameId = ID.unique();
      const { $id: transactionId } = await tablesDB.createTransaction();
      await tablesDB.createOperations({
        transactionId,
        operations: [
          {
            action: "create",
            databaseId: DB,
            tableId: "games",
            rowId: gameId,
            data: {
              courtId: court.id,
              hostId: viewer.id,
              startsAt: startsAt.toISOString(),
              maxPlayers,
              ...(skillLevel && { skillLevel }),
              spotsTaken: 1,
            },
          },
          {
            action: "create",
            databaseId: DB,
            tableId: "joins",
            rowId: ID.unique(),
            data: { gameId, playerId: viewer.id, isHost: true },
          },
        ],
      });
      await tablesDB.updateTransaction({ transactionId, commit: true });
      return { ok: true, earned: await awardAchievements(viewer.id) };
    },

    /** Checks the Player in at a Court for 2h. The reading is checked, never stored. */
    async checkIn(
      viewer: Viewer,
      courtId: string,
      reading: Reading | undefined,
      now: Date,
    ): Promise<{ ok: true; earned: Achievement[] } | { error: "too-far" | "location-imprecise" | "invalid-input" }> {
      const court = await findCourt(courtId);
      if (!court) return { error: "invalid-input" };
      if (!isDemo(viewer)) {
        // Written as `!(valid)` so a missing, garbled or NaN reading fails too.
        if (!(reading && onEarth(reading) && reading.accuracy >= 0 && reading.accuracy <= CHECK_IN_METRES))
          return { error: "location-imprecise" };
        if (!(metresBetween(reading, court) <= CHECK_IN_METRES)) return { error: "too-far" };
      }
      const player = await tablesDB.getRow({ databaseId: DB, tableId: "players", rowId: viewer.id });
      const mine = await runningCheckIns(viewer, now);
      if (mine.some((c) => c.courtId === courtId)) return { ok: true, earned: [] }; // already here; a Check-in is fixed at 2h
      await endCheckIns(mine, now);
      await tablesDB.createRow({
        databaseId: DB,
        tableId: "checkIns",
        rowId: ID.unique(),
        data: {
          playerId: viewer.id,
          courtId,
          endsAt: new Date(now.getTime() + CHECK_IN_HOURS * 3600_000).toISOString(),
          hidden: player.hideCheckIns,
        },
      });
      return { ok: true, earned: await awardAchievements(viewer.id) };
    },

    /** Ends the Player's Check-in; already being out is fine. */
    async checkOut(viewer: Viewer, now: Date): Promise<void> {
      await endCheckIns(await runningCheckIns(viewer, now), now);
    },
  };
}
