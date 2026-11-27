import "server-only";
import { NextResponse } from "next/server";
import { forwardSetCookies } from "./forwardCookies";
import { gatewayFetch, gatewayHeaders } from "./gateway";
import { refuseLargeBody } from "./requestLimits";

/**
 * Forwards a sign-in request (`/session/auth` and its two-step routes,
 * WEB-20) to the gateway and re-emits its Set-Cookie headers so the HttpOnly
 * `token` / `refreshToken` cookies land on the Next.js origin. The raw JWTs in
 * the JSON body are stripped: the browser never needs them, because every
 * authenticated request carries the cookie.
 *
 * The browser's cookies go along so the gateway sees a session that is
 * already open. A sign-in by the same seller then skips the second step,
 * which is what keeps a password change signed in.
 */
export async function proxySessionPost(req: Request, path: string): Promise<NextResponse> {
  const tooLarge = refuseLargeBody(req);
  if (tooLarge) return tooLarge;

  const body = await req.text();

  const gatewayRes = await gatewayFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": req.headers.get("accept-language") ?? "",
      Cookie: req.headers.get("cookie") ?? "",
      ...gatewayHeaders(req),
    },
    body,
  });

  const data = (await gatewayRes.json().catch(() => ({}))) as Record<string, unknown>;
  delete data.token;
  delete data.refreshToken;

  const res = NextResponse.json(data, { status: gatewayRes.status });
  forwardSetCookies(gatewayRes, res);
  return res;
}
