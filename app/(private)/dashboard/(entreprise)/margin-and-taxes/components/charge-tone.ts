import {
  MapPinIcon,
  ReceiptIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  type LucideIcon,
} from "lucide-react"

import type { PriceAdjustmentOperator } from "@/lib/price-adjustment"

// L'habillage d'un sens : le vert d'une augmentation, le corail d'une réduction, l'or d'une taxe.
// Le sens ne repose jamais sur la couleur seule : l'icône, le mot et le signe du pourcentage le
// disent aussi.
export type ChargeTone = {
  icon: LucideIcon
  // Texte et icône.
  text: string
  // Fond de la pastille et du médaillon.
  soft: string
  border: string
  // Barre du simulateur.
  bar: string
}

export const OPERATOR_TONES = {
  increase: {
    icon: TrendingUpIcon,
    text: "text-success",
    soft: "bg-success/12",
    border: "border-success/25",
    bar: "bg-success",
  },
  decrease: {
    icon: TrendingDownIcon,
    text: "text-danger-text",
    soft: "bg-danger-text/12",
    border: "border-danger-text/25",
    bar: "bg-danger-text",
  },
} as const satisfies Record<PriceAdjustmentOperator, ChargeTone>

export const TAX_TONE = {
  icon: ReceiptIcon,
  text: "text-gold",
  soft: "bg-primary/16",
  border: "border-primary/30",
  bar: "bg-primary",
} as const satisfies ChargeTone

// Un secteur : le même or qu'une taxe (ni sens ni simulateur), avec le repère de la carte.
export const ZONE_TONE = {
  icon: MapPinIcon,
  text: "text-gold",
  soft: "bg-primary/16",
  border: "border-primary/30",
  bar: "bg-primary",
} as const satisfies ChargeTone
