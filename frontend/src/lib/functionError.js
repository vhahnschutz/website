// supabase-js résume tout refus par "non-2xx status code" : le message écrit
// par la fonction se trouve dans le corps de la réponse.
export async function toFunctionError(error, fallback) {
  try {
    const body = await error?.context?.json?.()
    if (body?.error) {
      return new Error(body.error)
    }
  } catch (parseError) {
    console.error('Réponse de fonction illisible :', parseError)
  }

  console.error(fallback, error)
  return new Error(fallback)
}
