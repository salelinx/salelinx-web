import { createServerClient } from "@/lib/supabase/server";
import { AffiliatesList } from "@/components/admin/finance/AffiliatesList";
import type { AffiliateListRow } from "@/lib/admin/affiliates";

// /admin/finance/affiliates - partners who share a code or link and earn a
// share of what their customers pay (migration 074, docs/AFFILIATES.md).
// Read with the admin's own session: admin_list_affiliates() answers only
// is_admin() callers. Uncached, so a new payment or payout shows on reload.
// The admin layout gates the route as for every other admin page.

export default async function AdminAffiliatesPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("admin_list_affiliates");
  return (
    <AffiliatesList
      rows={(data ?? []) as AffiliateListRow[]}
      error={error ? error.message : null}
    />
  );
}
