import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs on page routes (not /api — those are proxied straight to Express).
 *
 * A fresh CSP nonce is generated per request and attached to BOTH the
 * forwarded request headers (so Next.js can put the nonce on its own scripts)
 * and the response headers (what the browser enforces). Because the nonce is
 * per-request, pages that use this CSP are rendered dynamically.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";

  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://accounts.google.com/gsi/client${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style;
    img-src 'self' data: blob: https://i.ibb.co https://*.ibb.co;
    font-src 'self' data:;
    connect-src 'self' https://accounts.google.com/gsi/${isDev ? " ws: wss:" : ""};
    frame-src https://accounts.google.com/gsi/ https://www.openstreetmap.org;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    ${isDev ? "" : "upgrade-insecure-requests;"}
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  // Forward the nonce + CSP to the renderer.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // Send the CSP (and other security headers) to the browser.
  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  if (!isDev) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains"
    );
  }

  return response;
}

export const config = {
  matcher: [
    {
      // All page routes except API proxy, Next.js assets and favicon.
      source: "/((?!api|_next/static|_next/image|favicon.ico|.*\\.svg$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
