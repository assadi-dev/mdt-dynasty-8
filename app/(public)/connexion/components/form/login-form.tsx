"use client"

import { EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react"
import {
  motion,
  useAnimate,
  useReducedMotion,
  type Variants,
} from "motion/react"
import { useEffect, useState } from "react"
import { Controller } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { useLoginForm } from "../../hooks/use-login-form"
import {
  EASE_OUT,
  FORM_REVEAL_DELAY,
  FORM_STAGGER,
} from "../../services/animation"
import { FieldError } from "./field-error"
import { ServerErrorAlert } from "./server-error-alert"

const FIELD_CLASS =
  "h-11 rounded-md border-lux-cream/12 bg-lux-surface-1 px-3.5 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1"

const MotionButton = motion.create(Button)

// Chaque champ est un `item` : le formulaire les révèle l'un après l'autre.
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
}

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const { form, onSubmit, serverError } = useLoginForm(callbackUrl)
  const [showPassword, setShowPassword] = useState(false)
  const { errors, isSubmitting } = form.formState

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
        <motion.div variants={itemVariants} className="flex flex-col gap-2">
          <Label htmlFor="email" className="text-lux-text-soft">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="prenom.nom@dynasty8.us"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={FIELD_CLASS}
            {...form.register("email")}
          />
          <FieldError id="email-error" message={errors.email?.message} />
        </motion.div>

        <motion.div variants={itemVariants} className="flex flex-col gap-2">
          <Label htmlFor="password" className="text-lux-text-soft">
            Mot de passe
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••••••"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={`${FIELD_CLASS} pr-11`}
              {...form.register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={
                showPassword
                  ? "Masquer le mot de passe"
                  : "Afficher le mot de passe"
              }
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 text-lux-text-dim hover:bg-transparent hover:text-lux-cream"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </Button>
          </div>
          <FieldError id="password-error" message={errors.password?.message} />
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
