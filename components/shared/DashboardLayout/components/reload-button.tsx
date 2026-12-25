"use client"

import { RotateCwIcon } from "lucide-react"
import { useState } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { RELOAD } from "@/constants/reload"

// Laisse au spinner le temps de se voir avant que la page disparaisse.
const RELOAD_DELAY_MS = 1000

// Recharge tout le document, comme le bouton du navigateur : le cache des requêtes et l'état des écrans repartent de
// zéro. Le spinner reste jusqu'à ce que la nouvelle page remplace celle-ci, et bloque un second clic.
export function ReloadButton() {
  const [isReloading, setIsReloading] = useState(false)

  return (
    <button
      type="button"
      aria-label={RELOAD.button}
      title={RELOAD.button}
      disabled={isReloading}
      onClick={() => {
        setIsReloading(true)
        setTimeout(() => window.location.reload(), RELOAD_DELAY_MS)
      }}
      className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-foreground/12 bg-card text-foreground transition-colors outline-none hover:bg-surface-warm focus-visible:shadow-lux-focus disabled:cursor-default disabled:opacity-60 md:size-9 md:rounded-lg"
    >
      {isReloading ? (
        <LoaderSpinner />
      ) : (
        <RotateCwIcon aria-hidden className="size-4" />
      )}
    </button>
  )
}
