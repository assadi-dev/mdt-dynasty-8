"use client"

import { HomeIcon, PlusIcon } from "lucide-react"
import Link from "next/link"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { buttonVariants } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"

import type { PropertyAbilities } from "../types/property"

// La page Biens. La liste n'est pas encore dessinée dans la maquette : la page ne porte que le
// lien vers l'éditeur de bien, sous un état vide. Le titre et le fil d'Ariane sont affichés par la
// topbar du shell (cf. layout).
//
// « Ajouter un bien » est un lien (il change de page), pas un bouton : `buttonVariants` donne à
// un `Link` l'aspect d'un `Button`. On n'écrit pas `<Button render={<Link />}>` : Base UI pose
// `role="button"` sur le bouton, ce qui masquerait le rôle « lien » de l'ancre
// (cf. https://ui.shadcn.com/docs/components/base/button#as-link).
export function PropertiesPageClient({
  abilities,
}: {
  abilities: PropertyAbilities
}) {
  return (
    <Reveal className="flex flex-col gap-5">
      {abilities.canCreate ? (
        <RevealItem className="flex sm:justify-end">
          <Link
            href={APP_PAGES.propertiesEditor.path}
            className={buttonVariants({
              className:
                "h-[38px] flex-1 gap-2 rounded-[10px] px-3.5 text-[13.5px] font-semibold sm:flex-none sm:px-4",
            })}
          >
            <PlusIcon className="size-4" />
            {PROPERTY.button.create}
          </Link>
        </RevealItem>
      ) : null}

      <RevealItem>
        <ListEmpty
          icon={HomeIcon}
          title={PROPERTY.list.emptyTitle}
          description={PROPERTY.list.emptyDescription}
        />
      </RevealItem>
    </Reveal>
  )
}
