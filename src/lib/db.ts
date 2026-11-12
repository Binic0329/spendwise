import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// The caller owns the client lifecycle and must disconnect after standalone work.
export function createDatabaseClient(connectionString: string) {
  const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 });
  return new PrismaClient({ adapter });
}

// Initialize only when a request needs the DB, so builds need no credentials.
const globalDb = globalThis as typeof globalThis & { spendwiseDb?: ReturnType<typeof createDatabaseClient> };
let client: ReturnType<typeof createDatabaseClient> | undefined;
export function getDatabaseClient() {
  if (globalDb.spendwiseDb) return globalDb.spendwiseDb;
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Database is not configured.");
  client = createDatabaseClient(url);
  if (process.env.NODE_ENV !== "production") globalDb.spendwiseDb = client;
  return client;
}
