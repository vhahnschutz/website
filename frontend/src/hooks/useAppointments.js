import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchAdminAppointments,
  fetchAppointmentAvailability,
  getCurrentUser,
} from '../lib/api'
import { isAdminUser } from '../lib/roles'

const emptyPlanning = { appointments: [], openSlots: [], isAdmin: false }

async function checkAdmin() {
  try {
    return isAdminUser(await getCurrentUser())
  } catch (error) {
    console.error('Vérification du rôle impossible :', error)
    return false
  }
}

async function fetchPlanning(isAuthenticated) {
  const availability = await fetchAppointmentAvailability()
  const isAdmin = isAuthenticated && (await checkAdmin())

  return {
    isAdmin,
    openSlots: availability.slots,
    appointments: isAdmin
      ? await fetchAdminAppointments()
      : availability.appointments,
  }
}

export function useAppointments(isAuthenticated) {
  const [planning, setPlanning] = useState(emptyPlanning)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const latestRequest = useRef(0)

  const reload = useCallback(async () => {
    latestRequest.current += 1
    const request = latestRequest.current
    // Une réponse dépassée ne doit pas écraser la plus récente.
    const isLatest = () => request === latestRequest.current

    setIsLoading(true)
    setLoadError('')

    try {
      const nextPlanning = await fetchPlanning(isAuthenticated)
      if (isLatest()) {
        setPlanning(nextPlanning)
      }
    } catch (error) {
      if (isLatest()) {
        setLoadError(error.message)
      }
    } finally {
      if (isLatest()) {
        setIsLoading(false)
      }
    }
  }, [isAuthenticated])

  useEffect(() => {
    queueMicrotask(reload)
  }, [reload])

  return {
    ...planning,
    isAdmin: isAuthenticated && planning.isAdmin,
    isLoading,
    loadError,
    reload,
  }
}
