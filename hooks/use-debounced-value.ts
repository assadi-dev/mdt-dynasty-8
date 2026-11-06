"use client"

import { useEffect, useState } from "react"

// La valeur ne suit `value` qu'après `delayMs` sans changement : une recherche ne lance
// pas une requête par touche.
//
// `flushWhen` (facultatif) : une valeur pour laquelle il n'y a pas à attendre. Elle est reprise dans le même rendu,
// sans délai (la recherche vidée, « Effacer la recherche » : la liste entière revient tout de suite). Sans elle, toute
// valeur attend `delayMs`.
export function useDebouncedValue<T>(
  value: T,
  delayMs: number,
  { flushWhen }: { flushWhen?: (value: T) => boolean } = {}
) {
  const [debounced, setDebounced] = useState(value)
  const flush = flushWhen?.(value) ?? false
  // L'état se règle pendant le rendu, sans effet (https://react.dev/learn/you-might-not-need-an-effect).
  if (flush && !Object.is(debounced, value)) setDebounced(value)

  useEffect(() => {
    if (flush) return
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs, flush])

  return flush ? value : debounced
}
