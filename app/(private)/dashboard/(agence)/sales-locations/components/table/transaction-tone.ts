import type { TransactionStatus } from "@/features/transactions/dto/schema"

// L'habillage d'un statut (maquette `QJktN` et la liste ouverte du formulaire, `MZ9EF`) : le point, le texte et
// le fond de la pastille. Le statut ne repose jamais sur la couleur seule : le mot est toujours écrit.
//  - En cours : or ; Résilié : rouge ; Perquisition : bleu ; Disparition : orange ; Décès : gris.
// En dynasty, `bg-primary` est le jaune alors que le texte « En cours » est vert : le point y prend la couleur du texte
// (`dynasty:bg-current`). Les autres statuts ont déjà un point de la couleur de leur mot.
export const STATUS_TONES = {
  ongoing: {
    dot: "bg-primary dynasty:bg-current",
    text: "text-gold",
    soft: "bg-tint/12",
  },
  terminated: {
    dot: "bg-tone-red",
    text: "text-tone-red",
    soft: "bg-tone-red/12",
  },
  investigation: {
    dot: "bg-tone-blue",
    text: "text-tone-blue",
    soft: "bg-tone-blue/12",
  },
  missing: {
    dot: "bg-tone-orange",
    text: "text-tone-orange",
    soft: "bg-tone-orange/12",
  },
  deceased: {
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
    soft: "bg-muted-foreground/12",
  },
} as const satisfies Record<
  TransactionStatus,
  { dot: string; text: string; soft: string }
>
