import { Account, Client, Storage, TablesDB, Users } from "node-appwrite";
import type { Deps } from "./core/index.ts";

/** Real Appwrite services for core: admin (API key) client plus a per-cookie session client. */
export function appwriteDeps(env = process.env): Deps {
  const { APPWRITE_ENDPOINT: endpoint, APPWRITE_PROJECT_ID: project, APPWRITE_API_KEY: key } = env;
  if (!endpoint || !project || !key)
    throw new Error("APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID and APPWRITE_API_KEY must be set");
  const admin = new Client().setEndpoint(endpoint).setProject(project).setKey(key);
  return {
    tablesDB: new TablesDB(admin),
    users: new Users(admin),
    account: new Account(admin),
    accountFor: (secret) =>
      new Account(new Client().setEndpoint(endpoint).setProject(project).setSession(secret)),
    storage: new Storage(admin),
    // The web SDK's getFileView URL; `project` in the query because a plain <img> sends no headers.
    fileViewUrl: (bucketId, fileId) => `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${project}`,
    log: (message, error) => console.error(message, error),
  };
}
