"use client"

import {
  EllipsisIcon,
  HeartPulseIcon,
  PencilIcon,
  SkullIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"

import type { ClientAbilities } from "../../types/client"
import { toFullName } from "../../services/clients.utils"

export type ClientCardActionHandlers = {
  onEdit: (client: Client) => void
  onToggleDead: (client: Client) => void
  onDelete: (client: Client) => void
}

// Le menu « ⋯ » d'une carte. Les actions que l'utilisateur ne peut pas faire n'y figurent pas ;
// sans aucune action, pas de menu.
export function ClientCardActions({
  client,
  abilities,
  onEdit,
  onToggleDead,
  onDelete,
}: ClientCardActionHandlers & {
  client: Client
  abilities: Pick<ClientAbilities, "canUpdate" | "canDelete">
}) {
  const { canUpdate, canDelete } = abilities
  if (!canUpdate && !canDelete) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${CLIENT.card.menu} ${toFullName(client)}`}
            className="text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
          />
        }
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="theme-lux min-w-52 ring-lux-cream/12"
      >
        {canUpdate ? (
          <>
            <DropdownMenuItem onClick={() => onEdit(client)}>
              <PencilIcon />
              {CLIENT.card.edit}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onToggleDead(client)}>
              {client.isDead ? <HeartPulseIcon /> : <SkullIcon />}
              {client.isDead ? CLIENT.card.markAlive : CLIENT.card.markDead}
            </DropdownMenuItem>
          </>
        ) : null}
        {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
        {canDelete ? (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(client)}
          >
            <Trash2Icon />
            {CLIENT.card.delete}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
