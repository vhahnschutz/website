import { errorResponse, jsonResponse, serve } from "../_shared/http.ts";
import { sendEmail, workshopEmail } from "../_shared/email.ts";
import { rejectSpam } from "../_shared/spam.ts";

const failureMessage = "Impossible d'envoyer la demande pour le moment.";

serve("Contact function error", failureMessage, async (req) => {
  const form = await req.json();

  const refusal = await rejectSpam(form, "Message refusé.");
  if (refusal) return refusal;

  const { name, phone, email, service, message } = form;

  const sent = await sendEmail({
    to: workshopEmail(),
    subject: `Demande de devis - ${service}`,
    text: [
      `Nom : ${name}`,
      `Téléphone : ${phone}`,
      `Email : ${email}`,
      `Service : ${service}`,
      "",
      "Message :",
      message,
    ].join("\n"),
  });

  // Ici l'e-mail est la seule trace du message : l'échec doit remonter.
  if (!sent) return errorResponse(failureMessage, 502);

  return jsonResponse({ detail: "Message envoyé." }, 201);
});
