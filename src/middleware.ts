import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  // Reject unexpected HTTP methods on API routes
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const method = req.method.toUpperCase();
    if (!["GET", "POST", "HEAD", "OPTIONS"].includes(method)) {
      return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
    }
  }

  const res = NextResponse.next();

  // Extra defense-in-depth security & speed headers
  res.headers.set("X-DNS-Prefetch-Control", "on");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("X-Permitted-Cross-Domain-Policies", "none");

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg|icon.svg).*)"],
};