import { corsHeaders, errorResponse, serve } from "../_shared/http.ts";
import { createServiceClient, rejectNonAdmin } from "../_shared/supabase.ts";

serve(
  "Cancel appointment error",
  "Impossible de refuser ce rendez-vous.",
  async (req) => {
    const refusal = await rejectNonAdmin(req);
    if (refusal) return refusal;

    const { id } = await req.json();
    if (!id) return errorResponse("ID manquant.", 400);

    // Le déclencheur SQL rouvre les créneaux dans la même transaction.
    const { data: deleted, error } = await createServiceClient()
      .from("appointments")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) throw error;
    if (deleted.length === 0) {
      return errorResponse("Rendez-vous introuvable.", 404);
    }

    return new Response(null, { status: 204, headers: corsHeaders });
  },
);
