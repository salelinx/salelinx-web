"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { createBrowserClient } from "@/lib/supabase/client";
import { AFFILIATE_DISCOUNT_PERCENT } from "@/lib/affiliates";
import { useAuthPreview } from "./auth/AuthPreview";
import { DiscountBanner } from "./ReferralDiscountBanner";

// "Your partner discount is waiting" strip for visitors who came through an
// affiliate link (/p/CODE, docs/AFFILIATES.md). The discount itself is applied
// server-side by create-checkout-session; without this the visitor would only
// find out at Stripe's checkout page.
//
// Signed in, the claim is the truth: my_affiliate_offer() answers only while
// the link is valid for this account (under 30 days old, never paid, no later
// referral link). Signed out there is no claim yet, so the ?partner=1 the link
// redirects with is all there is to go on. Renders nothing otherwise, so it
// is safe to mount anywhere.
export function AffiliateDiscountBanner() {
  const t = useTranslations("Partner");
  const [show, setShow] = useState(false);
  const preview = useAuthPreview() === "partner";

  useEffect(() => {
    let cancelled = false;
    const fromLink =
      new URLSearchParams(window.location.search).get("partner") === "1";
    const supabase = createBrowserClient();

    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        setShow(fromLink);
        return;
      }
      supabase.rpc("my_affiliate_offer").then(({ data: offer, error }) => {
        if (cancelled || error) return;
        setShow(typeof offer === "string" && offer.length > 0);
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!show && !preview) return null;

  return <DiscountBanner>{t("banner", { percent: AFFILIATE_DISCOUNT_PERCENT })}</DiscountBanner>;
}
