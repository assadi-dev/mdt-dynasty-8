"use client"

import { HomeIcon } from "lucide-react"
import Link from "next/link"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"

// L'éditeur charge un bien à modifier : les deux groupes de champs en squelettes, à la place où ils
// apparaîtront (la mise en page ne saute pas).
export function PropertyEditorSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-7">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-3 w-24 bg-lux-cream/8" />
        <Skeleton className="h-[68px] rounded-md bg-lux-cream/8" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-[68px] rounded-md bg-lux-cream/8" />
          <Skeleton className="h-[68px] rounded-md bg-lux-cream/8" />
        </div>
        <Skeleton className="h-[68px] rounded-md bg-lux-cream/8" />
      </div>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-3 w-24 bg-lux-cream/8" />
        <Skeleton className="h-36 rounded-md bg-lux-cream/8" />
        <Skeleton className="h-[68px] rounded-md bg-lux-cream/8" />
      </div>
    </div>
  )
}

// Le bien n'existe pas (ou plus : un collègue l'a supprimé) : un message et le retour à la liste.
export function PropertyNotFound() {
  return (
    <ListEmpty
      icon={HomeIcon}
      title={PROPERTY.editor.notFound.title}
      description={PROPERTY.editor.notFound.description}
    >
      <Link
        href={APP_PAGES.properties.path}
        className={buttonVariants({
          variant: "outline",
          className:
            "h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12",
        })}
      >
        {PROPERTY.button.back}
      </Link>
    </ListEmpty>
  )
}
