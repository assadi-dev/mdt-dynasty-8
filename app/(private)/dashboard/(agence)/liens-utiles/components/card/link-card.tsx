"use client"

import {
  AppWindowIcon,
  ArrowRightIcon,
  CheckIcon,
  GlobeIcon,
  LockIcon,
  MegaphoneIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { motion } from "motion/react"
import NextLink from "next/link"

import {
  DataTableAction,
  DataTableRowActions,
} from "@/components/shared/DataTable/data-table-row-actions"
import { LINK } from "@/constants/link"
import { LIST } from "@/constants/list"
import { isInternalPath, type Link } from "@/features/links/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toDisplayUrl, toLinkHref } from "../../services/links.utils"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 12
const CARD_STAGGER = 0.04

// Un lien de la direction (public) se distingue d'un lien personnel : bordure et badge or.
const TONE = {
  agency: {
    card: "border-primary/25",
    iconBox: "bg-primary/16 text-gold",
    badge: "bg-primary/12 text-gold",
  },
  personal: {
    card: "border-foreground/12",
    iconBox: "bg-foreground/8 text-muted-foreground",
    badge: "bg-foreground/8 text-muted-foreground",
  },
} as const

// Le mode sélection de la page : `selectable` faux pour un lien de l'agence que l'utilisateur ne peut pas
// supprimer (sans `link:publish`) : il reste affiché, atténué, sans case.
export type LinkCardSelection = {
  selectable: boolean
  selected: boolean
  onToggle: (link: Link) => void
}

// La carte de la maquette (« BO Liens utiles V4 ») : médaillon, titre, adresse sans son protocole,
// menu « ⋮ », description, puis le badge « Agence » ou « Personnel » et « Ouvrir ». Hors du mode
// sélection, la carte entière mène à son lien (le navigateur intégré, ou directement la page de
// l'application pour un chemin comme `/properties`) : le titre est le lien, étiré sur toute la
// carte (`after:absolute`) ; le menu, lui, passe au-dessus (`z-10`), un bouton ne pouvant pas vivre
// dans un lien. `onEdit` / `onDelete` absents : l'action n'est pas permise, et sans aucune action,
// pas de menu.
// En mode sélection (`selection`), le menu disparaît et un bouton `checkbox` couvre la carte : un lien
// qu'on peut supprimer se coche au lieu de s'ouvrir ; les autres restent affichés, atténués, sans case ni lien.
export function LinkCard({
  link,
  index,
  onEdit,
  onDelete,
  selection,
}: {
  link: Link
  // Rang dans la page, pour l'ordre d'entrée.
  index: number
  onEdit?: (link: Link) => void
  onDelete?: (link: Link) => void
  selection?: LinkCardSelection
}) {
  const tone = TONE[link.isPublic ? "agency" : "personal"]
  const BadgeIcon = link.isPublic ? MegaphoneIcon : LockIcon
  const selectable = selection?.selectable === true
  const selected = selection?.selected === true
  // La suppression est toujours la dernière action du menu.
  const actions = [
    onEdit ? (
      <DataTableAction
        key="edit"
        icon={PencilIcon}
        label={LINK.button.edit}
        onClick={() => onEdit(link)}
      />
    ) : null,
    onDelete ? (
      <DataTableAction
        key="delete"
        icon={Trash2Icon}
        label={LINK.button.delete}
        destructive
        onClick={() => onDelete(link)}
      />
    ) : null,
  ]

  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      // Un lien de l'agence, en mode sélection, est atténué : par l'animation, car Motion pose
      // `opacity` en ligne et écraserait une classe.
      animate={{ opacity: selection && !selectable ? 0.5 : 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
      title={selection && !selectable ? LINK.card.notSelectable : undefined}
      className={cn(
        "relative flex flex-col gap-3 rounded-[12px] border bg-card p-4 transition-[colors,opacity] duration-200 focus-within:shadow-lux-focus",
        selection
          ? selectable
            ? selected
              ? "border-primary/50 bg-primary/8"
              : "hover:border-primary/40"
            : ""
          : "hover:border-primary/40 hover:shadow-lux-gold",
        !(selection && selectable && selected) && tone.card
      )}
    >
      <div className="flex items-center gap-3">
        {selectable ? (
          <span
            aria-hidden="true"
            className={cn(
              "grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-foreground/30"
            )}
          >
            {selected ? <CheckIcon className="size-3.5" /> : null}
          </span>
        ) : null}
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-[9px]",
            tone.iconBox
          )}
        >
          {isInternalPath(link.url) ? (
            <AppWindowIcon className="size-[17px]" />
          ) : (
            <GlobeIcon className="size-[17px]" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          {selection ? (
            <span className="truncate text-sm font-semibold text-foreground">
              {link.title}
            </span>
          ) : (
            <NextLink
              href={toLinkHref(link)}
              title={link.title}
              className="truncate rounded-sm text-sm font-semibold text-foreground outline-none after:absolute after:inset-0 after:rounded-[12px]"
            >
              {link.title}
            </NextLink>
          )}
          <span
            title={link.url}
            className="truncate font-mono text-[11px] text-muted-foreground"
          >
            {toDisplayUrl(link.url)}
          </span>
        </div>
        {selection ? null : (
          <div className="relative z-10">
            <DataTableRowActions
              label={`${LINK.card.actionsFor} ${link.title}`}
              actions={actions}
            />
          </div>
        )}
      </div>

      {link.description ? (
        <p className="line-clamp-2 text-[12.5px] leading-[15px] text-muted-foreground">
          {link.description}
        </p>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3">
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-[13px] font-semibold",
            tone.badge
          )}
        >
          <BadgeIcon aria-hidden="true" className="size-3" />
          {link.isPublic ? LINK.scope.agency : LINK.scope.personal}
        </span>
        {selection ? null : (
          <span
            aria-hidden="true"
            className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
          >
            {LINK.button.open}
            <ArrowRightIcon className="size-[13px] text-muted-foreground" />
          </span>
        )}
      </div>

      {selectable ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={`${LIST.selection.select} ${link.title}`}
          onClick={() => selection?.onToggle(link)}
          className="absolute inset-0 cursor-pointer rounded-[12px] outline-none focus-visible:shadow-lux-focus"
        />
      ) : null}
    </motion.li>
  )
}
