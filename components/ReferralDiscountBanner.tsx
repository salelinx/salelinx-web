"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/Icon";
import {
  useReferralDiscount,
  discountValueLabel,
} from "@/lib/referral-discount";

// "Your referral discount is active" strip. The referee-side discount
// was otherwise invisible until Stripe checkout (has_pending_referral gates
// the coupon server-side in create-checkout-session), which reads as "the
// discount didn't work" to anyone checking after signup. Renders nothing
// unless the signed-in user actually has a pending referral, so it is safe
// to mount anywhere.
export function DiscountBanner({ children }: { children: ReactNode }) {
  return (
    <div className="mb-8 flex items-center justify-center gap-2.5 rounded-2xl bg-vinted px-5 py-3.5 text-center text-[0.9375rem] font-medium text-white">
      <Icon name="tag" className="size-4 shrink-0" />
      {children}
    </div>
  );
}

export function ReferralDiscountBanner() {
  const t = useTranslations("Invited");
  const { pending, discount } = useReferralDiscount();

  if (!pending) return null;

  // Terms come from the coupon itself; until they load (or if the coupon is
  // unreadable) we still confirm the discount exists, just without numbers.
  const value = discount ? discountValueLabel(discount) : null;
  let offer = t("discountBanner");
  if (value && discount) {
    if (discount.duration === "forever") {
      offer = t("discountOffForever", { value });
    } else if (
      discount.duration === "repeating" &&
      (discount.durationInMonths ?? 0) > 1
    ) {
      offer = t("discountOffMonths", {
        value,
        months: discount.durationInMonths!,
      });
    } else {
      offer = t("discountOffFirstMonth", { value });
    }
  }

  return <DiscountBanner>{offer}</DiscountBanner>;
}
