"use client"

import { BellIcon, MegaphoneIcon } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { DASHBOARD } from "@/constants/dashboard"

import { useFetchAnnouncements } from "../../hooks/use-fetch-announcements"
import { formatAgo, pluralize } from "../../services/dashboard.utils"
import type { AnnouncementKind } from "../../types/announcements"
import { riseIn } from "./card-motion"
import { CardError, DashboardCard } from "./dashboard-card"

const TEXTS = DASHBOARD.announcements

const ICONS = {
  megaphone: MegaphoneIcon,
  bell: BellIcon,
} as const satisfies Record<AnnouncementKind, typeof MegaphoneIcon>

const SKELETON_ROWS = 2

// « Annonces » (maquette `Z2EHbD`) : la pastille des nouvelles, puis une ligne par annonce, la plus récente
// d'abord. Les données sont simulées (`mocks/announcements.mock.ts`). Le lien « Voir toutes les annonces » de la
// maquette n'existe pas encore : aucune page ne l'accueille.
export function AnnouncementsCard() {
  const { data, isError, refetch } = useFetchAnnouncements()
  const newCount = data?.filter((announcement) => announcement.isNew).length

  return (
    <DashboardCard
      {...riseIn(0)}
      aria-labelledby="announcements-title"
      aria-busy={!data && !isError}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-lux-gold/16 text-lux-gold"
          >
            <MegaphoneIcon className="size-4" />
          </span>
          <h2
            id="announcements-title"
            className="truncate text-[15px] leading-[18px] font-semibold text-lux-cream"
          >
            {TEXTS.title}
          </h2>
        </div>
        {newCount ? (
          <span className="shrink-0 rounded-full bg-lux-gold px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-wide text-lux-ink uppercase">
            {newCount} {pluralize(newCount, TEXTS.new)}
          </span>
        ) : null}
      </div>

      {isError ? (
        <CardError onRetry={() => refetch()} />
      ) : data?.length === 0 ? (
        <p className="text-sm text-lux-muted">{TEXTS.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data === undefined
            ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <li key={index} aria-hidden="true">
                  <Skeleton className="h-14 w-full rounded-[10px] bg-lux-cream/8" />
                </li>
              ))
            : data.map((announcement) => {
                const Icon = ICONS[announcement.kind]
                return (
                  <li
                    key={announcement.id}
                    className="flex items-center gap-3 rounded-[10px] bg-lux-ink p-3"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-lux-surface-1 text-lux-gold-soft"
                    >
                      <Icon className="size-[15px]" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate text-[12.5px] leading-[15px] font-semibold text-lux-cream">
                        {announcement.title}
                      </p>
                      <p className="truncate text-[11px] leading-[13px] text-lux-muted">
                        {announcement.message}
                      </p>
                    </div>
                    <time
                      dateTime={announcement.createdAt.toISOString()}
                      className="shrink-0 text-[10.5px] leading-[13px] text-lux-muted"
                    >
                      {formatAgo(announcement.createdAt)}
                    </time>
                  </li>
                )
              })}
        </ul>
      )}
    </DashboardCard>
  )
}
