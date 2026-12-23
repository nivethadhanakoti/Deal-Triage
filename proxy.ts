import { NextResponse, type NextRequest } from "next/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Gives each browser an anonymous ID, so reviewers don't see each other's shortlists or edits. */
export function proxy(request: NextRequest) {
  if (UUID.test(request.cookies.get("visitor")?.value ?? "")) return NextResponse.next();
  const id = crypto.randomUUID();
  request.cookies.set("visitor", id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set("visitor", id, {
    httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL), maxAge: 60 * 60 * 24 * 365, path: "/",
  });
  return response;
}

export const config = { matcher: ["/((?!_next/|favicon|icon).*)"] };
