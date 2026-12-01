import { useEffect, useState } from 'react'

// L'heure courante comme état : le rendu reste pur et se met à jour.
export function useNow(intervalMs = 60000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])

  return now
}
