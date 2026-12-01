export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

// Répond au pré-vol CORS et transforme toute exception en réponse 500.
export function serve(
  label: string,
  failureMessage: string,
  handler: (req: Request) => Promise<Response>,
) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    try {
      return await handler(req);
    } catch (error) {
      console.error(`${label}:`, error);
      return errorResponse(failureMessage, 500);
    }
  });
}
