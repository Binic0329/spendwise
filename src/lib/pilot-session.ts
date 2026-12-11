import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSession } from "./auth";

export const getPilotSession = cache(async () => getSession(await headers()));

export async function requirePilotUser() {
  const session = await getPilotSession();
  if (!session) redirect("/login");
  return session.user;
}
