import { jsonResponse, serve } from "../_shared/http.ts";
import { createServiceClient } from "../_shared/supabase.ts";

serve(
  "Availability error",
  "Impossible de récupérer les rendez-vous.",
  async () => {
    const supabase = createServiceClient();

    const { data: slots, error: slotsError } = await supabase
      .from("appointment_slots")
      .select("id, starts_at, duration_minutes")
      .order("starts_at");

    if (slotsError) throw slotsError;

    // Réponse publique : uniquement les périodes occupées, aucun texte client.
    const { data: appointments, error: appointmentsError } = await supabase
      .from("appointments")
      .select("scheduled_at, duration_minutes, status")
      .in("status", ["pending", "confirmed"])
      .order("scheduled_at");

    if (appointmentsError) throw appointmentsError;

    return jsonResponse({ slots, appointments });
  },
);
