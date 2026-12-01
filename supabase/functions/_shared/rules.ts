// Règles métier pures : aucun import, pour rester testables hors de Deno.

const parisClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function readParisClock(date: Date) {
  const parts = Object.fromEntries(
    parisClock.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

// Aucun contrôle du jour, c'est voulu : le site annonce le dimanche fermé,
// mais l'atelier peut y ouvrir des créneaux à titre exceptionnel. Le public
// ne peut réserver que les créneaux ouverts (voir appointment-request).
export function validateStart(startsAt: unknown): string | null {
  const date = new Date(typeof startsAt === "string" ? startsAt : NaN);
  if (Number.isNaN(date.getTime())) {
    return "La date du rendez-vous est invalide.";
  }

  const { hour, minute, second } = readParisClock(date);
  if (hour < 8 || hour > 18) {
    return "Les rendez-vous sont possibles tous les jours, de 8h à 19h.";
  }
  if (minute !== 0 || second !== 0 || date.getUTCMilliseconds() !== 0) {
    return "Les rendez-vous doivent commencer sur une tranche horaire pleine.";
  }
  return null;
}

export function validateDuration(minutes: unknown): string | null {
  if (
    typeof minutes !== "number" || !Number.isInteger(minutes) ||
    minutes < 60 || minutes % 60 !== 0
  ) {
    return "La durée doit être définie par tranche de 1h.";
  }
  return null;
}

// Compare des instants : "09:00+01:00" et "08:00+00:00" sont identiques.
export function isSameInstant(first: string, second: string): boolean {
  return new Date(first).getTime() === new Date(second).getTime();
}

export function formatSlot(startsAt: string): string {
  const date = new Date(startsAt);
  const timeZone = "Europe/Paris";
  const day = date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone,
  });
  const time = date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
  return `${day} à ${time}`;
}

// Seul app_metadata fait foi : l'utilisateur peut modifier user_metadata.
export function isAdminUser(
  user: { app_metadata?: Record<string, unknown> } | null | undefined,
): boolean {
  return user?.app_metadata?.is_admin === true;
}

// Code Postgres d'une violation de la contrainte anti-chevauchement.
export function isOverlapError(error: { code?: string } | null): boolean {
  return error?.code === "23P01";
}

export const overlapMessage = "Ce créneau est déjà demandé ou réservé.";
