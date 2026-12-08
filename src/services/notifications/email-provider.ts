import nodemailer, { type Transporter } from "nodemailer";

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
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (smtpUser
      ? `GrabGrant Support <${smtpUser}>`
      : "GrabGrant Support <support@grabgrant.com>");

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
