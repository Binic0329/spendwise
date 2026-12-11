import { getAuth } from "../../../../lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { pathname } = new URL(request.url);
  if (pathname !== "/api/auth/sign-in/username" && pathname !== "/api/auth/sign-out") {
    return new Response(null, { status: 404 });
  }

  const auth = getAuth();
  if (!auth) return new Response(null, { status: 503 });
  return auth.handler(request);
}
