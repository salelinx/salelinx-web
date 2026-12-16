// "trial" is a real tier row. Users with no live plan are on Basic, the free
// plan, which has no tier row and so no TierId: they carry no tier at all
// (see getCurrentSubscription), and its caps live in lib/basic-plan.ts.
export type TierId = "trial" | "starter" | "pro" | "business";

export type FeatureKind = "boolean" | "metered" | "quota";
export type Period = "daily" | "monthly";

export interface TierConfig {
  tier_id: TierId;
  version: number;
  features: Record<string, boolean>;
  limits: Record<string, number | null>;
  effective_from: string;
  effective_until: string | null;
}

export interface GateResult {
  allowed: boolean;
  reason?:
    | "feature_disabled"
    | "limit_exceeded"
    | "quota_exceeded"
    | "not_linked"
    | "auth_required";
  current?: number;
  cap?: number | null;
  resetsAt?: string;
}
