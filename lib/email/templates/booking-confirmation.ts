import { formatMoney } from "@/lib/utils/money";

export type BookingConfirmationData = {
  tenantName: string;
  bookingReference: string;
  guestName: string;
  resourceName: string;
  date: string; // human-formatted, in tenant TZ
  partySize: number;
  total: string;
  currency: string;
  paymentUrl?: string;
  policies: { title: string; version: number }[];
  supportEmail?: string;
};

const ESCAPE_RE = /[&<>"']/g;
const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
function esc(value: string): string {
  return value.replace(ESCAPE_RE, (c) => ESCAPE_MAP[c]!);
}

export function renderBookingConfirmation(data: BookingConfirmationData): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = `Booking ${data.bookingReference} — ${data.tenantName}`;
  const totalFormatted = formatMoney(data.total, data.currency);
  const policiesLine =
    data.policies.length > 0
      ? data.policies.map((p) => `${p.title} v${p.version}`).join(", ")
      : "—";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(subject)}</title>
  </head>
  <body style="margin:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid #e5e7eb;">
                <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b7280;">${esc(data.tenantName)}</p>
                <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;color:#111827;">Your booking is on the way</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;font-size:14px;line-height:1.55;color:#374151;">
                <p style="margin:0 0 16px;">Hi ${esc(data.guestName)},</p>
                <p style="margin:0 0 16px;">Thanks for booking with ${esc(data.tenantName)}. Your reference is below — keep it handy if you need to contact us.</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e7eb;border-radius:6px;">
                  <tr><td style="padding:10px 14px;background:#f9fafb;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">Reference</td><td style="padding:10px 14px;font-family:ui-monospace,SFMono-Regular,monospace;font-size:14px;color:#111827;">${esc(data.bookingReference)}</td></tr>
                  <tr><td style="padding:10px 14px;background:#f9fafb;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">Resource</td><td style="padding:10px 14px;font-size:14px;">${esc(data.resourceName)}</td></tr>
                  <tr><td style="padding:10px 14px;background:#f9fafb;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">Date</td><td style="padding:10px 14px;font-size:14px;">${esc(data.date)}</td></tr>
                  <tr><td style="padding:10px 14px;background:#f9fafb;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">Party size</td><td style="padding:10px 14px;font-size:14px;">${data.partySize}</td></tr>
                  <tr><td style="padding:10px 14px;background:#f9fafb;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;">Total</td><td style="padding:10px 14px;font-size:14px;font-weight:600;">${esc(totalFormatted)}</td></tr>
                </table>
                ${
                  data.paymentUrl
                    ? `<p style="margin:0 0 12px;">Complete payment to confirm your reservation:</p>
                <p style="margin:0 0 24px;">
                  <a href="${esc(data.paymentUrl)}" style="display:inline-block;background:#111827;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">Pay now</a>
                </p>`
                    : ""
                }
                <p style="margin:0 0 8px;font-size:12px;color:#6b7280;">Accepted policies: ${esc(policiesLine)}</p>
                ${
                  data.supportEmail
                    ? `<p style="margin:24px 0 0;font-size:12px;color:#6b7280;">Questions? Reply to this email or write to ${esc(data.supportEmail)}.</p>`
                    : ""
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Booking ${data.bookingReference} — ${data.tenantName}`,
    "",
    `Hi ${data.guestName},`,
    "",
    `Thanks for booking with ${data.tenantName}. Reference: ${data.bookingReference}`,
    "",
    `Resource: ${data.resourceName}`,
    `Date: ${data.date}`,
    `Party size: ${data.partySize}`,
    `Total: ${totalFormatted}`,
    data.paymentUrl ? `\nPay now: ${data.paymentUrl}` : "",
    "",
    `Accepted policies: ${policiesLine}`,
    data.supportEmail ? `\nQuestions? Write to ${data.supportEmail}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
