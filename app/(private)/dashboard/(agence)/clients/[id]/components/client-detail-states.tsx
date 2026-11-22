"use client"

import { UserXIcon } from "lucide-react"
import Link from "next/link"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Skeleton } from "@/components/ui/skeleton"
import { CLIENT } from "@/constants/client"
import { APP_PAGES } from "@/core/page-and-routes"

// La fiche charge : la carte profil et la grille de contrats en squelettes, à la place où elles
// apparaîtront (la mise en page ne saute pas).
export function ClientDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]"
    >
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-foreground/12 bg-card p-7">
        <Skeleton className="size-24 rounded-full bg-foreground/8" />
        <Skeleton className="h-6 w-40 bg-foreground/8" />
        <Skeleton className="h-6 w-20 rounded-full bg-foreground/8" />
        <div className="grid w-full grid-cols-2 gap-3">
          <Skeleton className="h-[61px] rounded-[10px] bg-foreground/8" />
          <Skeleton className="h-[61px] rounded-[10px] bg-foreground/8" />
          <Skeleton className="col-span-2 h-[61px] rounded-[10px] bg-foreground/8" />
        </div>
        <Skeleton className="h-[42px] w-full rounded-[10px] bg-foreground/8" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-[34px] w-80 rounded-[10px] bg-foreground/8" />
        <Skeleton className="h-6 w-28 bg-foreground/8" />
        <Skeleton className="h-[38px] w-full rounded-[10px] bg-foreground/8" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-[188px] rounded-[14px] bg-foreground/8" />
          <Skeleton className="h-[188px] rounded-[14px] bg-foreground/8" />
        </div>
      </div>
    </div>
  )
}

// Le client n'existe pas (ou plus : un collègue l'a supprimé) : un message et le retour à la liste.
export function ClientNotFound() {
  return (
    <ListEmpty
      icon={UserXIcon}
      title={CLIENT.detail.notFound.title}
      description={CLIENT.detail.notFound.description}
    >
      <Link
        href={APP_PAGES.clients.path}
        className="inline-flex h-9 items-center rounded-md border border-primary/50 px-4 text-sm font-medium text-gold transition-colors outline-none hover:bg-primary/12 hover:text-gold-soft focus-visible:shadow-lux-focus"
      >
        {CLIENT.detail.back}
      </Link>
    </ListEmpty>
  )
}
