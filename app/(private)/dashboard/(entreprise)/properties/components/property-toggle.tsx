"use client"

import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"
import { cn } from "@/lib/utils"

import { usePropertyMutation } from "../hooks/use-property-mutation"

// L'interrupteur de la maquette `ohrcM` : 34 × 20, or quand il est activé (rond `lux-ink` à droite), fond
// `lux-cream/12` et rond `lux-muted` à gauche sinon.
const SWITCH =
  "data-[size=default]:h-5 data-[size=default]:w-[34px] data-checked:bg-primary data-unchecked:bg-foreground/12 dark:data-unchecked:bg-foreground/12 *:data-unchecked:bg-muted-foreground dark:*:data-unchecked:bg-muted-foreground"

// La bulle : fond crème, rayon 8, 240 px ; un titre (état), puis le texte (l'état, puis l'action).
// `` donne sa couleur à la flèche (la bulle s'affiche dans un portail, hors du thème), mais il pose
// aussi `background-color` et `color` hors de toute couche CSS, ce qui l'emporte sur `bg-foreground` /
// `text-background` du composant : le fond et le texte sont donc imposés (`!`).
const BUBBLE =
  "w-60 max-w-60 flex-col items-start gap-0.5 rounded-lg bg-foreground! px-[11px] py-2 text-background!"

// « Disponible » ou « En ligne » d'un bien : un interrupteur qui bascule la valeur (`PATCH /property/[id]`
// avec ce seul champ). Pendant la requête, il montre la valeur demandée ; si l'API refuse (409 : pas de
// photo pour mettre en ligne), il revient à celle du bien et le toast dit pourquoi. Une bulle, au survol et
// au focus, dit l'état puis l'action (sans le droit de modifier : l'état seul, l'interrupteur est grisé).
export function PropertyToggle({
  property,
  field,
  canUpdate,
  className,
}: {
  property: Property
  field: "isAvailable" | "isOnline"
  canUpdate: boolean
  // Pour réduire l'interrupteur dans un petit gabarit (le pied d'une carte sur smartphone).
  className?: string
}) {
  const { toggle } = usePropertyMutation()
  const texts = PROPERTY.toggle[field === "isOnline" ? "online" : "available"]
  // On ne déclenche que depuis la valeur du bien : la valeur demandée est donc l'inverse.
  const checked = toggle.isPending ? !property[field] : property[field]
  const bubble = texts[checked ? "on" : "off"]

  function change(next: boolean) {
    if (toggle.isPending) return
    toggle.mutate(
      field === "isOnline"
        ? { id: property.id, isOnline: next }
        : { id: property.id, isAvailable: next }
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Switch
            checked={checked}
            onCheckedChange={change}
            disabled={!canUpdate}
            aria-label={`${texts.label} : ${property.name}`}
            aria-busy={toggle.isPending}
            className={cn(SWITCH, className)}
          />
        }
      />
      <TooltipContent side="top" className={BUBBLE}>
        <span className="text-xs font-semibold">{bubble.title}</span>
        <span className="text-[11.5px] text-background/75">
          {canUpdate ? `${bubble.state} ${bubble.action}` : bubble.state}
        </span>
      </TooltipContent>
    </Tooltip>
  )
}
