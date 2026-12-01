import { errorResponse } from "./http.ts";
import { isOverlapError, overlapMessage } from "./rules.ts";
import { createServiceClient } from "./supabase.ts";

type ServiceClient = ReturnType<typeof createServiceClient>;

export type AppointmentChanges = {
  id?: string;
  title?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  scheduled_at?: string;
  duration_minutes?: number;
  notes?: string;
};

export async function findAppointment(client: ServiceClient, id: string) {
  const { data, error } = await client
    .from("appointments")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  // Une panne de la base n'est pas un "introuvable".
  if (error) throw error;
  return data;
}

// Applique les champs fournis ; les créneaux suivent grâce au déclencheur SQL.
export async function saveAppointment(
  client: ServiceClient,
  id: string,
  changes: AppointmentChanges & { status?: "confirmed" },
) {
  const { data, error } = await client
    .from("appointments")
    .update({
      title: changes.title,
      customer_name: changes.customer_name,
      customer_email: changes.customer_email,
      customer_phone: changes.customer_phone,
      scheduled_at: changes.scheduled_at,
      duration_minutes: changes.duration_minutes,
      notes: changes.notes,
      status: changes.status,
    })
    .eq("id", id)
    .select()
    .single();

  if (isOverlapError(error)) {
    return { refusal: errorResponse(overlapMessage, 409), appointment: null };
  }
  if (error) throw error;
  return { refusal: null, appointment: data };
}
