"use client"

import { motion } from "motion/react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { ROLE } from "@/constants/role"
import { EASE_OUT } from "@/lib/animation"

// La barre d'enregistrement, collée en bas de l'éditeur tant que le rôle a des modifications non
// enregistrées : combien, la première en détail, « Annuler les modifications » et « Enregistrer le
// rôle » (le seul bouton or plein de la page). À rendre sous `AnimatePresence`.
export function PublishBar({
  count,
  detail,
  isSaving,
  onDiscard,
  onSave,
}: {
  count: number
  detail: string
  isSaving: boolean
  onDiscard: () => void
  onSave: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lux-gold/30 bg-lux-surface-2/95 px-4 py-3 shadow-lux-nav backdrop-blur-lux-sm"
    >
      <p role="status" className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold text-lux-cream">
          {count} {count > 1 ? ROLE.publish.many : ROLE.publish.one}
        </span>
        <span className="truncate text-xs text-lux-text-dim">{detail}</span>
      </p>
      <div className="flex items-center gap-2 max-sm:w-full max-sm:flex-col-reverse">
        <Button
          type="button"
          variant="outline"
          onClick={onDiscard}
          disabled={isSaving}
          className="h-10 rounded-md px-4 max-sm:w-full"
        >
          {ROLE.button.discard}
        </Button>
        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="h-10 rounded-md px-5 font-semibold max-sm:w-full"
        >
          {isSaving && <LoaderSpinner />}
          {isSaving ? ROLE.button.saving : ROLE.button.save}
        </Button>
      </div>
    </motion.div>
  )
}
