// store_payments, the account lookup and Resend, for the two store functions' tests.

export const DELETED = "33333333-3333-3333-3333-333333333333";
export const payments = new Map<string, Record<string, unknown>>();
export const emails: string[] = [];

Deno.env.set("PAYMENT_NOTIFY_TO", "staff@example.com");
Deno.env.set("RESEND_FROM", "app@example.com");
Deno.env.set("RESEND_API_KEY", "key");

export async function storeStub(req: Request): Promise<Response | null> {
  if (req.url === "https://api.resend.com/emails") {
    const { subject, text } = await req.json();
    emails.push([subject.replace("[SaleLinx] ", ""), text.match(/Amount: (.*)/)?.[1]].filter(Boolean).join(", "));
    return Response.json({});
  }
  if (req.url.includes("/auth/v1/admin/users/")) {
    return req.url.endsWith(DELETED)
      ? Response.json({ code: 404, error_code: "user_not_found", msg: "User not found" }, { status: 404 })
      : Response.json({ id: "x", email: "seller@example.com" });
  }
  if (!req.url.includes("/rest/v1/store_payments")) return null;
  const body = await req.json();
  if (req.method === "POST") {
    if (body.user_id === DELETED) return Response.json({ code: "23503", message: "fk" }, { status: 409 });
    if (payments.has(body.transaction_id)) return Response.json([]);
    payments.set(body.transaction_id, body);
    return Response.json([{ transaction_id: body.transaction_id }], { status: 201 });
  }
  const row = payments.get(new URL(req.url).searchParams.get("transaction_id")!.replace("eq.", ""))!;
  if (row.refunded === body.refunded) return Response.json([]);
  Object.assign(row, body);
  return Response.json([{ transaction_id: row.transaction_id }]);
}
