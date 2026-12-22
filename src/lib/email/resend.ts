// Sends one email through Resend's REST API. No SDK: one fetch call.
// https://resend.com/docs/api-reference/emails/send-email

const RESEND_URL = "https://api.resend.com/emails";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  // Same key = same email. If a request is retried, Resend won't send twice.
  idempotencyKey: string;
};

type SendOptions = {
  apiKey: string;
  from: string;
  fetchImpl?: typeof fetch; // lets tests pass a fake fetch
  timeoutMs?: number;
};

export async function sendWithResend(message: EmailMessage, options: SendOptions): Promise<void> {
  const fetchImpl = options.fetchImpl ?? fetch;

  const response = await fetchImpl(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": message.idempotencyKey,
    },
    body: JSON.stringify({
      from: options.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend returned ${response.status}: ${detail.slice(0, 300)}`);
  }
}
