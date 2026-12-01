import { errorResponse, jsonResponse, serve } from "../_shared/http.ts";
import {
  type AppointmentChanges,
  findAppointment,
  saveAppointment,
} from "../_shared/appointments.ts";
import { sendEmail } from "../_shared/email.ts";
import {
  formatSlot,
  validateDuration,
  validateStart,
} from "../_shared/rules.ts";
import { createServiceClient, rejectNonAdmin } from "../_shared/supabase.ts";

serve(
  "Validate appointment error",
  "Impossible d'accepter ce rendez-vous.",
  async (req) => {
    const refusal = await rejectNonAdmin(req);
    if (refusal) return refusal;

    const changes: AppointmentChanges = await req.json();
    if (!changes.id) return errorResponse("ID manquant.", 400);

    const client = createServiceClient();
    const current = await findAppointment(client, changes.id);
    if (!current) return errorResponse("Rendez-vous introuvable.", 404);

    const invalid =
      validateStart(changes.scheduled_at ?? current.scheduled_at) ??
        validateDuration(changes.duration_minutes ?? current.duration_minutes);
    if (invalid) return errorResponse(invalid, 400);

    const saved = await saveAppointment(client, changes.id, {
      ...changes,
      status: "confirmed",
    });
    if (saved.refusal) return saved.refusal;

    const appointment = saved.appointment;
    // null : pas d'adresse, donc aucun e-mail attendu.
    const emailSent = appointment.customer_email
      ? await sendEmail({
        to: appointment.customer_email,
        subject: "Votre rendez-vous est confirmé",
        text: [
          `Bonjour ${appointment.customer_name || ""}`.trim() + ",",
          "",
          "Votre demande de rendez-vous a été acceptée.",
          `Créneau : ${formatSlot(appointment.scheduled_at)}`,
          `Durée : ${appointment.duration_minutes / 60}h`,
          `Objet : ${appointment.title}`,
          "",
          "RC services",
        ].join("\n"),
      })
      : null;

    return jsonResponse({ ...appointment, email_sent: emailSent });
  },
);
