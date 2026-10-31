"use client"

import { HomeIcon } from "lucide-react"
import Link from "next/link"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"

// L'éditeur charge un bien à modifier : le stepper, la carte de l'étape, l'aperçu et la barre d'action en
// squelettes, à la place où ils apparaîtront (la mise en page ne saute pas).
export function PropertyEditorSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <Skeleton className="h-13.5 rounded-[14px] bg-lux-cream/8" />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_376px]">
        <Skeleton className="h-105 rounded-[14px] bg-lux-cream/8" />
        <Skeleton className="h-122.5 rounded-[14px] bg-lux-cream/8" />
      </div>
      <div className="flex justify-between">
        <Skeleton className="h-4 w-72 bg-lux-cream/8" />
        <Skeleton className="h-9 w-56 rounded-[10px] bg-lux-cream/8" />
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
        href={APP_PAGES.manageProperties.path}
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
