/**
 * Marks every email a non-production project sends, so a test email is never
 * mistaken for a real one in an inbox.
 *
 * SALELINX_ENV is a function secret set only on the dev project
 * (`SALELINX_ENV=dev` gives "[DEV] Your subject"). Prod does not set it, and
 * then subjects go out unchanged. Every function that emails through Resend
 * passes its subject through this at the point of sending.
 */
export function envSubject(subject: string): string {
  // globalThis so vitest (Node, no Deno) can import modules that use this.
  const deno = (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno;
  const env = (deno?.env.get("SALELINX_ENV") ?? "").trim().toLowerCase();
  if (!env || env === "prod" || env === "production") return subject;
  return `[${env.toUpperCase()}] ${subject}`;
}
