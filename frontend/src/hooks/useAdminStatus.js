import { useEffect, useState } from 'react'
import { getCurrentUser } from '../lib/api'
import { isAdminUser } from '../lib/roles'

// Confort d'affichage seulement : les droits sont vérifiés côté Supabase.
export function useAdminStatus(isAuthenticated) {
  const [hasAdminRole, setHasAdminRole] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined
    }

    let isMounted = true

    getCurrentUser()
      .then((user) => {
        if (isMounted) {
          setHasAdminRole(isAdminUser(user))
        }
      })
      .catch((error) => {
        console.error('Vérification du rôle impossible :', error)
      })

    return () => {
      isMounted = false
      setHasAdminRole(false)
    }
  }, [isAuthenticated])

  return isAuthenticated && hasAdminRole
}
