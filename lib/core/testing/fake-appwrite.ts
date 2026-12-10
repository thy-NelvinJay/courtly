// In-memory stand-in for the Appwrite services Courtly core uses. Schema (columns,
// unique indexes) comes from appwrite.config.json so the fake and the live project agree.
// Extend it as core starts using more SDK calls; unsupported calls throw loudly.
import { AppwriteException, type Models } from "node-appwrite";
import config from "../../../appwrite.config.json";
import type { Deps } from "../index.ts";

type Row = Models.DefaultRow;
type Operation = { action: string; tableId: string; rowId: string; data?: Record<string, unknown> | unknown[] };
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
    case "greaterThan":
      return compare(v, values[0]) > 0;
    case "or":
      return (values as Query[]).some((sub) => matches(row, sub));
    default:
      throw new Error(`fake-appwrite: unsupported query "${q.method}"`);
  }
}

export function createFakeAppwrite() {
  const tables = new Map<string, Map<string, Row>>();
  const users = new Map<string, Models.User<Models.Preferences>>();
  const sessions = new Map<string, string>(); // secret -> userId
  let lastWrite = 0;
  const tokens = new Map<string, string>(); // sign-in token secret -> userId
  const outbox: { email: string; link: string }[] = [];
  const transactions = new Map<string, Operation[]>(); // staged operations by transaction ID
  const files = new Map<string, File>(); // by "bucketId/fileId"
  const logs: string[] = [];
  let failingTable: string | undefined; // the next write to it fails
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

  /** Every row `queries` match, in order, and how many to return: a limit query's, else `limit`. */
  function select(tableId: string, queries: string[], limit: number) {
    const { columns } = schema(tableId);
    const known = (q: Query): boolean =>
      q.attribute === undefined
        ? ((q.values ?? []) as Query[]).every((sub) => typeof sub !== "object" || known(sub))
        : q.attribute.startsWith("$") || columns.some((c) => c.key === q.attribute);
    let rows = [...rowsOf(tableId).values()];
    const orders: Query[] = [];
    for (const q of queries.map((json) => JSON.parse(json) as Query)) {
      if (!known(q))
        throw err(`Invalid query: Attribute not found in schema: ${q.attribute}`, 400, "general_query_invalid");
      if (q.method === "limit") limit = q.values![0] as number;
      else if (q.method === "orderAsc" || q.method === "orderDesc") orders.push(q);
      else rows = rows.filter((r) => matches(r, q));
    }
    rows.sort((a, b) => Number(a.$sequence) - Number(b.$sequence));
    for (const o of [...orders].reverse()) {
      const dir = o.method === "orderAsc" ? 1 : -1;
      rows.sort((a, b) => dir * compare(a[o.attribute!], b[o.attribute!]));
    }
    return { rows, limit };
  }

  function write(tableId: string, rowId: string, data: Record<string, unknown>, existing?: Row): Row {
    if (tableId === failingTable) {
      failingTable = undefined;
      throw err("Server Error", 500, "general_server_error");
    }
    const { columns, unique } = schema(tableId);
    for (const key of Object.keys(data))
      if (!key.startsWith("$") && !columns.some((c) => c.key === key))
        throw err(`Invalid row structure: Unknown attribute: "${key}"`, 400, "row_invalid_structure");
    // Live `$createdAt` has millisecond precision; a strictly later stamp per write keeps feed order deterministic.
    lastWrite = Math.max(Date.now(), lastWrite + 1);
    const at = appwriteDate(new Date(lastWrite));
    const row: Row = {
      ...(existing ?? Object.fromEntries(columns.map((c) => [c.key, c.default ?? null]))),
      ...JSON.parse(JSON.stringify(data)), // as sent over HTTP: `undefined` values are dropped, not written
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
      const { rows, limit } = select(tableId, queries, DEFAULT_LIMIT);
      return { total: rows.length, rows: structuredClone(rows.slice(0, limit)) };
    },
    async createRows({ tableId, rows }) {
      guard();
      const created = (rows as Record<string, unknown>[]).map(({ $id, ...data }) => create(tableId, $id as string, data));
      return { total: created.length, rows: created };
    },
    async deleteRows({ tableId, queries = [] }) {
      guard();
      const selected = select(tableId, queries, Infinity); // live: no queries at all deletes every row
      const rows = selected.rows.slice(0, selected.limit);
      for (const r of rows) rowsOf(tableId).delete(r.$id);
      return { total: rows.length, rows: structuredClone(rows) };
    },
    async updateRows({ tableId, data, queries = [] }) {
      guard();
      const selected = select(tableId, queries, Infinity); // live: no queries at all updates every row
      const rows = selected.rows.slice(0, selected.limit).map((r) => write(tableId, r.$id, data, r));
      return { total: rows.length, rows };
    },
    async upsertRow({ tableId, rowId, data = {} }) {
      guard();
      return write(tableId, rowId, data, rowsOf(tableId).get(rowId));
    },
    async getRow({ tableId, rowId }) {
      guard();
      const row = rowsOf(tableId).get(rowId);
      if (!row) throw err("Row with the requested ID could not be found.", 404, "row_not_found");
      return structuredClone(row);
    },
    async createRow({ tableId, rowId, data }) {
      guard();
      return create(tableId, rowId, data);
    },
    async updateRow({ tableId, rowId, data }) {
      guard();
      const row = rowsOf(tableId).get(rowId);
      if (!row) throw err("Row with the requested ID could not be found.", 404, "row_not_found");
      return write(tableId, rowId, data, row);
    },
    async createTransaction() {
      guard();
      const $id = crypto.randomUUID();
      transactions.set($id, []);
      return transaction($id);
    },
    async createOperations({ transactionId, operations = [] }) {
      guard();
      for (const op of operations as Operation[])
        if (op.action === "delete" && op.data !== undefined && !Array.isArray(op.data)) // as live Appwrite does
          throw err("Invalid `operations` param: Value must a valid array and Key 'data' must be an array", 400, "general_argument_invalid");
      staged(transactionId).push(...(operations as Operation[]));
      return transaction(transactionId);
    },
    async updateTransaction({ transactionId, commit, rollback }) {
      guard();
      const operations = staged(transactionId);
      transactions.delete(transactionId);
      if (rollback || !commit) return transaction(transactionId);
      // All or nothing: restore every table if any operation fails.
      const before = new Map([...tables].map(([id, rows]) => [id, new Map(rows)]));
      try {
        for (const { action, tableId, rowId, data = {} } of operations as (Operation & { data?: Record<string, unknown> })[]) {
          if (action === "create") create(tableId, rowId, data);
          else if (action === "increment") step(tableId, rowId, data, 1);
          else if (action === "decrement") step(tableId, rowId, data, -1);
          else if (action === "delete") {
            if (!rowsOf(tableId).delete(rowId))
              throw err("Row with the requested ID could not be found.", 404, "row_not_found");
          }
          else throw new Error(`fake-appwrite: unsupported transaction action "${action}"`);
        }
      } catch (e) {
        tables.clear();
        for (const [id, rows] of before) tables.set(id, rows);
        // Live Appwrite reports a unique-index clash inside a transaction as a conflict.
        if (e instanceof AppwriteException && e.code === 409)
          throw err("The transaction has a conflict. Please resolve the conflict and try again.", 409, "transaction_conflict");
        throw e;
      }
      return transaction(transactionId);
    },
  };

  function create(tableId: string, rowId: string, data: Record<string, unknown>) {
    if (rowsOf(tableId).has(rowId)) throw err("Row with the requested ID already exists.", 409, "row_already_exists");
    return write(tableId, rowId, data);
  }

  /** A staged increment (`sign` 1) or decrement (-1); live Appwrite fails the commit like this past `max`. */
  function step(tableId: string, rowId: string, data: Record<string, unknown>, sign: 1 | -1) {
    const row = rowsOf(tableId).get(rowId);
    if (!row) throw err("Row with the requested ID could not be found.", 404, "row_not_found");
    const { column, value = 1, min, max } = data as { column: string; value?: number; min?: number; max?: number };
    const next = (row[column] as number) + sign * value;
    if (max !== undefined && next > max)
      throw err(`Attribute value exceeds maximum limit: ${max}`, 400, "attribute_limit_exceeded");
    // shortcut: the live error for passing `min` is assumed symmetrical with `max`, probe the live project if core ever relies on it.
    if (min !== undefined && next < min)
      throw err(`Attribute value exceeds minimum limit: ${min}`, 400, "attribute_limit_exceeded");
    write(tableId, rowId, { [column]: next }, row);
  }

  function staged(transactionId: string) {
    const operations = transactions.get(transactionId);
    if (!operations) throw err("Transaction with the requested ID could not be found.", 404, "transaction_not_found");
    return operations;
  }
  const transaction = ($id: string) => ({ $id }) as Models.Transaction;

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
      newUser(userId, name, "");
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
      return newSession(userId);
    },
    async updatePrefs({ userId, prefs }) {
      guard();
      const user = users.get(userId);
      if (!user) throw err("User with the requested ID could not be found.", 404, "user_not_found");
      user.prefs = structuredClone(prefs) as Models.Preferences;
      return structuredClone(prefs);
    },
  };

  const newUser = (userId: string, name: string, email: string) => {
    const at = appwriteDate(new Date());
    const user = { $id: userId, $createdAt: at, $updatedAt: at, name, email, prefs: {} };
    users.set(userId, user as unknown as Models.User<Models.Preferences>);
  };
  const newSession = (userId: string) => {
    const secret = `secret-${crypto.randomUUID()}`;
    sessions.set(secret, userId);
    const expire = appwriteDate(new Date(Date.now() + 365 * 24 * 3600 * 1000));
    return { $id: crypto.randomUUID(), userId, secret, expire } as Models.Session;
  };

  const account: Deps["account"] = {
    async createOAuth2Token({ provider, success }) {
      guard();
      return `https://fake-appwrite.test/oauth2/${provider}?success=${encodeURIComponent(success)}`;
    },
    async createMagicURLToken({ userId, email, url }) {
      guard();
      const known = [...users.values()].find((u) => u.email === email);
      if (!known) newUser(userId, "", email);
      const id = known?.$id ?? userId;
      const secret = `token-${crypto.randomUUID()}`;
      tokens.set(secret, id);
      const link = new URL(url!);
      link.searchParams.set("userId", id);
      link.searchParams.set("secret", secret);
      outbox.push({ email, link: link.href });
      return { $id: crypto.randomUUID(), userId: id, secret: "" } as Models.Token;
    },
    async createSession({ userId, secret }) {
      guard();
      if (tokens.get(secret) !== userId) throw err("Invalid token passed in the request.", 401, "user_invalid_token");
      tokens.delete(secret);
      return newSession(userId);
    },
  };

  const storage: Deps["storage"] = {
    async createFile({ bucketId, fileId, file }) {
      guard();
      const bucket = config.buckets.find((b) => b.$id === bucketId);
      if (!bucket) throw err("Storage bucket with the requested ID could not be found.", 404, "storage_bucket_not_found");
      if (files.has(`${bucketId}/${fileId}`))
        throw err("A storage file with the requested ID already exists.", 409, "storage_file_already_exists");
      if (file.size > bucket.maximumFileSize) throw err("File size not allowed", 400, "storage_invalid_file_size");
      if (!bucket.allowedFileExtensions.includes(file.name.split(".").pop()!.toLowerCase()))
        throw err("File extension not allowed", 400, "storage_file_type_unsupported");
      files.set(`${bucketId}/${fileId}`, file);
      return { $id: fileId, bucketId, name: file.name, sizeOriginal: file.size } as Models.File;
    },
    async deleteFile({ bucketId, fileId }) {
      guard();
      if (!files.delete(`${bucketId}/${fileId}`))
        throw err("The requested file could not be found.", 404, "storage_file_not_found");
      return {};
    },
  };
  const VIEW = /^https:\/\/fake-appwrite\.test\/storage\/buckets\/([^/]+)\/files\/([^/]+)\/view$/;

  const accountFor: Deps["accountFor"] = (secret) => {
    const signedIn = () => {
      guard();
      const userId = sessions.get(secret);
      if (!userId)
        throw err("User (role: guests) missing scopes ([\"account\"])", 401, "general_unauthorized_scope");
      return userId;
    };
    return {
      async get() {
        return structuredClone(users.get(signedIn())!);
      },
      async deleteSession({ sessionId }) {
        if (sessionId !== "current") throw new Error("fake-appwrite: only the current session can be deleted");
        signedIn();
        sessions.delete(secret);
        return {};
      },
    };
  };

  return {
    deps: {
      tablesDB,
      users: usersService,
      account,
      accountFor,
      storage,
      fileViewUrl: (bucketId, fileId) => `https://fake-appwrite.test/storage/buckets/${bucketId}/files/${fileId}/view`,
      log: (message) => {
        logs.push(message);
      },
    } satisfies Deps,
    /** Messages core logged, oldest first. */
    logs: () => [...logs],
    /** The file a browser gets from a `view` URL, or undefined once it is deleted. */
    view: (url: string) => {
      const [, bucketId, fileId] = url.match(VIEW) ?? [];
      return files.get(`${bucketId}/${fileId}`);
    },
    /** Links the fake "emailed" to an address, oldest first. */
    inbox: (email: string) => outbox.filter((m) => m.email === email).map((m) => m.link),
    /** The next write to `tableId` fails with a 500, inside a transaction or not. */
    failWritesTo: (tableId: string) => {
      failingTable = tableId;
    },
    /** Every later call fails with Appwrite's `403 project_paused`. */
    pause: () => {
      paused = true;
    },
  };
}
