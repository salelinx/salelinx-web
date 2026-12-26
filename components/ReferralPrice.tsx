"use client";

import { useTranslations } from "next-intl";
import {
  useReferralDiscount,
  applyDiscount,
  discountDurationKey,
} from "@/lib/referral-discount";

// Strikes the price through only when applyDiscount can show the referral coupon faithfully.
export function ReferralPrice({
  price,
  suffix,
  tier,
}: {
  price: string;
  suffix: string;
  /** Which plan this card is for. The referee offer is a first-month price
   *  per plan, so each card resolves its own coupon. */
  tier: string;
}) {
  const t = useTranslations("Invited");
  const { pending, discount } = useReferralDiscount(tier);
  const discounted = pending ? applyDiscount(price, discount) : null;

  // A `once` coupon is the normal case, so the struck-through price must not
  // read as the ongoing rate. Without this the card said "£7.99 £6.39 /month"
  // while the banner directly above it said "off your first month".
  const durationNote =
    discounted && discount
      ? {
          "first-month": t("priceNoteFirstMonth"),
          months: t("priceNoteMonths", {
            months: discount.durationInMonths ?? 0,
          }),
          forever: null,
        }[discountDurationKey(discount)]
      : null;

  if (!discounted) {
    return (
      <p className="mt-6 text-5xl font-[650] tracking-[-0.03em]">
        {price}
        <span className="text-base font-normal tracking-normal opacity-75">
          {suffix}
        </span>
      </p>
    );
  }

  return (
    <p className="mt-6 text-5xl font-[650] tracking-[-0.03em]">
      <span className="mr-2 text-2xl font-semibold line-through opacity-50">
        {price}
      </span>
      <span className="text-emerald-600 dark:text-emerald-400">
        {discounted}
      </span>
      <span className="text-base font-normal tracking-normal opacity-75">
        {suffix}
      </span>
      {durationNote && (
        <span className="mt-1 block text-xs font-normal text-emerald-600 dark:text-emerald-400">
          {durationNote}
        </span>
      )}
    </p>
  );
}
