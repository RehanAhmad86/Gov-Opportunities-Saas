export interface TransactionalEmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: "console" | "resend";
  messageId?: string;
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload
): Promise<EmailSendResult> {
  const provider = (process.env.EMAIL_PROVIDER || "console").toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "FindGovAid <no-reply@findgovaid.local>";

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
