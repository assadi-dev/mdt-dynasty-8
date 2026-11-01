"use client"

import { useSyncExternalStore } from "react"

const MINUTE = 60_000

// Vérifie chaque seconde, mais ne redessine qu'au changement de minute (instantané identique sinon).
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 1_000)
  return () => clearInterval(timer)
}
const getMinute = () => Math.floor(Date.now() / MINUTE)
// Le serveur ne connaît pas l'heure du lecteur : rien avant l'hydratation.
const getServerMinute = () => null

// L'heure courante, à la minute près ; `null` pendant le rendu serveur et l'hydratation.
export function useCurrentMinute() {
  const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute)
  return minute === null ? null : new Date(minute * MINUTE)
}
