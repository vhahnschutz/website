export const workshopEmail = () =>
  Deno.env.get("CONTACT_RECIPIENT_EMAIL") || "Rcservices68320@gmail.com";

// Renvoie false au lieu de lever : l'appelant décide quoi faire de l'échec,
// souvent après avoir déjà enregistré le rendez-vous.
export async function sendEmail(
  message: { to: string; subject: string; text: string },
): Promise<boolean> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    console.error(`E-mail "${message.subject}" : RESEND_API_KEY absente.`);
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: Deno.env.get("DEFAULT_FROM_EMAIL") || "noreply@rcservices.fr",
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
    });

    if (!response.ok) {
      console.error(
        `E-mail "${message.subject}" refusé (${response.status}) :`,
        await response.text(),
      );
    }
    return response.ok;
  } catch (error) {
    console.error(`E-mail "${message.subject}" non envoyé :`, error);
    return false;
  }
}
