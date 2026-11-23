"use client"

import { CircleAlertIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

// Alerte de refus du serveur. À l'apparition, en quatre temps :
//   1. l'enveloppe se déplie (hauteur + fondu) et pousse les champs vers le bas ;
//   2. l'alerte descend de 12 px et se stabilise avec un ressort ;
//   3. l'icône « saute » (ressort plus nerveux, légèrement décalé) ;
//   4. un voile d'alerte s'éteint, comme un flash qui attire l'œil.
// Fond plein et texte clair en Clair et en dynasty (le texte crème sur une teinte rouge à 16 % ne se lisait pas
// sur l'ivoire) ; en sombre, la teinte de corail à 16 % et le texte corail d'origine.
// À la disparition, elle se replie. Sous `prefers-reduced-motion`, `MotionConfig` retire
// la descente, l'échelle et la rotation : il reste le fondu et le repli.
// `placement` : « above » (par défaut) la pose au-dessus des champs, avec une marge dessous ; « below » la
// pose sous le dernier champ, avec une marge dessus (le mot de passe du formulaire d'ajout d'un employé).
// La marge est dans l'enveloppe qui se déplie : elle apparaît avec l'alerte, sans saut.
export function ServerErrorAlert({
  message,
  placement = "above",
}: {
  message: string | null
  placement?: "above" | "below"
}) {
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
            className={cn(
              "relative flex items-start gap-2.5 overflow-hidden rounded-md border border-danger bg-danger px-3.5 py-2.5 text-sm text-danger-foreground dark:border-danger-text/25 dark:bg-destructive/16 dark:text-destructive-foreground",
              placement === "above" ? "mb-5" : "mt-5"
            )}
          >
            <motion.span
              aria-hidden
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9, delay: 0.15 }}
              className="pointer-events-none absolute inset-0 bg-danger-foreground/25 dark:bg-danger/25"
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
              className="mt-px flex shrink-0 text-danger-foreground dark:text-danger-text"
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
