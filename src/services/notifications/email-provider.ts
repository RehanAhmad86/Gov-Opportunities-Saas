import nodemailer, { type Transporter } from "nodemailer";
import { SITE_ORIGIN } from "@/lib/seo/indexability";

export interface TransactionalEmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: "console" | "resend" | "smtp";
  messageId?: string;
}

let cachedTransporterKey = "";
let cachedTransporter: Transporter | null = null;

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const portRaw = Number.parseInt(process.env.SMTP_PORT?.trim() || "465", 10);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 465;
  const secure = process.env.SMTP_SECURE?.trim()
    ? process.env.SMTP_SECURE.trim().toLowerCase() === "true"
    : port === 465;
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS || "";

  return { host, port, secure, user, pass };
}

export function resolveEmailProviderName(): "console" | "resend" | "smtp" {
  const configured = (process.env.EMAIL_PROVIDER || "").trim().toLowerCase();
  const smtp = getSmtpConfig();
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (configured === "smtp") return "smtp";
  if (configured === "resend") return resendKey ? "resend" : "console";
  if (configured === "console") return "console";

  if (smtp.host && smtp.user && smtp.pass) return "smtp";
  if (resendKey) return "resend";
  return "console";
}

export function getSupportInboxEmail(): string {
  return (
    process.env.CONTACT_EMAIL?.trim() ||
    process.env.SMTP_USER?.trim() ||
    "support@grabgrant.com"
  );
}

function escapeBannerText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Wraps email body HTML in GrabGrant's branded responsive email shell with
 * hosted HTTPS Retina PNG logo lockup (compatible with Gmail, Outlook & Apple Mail).
 */
export function buildBrandedEmailHtml(options: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  footerHtml?: string;
}): string {
  const configuredPublicOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
  const normalizedConfiguredOrigin = /^https:\/\//i.test(configuredPublicOrigin)
    ? configuredPublicOrigin
        .replace(/\/$/, "")
        .replace(/^https:\/\/www\.grabgrant\.com/i, SITE_ORIGIN)
    : SITE_ORIGIN;
  const customLogoUrl = process.env.EMAIL_LOGO_URL?.trim() || "";
  const logoSrc = /^https?:\/\//i.test(customLogoUrl)
    ? customLogoUrl
    : `${SITE_ORIGIN}/brand/grabgrant-email-lockup-light-on-dark.png`;
  const assetOrigin = normalizedConfiguredOrigin;
  const supportEmail = getSupportInboxEmail();
  const safeEyebrow = escapeBannerText(options.eyebrow);
  const safeHeading = escapeBannerText(options.heading);
  const footerBlock =
    options.footerHtml ||
    `Direct official portals prioritized — GrabGrant never charges filing fees. Questions? <a href="mailto:${escapeBannerText(supportEmail)}" style="color:#5c371d;">${escapeBannerText(supportEmail)}</a>`;

  return `<div style="margin:0;padding:24px 12px;background-color:#faf6f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1f140e;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e4d8c8;border-radius:16px;overflow:hidden;border-collapse:separate;">
    <tr>
      <td style="background:#231710;padding:20px 24px;color:#fbf7f2;">
        <a href="${assetOrigin}" style="display:inline-block;text-decoration:none;margin-bottom:14px;">
          <img src="${logoSrc}" alt="GrabGrant" width="153" height="40" style="display:block;border:0;outline:none;text-decoration:none;height:auto;color:#fbf7f2;font-size:18px;font-weight:700;" />
        </a>
        <p style="margin:0;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#e7ba8c;font-weight:600;">${safeEyebrow}</p>
        <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;font-weight:600;color:#fbf7f2;">${safeHeading}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#3f2d22;">
        ${options.bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="background:#faf6f0;border-top:1px solid #efe5d7;padding:14px 24px;font-size:12px;line-height:1.5;color:#594436;">
        ${footerBlock}
      </td>
    </tr>
  </table>
</div>`;
}

function getOrCreateSmtpTransporter(): Transporter {
  const { host, port, secure, user, pass } = getSmtpConfig();
  if (!host || !user || !pass) {
    throw new Error(
      "SMTP email delivery is not configured (missing SMTP_HOST, SMTP_USER, or SMTP_PASS)."
    );
  }

  const key = `${host}:${port}:${secure}:${user}`;
  if (cachedTransporter && cachedTransporterKey === key) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
  cachedTransporterKey = key;
  return cachedTransporter;
}

export async function verifySmtpConnection(): Promise<{
  ok: boolean;
  host: string;
  port: number;
  user: string;
}> {
  const { host, port, user } = getSmtpConfig();
  const transporter = getOrCreateSmtpTransporter();
  await transporter.verify();
  return { ok: true, host, port, user };
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload
): Promise<EmailSendResult> {
  const provider = resolveEmailProviderName();
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const configuredFrom = process.env.EMAIL_FROM?.trim() || "";
  const fallbackAddress = smtpUser || "support@grabgrant.com";
  const from = configuredFrom
    ? configuredFrom.includes("@")
      ? configuredFrom
      : `${configuredFrom} <${fallbackAddress}>`
    : `GrabGrant Support <${fallbackAddress}>`;

  if (provider === "smtp") {
    const transporter = getOrCreateSmtpTransporter();
    const info = await transporter.sendMail({
      from,
      to: payload.to,
      replyTo: payload.replyTo,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return {
      delivered: true,
      provider: "smtp",
      messageId: info.messageId || undefined,
    };
  }

  if (provider === "resend" && apiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      throw new Error(`Resend API error ${res.status}: ${bodyText}`);
    }

    const data = (await res.json()) as { id?: string };
    return { delivered: true, provider: "resend", messageId: data.id };
  }

  // Safe local/staging fallback: never leak tokens to HTTP responses; log to server stdout only
  console.info(
    `[EmailDevAdapter] to=${payload.to} subject="${payload.subject}"\n${payload.text}`
  );
  return { delivered: true, provider: "console" };
}
