"use client"

import {
  motion,
  useAnimate,
  useReducedMotion,
  type Variants,
} from "motion/react"
import { useEffect } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { EASE_OUT, FORM_REVEAL_DELAY, FORM_STAGGER } from "@/lib/animation"

import { ServerErrorAlert } from "./server-error-alert"

const MotionButton = motion.create(Button)

// Chaque champ est un `item` : le formulaire les révèle l'un après l'autre.
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
}

// Formulaire animé des pages d'authentification (React Hook Form, thème lux) :
//   - les enfants `FormItem` / `SubmitButton` apparaissent en cascade ;
//   - `serverError` s'affiche dans une alerte animée et secoue le formulaire.
// Usage :
//   <AnimatedForm onSubmit={onSubmit} serverError={serverError}>
//     <FormItem><InputField … /></FormItem>
//     <SubmitButton isSubmitting={isSubmitting} pendingLabel="Envoi…">Envoyer</SubmitButton>
//   </AnimatedForm>
export function AnimatedForm({
  onSubmit,
  serverError,
  children,
}: {
  onSubmit: React.FormEventHandler<HTMLFormElement>
  serverError: string | null
  children: React.ReactNode
}) {
  const reducedMotion = useReducedMotion()
  const [scope, animate] = useAnimate<HTMLFormElement>()

  // Sans animation de mouvement : pas d'attente avant les champs, pas de cascade.
  const containerVariants: Variants = {
    hidden: {},
    show: {
      transition: {
        delayChildren: reducedMotion ? 0 : FORM_REVEAL_DELAY,
        staggerChildren: reducedMotion ? 0 : FORM_STAGGER,
      },
    },
  }

  // Secousse du formulaire à chaque refus du serveur. `serverError` repasse par `null` au
  // début de chaque envoi : deux refus identiques de suite déclenchent bien deux secousses.
  useEffect(() => {
    if (!serverError || reducedMotion || !scope.current) return
    animate(
      scope.current,
      { x: [0, -10, 10, -7, 7, -3, 0] },
      { duration: 0.5, ease: "easeOut" }
    )
  }, [serverError, reducedMotion, animate, scope])

  return (
    <motion.form
      ref={scope}
      onSubmit={onSubmit}
      noValidate
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="flex flex-col"
    >
      <ServerErrorAlert message={serverError} />
      <div className="flex flex-col gap-5">{children}</div>
    </motion.form>
  )
}

// Un bloc du formulaire (champ, case à cocher…) qui entre dans la cascade.
export function FormItem({ children }: { children: React.ReactNode }) {
  return <motion.div variants={itemVariants}>{children}</motion.div>
}

// Bouton d'envoi : entre dans la cascade, réagit au survol et à l'appui, affiche un
// indicateur et `pendingLabel` pendant l'envoi.
export function SubmitButton({
  isSubmitting,
  pendingLabel,
  children,
}: {
  isSubmitting: boolean
  pendingLabel: string
  children: React.ReactNode
}) {
  return (
    <MotionButton
      type="submit"
      variants={itemVariants}
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      disabled={isSubmitting}
      className="h-11 w-full rounded-md text-sm font-semibold"
    >
      {isSubmitting && <LoaderSpinner />}
      {isSubmitting ? pendingLabel : children}
    </MotionButton>
  )
}
