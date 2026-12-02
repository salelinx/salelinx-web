import { NextResponse } from "next/server";
import { AFFILIATE_LINK_SHAPE } from "@/lib/affiliates";

// Affiliate share link: /p/CODE remembers which partner sent the visitor and
// forwards to the pricing page, where a banner says the partner discount is
// waiting. The first signed-in request carrying the cookie records the claim
// (proxy.ts -> claim_affiliate), and checkout applies the partner's code from
// that claim, so the visitor never types it. See docs/AFFILIATES.md.
//
// No database lookup here: an unknown or inactive code fails quietly at claim
// time, the same as /r/CODE.
//
// Last click wins: following this link forgets a referral link followed
// before it (slx_ref), and /r/CODE forgets this one, so a visitor is promised
// one discount, not two.
//
// Non-localized on purpose (sibling of app/r/): proxy.ts lists /p/ in its
// skipIntl allowlist so next-intl does not rewrite it.

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, the claim's window too

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const url = new URL(request.url);

  if (!AFFILIATE_LINK_SHAPE.test(code)) {
    return NextResponse.redirect(new URL("/pricing", url.origin));
  }

  const target = new URL("/pricing", url.origin);
  target.searchParams.set("partner", "1");
  const response = NextResponse.redirect(target);
  response.cookies.set("slx_aff", code.toUpperCase(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
  response.cookies.set("slx_ref", "", { maxAge: 0, path: "/" });
  return response;
}
