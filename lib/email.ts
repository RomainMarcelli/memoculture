type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailResult = {
  ok: boolean;
  skipped?: boolean;
  error?: string;
};

export async function sendEmailViaResend(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    return {
      ok: false,
      skipped: true,
      error: "Configuration email manquante (RESEND_API_KEY/RESEND_FROM_EMAIL)."
    };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text
    })
  });

  if (!response.ok) {
    const body = await response.text();
    return {
      ok: false,
      error: body || `Erreur email (${response.status})`
    };
  }

  return { ok: true };
}

export async function sendSmartReminderEmail(input: {
  to: string;
  name?: string | null;
  reminderLabel: string;
  answersTarget: number;
  dueReviewsTarget: number;
  newCardsTarget: number;
}) {
  const firstName = input.name?.trim() ? input.name.trim() : "Apprenant";
  const subject = `MemoCulture - rappel de revision (${input.reminderLabel})`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.45; color: #0f172a;">
      <h2 style="margin: 0 0 12px 0;">Bonjour ${firstName},</h2>
      <p style="margin: 0 0 10px 0;">C'est votre heure ideale de revision.</p>
      <p style="margin: 0 0 10px 0;">
        Objectif du jour: <strong>${input.answersTarget} reponses</strong><br/>
        - ${input.dueReviewsTarget} revisions dues<br/>
        - ${input.newCardsTarget} nouvelles cartes
      </p>
      <p style="margin: 0;">Ouvrez MemoCulture et lancez votre session coach en 1 clic.</p>
    </div>
  `;

  return sendEmailViaResend({
    to: input.to,
    subject,
    html,
    text: `Bonjour ${firstName}, c'est votre rappel de revision MemoCulture (${input.reminderLabel}). Objectif: ${input.answersTarget} reponses (${input.dueReviewsTarget} dues + ${input.newCardsTarget} nouvelles).`
  });
}
