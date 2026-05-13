import { NextRequest, NextResponse } from "next/server";

const IS_PROD = process.env.NODE_ENV === "production";

export function middleware(req: NextRequest) {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = btoa(String.fromCharCode(...nonceBytes));

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${!IS_PROD ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https://www.google.com data: blob:",
    `connect-src 'self'${!IS_PROD ? " ws: wss:" : ""}`,
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // upgrade-insecure-requests intentionally omitted:
    // it breaks local HTTP dev (192.168.x.x) by forcing HTTPS on all sub-resources.
    // Add it back only when deploying behind a real TLS terminator.
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);

  const res = NextResponse.next({ request: { headers: requestHeaders } });

  res.headers.set("Content-Security-Policy",     csp);
  res.headers.set("X-Frame-Options",             "DENY");
  res.headers.set("X-Content-Type-Options",      "nosniff");
  res.headers.set("X-XSS-Protection",            "0");
  res.headers.set("Referrer-Policy",             "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy",          "camera=(), microphone=(), geolocation=(), payment=(), usb=()");

  // Strict-Transport-Security also only makes sense over real HTTPS.
  // Sending it over HTTP is ignored by browsers but adds noise — skip it in dev.
  if (IS_PROD) {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
