import { cn } from "@/lib/utils"

type Step = { id: number; label: string }

// Progression d'un formulaire en étapes : une barre par étape (or une fois atteinte) et son
// nom dessous. Un texte annoncé aux lecteurs d'écran donne l'étape à chaque changement.
export function StepIndicator({
  steps,
  current,
}: {
  steps: readonly Step[]
  current: number
}) {
  const active = steps.find((step) => step.id === current)

  return (
    <div>
      <ol className="flex gap-2">
        {steps.map((step) => (
          <li
            key={step.id}
            aria-current={step.id === current ? "step" : undefined}
            className="flex flex-1 flex-col gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-1 rounded-full transition-colors duration-300",
                step.id <= current ? "bg-lux-gold" : "bg-lux-cream/12"
              )}
            />
            <span
              className={cn(
                "text-xs transition-colors",
                step.id === current
                  ? "font-medium text-lux-cream"
                  : "text-lux-text-dim"
              )}
            >
              {step.id}. {step.label}
            </span>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        Étape {current} sur {steps.length}
        {active ? ` : ${active.label}` : ""}
      </p>
    </div>
  )
}
