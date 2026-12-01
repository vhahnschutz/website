import { errorResponse, jsonResponse, serve } from "../_shared/http.ts";
import {
  type AppointmentChanges,
  findAppointment,
  saveAppointment,
} from "../_shared/appointments.ts";
import {
  isSameInstant,
  validateDuration,
  validateStart,
} from "../_shared/rules.ts";
import { createServiceClient, rejectNonAdmin } from "../_shared/supabase.ts";

serve(
  "Update appointment error",
  "Impossible de modifier ce rendez-vous.",
  async (req) => {
    const refusal = await rejectNonAdmin(req);
    if (refusal) return refusal;

    const changes: AppointmentChanges = await req.json();
    if (!changes.id) return errorResponse("ID manquant.", 400);

    const client = createServiceClient();
    const current = await findAppointment(client, changes.id);
    if (!current) return errorResponse("Rendez-vous introuvable.", 404);

    const scheduledAt = changes.scheduled_at ?? current.scheduled_at;
    const duration = changes.duration_minutes ?? current.duration_minutes;

    // Un ancien rendez-vous reste modifiable tant que sa période ne bouge pas.
    const periodChanged = !isSameInstant(scheduledAt, current.scheduled_at) ||
      duration !== current.duration_minutes;

    if (periodChanged) {
      const invalid = validateStart(scheduledAt) ?? validateDuration(duration);
      if (invalid) return errorResponse(invalid, 400);
    }

    const saved = await saveAppointment(client, changes.id, changes);
    return saved.refusal ?? jsonResponse(saved.appointment);
  },
);
