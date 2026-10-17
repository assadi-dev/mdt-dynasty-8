"use client"

import { CheckIcon, FileTextIcon, PhoneIcon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"

import { CLIENT } from "@/constants/client"
import { LIST } from "@/constants/list"
import { APP_PAGES } from "@/core/page-and-routes"
import type { Client } from "@/features/clients/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toContractsLabel, toFullName } from "../../services/clients.utils"
import { ClientAvatar, StatusBadge } from "./client-badges"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 12
const CARD_STAGGER = 0.04

// La carte de la maquette : médaillon de 52 px, « Prénom Nom » et pastille de statut sur la
// première ligne, téléphone et contrats sur la seconde. Hors du mode sélection, c'est un lien vers
// la fiche du client ; en mode sélection, un bouton qui coche la carte.
const CARD =
  "flex w-full items-center gap-3.5 rounded-[14px] border p-4 text-left transition-colors duration-200 outline-none focus-visible:shadow-lux-focus"

function ClientCardBody({ client }: { client: Client }) {
  const { contractCount } = client

  return (
    <>
      <ClientAvatar client={client} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span
            title={toFullName(client)}
            className={cn(
              "min-w-0 flex-1 truncate text-[14.5px] font-semibold",
              client.isDead ? "text-lux-muted" : "text-lux-cream"
            )}
          >
            {toFullName(client)}
          </span>
          <StatusBadge isDead={client.isDead} />
        </div>
        <div className="flex items-center gap-1.5 text-[12.5px] text-lux-muted">
          <PhoneIcon aria-hidden="true" className="size-3 shrink-0" />
          <span className="truncate">
            {client.phone || CLIENT.card.noPhone}
          </span>
          {contractCount === undefined ? null : (
            <>
              <span aria-hidden="true">•</span>
              <FileTextIcon aria-hidden="true" className="size-3 shrink-0" />
              <span className="whitespace-nowrap">
                {toContractsLabel(contractCount)}
              </span>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export function ClientCard({
  client,
  index,
  selecting,
  selected,
  onToggleSelect,
}: {
  client: Client
  // Rang dans la page, pour l'ordre d'entrée.
  index: number
  // Le mode sélection est actif : la carte se coche au lieu d'ouvrir la fiche.
  selecting: boolean
  selected: boolean
  onToggleSelect: (client: Client) => void
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
    >
      {selecting ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={`${LIST.selection.select} ${toFullName(client)}`}
          onClick={() => onToggleSelect(client)}
          className={cn(
            CARD,
            "cursor-pointer",
            selected
              ? "border-lux-gold/50 bg-lux-gold/8"
              : "border-lux-cream/12 bg-lux-surface-1 hover:border-lux-gold/40"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors",
              selected
                ? "border-lux-gold bg-lux-gold text-lux-ink"
                : "border-lux-cream/30"
            )}
          >
            {selected ? <CheckIcon className="size-3.5" /> : null}
          </span>
          <ClientCardBody client={client} />
        </button>
      ) : (
        <Link
          href={APP_PAGES.client(client.id).path}
          className={cn(
            CARD,
            "border-lux-cream/12 bg-lux-surface-1 hover:border-lux-gold/40 hover:shadow-lux-gold"
          )}
        >
          <ClientCardBody client={client} />
        </Link>
      )}
    </motion.li>
  )
}
