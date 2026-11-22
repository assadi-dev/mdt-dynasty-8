"use client"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"
import { toFullName } from "@/lib/full-name"

import {
  ClientAvatar,
  StatusBadge,
} from "../../../components/card/client-badges"

function Tile({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-[5px] rounded-[10px] bg-background p-3",
        className
      )}
    >
      <dt className="text-[11.5px] text-muted-foreground">{label}</dt>
      <dd
        className="truncate text-[14.5px] font-bold text-foreground"
        title={value}
      >
        {value}
      </dd>
    </div>
  )
}

// La carte profil de la maquette (vue bento), 320 px : médaillon de 96 px, nom, pastille de statut,
// tuiles Nom / Prénom / Téléphone, puis « Modifier » et « Supprimer » (masqués à qui n'a pas le
// droit : l'API les refuse de toute façon). Elle reste collée en haut pendant qu'on défile les
// onglets (`items-start` côté page, sinon la cellule de la grille s'étire et `sticky` n'agit pas).
// Apparition : la carte glisse depuis la gauche, ses blocs la suivent.
export function ClientProfileCard({
  client,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: {
  client: Client
  canUpdate: boolean
  canDelete: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const { detail } = CLIENT
  const hasActions = canUpdate || canDelete

  return (
    <Reveal
      as="section"
      aria-label={detail.profile.label}
      from={{ x: -20 }}
      stagger={0.08}
      className="flex flex-col items-center gap-5 rounded-2xl border border-foreground/12 bg-card p-7 lg:sticky lg:top-24"
    >
      <RevealItem as="span" from={{ scale: 0.6, y: 0 }}>
        <ClientAvatar client={client} size="xl" />
      </RevealItem>

      <RevealItem className="flex flex-col items-center gap-2 text-center">
        <h2 className="text-xl font-bold text-foreground">
          {toFullName(client)}
        </h2>
        <StatusBadge isDead={client.isDead} size="lg" />
      </RevealItem>

      <RevealItem className="w-full">
        <dl className="grid grid-cols-2 gap-3">
          <Tile label={detail.profile.lastName} value={client.lastName} />
          <Tile label={detail.profile.firstName} value={client.firstName} />
          <Tile
            label={detail.profile.phone}
            value={client.phone || CLIENT.card.noPhone}
            className="col-span-2"
          />
        </dl>
      </RevealItem>

      {hasActions ? (
        <RevealItem className="flex w-full flex-col gap-2.5">
          {canUpdate ? (
            <Button
              type="button"
              variant="outline"
              onClick={onEdit}
              className="h-auto w-full rounded-[10px] border-foreground/12 bg-background py-[11px] text-[13px] font-semibold text-foreground hover:bg-foreground/8 dark:border-foreground/12 dark:bg-background dark:hover:bg-foreground/8"
            >
              {detail.edit}
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              onClick={onDelete}
              className="h-auto w-full rounded-[10px] border-transparent bg-danger py-[11px] text-[13px] font-semibold text-danger-foreground hover:bg-danger/90"
            >
              {detail.remove}
            </Button>
          ) : null}
        </RevealItem>
      ) : null}
    </Reveal>
  )
}
