import { useCallback, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { WEEK_OPTIONS } from '../utils/suggestionRange'

const DEFAULTS = { enabled: true, weeks: 1 }
const VALID_WEEKS = WEEK_OPTIONS.map((option) => option.value)

function read(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    return {
      enabled: stored?.enabled !== false,
      weeks: VALID_WEEKS.includes(stored?.weeks) ? stored.weeks : DEFAULTS.weeks,
    }
  } catch {
    return DEFAULTS
  }
}

export function usePlannerLink() {
  const { user } = useAuth()
  const key = `plannerLink:${user?.id}`
  const [prefs, setPrefs] = useState(() => read(key))

  const update = useCallback(
    (changes) =>
      setPrefs((prev) => {
        const next = { ...prev, ...changes }
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // sin almacenamiento: la preferencia dura hasta recargar
        }
        return next
      }),
    [key]
  )

  return {
    enabled: prefs.enabled,
    weeks: prefs.weeks,
    setEnabled: (enabled) => update({ enabled }),
    setWeeks: (weeks) => update({ weeks }),
  }
}