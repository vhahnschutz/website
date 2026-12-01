import { errorResponse } from "./http.ts";

// Pot de miel, consentement et hCaptcha des formulaires publics.
export async function rejectSpam(
  form: { website?: unknown; privacyAccepted?: unknown; captchaToken?: unknown },
  honeypotMessage: string,
): Promise<Response | null> {
  if (form.website) {
    return errorResponse(honeypotMessage, 400);
  }
  if (!form.privacyAccepted) {
    return errorResponse(
      "La politique de confidentialité doit être acceptée.",
      400,
    );
  }
  if (typeof form.captchaToken !== "string" || !form.captchaToken) {
    return errorResponse("La vérification anti-spam est obligatoire.", 400);
  }

  const secret = Deno.env.get("HCAPTCHA_SECRET_KEY");
  if (!secret) {
    console.error("HCAPTCHA_SECRET_KEY is not configured");
    return errorResponse("Erreur de configuration du serveur.", 500);
  }

  const response = await fetch("https://api.hcaptcha.com/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ response: form.captchaToken, secret }),
  });
  const result = await response.json();

  if (!result.success) {
    return errorResponse(
      "La vérification anti-spam a échoué. Veuillez réessayer.",
      400,
    );
  }
  return null;
}
