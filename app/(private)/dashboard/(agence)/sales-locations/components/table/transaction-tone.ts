import type { TransactionStatus } from "@/features/transactions/dto/schema"

// L'habillage d'un statut (maquette `QJktN` et la liste ouverte du formulaire, `MZ9EF`) : le point, le texte et
// le fond de la pastille. Le statut ne repose jamais sur la couleur seule : le mot est toujours écrit.
//  - En cours : or ; Résilié : rouge ; Perquisition : bleu ; Disparition : orange ; Décès : gris.
export const STATUS_TONES = {
  ongoing: {
    dot: "bg-lux-gold",
    text: "text-lux-gold",
    soft: "bg-lux-gold/12",
  },
  terminated: {
    dot: "bg-[#F2665C]",
    text: "text-[#F2665C]",
    soft: "bg-[#F2665C]/12",
  },
  investigation: {
    dot: "bg-[#7FB2F0]",
    text: "text-[#7FB2F0]",
    soft: "bg-[#7FB2F0]/12",
  },
  missing: {
    dot: "bg-[#F0A35A]",
    text: "text-[#F0A35A]",
    soft: "bg-[#F0A35A]/12",
  },
  deceased: {
    dot: "bg-[#B4A891]",
    text: "text-[#B4A891]",
    soft: "bg-[#B4A891]/12",
  },
} as const satisfies Record<
  TransactionStatus,
  { dot: string; text: string; soft: string }
>
