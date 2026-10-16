"use client"

import { CircleAlertIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { EASE_OUT } from "../../services/animation"

// Alerte de refus du serveur. À l'apparition, en quatre temps :
//   1. l'enveloppe se déplie (hauteur + fondu) et pousse les champs vers le bas ;
//   2. l'alerte descend de 12 px et se stabilise avec un ressort ;
//   3. l'icône « saute » (ressort plus nerveux, légèrement décalé) ;
//   4. un voile d'alerte s'éteint, comme un flash qui attire l'œil.
// À la disparition, elle se replie. Sous `prefers-reduced-motion`, `MotionConfig` retire
// la descente, l'échelle et la rotation : il reste le fondu et le repli.
export function ServerErrorAlert({ message }: { message: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.div
          key="server-error"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="overflow-hidden"
        >
          <motion.p
            role="alert"
            initial={{ y: -12, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="relative mb-5 flex items-start gap-2.5 overflow-hidden rounded-md border border-lux-alert-soft/25 bg-lux-alert-strong/16 px-3.5 py-2.5 text-sm text-lux-alert-text"
          >
            <motion.span
              aria-hidden
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9, delay: 0.15 }}
              className="pointer-events-none absolute inset-0 bg-lux-alert/25"
            />
            <motion.span
              aria-hidden
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 15,
                delay: 0.12,
              }}
              className="mt-px flex shrink-0 text-lux-alert-soft"
            >
              <CircleAlertIcon className="size-4" />
            </motion.span>
            <span className="relative">{message}</span>
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
