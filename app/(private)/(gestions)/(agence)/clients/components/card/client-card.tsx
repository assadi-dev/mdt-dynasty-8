"use client"

import { PhoneIcon } from "lucide-react"
import { motion } from "motion/react"

import { Checkbox } from "@/components/ui/checkbox"
import { CLIENT } from "@/constants/client"
import { LIST } from "@/constants/list"
import type { Client } from "@/features/clients/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toFullName, toShortDate } from "../../services/clients.utils"
import type { ClientAbilities } from "../../types/client"
import { ClientAvatar, GenderBadge, StatusBadge } from "./client-badges"
import {
  ClientCardActions,
  type ClientCardActionHandlers,
} from "./client-card-actions"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 12
const CARD_STAGGER = 0.04

// Une carte de la liste. Elle entre par un fondu et un léger glissement, en cascade avec ses
// voisines (sous `prefers-reduced-motion`, `MotionConfig` ne laisse que le fondu). Au survol :
// liseré et halo or, et la case de sélection apparaît.
export function ClientCard({
  client,
  index,
  abilities,
  selected,
  selectionActive,
  onToggleSelect,
  ...handlers
}: ClientCardActionHandlers & {
  client: Client
  // Rang dans la page, pour l'ordre d'entrée.
  index: number
  abilities: Pick<ClientAbilities, "canUpdate" | "canDelete">
  selected: boolean
  // Au moins une carte est cochée : toutes montrent leur case, pour cocher la suivante.
  selectionActive: boolean
  onToggleSelect: (client: Client) => void
}) {
  const fullName = toFullName(client)

  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
      data-selected={selected ? "" : undefined}
      className={cn(
        "group relative flex flex-col gap-4 rounded-2xl border p-5 transition-[border-color,box-shadow,background-color] duration-200",
        selected
          ? "border-lux-gold/50 bg-lux-gold/8"
          : "border-lux-cream/12 bg-lux-surface-1 focus-within:border-lux-gold/40 hover:border-lux-gold/40 hover:shadow-lux-gold"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <ClientAvatar client={client} />
        <div className="flex items-center gap-1.5">
          {abilities.canDelete ? (
            <Checkbox
              aria-label={`${LIST.selection.select} ${fullName}`}
              checked={selected}
              onCheckedChange={() => onToggleSelect(client)}
              className={cn(
                "border-lux-cream/30 bg-transparent transition-opacity dark:bg-transparent",
                selected || selectionActive
                  ? "opacity-100"
                  : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
              )}
            />
          ) : null}
          <ClientCardActions
            client={client}
            abilities={abilities}
            {...handlers}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <h3
          title={fullName}
          className={cn(
            "truncate text-base font-semibold",
            client.isDead ? "text-lux-text-dim" : "text-lux-cream"
          )}
        >
          {fullName}
        </h3>
        <div className="flex flex-wrap gap-2">
          <StatusBadge isDead={client.isDead} />
          <GenderBadge gender={client.gender} />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-lux-cream/12 pt-3.5">
        <span
          className={cn(
            "inline-flex min-w-0 items-center gap-1.5 rounded-full border border-lux-cream/12 bg-lux-cream/8 px-2.5 py-1 text-xs",
            client.phone ? "text-lux-text-soft" : "text-lux-text-dim"
          )}
        >
          <PhoneIcon
            aria-hidden="true"
            className="size-3 shrink-0 text-lux-gold"
          />
          <span className={cn("truncate", client.phone && "font-mono")}>
            {client.phone || CLIENT.card.noPhone}
          </span>
        </span>
        <span className="shrink-0 text-xs text-lux-text-dim tabular-nums">
          {CLIENT.card.addedOn} {toShortDate(client.createdAt)}
        </span>
      </div>
    </motion.li>
  )
}
