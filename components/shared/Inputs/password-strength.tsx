import { CheckIcon } from "lucide-react"

import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy"
import { cn } from "@/lib/utils"

// Jauge et liste de règles sous un champ « nouveau mot de passe ». INDICATIF : seule la
// longueur minimale (`lib/password-policy.ts`) est exigée par le serveur et par le schéma
// du formulaire ; majuscule, chiffre et caractère spécial n'aident qu'à choisir un mot de
// passe plus solide et ne bloquent jamais l'envoi.

export type PasswordRuleKey = "length" | "uppercase" | "digit" | "special"

export type PasswordRule = {
  key: PasswordRuleKey
  label: string
  passed: boolean
}

export type PasswordStrengthLevel =
  "empty" | "weak" | "fair" | "good" | "strong"

const RULES: {
  key: PasswordRuleKey
  label: string
  test: (p: string) => boolean
}[] = [
  {
    key: "length",
    label: `${MIN_PASSWORD_LENGTH} caractères minimum`,
    test: (password) => password.length >= MIN_PASSWORD_LENGTH,
  },
  { key: "uppercase", label: "Une majuscule", test: (p) => /\p{Lu}/u.test(p) },
  { key: "digit", label: "Un chiffre", test: (p) => /\p{Nd}/u.test(p) },
  {
    key: "special",
    label: "Un caractère spécial",
    // Ni lettre, ni chiffre, ni espace.
    test: (p) => /[^\p{L}\p{N}\s]/u.test(p),
  },
]

const LEVELS: Record<Exclude<PasswordStrengthLevel, "empty">, string> = {
  weak: "Faible",
  fair: "Moyen",
  good: "Bon",
  strong: "Robuste",
}

const LEVEL_BY_PASSED_RULES: Exclude<PasswordStrengthLevel, "empty">[] = [
  "weak",
  "weak",
  "fair",
  "good",
  "strong",
]

// `score` : de 0 à 4 barres allumées. Sous la longueur minimale le mot de passe est refusé
// par le serveur, donc la jauge ne dépasse pas « Faible » même s'il coche les autres règles.
export function getPasswordStrength(password: string) {
  const rules: PasswordRule[] = RULES.map(({ key, label, test }) => ({
    key,
    label,
    passed: test(password),
  }))
  if (password === "") {
    return { level: "empty" as const, label: "", score: 0, rules }
  }
  const lengthOk = rules[0].passed
  const passed = rules.filter((rule) => rule.passed).length
  const level = lengthOk ? LEVEL_BY_PASSED_RULES[passed] : "weak"
  const score = lengthOk ? Math.max(passed, 1) : 1
  return { level, label: LEVELS[level], score, rules }
}

const BAR_COUNT = RULES.length

const BAR_COLOR: Record<PasswordStrengthLevel, string> = {
  empty: "bg-lux-cream/12",
  weak: "bg-lux-alert",
  fair: "bg-lux-gold/60",
  good: "bg-lux-gold",
  strong: "bg-lux-gold-soft",
}

export function PasswordStrength({
  password,
  className,
}: {
  password: string
  className?: string
}) {
  const { level, label, score, rules } = getPasswordStrength(password)

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-3">
        <div
          role="meter"
          aria-label="Robustesse du mot de passe"
          aria-valuemin={0}
          aria-valuemax={BAR_COUNT}
          aria-valuenow={score}
          aria-valuetext={label || "Non renseigné"}
          className="flex flex-1 gap-1.5"
        >
          {Array.from({ length: BAR_COUNT }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-300",
                index < score ? BAR_COLOR[level] : BAR_COLOR.empty
              )}
            />
          ))}
        </div>
        <span
          aria-live="polite"
          className="min-w-14 text-right text-xs font-medium text-lux-text-soft"
        >
          {label}
        </span>
      </div>

      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.key}
            data-passed={rule.passed}
            className={cn(
              "flex items-center gap-2 text-xs transition-colors",
              rule.passed ? "text-lux-text-soft" : "text-lux-text-dim"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                rule.passed
                  ? "border-lux-gold bg-lux-gold text-lux-ink"
                  : "border-lux-cream/20"
              )}
            >
              {rule.passed ? (
                <CheckIcon className="size-2.5" strokeWidth={3} />
              ) : null}
            </span>
            {rule.label}
            <span className="sr-only">
              {rule.passed ? " : validé" : " : à remplir"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
