"use client"

import {
  CheckIcon,
  FileTextIcon,
  FolderIcon,
  PhoneIcon,
  type LucideIcon,
} from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { Fragment } from "react"

import { CLIENT } from "@/constants/client"
import { LIST } from "@/constants/list"
import { APP_PAGES } from "@/core/page-and-routes"
import type { Client } from "@/features/clients/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"
import { toFullName } from "@/lib/full-name"

import {
  toContractsLabel,
  toDocumentsLabel,
} from "../../services/clients.utils"
import { ClientAvatar, StatusBadge } from "./client-badges"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 12
const CARD_STAGGER = 0.04

// La carte de la maquette : médaillon de 52 px, « Prénom Nom » et pastille de statut sur la
// première ligne, le téléphone seul sur la deuxième, les contrats et les documents sur la
// troisième. Hors du mode sélection, c'est un lien vers la fiche du client ; en mode sélection, un
// bouton qui coche la carte.
// Mobile (sous `sm`) : deux cartes par ligne, dont le contenu s'empile et se centre (médaillon, nom,
// pastille, téléphone, contrats, documents) ; à partir de `sm`, la carte de la maquette, en ligne.
const CARD =
  "relative flex w-full flex-col items-center gap-3 rounded-[14px] border p-4 text-center transition-colors duration-200 outline-none focus-visible:shadow-lux-focus sm:flex-row sm:gap-3.5 sm:text-left"

type CardCount = { key: string; icon: LucideIcon; label: string }

function ClientCardBody({ client }: { client: Client }) {
  const { contractCount, documentCount } = client
  // Un compteur absent (la donnée viendra d'une autre feature) n'est pas affiché.
  const counts: CardCount[] = []
  if (contractCount !== undefined) {
    counts.push({
      key: "contracts",
      icon: FileTextIcon,
      label: toContractsLabel(contractCount),
    })
  }
  if (documentCount !== undefined) {
    counts.push({
      key: "documents",
      icon: FolderIcon,
      label: toDocumentsLabel(documentCount),
    })
  }

  return (
    <>
      <ClientAvatar client={client} />
      <div className="flex w-full min-w-0 flex-col items-center gap-1.5 text-[12.5px] sm:flex-1 sm:items-stretch">
        <div className="flex w-full min-w-0 flex-col items-center gap-1.5 sm:flex-row sm:gap-2">
          <span
            title={toFullName(client)}
            className={cn(
              "max-w-full min-w-0 truncate text-[14.5px] font-semibold sm:flex-1",
              client.isDead ? "text-muted-foreground" : "text-foreground"
            )}
          >
            {toFullName(client)}
          </span>
          <StatusBadge isDead={client.isDead} />
        </div>
        <span className="flex max-w-full min-w-0 items-center gap-1.5 text-muted-foreground">
          <PhoneIcon aria-hidden="true" className="size-3 shrink-0" />
          <span className="truncate">
            {client.phone || CLIENT.card.noPhone}
          </span>
        </span>
        {counts.length === 0 ? null : (
          <div className="flex max-w-full flex-col items-center gap-1 text-muted-foreground sm:flex-row sm:gap-1.5">
            {counts.map(({ key, icon: Icon, label }, index) => (
              <Fragment key={key}>
                {index === 0 ? null : (
                  <span aria-hidden="true" className="hidden sm:inline">
                    •
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Icon aria-hidden="true" className="size-3 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </span>
              </Fragment>
            ))}
          </div>
        )}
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
              ? "border-primary/50 bg-primary/8"
              : "border-foreground/12 bg-card hover:border-primary/40"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-3 left-3 grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors sm:static",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-foreground/30"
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
            "border-foreground/12 bg-card hover:border-primary/40 hover:shadow-lux-gold"
          )}
        >
          <ClientCardBody client={client} />
        </Link>
      )}
    </motion.li>
  )
}
