/**
 * Runs before protected pages render: no valid session cookie -> redirect to
 * /login. (An optimistic check — the API routes verify ownership again.)
 */
import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/editor/demo") return NextResponse.next(); // guest mode is public
  const token = request.cookies.get("session")?.value;
  let ok = false;
  if (token && process.env.SESSION_SECRET) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET), { algorithms: ["HS256"] });
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Protect the dashboard and saved resumes; /editor/demo stays public (guest mode).
  matcher: ["/dashboard/:path*", "/editor/:path*"],
};
