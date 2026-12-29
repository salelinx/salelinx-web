// Shared visual language for every transactional email we send, so auth,
// support and shipping-label mail all look like the same product.
//
// The website's look: beige page, cream card, ink buttons, and the three shop
// colours along the bottom of the card. docs/BRAND.md has the tokens.
//
// Email HTML is not web HTML. Rules that shape everything below:
//   - Tables for layout. No flexbox, no grid, no CSS custom properties.
//   - Inline styles only. Gmail strips <style> blocks in many contexts.
//   - Solid hex only. rgba() borders render inconsistently, so the hairline
//     is pre-blended against cream rather than left translucent.
//   - Web fonts do not load. Hanken Grotesk is listed first for clients that
//     happen to have it, then a system stack.
//   - color-scheme is pinned to light. Left unset, Gmail and Outlook invert
//     colours on their own and produce muddy, off-brand results.

export const theme = {
  page: "#efebe4", // beige
  card: "#f8f5ef", // cream
  hairline: "#d7d4ce", // ink/15 pre-blended onto cream
  ink: "#1d1a16",
  muted: "#6b655c",
  buttonInk: "#ffffff",
  depop: "#ff3b1d",
  vinted: "#007782",
  ebay: "#f5b417",
} as const;

export const FONT_STACK =
  "'Hanken Grotesk',system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
export const MONO_STACK = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

// The masthead logo, embedded rather than linked.
//
// A remote <img src="https://..."> is blocked by default in most clients, so
// the brand only appeared after the reader clicked "show images", and Outlook
// showed a broken-image box until they did. An inline attachment referenced by
// content id renders without that step.
//
// The bytes live here rather than being read from disk so the function has no
// filesystem or network dependency at send time, and so the logo cannot break
// because a site deploy has not landed yet. Source: public/salelinx-email-logo.png
// (the mark on beige, RGB, no alpha). Regenerate with:
//   python -c "import base64;print(base64.b64encode(open('public/salelinx-email-logo.png','rb').read()).decode())"
export const LOGO_CID = "salelinx-logo";

// content_type is required in practice, not optional. With only filename and
// content_id set, several clients (Gmail webmail especially) fail to match the
// cid: reference and fall back to listing the file as a download instead of
// painting it in the masthead. Resend's own inline-image guidance says to send
// content_type for exactly this reason.
export const LOGO_ATTACHMENT = {
  filename: "salelinx-logo.png",
  content_type: "image/png",
  content_id: LOGO_CID,
  content:
    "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",
} as const;

// The dot-grid ground tile used to live here, attached by content id and drawn
// via <td background="cid:..."> plus a CSS background-image. It has been removed
// deliberately. Gmail strips CSS background-image and ignores the background
// attribute, so in those clients the tile had no rendered reference at all,
// which left an unreferenced attachment on the message and made the mail arrive
// with a stray file for the reader to download. Do not
// reintroduce a background image by content id; only a real <img> reference is
// reliably treated as inline. Tile source, if ever needed: public/email-dot-tile.png

/** Every inline asset the layout references. Pass to Resend's attachments. */
export const EMAIL_ASSETS = [LOGO_ATTACHMENT];

// Source: public/email-chrome-logo.png, the site's ChromeLogo SVG at 3x. Gmail does not render SVG.
export const CHROME_LOGO_CID = "chrome-logo";
export const CHROME_LOGO_ATTACHMENT = {
  filename: "chrome-logo.png",
  content_type: "image/png",
  content_id: CHROME_LOGO_CID,
  content:
    "iVBORw0KGgoAAAANSUhEUgAAADYAAAA2CAYAAACMRWrdAAAACXBIWXMAAAsTAAALEwEAmpwYAAAG/0lEQVR4nM2afUwTZxzHT9tKdEv279TpsunmjMkSd3dFRNzoYYeKQO+EJftjikaiJtsfMzi3PyY6NplLdL6iOJ1O4p3Mt6no4GpVBKaCCPiCY4AoKPRowQLl5Q76LE+h1xYKtHfHyy/5JpfmWp7PfX/P7/k9z4EgCkd9OD7PTGAbOR22lyOwbI7AnpoJrMklTodZOAJ7aCbwLLMOP8xF4Ou4iOD3kPEYjTptOEdgaRyB13AEDqTIrMNfmAnsSP0naPCYwlREzg4yh2MJHIGVSIUZVDq8rEGHrwcoqhlVqEYdtgKmmOJAA1zEKjidNg4gyIQRBTJ/PH9277wZWSAfaXrdqsdmjAgUR+BRZgJvHm0oD7hXXAQerxgQ2IpMNOuwH8wE7hgrKBGOwB2cDtshOzXhDzhL8hgD+QA8BB+4ZKi+Eg7GqY5JguN0+M5xMPjhnEsODCpCu3w8zCk/wBxmAqP8goJl1azDrGM9aL/hdJjNHI7OGhbs4pqwk2M9WAnOXRkSCmNISktTL5/pg+1jPdhA1aDTxvqEQg8nalCGqsAYCnydsvSGUn/QErcUNH+1FtiSt3R2XEgqs2d8XtK6R3vbtn16rpJqTX3zPLiCBA0Eo8kNEMopmrI/iAmpkwxD6YH9RDoQKivAYOFoKQE91duBkDsNCEa1IupmJ67yAUaViGAMBci06PxAgRojQ0HbiXTgaLcDv6O7BfRUJQPBNEUBOFWxF9RHjGGBJ1Sfa45Lq8NK/XaJXAL40nteY75TzYPtl1oAeaAJLP7Z4hS8hp/dfcp7O/iqAAi502XD8UZ1mGcapg8AYygQmmF4VK/T9viTet0v68RBFtXwYMVeK5i2qWFIRe+zguJnbkBHexUQcqfKde2ARzWkXvgCg9qdROQNCfZpiJdTJ/9pBzM3Dw3kqZlJDWC/qc0N15wPBNNrcsCqe6Ey4+YMBgWF0yRXHaltGQwMzilXHMuz+w3UXyfy28Xf6an6XpZrndcmzUEwmkwcCgxq/S/LfJZ/C6kHDrtdTD/49KWCQZfFtOxulTXfeKN6PQQ7MhwYRlOd98iQAUcBsKS7As4XqVAuRe21AofD5VqynHTcBbuN7GHBGAos+y36Tn8woeo/sfrJhXKpsK9aOlruy3HsMiwcj/0Bg/ozcXGRmIbxy0S3tl1sUQws5XKrq4wAIfctqY79C1Pxlb9gCzOoipdLMAGCwTbJFXBtUgpsZVqTe+0uDJXmGKuuh6nY5i8YVMp3+psQzLZtiziA0B2NioGFpVrcYGXxUlPREpBjfeW/uXK51mpL/kYcwKJU5cBgdyKCla6UCmaDPaIlEDCo1buibjZ/uUYcAHVQuVSM80zFuwulgllh8agMFAylKaFwg6HaNQDY+ykF9qNX8ZC4lrGqUgRlqKuBgkFFHDcUu7YlsKFVCgwu9L3lvlhuuSf3SAGDemw6I3a+MQos0Ib9Vo+2SsYCzarSEIwxbJQKtvxMQm1PZ4fzEcN2KJDmt7/gd+8/d7VUdkHOBrTrmiYBmU/HzpUKBnX80VmxjB3Pl94E/1HgboLrnv3+SLJbRjXoYIPe7d2PMVSVVLAFmfGgyPxQ1rbl6C33jrvcUs53mabYJM8vVl3r3o/RZJoc15acTwC1rfXi4GBa+jPnYvdb3ekHgPM3Kq7Puy3HLQHOL1fgDLlYDhgUcW61l3MwYEMLez+4zrmOBuA1/MxV/VxR0lgONmWtrOCN6h45YLxJg3of5jBkoVy4kMzPQFoZDeyCe74MF218OzhYdgqEnI53WHIml8p0q3TgKdVpapVcMM/UPPSAAU+axDV8QJQ3VTnvgffC7+y++GGeLCijGnTlaNYNAJt9JTIIY6gapeBc0l9YCxLYb0FS3k6n4LX+whqve0KZWHtHjqZOpltPQBHi+2U8fspgUBrMH+Vkzbgu1y2BVcX4hPI4sbo8mlAxmZEveFbdLqtgsGrTkFDOuUbHzkIZ0jZaYFXZbxTIhGoC15C3hwVzunbKEI0xZM9IQ208u6iMZ9UOGVCOYVNwoHNU8khCaRlDj40NKpc5r1KQgGPr1okoTR4dKbD0v+bekgm1D5EcAJmAMtSvSkOFMdGtnUaNWTqY6qjkf4fwgqOpn+DbF6XA8rOm3pAxp1LlQ3kExpArpJyP9BeVqa/hjerOgKGMaptgVPl+HSsbjo6ZgdGUSQ5YbfbrdyU4ldWRHfTOiEB5ATJkBEpTDwKF2nwu5F6AQHXd7MQvkNEM9HCiBj9NrUNp8r4/UMGMgW8zair8LA7FPKtJBAXIZGQsA2MMOEaTh1CGej4YWMal94cpGKoqWMJ5Vr0IGY+BwpaMJtdiDHUQ9p0wZYnMqOouVv0Utj9QAquq5I3qqwKr2g3fZXX+PekDpQfyP4fbJ5Bw78lMAAAAAElFTkSuQmCC",
} as const;

// Sources: public/email-apple-logo.png and public/email-play-logo.png, the site's logos flattened on cream.
export const APPLE_LOGO_CID = "apple-logo";
export const PLAY_LOGO_CID = "play-logo";
export const INSTALL_ASSETS = [
  ...EMAIL_ASSETS,
  CHROME_LOGO_ATTACHMENT,
  { filename: "apple-logo.png", content_type: "image/png", content_id: APPLE_LOGO_CID, content: "iVBORw0KGgoAAAANSUhEUgAAADYAAAA2CAIAAAADJ/2KAAACDklEQVR4nOxZ0U0DMQw1qKtUbHC3TNmAdJiGDegyxwaoQ/CFxCcWlk7oYidOLnb6wVNVVae0eX12nBfn8P31CfeNR3DBsryfTs/4wg9QiQMYAznFGFdmIUAtbCnG+Hq5RNiHB7tcZMN6u31AJaxURP1SfudzfZiNKHaJ7wqTQB+PT+zzhiiDhYooIfu8LcrgUHQIyC+EF2hC/0CnUd7DD6xVnOcJ2eE77IAVxS7kCI2BppqnZ7CpkVXUK1Tc7LYrMNWmaWJnlb5CLOd51uSoSsXMTJspiatm/IriYipT7LtVsMizLAS6zeHVgiSQWOYsLWsFjIAspblEFR3i+xcYa2mZi7koWQELtOSiZAUs0LiiPSUsOjRGRWcJi2OczJgEze7CUFyWBVygNLksRadaqMTIQOOGrhnm1DDZg3+KPTCSInpKzTCGYpcDR0eMVBGrm6bAsSrO4AVNrBmKynLVBb+nnIIlGO90oOTH+Fx0XjFo7zNa8ipS9xx8Qa4ilfOOKBJShysGekh1ZO2ZWBdDaOxY7gFbTESK/kJK59Tc7jJEyBQ5ip5CZkpjoe3ktrQzR9WCjUAVmzv9euSnUPUXTftjqML1+pYZoG2B2oW72I1Q+cXiH22GJou0llaflPo6oLyPqThH08+xTUe6woDEIklNyqorj5ZLDTJOODfNUZwMUxmx9mFq72MMr8x74QcAAP//kFV+yAAAAAZJREFUAwDpNiLgOktYpgAAAABJRU5ErkJggg==" },
  { filename: "play-logo.png", content_type: "image/png", content_id: PLAY_LOGO_CID, content: "iVBORw0KGgoAAAANSUhEUgAAADYAAAA2CAIAAAADJ/2KAAAC6UlEQVR4nMzaPWgUQRQH8Ld3e4iXIxH8KMSUeiFnEmInai1aBAsbC5uYJmWKCDYpLFSMhY3YhYiI2B0nFgpiddiZ+AU5G8GIQlQi0ZCI95F3eZdlP2dn5s3u5U8Iu7O3O797b/b2irM311dhd8eOOrDwq0Ybo/uL0NWEEBE3V6s4RMx4cWz82Bh0KZav0XOfKugLfWm3oB6iwOckfWgGFIPv4fTTCXwzkFY8xCevSiAXhKam9DT6/N1cY+/S+uGb8uen0Hc/Ef+rKiFhaAgRtJSQGDT8dsluDPR8uwaKSWiBhleRoldLMF1OEREYSjAHjSECT4nP99EDRSY0/qNbb11S6HHPXKDxVaRwaknR7rvsA5BqaW8MgG6wnPMvz2S+zoJiFJ7RqMwzlBP52pX8krV8O/PxghJU+WuEnvJeXxV9tG2tVdtQaaUyEdSV6DuR++kbRGX29UEZqA4RVJShPicyUE0iyCnFPifiBapPhDilpI8iWKAsIkQrlXxOqJy+QS4RwpR6Pkq7nGtV94gBIniVHB/FWva02wwRdpR8H2wX0r1rjIi59Wxl+PsmmI4x4szC1ODq4p9HR+tfCsBLq/eUe9cMkXy0bUDZZ5ro9lE4ylb/1eaRafcIlxj0UfSUQR8wiVE+ipIS11+zVA76gEMU+yiSynbxSmXfXeJEkyjjo4iVyGqc/BFaPCc6RHkfJVTZ6WypHHu6DSoZ/L148fMDJR8FlYXJQ7l9zwnX6p+OaiuLiL6ZN1Ogm7/3VwqTZ+2hEXFbg5ElMn3tmYZGMudmm6AcKSLTh7g9ly5njw+DVuKJHB8T17mI+DDHhzj8A3ZERG2fKRwlkqjnM9JZ/zVDRzV8SeA6Vw4OafjMdtYXP1HVlyiO4iEq+ZLrrH8i9871//N1mXPSwnWmc+/gxPX3b8Un9Ny4kxqO4vkyhnMLFhYe6q28SNkHwduFiP8eP/S8KN3O+mJF/Tai8eGds90tHMXa/T/f2AIAAP//xhOiYgAAAAZJREFUAwDHXJfF7VBA5wAAAABJRU5ErkJggg==" },
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Primary call to action, as on the site. */
export function button(href: string, label: string, iconCid?: string, secondary = false): string {
  const icon = iconCid
    ? `<img src="cid:${iconCid}" width="18" height="18" alt="" style="display:inline-block;width:18px;height:18px;border:0;vertical-align:-4px;margin-right:10px;" />`
    : "";
  const place = secondary ? 'align="left" style="margin:0 8px 8px 0;"' : 'style="margin:6px 0 8px;"';
  const [fill, ink, pad] = secondary
    ? [`${theme.card};border:1px solid ${theme.ink}`, theme.ink, "17px 23px"]
    : [theme.ink, theme.buttonInk, "18px 24px"];
  return `<table role="presentation" cellpadding="0" cellspacing="0" ${place}>
    <tr>
      <td style="border-radius:12px;background:${fill};">
        <a href="${href}" style="display:inline-block;padding:${pad};font-family:${FONT_STACK};font-size:16px;font-weight:500;line-height:1;color:${ink};text-decoration:none;border-radius:12px;">${icon}${label}</a>
      </td>
    </tr>
  </table>`;
}

/** Copy-the-URL fallback, for clients that mangle or strip the button. */
export function linkFallback(url: string, prefix: string): string {
  return `<p style="margin:24px 0 0;font-family:${FONT_STACK};font-size:13px;line-height:1.5;color:${theme.muted};">
    ${prefix}<br />
    <a href="${url}" style="color:${theme.muted};word-break:break-all;">${url}</a>
  </p>`;
}

/** Heading + supporting paragraph, the opening of nearly every email. */
export function heading(text: string): string {
  return `<h1 style="margin:0 0 12px;font-family:${FONT_STACK};font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-0.03em;color:${theme.ink};">${text}</h1>`;
}

export function paragraph(text: string, marginBottom = 24): string {
  return `<p style="margin:0 0 ${marginBottom}px;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:${theme.ink};">${text}</p>`;
}

/** Small muted line under the button: expiry, safety notes, alternatives. */
export function note(text: string): string {
  return `<p style="margin:20px 0 0;font-family:${FONT_STACK};font-size:13px;line-height:1.5;color:${theme.muted};">${text}</p>`;
}

/** Inset panel for quoted content: a ticket body, a message, a summary. */
export function panel(innerHtml: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:${theme.page};border-radius:16px;">
    <tr><td style="padding:16px 18px;font-family:${FONT_STACK};font-size:15px;line-height:1.5;color:${theme.ink};">${innerHtml}</td></tr>
  </table>`;
}

/** One label/value line in a metadata block. */
export function metaRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:5px 20px 5px 0;font-family:${FONT_STACK};font-size:13px;color:${theme.muted};vertical-align:top;white-space:nowrap;">${label}</td>
    <td style="padding:5px 0;font-family:${FONT_STACK};font-size:13px;color:${theme.ink};font-weight:500;word-break:break-word;">${value}</td>
  </tr>`;
}

export function metaTable(rows: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-collapse:collapse;">${rows}</table>`;
}

/** Large tracked numeric code, for reauthentication. */
export function codeBlock(code: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;background:${theme.page};border-radius:16px;">
    <tr><td align="center" style="padding:20px;font-family:${FONT_STACK};font-size:30px;font-weight:600;letter-spacing:0.2em;color:${theme.ink};">${code}</td></tr>
  </table>`;
}

/**
 * Companies Act 2006 disclosure: business emails must state the registered
 * name, number, place of registration and registered office. Rendered in the
 * shared footer so every outgoing email carries it; exported for plain-text
 * variants. Keep in step with the site footer (messages/*.json companyInfo)
 * and the legal pages.
 */
export const COMPANY_INFO =
  "SaleLinx Ltd, registered in England and Wales, company no. 17351832. " +
  "Registered office: 34 Sussex Place, London, W2 2TH, United Kingdom.";

type LayoutInput = {
  /** Inbox preview line. Without it, clients scrape the first body text. */
  preheader: string;
  /** Small outlined badge above the heading. */
  eyebrow?: string;
  bodyHtml: string;
  /** Small print under the divider. */
  footerNote?: string;
  siteUrl?: string;
};

/**
 * The shell every email shares.
 *
 * A left-aligned masthead on beige, one cream card, and the three shop
 * colours along its bottom edge. Everything is tables and inline styles, and
 * the logo is an inline attachment, so it survives Outlook and blocked remote
 * content.
 */
export function emailLayout(input: LayoutInput): string {
  const { preheader, eyebrow, bodyHtml, footerNote } = input;
  const siteUrl = input.siteUrl || "https://www.salelinx.com";

  const eyebrowHtml = eyebrow
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">
         <tr><td style="border:1px solid ${theme.hairline};border-radius:8px;padding:4px 10px;font-family:${FONT_STACK};font-size:14px;font-weight:500;line-height:1.4;color:${theme.ink};">${eyebrow}</td></tr>
       </table>`
    : "";

  const footerNoteHtml = footerNote
    ? `<p style="margin:0 0 14px;font-family:${FONT_STACK};font-size:13px;line-height:1.5;color:${theme.muted};">${footerNote}</p>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>SaleLinx</title>
  </head>
  <body style="margin:0;padding:0;background:${theme.page};color:${theme.ink};-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0;">${escapeHtml(preheader)}</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${theme.page};">
      <tr>
        <td bgcolor="${theme.page}" style="background-color:${theme.page};padding:32px 12px;">
          <table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">

            <tr>
              <td style="padding:0 0 22px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" style="vertical-align:middle;">
                      <a href="${siteUrl}" style="text-decoration:none;color:${theme.ink};">
                        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                          <td style="padding:0 9px 0 0;vertical-align:middle;">
                            <img src="cid:${LOGO_CID}" width="20" height="28" alt="" style="display:block;width:20px;height:28px;border:0;outline:none;" />
                          </td>
                          <td style="vertical-align:middle;font-family:${FONT_STACK};font-size:20px;font-weight:600;letter-spacing:-0.03em;color:${theme.ink};">SaleLinx</td>
                        </tr></table>
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td bgcolor="${theme.card}" style="background:${theme.card};border-radius:24px 24px 0 0;padding:32px 32px 36px;">
                ${eyebrowHtml}
                ${bodyHtml}
              </td>
            </tr>

            <tr>
              <td style="padding:0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                  <td width="33%" height="14" bgcolor="${theme.depop}" style="height:14px;font-size:0;line-height:0;background:${theme.depop};border-radius:0 0 0 24px;">&nbsp;</td>
                  <td width="34%" height="14" bgcolor="${theme.vinted}" style="height:14px;font-size:0;line-height:0;background:${theme.vinted};">&nbsp;</td>
                  <td width="33%" height="14" bgcolor="${theme.ebay}" style="height:14px;font-size:0;line-height:0;background:${theme.ebay};border-radius:0 0 24px 0;">&nbsp;</td>
                </tr></table>
              </td>
            </tr>

            <tr>
              <td style="padding:24px 4px 0;">
                ${footerNoteHtml}
                <p style="margin:0;font-family:${FONT_STACK};font-size:12px;line-height:1.5;color:${theme.muted};">
                  ${COMPANY_INFO}
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
