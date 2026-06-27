import "server-only";
import { Resend } from "resend";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  return new Resend(key);
}

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * CAN-SPAM / ePrivacy footer: physical postal address + a working opt-out.
 * The opt-out here is reply-based (recipient replies STOP) so no extra infra
 * is required; honor it by setting the lead to do_not_contact.
 */
function buildFooter() {
  const name = process.env.EMAIL_SENDER_NAME || "";
  const address =
    process.env.EMAIL_SENDER_ADDRESS || "[set EMAIL_SENDER_ADDRESS]";
  return `\n\n—\n${name}\n${address}\nNot interested? Reply "STOP" and I won't contact you again.`;
}

export interface SendArgs {
  to: string;
  subject: string;
  body: string;
}

export async function sendLeadEmail({ to, subject, body }: SendArgs) {
  const from = process.env.EMAIL_FROM!;
  const replyTo = process.env.EMAIL_REPLY_TO || from;
  const fromName = process.env.EMAIL_SENDER_NAME;
  const text = `${body}${buildFooter()}`;

  const { data, error } = await getResend().emails.send({
    from: fromName ? `${fromName} <${from}>` : from,
    to,
    replyTo,
    subject,
    text,
  });

  if (error) {
    return { ok: false as const, error: error.message };
  }
  return { ok: true as const, id: data?.id };
}
