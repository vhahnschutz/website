import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { errorResponse } from "./http.ts";
import { isAdminUser } from "./rules.ts";

// Contourne les règles RLS : à n'utiliser qu'après les contrôles d'accès.
export function createServiceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

// Renvoie la réponse de refus, ou null si l'appelant est administrateur.
export async function rejectNonAdmin(req: Request): Promise<Response | null> {
  const authorization = req.headers.get("Authorization");
  if (!authorization) {
    return errorResponse("Non autorisé.", 401);
  }

  const client = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authorization } } },
  );
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    return errorResponse("Non autorisé.", 401);
  }
  if (!isAdminUser(data.user)) {
    return errorResponse("Accès réservé à l’atelier.", 403);
  }
  return null;
}
