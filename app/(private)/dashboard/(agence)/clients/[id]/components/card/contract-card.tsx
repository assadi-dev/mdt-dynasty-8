"use client"

import { Building2Icon } from "lucide-react"
import { motion } from "motion/react"

import { CLIENT_CONTRACT } from "@/constants/client-contract"
import type {
  Transaction,
  TransactionStatus,
} from "@/features/transactions/dto/schema"
import { EASE_OUT } from "@/lib/animation"
import { formatPrice } from "@/lib/property-format"
import { cn } from "@/lib/utils"

import {
  toContractDate,
  toContractMeta,
  toContractRefs,
} from "../../services/client-contracts.utils"

// « En cours » : pastille or. Les quatre autres statuts (résilié, perquisition, disparition, décès) : pastille
// contourée.
const ACTIVE_STATUSES: TransactionStatus[] = ["ongoing"]

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 8
const CARD_STAGGER = 0.05

// La carte de contrat de la maquette (vue bento) : l'icône et le type du bien (« Appartement »,
// « Prestige Sud »…, lu dans la base) avec la pastille de statut, le bien, le vendeur et le type de
// transaction, puis le total en dollars (« $1 250 ») et la date, et en bas les clés et la facture. Sa largeur et sa place dans la grille viennent de `className`
// (`ContractBento`).
export function ContractCard({
  contract,
  index,
  className,
}: {
  contract: Transaction
  index: number
  className?: string
}) {
  const isActive = ACTIVE_STATUSES.includes(contract.status)

  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[14px] border border-foreground/12 bg-card p-[18px]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-primary/16 text-gold"
          >
            <Building2Icon className="size-[17px]" />
          </span>
          <span className="truncate text-[11px] font-semibold text-muted-foreground">
            {contract.property.type ?? contract.property.category}
          </span>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-[5px] rounded-full border px-[9px] py-1 text-[10.5px] leading-none font-semibold",
            isActive
              ? "border-transparent bg-primary/16 text-gold"
              : "border-foreground/12 text-muted-foreground"
          )}
        >
          <span
            aria-hidden="true"
            className="size-[5px] rounded-full bg-current"
          />
          {CLIENT_CONTRACT.status[contract.status]}
        </span>
      </div>

      <h3 className="text-base font-bold text-foreground">
        {contract.property.name}
      </h3>
      <p className="text-[11.5px] text-muted-foreground">{toContractMeta(contract)}</p>

      <div className="flex items-end justify-between gap-2">
        <span className="text-xl font-extrabold text-foreground tabular-nums">
          {formatPrice(contract.total)}
        </span>
        <time
          dateTime={contract.createdAt.toISOString()}
          className="text-[10.5px] text-muted-foreground"
        >
          {toContractDate(contract.createdAt)}
        </time>
      </div>

      <p className="text-[10.5px] text-muted-foreground">{toContractRefs(contract)}</p>
    </motion.li>
  )
}
