"use client"

import { AnimatePresence, motion } from "motion/react"

import { EASE_OUT } from "../../services/animation"

// Message d'erreur d'un champ : il se déplie et se replie au lieu d'apparaître d'un coup.
// `marginTop` négatif = l'écart `gap-2` du champ : sans lui, les 8 px apparaîtraient
// instantanément avant que la hauteur ne s'anime.
export function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          initial={{ opacity: 0, height: 0, marginTop: -8 }}
          animate={{ opacity: 1, height: "auto", marginTop: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: -8 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="overflow-hidden text-sm text-lux-alert-soft"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
