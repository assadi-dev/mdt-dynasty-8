"use client"

import { BookmarkXIcon } from "lucide-react"
import Link from "next/link"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { LINK } from "@/constants/link"
import { APP_PAGES } from "@/core/page-and-routes"

// Le lien charge : la barre et la page en squelettes, à la place où elles apparaîtront.
export function LinkBrowserSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-xl border border-lux-cream/12 bg-lux-surface-1"
    >
      <div className="flex items-center gap-1.5 border-b border-lux-cream/12 px-2.5 py-2">
        <Skeleton className="size-8 rounded-lg bg-lux-cream/8" />
        <Skeleton className="size-8 rounded-lg bg-lux-cream/8" />
        <Skeleton className="size-8 rounded-lg bg-lux-cream/8" />
        <Skeleton className="h-[34px] flex-1 rounded-[9px] bg-lux-cream/8" />
        <Skeleton className="h-8 w-28 rounded-lg bg-lux-cream/8" />
      </div>
      <Skeleton className="flex-1 rounded-none bg-lux-cream/4" />
    </div>
  )
}

// Le lien n'existe pas (ou plus : un collègue l'a supprimé), ou c'est le lien personnel de quelqu'un
// d'autre : un message et le retour à la liste.
export function LinkNotFound() {
  return (
    <ListEmpty
      icon={BookmarkXIcon}
      title={LINK.browser.notFound.title}
      description={LINK.browser.notFound.description}
    >
      <Link
        href={APP_PAGES.links.path}
        className="inline-flex h-9 items-center rounded-md border border-lux-gold/50 px-4 text-sm font-medium text-lux-gold transition-colors outline-none hover:bg-lux-gold/12 hover:text-lux-gold-soft focus-visible:shadow-lux-focus"
      >
        {LINK.browser.backToList}
      </Link>
    </ListEmpty>
  )
}
