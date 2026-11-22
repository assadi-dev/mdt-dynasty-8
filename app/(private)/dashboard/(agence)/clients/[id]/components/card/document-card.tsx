"use client"

import { FileTextIcon, ImageIcon } from "lucide-react"
import { motion } from "motion/react"

import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toContractDate } from "../../services/client-contracts.utils"
import {
  isImageDocument,
  toDocumentFormat,
  toDocumentSize,
} from "../../services/client-documents.utils"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 8
const CARD_STAGGER = 0.05

// La carte de fichier de la maquette (« BO Client Détail V4 - Documents ») : la tuile d'icône (un fichier, ou une
// image) et la pastille de format (PDF, PNG…), le titre, le nom du fichier, puis la taille et la date d'envoi.
// Un clic l'ouvre en aperçu (`onOpen`). Sa largeur et sa place dans la grille viennent de `className`
// (`DocumentBento`). La description n'est pas sur la carte : l'aperçu la montre.
export function DocumentCard({
  document,
  index,
  className,
  onOpen,
}: {
  document: ClientDocument
  index: number
  className?: string
  onOpen: (document: ClientDocument) => void
}) {
  const Icon = isImageDocument(document) ? ImageIcon : FileTextIcon

  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
      className={cn("min-w-0", className)}
    >
      <button
        type="button"
        aria-label={CLIENT_DOCUMENT.card.open(document.title)}
        onClick={() => onOpen(document)}
        className="flex h-full w-full min-w-0 cursor-pointer flex-col gap-3 rounded-[14px] border border-foreground/12 bg-card p-[18px] text-left transition-colors outline-none hover:border-primary/40 focus-visible:border-ring/50 focus-visible:shadow-lux-focus"
      >
        <span className="flex w-full items-center justify-between gap-2">
          <span
            aria-hidden="true"
            className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-primary/16 text-gold"
          >
            <Icon className="size-[17px]" />
          </span>
          <span className="rounded-full border border-foreground/12 px-2 py-[3px] text-[10.5px] font-semibold tracking-[0.4px] text-muted-foreground">
            {toDocumentFormat(document)}
          </span>
        </span>

        <span className="w-full truncate text-base font-bold text-foreground">
          {document.title}
        </span>
        <span className="w-full truncate text-[11.5px] text-muted-foreground">
          {document.originalName}
        </span>

        <span className="mt-auto flex w-full items-end justify-between gap-2">
          <span className="text-[15px] font-bold text-foreground">
            {toDocumentSize(document.size)}
          </span>
          <span className="text-[10.5px] text-muted-foreground">
            {CLIENT_DOCUMENT.card.uploadedAt(
              toContractDate(document.createdAt)
            )}
          </span>
        </span>
      </button>
    </motion.li>
  )
}
