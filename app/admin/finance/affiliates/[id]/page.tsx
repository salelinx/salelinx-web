import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { AffiliateDetailView } from "@/components/admin/finance/AffiliateDetail";
import type { AffiliateDetail } from "@/lib/admin/affiliates";

// /admin/finance/affiliates/[id] - one affiliate: what is owed, what is in
// hold, every commission line, the payouts recorded, and the statement to
// send them. admin_affiliate_detail() returns NULL for a non-admin or an
// unknown id, which is a 404 here either way.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminAffiliatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("admin_affiliate_detail", {
    p_affiliate_id: id,
  });
  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        Could not load this affiliate: {error.message}
      </div>
    );
  }
  if (!data) notFound();
  return <AffiliateDetailView detail={data as AffiliateDetail} />;
}
