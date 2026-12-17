// Support ticket shapes shared by the support UI (the /help/support contact
// form, the /account/tickets history, and the /admin support module). Mirrors
// the support_tickets / support_ticket_replies tables in the shared Supabase
// project (migration 003_support.sql).

export type TicketType = "bug" | "feature" | "feedback" | "other";
export type TicketStatus = "open" | "closed";

export type SupportTicket = {
  id: string;
  user_id: string;
  type: string;
  message: string;
  platform: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  // Diagnostic metadata (see 003_support.sql). Untrusted, display-only.
  app_version: string | null;
  tier_id: string | null;
  source: string | null;
  user_agent: string | null;
  locale: string | null;
  // When an admin's "Send and close in 48h" countdown runs out; NULL when none
  // is running (migration 082_support_auto_close.sql). Optional so a ticket
  // read before 082 is applied still fits the type.
  auto_close_at?: string | null;
};

export type SupportReply = {
  id: string;
  ticket_id: string;
  user_id: string;
  body: string;
  is_admin: boolean;
  // True on the admin reply that started an auto-close countdown (082).
  auto_close?: boolean;
  created_at: string;
};
