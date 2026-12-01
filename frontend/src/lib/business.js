export const business = {
  phone: '06 30 00 78 08',
  phoneHref: 'tel:+33630007808',
  email: 'Rcservices68320@gmail.com',
  address: '3 rue du 1er RCP, 68320 Widensolen',
  mapsUrl:
    'https://maps.google.com/?q=3%20rue%20du%201er%20RCP%2C%2068320%20Widensolen',
  instagram: 'https://www.instagram.com/rcservice68/',
  tiktok: 'https://www.tiktok.com/@rcservice68',
}

export const hours = [
  ['Lundi à vendredi', '8h à 19h'],
  ['Samedi', 'Sur rendez-vous'],
  ['Dimanche', 'Fermé'],
]

const [[weekLabel, weekHours], [saturdayLabel, saturdayHours]] = hours

export const hoursSummary =
  `${weekLabel}, ${weekHours}. ${saturdayLabel} ${saturdayHours.toLowerCase()}.`

export const revisionTasks = [
  'Vidange et contrôle des niveaux',
  'Changement des filtres et bougies',
  'Vérification des câbles et sécurités',
  'Affûtage des lames',
  'Nettoyage complet avant hivernage',
]

export const repairedMachines = [
  'Tondeuse et tracteur tondeuse',
  'Tronçonneuse et élagueuse',
  'Scarificateur',
  'Taille-haies et débroussailleuse',
  'Souffleur et aspiro-broyeur',
  'Motoculteur et petit matériel thermique',
]
