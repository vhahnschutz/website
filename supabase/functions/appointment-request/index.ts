import { errorResponse, jsonResponse, serve } from "../_shared/http.ts";
import { sendEmail, workshopEmail } from "../_shared/email.ts";
import {
  formatSlot,
  isOverlapError,
  overlapMessage,
  validateStart,
} from "../_shared/rules.ts";
import { rejectSpam } from "../_shared/spam.ts";
import { createServiceClient } from "../_shared/supabase.ts";

// Une demande publique réserve toujours une heure.
const durationMinutes = 60;

serve(
  "Appointment request error",
  "Impossible d'envoyer la demande de rendez-vous.",
  async (req) => {
    const form = await req.json();

    const refusal = await rejectSpam(form, "Demande refusée.");
    if (refusal) return refusal;

    const {
      title,
      customer_name,
      customer_email,
      customer_phone,
      scheduled_at,
      notes,
    } = form;

    const invalid = validateStart(scheduled_at);
    if (invalid) return errorResponse(invalid, 400);

    const supabase = createServiceClient();

    const { data: slot, error: slotError } = await supabase
      .from("appointment_slots")
      .select("id")
      .eq("starts_at", scheduled_at)
      .maybeSingle();

    if (slotError) throw slotError;
    if (!slot) {
      return errorResponse(
        "Ce créneau n’est pas ouvert à la prise de rendez-vous.",
        400,
      );
    }

    // La base refuse les chevauchements et retire le créneau elle-même.
    const { data: appointment, error: insertError } = await supabase
      .from("appointments")
      .insert({
        title: title || "Demande de rendez-vous",
        customer_name: customer_name || "",
        customer_email: customer_email || "",
        customer_phone: customer_phone || "",
        scheduled_at,
        duration_minutes: durationMinutes,
        status: "pending",
        notes: notes || "",
      })
      .select()
      .single();

    if (isOverlapError(insertError)) {
      return errorResponse(overlapMessage, 409);
    }
    if (insertError) throw insertError;

    // La demande est enregistrée : un échec d'e-mail ne doit pas la faire
    // renvoyer par le visiteur. sendEmail journalise la cause.
    const notified = await sendEmail({
      to: workshopEmail(),
      subject: "Nouvelle demande de rendez-vous",
      text: [
        "Une nouvelle demande de rendez-vous a été déposée.",
        "",
        `Nom : ${appointment.customer_name}`,
        `Téléphone : ${appointment.customer_phone}`,
        `Email : ${appointment.customer_email}`,
        `Créneau : ${formatSlot(appointment.scheduled_at)}`,
        `Objet : ${appointment.title}`,
        "",
        "Message :",
        appointment.notes || "-",
      ].join("\n"),
    });

    if (!notified) {
      console.error(
        `Rendez-vous ${appointment.id} enregistré sans alerte à l'atelier.`,
      );
    }

    return jsonResponse(appointment, 201);
  },
);
