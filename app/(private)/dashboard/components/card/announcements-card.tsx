"use client"

import { MegaphoneIcon } from "lucide-react"
import { useReducedMotion } from "motion/react"

import { DASHBOARD } from "@/constants/dashboard"

import { riseIn } from "./card-motion"
import { DashboardCard } from "./dashboard-card"

const TEXTS = DASHBOARD.announcements

// La vidéo d'attente (`public/videos/waiting.mp4`).
const WAITING_VIDEO = "/videos/waiting.mp4"

// « Annonces » (maquette `Z2EHbD`). La page des annonces n'existe pas encore (ni table, ni droits) : la carte
// montre une vidéo d'attente à la place de la liste. Muette, en boucle et sans commandes, elle est décorative ;
// sous `prefers-reduced-motion`, elle reste sur sa première image. Son cadre a le ratio 16:9 de la vidéo : elle
// s'affiche en entier, et la carte est aussi haute que sa largeur le demande. Le jour où les annonces existent, la liste de la
// maquette (une ligne par annonce, la pastille des nouvelles, « Voir toutes les annonces ») remplace la vidéo.
export function AnnouncementsCard() {
  const reduceMotion = useReducedMotion()

  return (
    <DashboardCard {...riseIn(0)} aria-labelledby="announcements-title">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/16 text-gold"
          >
            <MegaphoneIcon className="size-4" />
          </span>
          <h2
            id="announcements-title"
            className="truncate text-[15px] leading-[18px] font-semibold text-foreground"
          >
            {TEXTS.title}
          </h2>
        </div>
        <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-wide text-primary-foreground uppercase">
          {TEXTS.soon}
        </span>
      </div>

      <div className="dark relative aspect-video w-full overflow-hidden rounded-[10px] bg-background">
        <video
          aria-hidden="true"
          tabIndex={-1}
          src={WAITING_VIDEO}
          muted
          playsInline
          preload="auto"
          autoPlay={!reduceMotion}
          loop={!reduceMotion}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </DashboardCard>
  )
}
