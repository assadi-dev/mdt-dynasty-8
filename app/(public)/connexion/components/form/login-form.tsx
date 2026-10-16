"use client"

import { Loader2Icon } from "lucide-react"
import {
  motion,
  useAnimate,
  useReducedMotion,
  type Variants,
} from "motion/react"
import { useEffect } from "react"
import { Controller } from "react-hook-form"

import { InputField } from "@/components/Inputs/input-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { EASE_OUT } from "@/lib/animation"

import { useLoginForm } from "../../hooks/use-login-form"
import { FORM_REVEAL_DELAY, FORM_STAGGER } from "../../services/animation"
import { ServerErrorAlert } from "./server-error-alert"

// Habillage « lux » des champs de cette page : `InputField` reste neutre, on lui passe
// les classes du thème (input h-44, label crème, erreur corail lisible sur fond sombre).
const LUX_FIELD = {
  className:
    "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1",
  labelClassName: "text-lux-text-soft",
  errorClassName: "text-lux-alert-soft",
}

const MotionButton = motion.create(Button)

// Chaque champ est un `item` : le formulaire les révèle l'un après l'autre.
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
}

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const { form, onSubmit, serverError } = useLoginForm(callbackUrl)
  const { isSubmitting } = form.formState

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

      <div className="flex flex-col gap-5">
        <motion.div variants={itemVariants}>
          <InputField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="prenom.nom@dynasty8.us"
            {...LUX_FIELD}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <InputField
            control={form.control}
            name="password"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••••••"
            {...LUX_FIELD}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <Controller
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <Label className="w-fit cursor-pointer gap-2.5 text-lux-text-soft">
                <Checkbox
                  name={field.name}
                  ref={field.ref}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                  className="border-lux-cream/30"
                />
                Se souvenir de moi
              </Label>
            )}
          />
        </motion.div>

        <MotionButton
          type="submit"
          variants={itemVariants}
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          disabled={isSubmitting}
          className="h-11 w-full rounded-md text-sm font-semibold"
        >
          {isSubmitting && <Loader2Icon className="animate-spin" />}
          {isSubmitting ? "Connexion…" : "Se connecter"}
        </MotionButton>
      </div>
    </motion.form>
  )
}
