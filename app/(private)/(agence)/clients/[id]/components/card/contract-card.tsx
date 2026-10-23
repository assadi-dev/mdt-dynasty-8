"use client"

import {
  Building2Icon,
  BuildingIcon,
  HouseIcon,
  WarehouseIcon,
  type LucideIcon,
} from "lucide-react"
import { motion } from "motion/react"

import { CLIENT_CONTRACT } from "@/constants/client-contract"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import {
  toContractAmount,
  toContractDate,
  toContractMeta,
  toContractRefs,
} from "../../services/client-contracts.utils"
import type {
  ClientContract,
  ContractStatus,
  PropertyCategory,
} from "../../types/contract"

const CATEGORY_ICON: Record<PropertyCategory, LucideIcon> = {
  apartment: Building2Icon,
  villa: HouseIcon,
  loft: WarehouseIcon,
  duplex: BuildingIcon,
}

// « En cours » et « Signé » : pastille or. « Terminé » et « En attente » : pastille contourée.
const ACTIVE_STATUSES: ContractStatus[] = ["inProgress", "signed"]

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 8
const CARD_STAGGER = 0.05

// La carte de contrat de la maquette (vue bento) : l'icône et la catégorie du bien avec la
// pastille de statut, le bien, l'employé et le type de contrat, puis le montant et la date, et en
// bas la clé et la facture. Sa largeur et sa place dans la grille viennent de `className`
// (`ContractBento`).
export function ContractCard({
  contract,
  index,
  className,
}: {
  contract: ClientContract
  index: number
  className?: string
}) {
  const Icon = CATEGORY_ICON[contract.propertyCategory]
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
        "flex min-w-0 flex-col gap-3 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-[18px]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-lux-gold/16 text-lux-gold"
          >
            <Icon className="size-[17px]" />
          </span>
          <span className="truncate text-[11px] font-semibold text-lux-muted">
            {CLIENT_CONTRACT.category[contract.propertyCategory]}
          </span>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-[5px] rounded-full border px-[9px] py-1 text-[10.5px] leading-none font-semibold",
            isActive
              ? "border-transparent bg-lux-gold/16 text-lux-gold"
              : "border-lux-cream/12 text-lux-muted"
          )}
        >
          <span
            aria-hidden="true"
            className="size-[5px] rounded-full bg-current"
          />
          {CLIENT_CONTRACT.status[contract.status]}
        </span>
      </div>

      <h3 className="text-base font-bold text-lux-cream">
        {contract.propertyName}
      </h3>
      <p className="text-[11.5px] text-lux-muted">{toContractMeta(contract)}</p>

      <div className="flex items-end justify-between gap-2">
        <span className="text-xl font-extrabold text-lux-cream tabular-nums">
          {toContractAmount(contract.amount)}
        </span>
        <time
          dateTime={contract.date.toISOString()}
          className="text-[10.5px] text-lux-muted"
        >
          {toContractDate(contract.date)}
        </time>
      </div>

      <p className="text-[10.5px] text-lux-muted">{toContractRefs(contract)}</p>
    </motion.li>
  )
}
