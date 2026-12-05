// In-memory stand-in for the Appwrite services Courtly core uses. Schema (columns,
// unique indexes) comes from appwrite.config.json so the fake and the live project agree.
// Extend it as core starts using more SDK calls; unsupported calls throw loudly.
import { AppwriteException, type Models } from "node-appwrite";
import config from "../../../appwrite.config.json";
import type { Deps } from "../index.ts";

type Row = Models.DefaultRow;
type Query = { method: string; attribute?: string; values?: unknown[] };
type Column = {
  key: string;
  type: string;
  required: boolean;
  default?: unknown;
  elements?: string[];
  min?: number;
  max?: number;
};

const DEFAULT_LIMIT = 25; // Appwrite's default page size when no limit query is sent
const ISO = /^\d{4}-\d{2}-\d{2}T/;

const err = (message: string, code: number, type: string) =>
  new AppwriteException(message, code, type);

// Appwrite returns datetimes as 2026-12-05T10:00:00.000+00:00
const appwriteDate = (d: Date) => d.toISOString().replace("Z", "+00:00");

function schema(tableId: string) {
  const table = config.tables.find((t) => t.$id === tableId);
  if (!table) throw err(`Table ${tableId} not found`, 404, "table_not_found");
  return {
    columns: table.columns as Column[],
    unique: table.indexes.filter((i) => i.type === "unique").map((i) => i.columns),
  };
}

function compare(a: unknown, b: unknown): number {
  if (typeof a === "string" && typeof b === "string" && ISO.test(a) && ISO.test(b))
    return Date.parse(a) - Date.parse(b);
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  return (a as number) < (b as number) ? -1 : 1;
}

function matches(row: Row, q: Query): boolean {
  const v = q.attribute === undefined ? undefined : row[q.attribute];
  const values = q.values ?? [];
  switch (q.method) {
    case "equal":
      return values.some((x) => compare(v, x) === 0);
    case "notEqual":
      return values.every((x) => compare(v, x) !== 0);
    case "lessThan":
      return compare(v, values[0]) < 0;
    case "lessThanEqual":
      return compare(v, values[0]) <= 0;
    case "greaterThan":
      return compare(v, values[0]) > 0;
    case "greaterThanEqual":
      return compare(v, values[0]) >= 0;
    case "isNull":
      return v === null || v === undefined;
    case "isNotNull":
      return v !== null && v !== undefined;
    case "or":
      return (values as Query[]).some((sub) => matches(row, sub));
    case "and":
      return (values as Query[]).every((sub) => matches(row, sub));
    default:
      throw new Error(`fake-appwrite: unsupported query "${q.method}"`);
  }
}

export function createFakeAppwrite({ now = () => new Date() } = {}) {
  const tables = new Map<string, Map<string, Row>>();
  const users = new Map<string, Models.User<Models.Preferences>>();
  const sessions = new Map<string, string>(); // secret -> userId
  let paused = false;
  let sequence = 0;

  const guard = () => {
    if (paused) throw err("Project is paused", 403, "project_paused");
  };
  const rowsOf = (tableId: string) => {
    schema(tableId);
    if (!tables.has(tableId)) tables.set(tableId, new Map());
    return tables.get(tableId)!;
  };

  function write(tableId: string, rowId: string, data: Record<string, unknown>, existing?: Row): Row {
    const { columns, unique } = schema(tableId);
    for (const key of Object.keys(data))
      if (!key.startsWith("$") && !columns.some((c) => c.key === key))
        throw err(`Invalid row structure: Unknown attribute: "${key}"`, 400, "row_invalid_structure");
    const at = appwriteDate(now());
    const row: Row = {
      ...(existing ?? Object.fromEntries(columns.map((c) => [c.key, c.default ?? null]))),
      ...data,
      $id: rowId,
      $sequence: existing?.$sequence ?? String(++sequence),
      $tableId: tableId,
      $databaseId: "courtly",
      $createdAt: existing?.$createdAt ?? (data.$createdAt as string | undefined) ?? at,
      $updatedAt: at,
      $permissions: [],
    } as Row;
    for (const c of columns) {
      const v = row[c.key];
      if (v === null || v === undefined) {
        if (c.required)
          throw err(`Invalid row structure: Missing required attribute "${c.key}"`, 400, "row_invalid_structure");
        continue;
      }
      if (c.type === "datetime") row[c.key] = appwriteDate(new Date(v as string));
      if (c.elements && !c.elements.includes(v as string))
        throw err(`Invalid row structure: "${c.key}" must be one of ${c.elements}`, 400, "row_invalid_structure");
      if ((c.min !== undefined && (v as number) < c.min) || (c.max !== undefined && (v as number) > c.max))
        throw err(`Invalid row structure: "${c.key}" out of range`, 400, "row_invalid_structure");
    }
    const rows = rowsOf(tableId);
    for (const cols of unique)
      for (const other of rows.values())
        if (other.$id !== rowId && cols.every((k) => compare(other[k], row[k]) === 0))
          throw err("Row with the requested ID already exists.", 409, "row_already_exists");
    rows.set(rowId, row);
    return structuredClone(row);
  }

  const tablesDB: Deps["tablesDB"] = {
    async listRows({ tableId, queries = [] }) {
      guard();
      const parsed = queries.map((q) => JSON.parse(q) as Query);
      let rows = [...rowsOf(tableId).values()];
      let limit = DEFAULT_LIMIT;
      let offset = 0;
      const orders: Query[] = [];
      for (const q of parsed) {
        if (q.method === "limit") limit = q.values![0] as number;
        else if (q.method === "offset") offset = q.values![0] as number;
        else if (q.method === "orderAsc" || q.method === "orderDesc") orders.push(q);
        else rows = rows.filter((r) => matches(r, q));
      }
      rows.sort((a, b) => Number(a.$sequence) - Number(b.$sequence));
      for (const o of [...orders].reverse()) {
        const dir = o.method === "orderAsc" ? 1 : -1;
        rows.sort((a, b) => dir * compare(a[o.attribute!], b[o.attribute!]));
      }
      return { total: rows.length, rows: structuredClone(rows.slice(offset, offset + limit)) };
    },
    async getRow({ tableId, rowId }) {
      guard();
      const row = rowsOf(tableId).get(rowId);
      if (!row) throw err("Row with the requested ID could not be found.", 404, "row_not_found");
      return structuredClone(row);
    },
    async createRow({ tableId, rowId, data }) {
      guard();
      if (rowsOf(tableId).has(rowId))
        throw err("Row with the requested ID already exists.", 409, "row_already_exists");
      return write(tableId, rowId, data);
    },
    async upsertRow({ tableId, rowId, data = {} }) {
      guard();
      return write(tableId, rowId, data, rowsOf(tableId).get(rowId));
    },
  };

  const usersService: Deps["users"] = {
    async get({ userId }) {
      guard();
      const user = users.get(userId);
      if (!user) throw err("User with the requested ID could not be found.", 404, "user_not_found");
      return structuredClone(user);
    },
    async create({ userId, name = "" }) {
      guard();
      if (users.has(userId)) throw err("A user with the same id already exists.", 409, "user_already_exists");
      const at = appwriteDate(now());
      const user = { $id: userId, $createdAt: at, $updatedAt: at, name, email: "", prefs: {} };
      users.set(userId, user as unknown as Models.User<Models.Preferences>);
      return structuredClone(users.get(userId)!);
    },
    async deleteSessions({ userId }) {
      guard();
      for (const [secret, owner] of sessions) if (owner === userId) sessions.delete(secret);
      return {};
    },
    async createSession({ userId }) {
      guard();
      if (!users.has(userId)) throw err("User with the requested ID could not be found.", 404, "user_not_found");
      const secret = `secret-${crypto.randomUUID()}`;
      sessions.set(secret, userId);
      const expire = appwriteDate(new Date(now().getTime() + 365 * 24 * 3600 * 1000));
      return { $id: crypto.randomUUID(), userId, secret, expire } as Models.Session;
    },
  };

  const accountFor: Deps["accountFor"] = (secret) => ({
    async get() {
      guard();
      const userId = sessions.get(secret);
      if (!userId)
        throw err("User (role: guests) missing scopes ([\"account\"])", 401, "general_unauthorized_scope");
      return structuredClone(users.get(userId)!);
    },
  });

  return {
    deps: { tablesDB, users: usersService, accountFor, log: () => {} } satisfies Deps,
    /** Every later call fails with Appwrite's `403 project_paused`. */
    pause: () => {
      paused = true;
    },
  };
}
