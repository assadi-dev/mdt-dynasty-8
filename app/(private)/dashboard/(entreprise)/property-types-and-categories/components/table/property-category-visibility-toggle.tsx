"use client"

import { Switch } from "@/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

import { usePropertyCategoryMutation } from "../../hooks/use-property-category-mutation"

// Le même interrupteur que ceux de la page Biens (maquette `ohrcM`) : 34 × 20, or quand il est activé, fond
// `lux-cream/12` et rond `lux-muted` à gauche sinon.
const SWITCH =
  "data-[size=default]:h-5 data-[size=default]:w-[34px] data-checked:bg-primary data-unchecked:bg-foreground/12 dark:data-unchecked:bg-foreground/12 *:data-unchecked:bg-muted-foreground dark:*:data-unchecked:bg-muted-foreground"

// La bulle, comme celle des interrupteurs de la page Biens : fond crème, un titre (l'état), puis le texte
// (l'état, puis l'action). Elle s'affiche dans un portail, hors du thème : le fond et le texte sont imposés.
const BUBBLE =
  "w-60 max-w-60 flex-col items-start gap-0.5 rounded-lg bg-foreground! px-[11px] py-2 text-background!"

// « Visible dans le catalogue » d'une catégorie : un interrupteur, centré dans sa colonne, qui bascule la valeur
// (`PATCH /property-category/[id]` avec ce seul champ). L'état se lit à la position du rond, à la bulle (au
// survol et au focus) et au rôle `switch` (`aria-checked`) ; il n'est pas écrit à côté. Pendant la requête, il
// montre la valeur demandée ; si l'API refuse, il revient à celle de la catégorie et le toast dit pourquoi. Sans
// le droit de modifier, l'interrupteur est grisé : l'état seul se lit.
export function PropertyCategoryVisibilityToggle({
  category,
  canUpdate,
}: {
  category: PropertyCategory
  canUpdate: boolean
}) {
  const { toggleVisibility } = usePropertyCategoryMutation()
  // On ne déclenche que depuis la valeur de la catégorie : la valeur demandée est donc l'inverse.
  const checked = toggleVisibility.isPending
    ? !category.isVisible
    : category.isVisible
  const bubble = PROPERTY_CATEGORY.toggle[checked ? "on" : "off"]

  function change(next: boolean) {
    if (toggleVisibility.isPending) return
    toggleVisibility.mutate({ id: category.id, isVisible: next })
  }

  return (
    <div className="flex justify-center">
      <Tooltip>
        <TooltipTrigger
          render={
            <Switch
              checked={checked}
              onCheckedChange={change}
              disabled={!canUpdate}
              aria-label={`${PROPERTY_CATEGORY.toggle.label} : ${category.name}`}
              aria-busy={toggleVisibility.isPending}
              className={SWITCH}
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
    </div>
  )
}
