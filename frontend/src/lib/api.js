import { toFunctionError } from './functionError'
import { preparePhoto } from './photo'
import { storagePath } from './storagePath'
import { supabase } from './supabase'

// Ancienne copie des jetons de session : Supabase gère déjà la sienne.
window.localStorage.removeItem('rc_admin_auth')

// ─── Auth ───────────────────────────────────────────────────

export async function loginAdmin(credentials) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email ?? credentials.username,
    password: credentials.password,
  })

  if (error) {
    throw new Error(
      error.message === 'Invalid login credentials'
        ? 'Identifiants invalides.'
        : error.message ?? 'Connexion impossible. Vérifiez les identifiants.',
    )
  }

  return data
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    throw new Error('Session expirée.')
  }
  return user
}

// ─── Photos ─────────────────────────────────────────────────

const forbiddenUploadMessage =
  "Envoi refusé : ce compte n'a pas les droits d'administration. " +
  'Déconnectez-vous puis reconnectez-vous.'

async function uploadPhoto(bucket, photo, failureMessage) {
  const preparedPhoto = await preparePhoto(photo)
  const fileName = `${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, preparedPhoto)

  if (error) {
    console.error(failureMessage, error)
    throw new Error(
      error.message?.includes('row-level security')
        ? forbiddenUploadMessage
        : failureMessage,
    )
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName)
  return data.publicUrl
}

// Supprime la ligne seulement si son fichier a pu être retiré, pour ne pas
// laisser en ligne une photo que plus rien ne référence.
async function deleteWithPhoto(table, bucket, id, failureMessage) {
  const { data: row, error: readError } = await supabase
    .from(table)
    .select('photo_url')
    .eq('id', id)
    .single()

  if (readError) {
    throw new Error(failureMessage)
  }

  const path = storagePath(row.photo_url, bucket)
  if (path) {
    const { error: storageError } = await supabase.storage
      .from(bucket)
      .remove([path])

    if (storageError) {
      throw new Error(failureMessage)
    }
  }

  const { error } = await supabase.from(table).delete().eq('id', id)

  if (error) {
    throw new Error(failureMessage)
  }
}

// ─── Sales ──────────────────────────────────────────────────

export async function fetchSales() {
  const { data, error } = await supabase
    .from('sales')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error('Impossible de récupérer les pièces et accessoires.')
  }

  return data
}

export async function createSale(saleData) {
  const photoUrl = saleData.photo
    ? await uploadPhoto('sales', saleData.photo, "Impossible d'ajouter cette photo.")
    : null

  const { data, error } = await supabase
    .from('sales')
    .insert({
      title: saleData.title,
      description: saleData.description,
      price: saleData.price,
      is_sold: saleData.is_sold,
      photo_url: photoUrl,
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message ?? "Impossible d'ajouter cette donnée.")
  }

  return data
}

export async function updateSale(saleId, saleData) {
  const updateData = {
    title: saleData.title,
    description: saleData.description,
    price: saleData.price,
    is_sold: saleData.is_sold,
  }

  if (saleData.photo) {
    updateData.photo_url = await uploadPhoto(
      'sales', saleData.photo, 'Impossible de modifier cette donnée.',
    )
  }

  const { data, error } = await supabase
    .from('sales')
    .update(updateData)
    .eq('id', saleId)
    .select()
    .single()

  if (error) {
    throw new Error('Impossible de modifier cette donnée.')
  }

  return data
}

export async function deleteSale(saleId) {
  await deleteWithPhoto(
    'sales', 'sales', saleId, 'Impossible de supprimer cette donnée.',
  )
}

// ─── Gallery ────────────────────────────────────────────────

export async function fetchGalleryImages() {
  const { data, error } = await supabase
    .from('gallery_images')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error('Impossible de récupérer la galerie.')
  }

  return data
}

export async function createGalleryImage(imageData) {
  const photoUrl = imageData.photo
    ? await uploadPhoto('gallery', imageData.photo, "Impossible d'ajouter cette photo.")
    : null

  const { data, error } = await supabase
    .from('gallery_images')
    .insert({
      title: imageData.title,
      photo_url: photoUrl,
    })
    .select()
    .single()

  if (error) {
    if (error.message?.includes('blank')) {
      throw new Error('Le titre est obligatoire.')
    }
    throw new Error(error.message ?? "Impossible d'ajouter cette photo.")
  }

  return data
}

export async function deleteGalleryImage(imageId) {
  await deleteWithPhoto(
    'gallery_images', 'gallery', imageId, 'Impossible de supprimer cette photo.',
  )
}

// ─── Edge Functions ─────────────────────────────────────────

async function invokeFunction(name, body, fallback) {
  const { data, error } = await supabase.functions.invoke(name, { body })

  if (error) {
    throw await toFunctionError(error, fallback)
  }

  return data
}

// ─── Contact ────────────────────────────────────────────────

export function sendContactMessage(contactData) {
  return invokeFunction(
    'contact', contactData,
    "Impossible d'envoyer la demande pour le moment.",
  )
}

// ─── Appointments ───────────────────────────────────────────

export function fetchAppointmentAvailability() {
  return invokeFunction(
    'appointment-availability', undefined,
    'Impossible de récupérer les rendez-vous.',
  )
}

export async function createAppointmentSlot(slotData) {
  const { data, error } = await supabase
    .from('appointment_slots')
    .insert(slotData)
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ce créneau est déjà ouvert.')
    }
    throw new Error("Impossible d'ouvrir ce créneau.")
  }

  return data
}

export async function deleteAppointmentSlot(slotId) {
  const { error } = await supabase
    .from('appointment_slots')
    .delete()
    .eq('id', slotId)

  if (error) {
    throw new Error('Impossible de fermer ce créneau.')
  }
}

export function requestAppointment(appointmentData) {
  return invokeFunction(
    'appointment-request', appointmentData,
    "Impossible d'envoyer la demande de rendez-vous.",
  )
}

export async function fetchAdminAppointments() {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('scheduled_at')

  if (error) {
    throw new Error('Impossible de récupérer les rendez-vous.')
  }

  return data
}

export function validateAppointment(appointmentId, appointmentData = {}) {
  return invokeFunction(
    'appointment-validate', { id: appointmentId, ...appointmentData },
    "Impossible d'accepter ce rendez-vous.",
  )
}

export function cancelAppointment(appointmentId) {
  return invokeFunction(
    'appointment-cancel', { id: appointmentId },
    'Impossible de refuser ce rendez-vous.',
  )
}

export function updateAppointment(appointmentId, appointmentData) {
  return invokeFunction(
    'appointment-update', { id: appointmentId, ...appointmentData },
    'Impossible de modifier ce rendez-vous.',
  )
}
