"use client"

import { SaveIcon } from "lucide-react"
import { useEffect, useRef, useState, type ComponentProps } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { SAVE_BUTTON } from "@/constants/save-button"
import { wait } from "@/lib/delay"

// L'attente qui précède l'envoi : le loader reste visible 1,5 s avant l'appel à l'API (demandé le 18/11/2026).
export const SAVE_DELAY_MS = 1500

// Un bouton « Enregistrer » : au clic, il valide (`validate`), affiche son loader pendant `delay` (1,5 s), puis appelle
// `onSave`. Il ne sait rien de ce qu'il enregistre ni de la façon : le toast de réussite ou d'échec est celui de la
// mutation de l'appelant, qui dit aussi, par `isPending`, que l'envoi est en cours (le loader reste alors jusqu'à sa fin).
//
// - `validate` : facultatif, rend `false` pour refuser. Il passe **avant** l'attente : une saisie invalide ne fait pas
//   patienter 1,5 s pour afficher ses erreurs. C'est à lui de les montrer (champ, toast) ;
// - `onSave` : l'envoi. Il peut être asynchrone ; une mutation lancée sans être attendue (`mutate`) se signale par
//   `isPending` ;
// - quitter la page pendant l'attente annule l'enregistrement : rien n'est encore parti ;
// - le bouton est inactif pendant l'attente et l'envoi : pas de double clic, pas de double envoi. `onWaitingChange` dit à
//   l'appelant quand l'attente commence et finit, pour qu'il verrouille ses propres boutons d'envoi.
export function SaveButton({
  onSave,
  validate,
  delay = SAVE_DELAY_MS,
  isPending = false,
  disabled = false,
  onWaitingChange,
  label = SAVE_BUTTON.label,
  pendingLabel = SAVE_BUTTON.pending,
  variant,
  className,
}: {
  onSave: () => unknown
  validate?: () => boolean | Promise<boolean>
  delay?: number
  isPending?: boolean
  disabled?: boolean
  onWaitingChange?: (waiting: boolean) => void
  label?: string
  pendingLabel?: string
  variant?: ComponentProps<typeof Button>["variant"]
  className?: string
}) {
  const [isWaiting, setWaiting] = useState(false)
  // Un second clic avant le prochain rendu ne relance pas l'enregistrement.
  const running = useRef(false)
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  async function save() {
    if (running.current) return
    running.current = true
    const abort = new AbortController()
    controller.current = abort
    setWaiting(true)
    onWaitingChange?.(true)
    try {
      if (validate && !(await validate())) return
      if (!(await wait(delay, abort.signal))) return
      await onSave()
    } finally {
      running.current = false
      setWaiting(false)
      onWaitingChange?.(false)
    }
  }

  const isBusy = isWaiting || isPending

  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      onClick={() => void save()}
      className={className}
    >
      {isBusy ? <LoaderSpinner /> : <SaveIcon />}
      {isBusy ? pendingLabel : label}
    </Button>
  )
}
