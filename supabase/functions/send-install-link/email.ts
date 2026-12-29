import {
  button,
  CHROME_LOGO_CID,
  COMPANY_INFO,
  emailLayout,
  FONT_STACK,
  heading,
  note,
  paragraph,
  theme,
} from "../_shared/email-theme.ts";

// Mirrors CHROME_WEB_STORE_URL in lib/site.ts, which Deno cannot import.
export const STORE_URL =
  "https://chromewebstore.google.com/detail/salelinx/oichfmfogobecihmhlgkfcfbdceomenj";
const APPS: ReadonlyArray<[string, string]> = [
  ["App Store", "https://apps.apple.com/app/id6841726316"],
  ["Google Play", "https://play.google.com/store/apps/details?id=com.salelinx.app"],
];

export function appLinks(lead: string): string {
  const cells = APPS.map(([label, url]) =>
    `<td style="padding:0 8px 0 0;"><a href="${url}" style="display:inline-block;padding:13px 18px;border:1px solid ${theme.ink};border-radius:12px;font-family:${FONT_STACK};font-size:16px;font-weight:500;line-height:1;color:${theme.ink};text-decoration:none;">${label}</a></td>`
  ).join("");
  return `<p style="margin:28px 0 12px;font-family:${FONT_STACK};font-size:16px;line-height:1.6;color:${theme.ink};">${lead}</p>
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table>`;
}

export const APP_LINKS_TEXT = APPS.map(([label, url]) => `${label}: ${url}`).join("\n");

export type Locale = "en" | "fr" | "es" | "de";
export const SUPPORTED_LOCALES: ReadonlyArray<Locale> = ["en", "fr", "es", "de"];

const EMAIL_COPY: Record<
  Locale,
  { subject: string; preheader: string; heading: string; body: string; cta: string; fallback: string; phone: string }
> = {
  en: {
    subject: "Your SaleLinx install link",
    preheader: "Add SaleLinx to Chrome on a computer, or get the app on your phone.",
    heading: "Install SaleLinx",
    body: "On a computer, add SaleLinx to Chrome, then sign in with the account you just created.",
    cta: "Add to Chrome",
    fallback: "Or search for SaleLinx in the Chrome Web Store.",
    phone: "On a phone? Get the SaleLinx app.",
  },
  fr: {
    subject: "Votre lien d'installation SaleLinx",
    preheader: "Ajoutez SaleLinx à Chrome sur un ordinateur, ou installez l'application sur votre téléphone.",
    heading: "Installer SaleLinx",
    body: "Sur un ordinateur, ajoutez SaleLinx à Chrome, puis connectez-vous avec le compte que vous venez de créer.",
    cta: "Ajouter à Chrome",
    fallback: "Ou cherchez SaleLinx sur le Chrome Web Store.",
    phone: "Sur un téléphone ? Installez l'application SaleLinx.",
  },
  es: {
    subject: "Tu enlace para instalar SaleLinx",
    preheader: "Añade SaleLinx a Chrome en un ordenador o descarga la app en tu móvil.",
    heading: "Instala SaleLinx",
    body: "En un ordenador, añade SaleLinx a Chrome e inicia sesión con la cuenta que acabas de crear.",
    cta: "Añadir a Chrome",
    fallback: "O busca SaleLinx en Chrome Web Store.",
    phone: "¿En el móvil? Descarga la app de SaleLinx.",
  },
  de: {
    subject: "Dein SaleLinx-Installationslink",
    preheader: "Füge SaleLinx auf einem Computer zu Chrome hinzu oder hol dir die App aufs Handy.",
    heading: "SaleLinx installieren",
    body: "Füge SaleLinx auf einem Computer zu Chrome hinzu und melde dich mit dem Konto an, das du gerade erstellt hast.",
    cta: "Zu Chrome hinzufügen",
    fallback: "Oder suche im Chrome Web Store nach SaleLinx.",
    phone: "Am Handy? Hol dir die SaleLinx-App.",
  },
};

export function installLinkEmail(locale: Locale): { subject: string; html: string; text: string } {
  const c = EMAIL_COPY[locale];
  const html = emailLayout({
    preheader: c.preheader,
    bodyHtml: [
      heading(c.heading),
      paragraph(c.body),
      button(STORE_URL, c.cta, CHROME_LOGO_CID),
      note(c.fallback),
      appLinks(c.phone),
    ].join("\n"),
  });
  const text = `${c.heading}\n\n${c.body}\n\n${c.cta}: ${STORE_URL}\n\n${c.phone}\n${APP_LINKS_TEXT}\n\n${COMPANY_INFO}\n`;
  return { subject: c.subject, html, text };
}
