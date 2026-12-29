# Auth

Email + password auth via Supabase. No magic links, no social providers (for now).

## Pages

| Route                   | Server/Client        | What it does                                                                                                                |
| ----------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `/auth/signup`          | Client               | Email + password + confirm. Validates ≥ 8 chars + match. Calls `signUp()`. Shows "check your email" on success.             |
| `/auth/login`           | Client               | Email + password. Calls `signInWithPassword()`. Redirects to `/account`.                                                    |
| `/auth/forgot-password` | Client               | Email only. Calls `resetPasswordForEmail()`. Shows "check your email".                                                      |
| `/auth/reset-password`  | Client               | New password + confirm. Calls `updateUser({ password })`. User must have a session from clicking the reset link.            |
| `/auth/callback`        | Route handler        | Exchanges `?code=...` for a session cookie. Used by signup verification, password recovery. Redirects to `?next=...` param. |
| `/auth/signout`         | Route handler (POST) | Calls `signOut()` and redirects to `/`. Plain HTML form submit.                                                             |
| `/auth/mfa`             | Client               | MFA challenge: 6-digit TOTP code upgrades the session AAL1 -> AAL2. Hard-navigates to `?next=...` (path-only, validated).   |

In local development a floating list (`components/auth/AuthPreview.tsx`) links every auth screen, forcing the ones that live in component state with `?show=`. It is not rendered in a production build, where `?show=` does nothing.

## Signup flow

```
User submits email + password
  ▼
supabase.auth.signUp({ email, password, emailRedirectTo: /auth/callback?next=/get-started })
  ▼
Supabase sends verification email
  ▼
User clicks link → /auth/confirm?token_hash=...&type=signup&next=...
  ▼
The page calls verifyOtp by itself, no button → session cookie set
  ▼
redirect to /get-started?confirmed=1 (email confirmed note, welcome + Add to Chrome, or the App Store / Google Play button on a phone; links on to /account)
  ▼
user.email_confirmed_at now set → banner hidden
```

Extension and phone app signups send no `emailRedirectTo`, so their link carries the bare Site URL. They see a short "Your email has been confirmed" screen, then the homepage.

**If Supabase "Confirm email" is OFF** - signup returns a session immediately and the user lands on `/get-started` without the email step. The signup page handles both. Google signups from the signup page land there too; login keeps going to `/account`.

## Login flow

```
User submits email + password
  ▼
supabase.auth.signInWithPassword()
  ▼
Session cookie set
  ▼
router.push('/account') + router.refresh() (triggers server component re-render so Header updates)
```

## Extension login form (`/embed/login`)

The extension's email login is this page, framed inside the extension's sign-in bubble, so Chrome saves SaleLinx passwords under salelinx.com on any marketplace. It never signs in itself: on submit it posts the email and password to its direct parent, which must be a SaleLinx extension origin (store ID plus `EMBED_EXTENSION_IDS`, a comma list for unpacked builds). The extension signs in and posts the result back; on success the page navigates to `?done=1`, which is what tells Chrome to offer saving the password. It sets its own headers (excluded from the site-wide `X-Frame-Options: DENY` in `next.config.ts`, and from locale routing in `proxy.ts`). `frame-ancestors` has to allow `https:` because every ancestor is checked, the marketplace page included; the parent-origin check in the script is what keeps the form hidden anywhere else.

## MFA (TOTP)

Admins only. It is required for the admin console (`is_admin()` in Postgres only returns true for AAL2 sessions - migration `003_support.sql`, see `docs/ADMIN.md`) and enforced nowhere else: the login page, the Google callback, the extension and customer RLS all accept an AAL1 session. So the Security card on `/account` only shows the 2FA section to `admin_users` members (bare membership, so an admin at AAL1 can still enroll). Offering it to customers would mean adding a challenge step to the web login, the Google callback and the extension login first, and only then AAL2 checks in RLS and the Edge Functions; doing it the other way round locks enrolled users out of the extension.

- **Enroll:** Account > Security card > "Enable 2FA". `mfa.enroll({ factorType: 'totp' })` -> QR + manual key -> user enters the first code -> `challenge()` + `verify()` activates the factor. Abandoned (unverified) factors are cleaned up before re-enrolling.
- **Challenge:** a password login always starts at AAL1. `/auth/mfa` prompts for a code and upgrades the session to AAL2. The admin gates redirect there with `?next=<path>`.
- **Disable:** requires entering a current code (verifying also raises the session to AAL2, which `unenroll` demands).
- **Recovery:** Supabase TOTP has no backup codes. A lost factor is removed in the Supabase dashboard (Authentication > Users > the user > factors) - dashboard access does not depend on app MFA.

## Password reset flow

```
User enters email on /auth/forgot-password
  ▼
supabase.auth.resetPasswordForEmail(email, { redirectTo })
  ▼
Supabase Auth fires the send-email hook -> send-auth-email Edge Function
  ▼
Function emails a link to OUR page, never to /auth/v1/verify:
  {SITE_URL}/auth/confirm?token_hash=...&type=recovery&next=...
  ▼
User clicks. The page renders a button and does NOTHING on load.
  ▼
User presses "Continue to reset password"
  ▼
supabase.auth.verifyOtp({ type: 'recovery', token_hash }) -> recovery session
  ▼
Always routes to /auth/reset-password (never `next`, see below)
  ▼
Page checks a session exists, then supabase.auth.updateUser({ password })
  ▼
supabase.auth.signOut({ scope: 'others' }) revokes all other sessions
  ▼
redirect to /account
```

**Other sessions are revoked on password change.** Supabase does not do this
automatically; the reset page calls `signOut({ scope: 'others' })` after a
successful `updateUser({ password })`, which keeps the current (recovery)
session signed in and revokes the refresh tokens of every other session,
including the Chrome extension's. Two caveats:

- The extension shares the same user pool, so its next token refresh fails and
  it must re-prompt for login.
- Revocation kills refresh tokens only. Already-issued access JWTs stay valid
  until expiry, so `getClaims()` and session consumers (`proxy.ts`, `AuthSwitch`) can show a
  revoked session as signed in for up to the access-token TTL, while `getUser()`
  consumers (protected pages, Edge Functions) reject it on the next request.
  RLS remains the real data boundary.

Three things about this flow are deliberate and easy to undo by accident:

1. **The link points at our page, not `/auth/v1/verify`.** That endpoint spends the one-time token on any GET, and mail scanners fetch links on delivery. See "Why the link is not a verify URL" below.
2. **`/auth/confirm` must not verify a recovery link on mount.** The button press is the whole defence. Only signup links verify on load, see "Why the link is not a verify URL" below.
3. **Recovery ignores `next` and always goes to `/auth/reset-password`.** Supabase silently rewrites `redirect_to` to the bare Site URL when the requested URL is not in the Redirect URLs allowlist. Honouring `next` therefore signed the user in and dropped them on the homepage, never asking for a password. A recovery link has exactly one valid destination, so it should not depend on dashboard config.

Because `verifyOtp` takes a `token_hash` rather than exchanging a PKCE code, the link also works in a **different browser** from the one that requested it. The old code-exchange flow did not.

## Protecting routes

Two patterns:

### Server Component (preferred)

```ts
const supabase = await createServerClient();
const {
  data: { user },
} = await supabase.auth.getUser();
if (!user) redirect("/auth/login");
```

See `app/[locale]/account/page.tsx`.

`getUser()` is right here because a protected page wants the canonical, server-validated user record. When server code only needs "is someone signed in" (`proxy.ts`), use `supabase.auth.getClaims()` instead: it verifies the JWT locally and skips the network round-trip.

### Edge Function

```ts
const supabase = createClient(url, anonKey, {
  global: { headers: { Authorization: req.headers.get("Authorization")! } },
});
const {
  data: { user },
} = await supabase.auth.getUser();
if (!user) return new Response("Unauthorized", { status: 401 });
```

See `supabase/functions/create-checkout-session/index.ts`.

## Auth cookies + `proxy.ts`

Next.js 16 renamed `middleware.ts` → `proxy.ts`. The file MUST export a function called `proxy` (not `middleware`). It runs on every request and:

1. Reads Supabase auth cookies from the incoming request
2. Calls `supabase.auth.getClaims()` (verifies the JWT locally against the project's ES256 signing keys; the client still refreshes the token when it's close to expiry)
3. Sets updated cookies on the response

Without this, access tokens silently expire and users get unexpectedly logged out.

`getClaims()` is deliberate: `getUser()` makes a network round-trip to the Supabase Auth server, and the proxy runs on every request, so swapping it back adds that latency to every page view. The claims are only used for routing decisions; RLS remains the real data boundary.

## Marketing email choice

Every account is asked whether it wants marketing email (the trial reminders
and win-back offers from the `trial-nudge` Edge Function), and has to answer
yes or no. Neither is preselected.

- **Signup page:** a yes/no question under the confirm password field, next
  to the Terms notice. The form does not submit without an answer and writes
  it into `signUp()`'s metadata. The Google button sits above the form and
  does not wait for the question: if it has been answered the answer rides
  through OAuth as `?mkt=1|0` and `/auth/callback` stores it (never
  overwriting an existing answer), otherwise the prompt below asks.
- **Everyone else** (Google sign-ups that skipped the question or came from
  the login page, accounts created in
  the extension, accounts older than the question):
  `components/MarketingChoicePrompt.tsx` walls the page on their first
  signed-in visit until they answer. It stays off `/legal/*` and `/auth/*`.
- **Changing it:** the Email preferences card on `/account`.

The answer is `marketing_opt_out` (`true` = no, `false` = yes, absent = not
asked) plus `marketing_choice_at` in auth user metadata; helpers are in
`lib/marketing-choice.ts`. `trial_nudge_due()` and `winback_due()` skip
`marketing_opt_out = true` and anyone with `trial_nudges.unsubscribed_at` set,
except the day-1 and day-4 install emails for accounts with no
`device_sessions` row or extension counter, which are service emails and only
skip an unsubscribe (049, 080).
Saying yes again calls the `clear_marketing_unsubscribe()` RPC (migration 029)
so an earlier email-link unsubscribe does not silently keep blocking.

User metadata is user-writable, which is fine for a preference, but never cast
or otherwise trust it in SQL: compare it as text, as 028 does.

## Email verification banner

`components/VerifyEmailBanner.tsx` - appears on `/account` when `user.email_confirmed_at` is null. Has a "Resend link" button that calls `supabase.auth.resend({ type: 'signup' })`.

## Header state

`components/AuthSwitch.tsx` picks the signed-in or signed-out variant in the browser (`onAuthStateChange`). The Header, `FinalCta`, `PostCta` and the `/features/[slug]` CTA use it, so the public pages are static and served from cache:

- Signed-in visitors see the signed-out variant for a moment on page load.
- The homepage and `/pricing` are static too: `PricingCards` works out the currency (`/api/geo`) and trial eligibility (`lib/trial-status.ts`) in the browser, and keeps the price and button invisible until it has. Nothing under them may read `headers()` or `cookies()`, or every visit goes back to being rendered in one region.

## Email delivery (Send Email Hook → Resend)

Auth emails do **not** go through Supabase's SMTP. Supabase Auth is configured to POST every email to the `send-auth-email` Edge Function (Authentication → Hooks → Send email hook), which verifies the Standard Webhooks signature, renders an HTML template, and calls Resend.

- Templates live in `supabase/functions/send-auth-email/templates.ts` - one per `email_action_type` (signup, recovery, magiclink, invite, email_change, reauthentication).
- The link in every email points at `${SITE_URL}/auth/confirm?token_hash=<token_hash>&type=<action>&next=<redirect_to>`, **not** at Supabase's `/auth/v1/verify`. See "Why the link is not a verify URL" below. `/auth/confirm` calls `verifyOtp` (on load for signup, on a button press for everything else) and then forwards to `next`.
- For `email_change` with "Secure email change" ON, Supabase fires the hook twice: once to the old address (`email_change_current`, using `old_email` as the recipient) and once to the new address (`email_change_new`, using `token_hash_new` to build the link).
- A non-200 response from the hook causes the underlying auth action to fail with a user-visible error, so the function is a critical path - keep `RESEND_API_KEY`, `RESEND_FROM`, and `SEND_EMAIL_HOOK_SECRET` current.

Full deploy / secret instructions are in `docs/EDGE-FUNCTIONS.md`.

### Why the link is not a verify URL

Supabase's `/auth/v1/verify` consumes the one-time token on **any** GET. Mail security scanners (Outlook Safe Links, Gmail, Proofpoint) and link-tracking proxies fetch every URL in an inbound email on delivery, which spends the token before the recipient ever clicks. The user then sees `otp_expired` on a link that is seconds old.

This was observed in the Auth logs: a successful `303 GET /verify` ("login: request completed") 7 seconds after `POST /recover`, then `403 GET /verify` ("One-time token not found") on the human's click 8 seconds later.

The fix is that the email link lands on our own `/auth/confirm` page, which holds `token_hash` and calls `supabase.auth.verifyOtp({ token_hash, type })` **from the page's JavaScript**, so a scanner that only fetches the page cannot spend the token.

- **Signup verifies on load; every other type waits for the button.** Some scanners run the page's JavaScript and would spend the token. For signup the account is then confirmed anyway, and the page offers "Sign in" instead of an error. Any other failure asks the user to press Confirm. For recovery and email change the link would be dead, so never auto-verify those.
- The cost of verifying on load: a scanner that runs JavaScript can confirm an address its owner never clicked for.
- The `SITE_URL` secret must be set on the Edge Function (e.g. `https://www.salelinx.com`). It falls back to the hook payload's `site_url` if unset.
- This affects every auth email, not just recovery: signup, magiclink, invite, and email change all route through the same `buildVerifyUrl`.

### When a link genuinely fails

`proxy.ts` watches for `?error_code=` on any request (Supabase redirects to the Site URL with the error attached when verification fails) and forwards to `/auth/link-error`, which explains what happened and offers a new link. Supabase repeats the error in the URL hash, which never reaches the server, so that page also reads the hash client-side.

`/auth/callback` returns to `/auth/link-error` when `exchangeCodeForSession` fails, rather than redirecting onward to a page that needs a session it does not have. `/auth/reset-password` checks for a session before rendering its form for the same reason.

## Supabase config needed

See `README.md` and the **"Supabase config needed"** checklist - Site URL, Redirect URLs, Confirm email, password min length, and the Send Email Hook registration.

## Gotchas

- **`proxy.ts` must export `proxy`, not `middleware`** - Next 16 renamed the convention.
- **`setAll` cookie callbacks need an explicit `CookieEntry[]` type** - otherwise TS strict mode flags implicit `any`.
- **Server Components can't set cookies directly** - the `try/catch` in `lib/supabase/server.ts` swallows that error because `proxy.ts` handles refresh instead.
- **`router.refresh()` after password login** - without it, the Header still shows the signed-out state until the user navigates.
- **`email_confirmed_at` only updates after the user clicks the link** - checking it right after `signUp()` will always be null.
- **Auth emails go through the Send Email Hook (`send-auth-email` Edge Function), not Supabase SMTP** - Supabase's SMTP panel is irrelevant once the hook is enabled.
- **A broken `send-auth-email` function breaks signup and password reset** - if Resend is down or the hook returns non-200, the user sees a generic "failed to send" error. Watch function logs when changing templates.
- **Signing up with an already-registered email returns a FAKE success** (Supabase anti-enumeration): 200, `confirmation_sent_at` set, but `data.user.identities` is an EMPTY array and no email is sent. Both the signup page and the extension's `cloudSignup` handler check `identities.length === 0` and show "account already exists, sign in instead". Without the check the user waits forever on "check your inbox".
