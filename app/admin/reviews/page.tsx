import { getReviewRequestsForAdmin } from "@/lib/reviews/data";
import { AdminReviews } from "@/components/admin/reviews/AdminReviews";

// /admin/reviews - ask specific users to rate SaleLinx out of five in their
// extension, and read the answers. Internal only. A request is an
// announcement of kind 'rating' (migration 070_review_requests.sql); the
// answers are review_responses rows the extension writes through
// submit_review(). Reads use the admin's own session (is_admin() policies);
// writes go through the admin_*_announcement RPCs, which re-check is_admin()
// and write the audit entry themselves.

export default async function AdminReviewsPage() {
  const { requests, now, error } = await getReviewRequestsForAdmin();
  return <AdminReviews requests={requests} now={now} error={error} />;
}
