"use client"

import { useEffect, useState } from "react"

// La valeur ne suit `value` qu'après `delayMs` sans changement : une recherche ne lance
// pas une requête par touche.
export function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
