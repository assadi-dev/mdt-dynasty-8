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
    text: "text-emerald-400",
    soft: "bg-emerald-400/12",
    border: "border-emerald-400/25",
    bar: "bg-emerald-400",
  },
  decrease: {
    icon: TrendingDownIcon,
    text: "text-lux-alert-soft",
    soft: "bg-lux-alert-soft/12",
    border: "border-lux-alert-soft/25",
    bar: "bg-lux-alert-soft",
  },
} as const satisfies Record<PriceAdjustmentOperator, ChargeTone>

export const TAX_TONE = {
  icon: ReceiptIcon,
  text: "text-lux-gold",
  soft: "bg-lux-gold/16",
  border: "border-lux-gold/30",
  bar: "bg-lux-gold",
} as const satisfies ChargeTone

// Un secteur : le même or qu'une taxe (ni sens ni simulateur), avec le repère de la carte.
export const ZONE_TONE = {
  icon: MapPinIcon,
  text: "text-lux-gold",
  soft: "bg-lux-gold/16",
  border: "border-lux-gold/30",
  bar: "bg-lux-gold",
} as const satisfies ChargeTone
