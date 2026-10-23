import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

// Le libellé d'un champ : le texte, puis l'astérisque d'un champ obligatoire (décoratif : c'est
// `aria-required` du champ qui le dit aux technologies d'assistance), et à droite, si besoin,
// un complément (le compteur « 39 / 50 » d'un texte limité).
//
// Avec `htmlFor`, c'est un `<label>` lié au champ (cliquer dessus le focalise). Sans, un simple
// texte : le libellé d'un groupe (cartes-choix, boutons radio), que `aria-labelledby` relie.
export function FieldLabel({
  htmlFor,
  id,
  required,
  addon,
  className,
  requiredClassName,
  children,
}: {
  htmlFor?: string
  id?: string
  required?: boolean
  addon?: React.ReactNode
  className?: string
  // Couleur de l'astérisque (l'or du thème, par exemple).
  requiredClassName?: string
  children: React.ReactNode
}) {
  const star = required ? (
    <span
      aria-hidden="true"
      className={cn(
        // Le `<label>` est un conteneur flex dont l'écart est réglé plus bas (3 px) ; le texte
        // d'un groupe, lui, est en ligne et prend une marge.
        !htmlFor && "ml-[3px]",
        requiredClassName ?? "text-destructive"
      )}
    >
      *
    </span>
  ) : null

  // Le texte reste un enfant direct du `<label>` : les classes et les requêtes qui visent le libellé
  // (formulaires d'authentification, tests) retrouvent le même élément qu'avant l'astérisque.
  const label = htmlFor ? (
    <Label id={id} htmlFor={htmlFor} className={cn("gap-[3px]", className)}>
      {children}
      {star}
    </Label>
  ) : (
    <span id={id} className={cn("text-sm leading-none font-medium", className)}>
      {children}
      {star}
    </span>
  )

  if (!addon) return label
  return (
    <div className="flex items-center justify-between gap-3">
      {label}
      {addon}
    </div>
  )
}
