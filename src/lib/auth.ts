import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { getDatabaseClient } from "./db";

function createAuth(baseURL: string, secret: string) {
  return betterAuth({
    baseURL,
    secret,
    database: prismaAdapter(getDatabaseClient(), { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [username({ usernameValidator: value => /^[a-z0-9-]+$/i.test(value) })],
    session: { expiresIn: 7 * 24 * 60 * 60, disableSessionRefresh: true },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/username": { window: 60, max: 8 } },
    },
    telemetry: { enabled: false },
    logger: { disabled: true },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  const baseURL = process.env.BETTER_AUTH_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!baseURL || !secret || secret.length < 32 || !process.env.DATABASE_URL) return null;
  return auth ??= createAuth(baseURL, secret);
}

export async function getSession(requestHeaders: Headers) {
  return getAuth()?.api.getSession({ headers: requestHeaders });
}
