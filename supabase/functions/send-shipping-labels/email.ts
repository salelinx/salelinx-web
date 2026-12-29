import {
  COMPANY_INFO,
  emailLayout,
  escapeHtml,
  FONT_STACK,
  heading,
  note,
  paragraph,
  theme,
} from '../_shared/email-theme.ts';

const TIPS: ReadonlyArray<[string, string]> = [
  [theme.depop, 'Thermal printer: print at 4 x 6 inches.'],
  [theme.vinted, 'A4 printer: use scale to fit.'],
  [
    theme.ebay,
    'QR-only carriers such as DPD and Vinted Go come as a full-page packing slip with the recipient details.',
  ],
];

// Subject and body are fixed here. Caller-controlled copy would turn the function into a phishing relay.
export function labelsEmail(
  count: number,
  filename: string,
  canReply: boolean,
): { subject: string; html: string; text: string } {
  const labels = `${count} ${count === 1 ? 'label' : 'labels'}`;
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const attached = count === 1 ? 'It is attached to this email.' : 'They are attached to this email as one PDF.';
  const help = canReply
    ? 'Reply to this email if anything looks off.'
    : 'If anything looks off, contact us at salelinx.com/account/support.';

  const file = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;background:${theme.page};border-radius:16px;">
    <tr>
      <td width="48" style="padding:16px 0 16px 16px;vertical-align:middle;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td width="48" height="56" align="center" style="width:48px;height:56px;background:${theme.ink};border-radius:8px;font-family:${FONT_STACK};font-size:12px;font-weight:600;letter-spacing:0.04em;color:${theme.buttonInk};">PDF</td>
        </tr></table>
      </td>
      <td style="padding:16px 16px 16px 14px;vertical-align:middle;font-family:${FONT_STACK};">
        <div style="font-size:16px;line-height:1.4;font-weight:600;color:${theme.ink};word-break:break-all;">${escapeHtml(filename)}</div>
        <div style="font-size:13px;line-height:1.5;color:${theme.muted};">${labels}, ${date}</div>
      </td>
    </tr>
  </table>`;

  const tips = TIPS.map(([colour, tip]) =>
    `<tr>
      <td width="22" style="padding:7px 0 0;vertical-align:top;"><div style="width:10px;height:10px;border-radius:3px;background:${colour};font-size:0;line-height:0;">&nbsp;</div></td>
      <td style="padding:0 0 8px;font-family:${FONT_STACK};font-size:15px;line-height:1.5;color:${theme.ink};">${tip}</td>
    </tr>`
  ).join('');

  const html = emailLayout({
    preheader: `${labels} attached, ready to print.`,
    eyebrow: 'Shipping labels',
    bodyHtml: [
      heading(`${labels} ready to print`),
      paragraph(attached, 20),
      file,
      `<p style="margin:0 0 10px;font-family:${FONT_STACK};font-size:16px;font-weight:600;color:${theme.ink};">How to print</p>`,
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tips}</table>`,
      note(help.replace('salelinx.com/account/support', '<a href="https://$&" style="color:inherit;">$&</a>')),
    ].join('\n'),
    footerNote: 'Generated automatically by your shipping workflow.',
  });

  const text = [
    `${labels} ready to print`,
    '',
    attached,
    '',
    `  File:   ${filename}`,
    `  Date:   ${date}`,
    '',
    'How to print',
    ...TIPS.map(([, tip]) => `- ${tip}`),
    '',
    help,
    '',
    COMPANY_INFO,
  ].join('\n');

  return { subject: `Shipping labels - ${labels} (${date})`, html, text };
}
