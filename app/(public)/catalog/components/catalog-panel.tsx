"use client"

import { cn } from "cn"

// Le panneau d'une page de liste du catalogue public (`Zb8gZ` « Filter Panel », maquette `cD4Ck`), commun à `/properties`
// (ses filtres et « Valider ») et à `/decorators` (sa recherche et son tri) : **un bloc à part**, fond `surface-1`, rayon 8,
// liseré or à 20 %. La mise en page des champs vient de l'appelant (`className`).
//
// C'est un formulaire de recherche (`role="search"`, nommé par `label`) : Entrée dans un champ le soumet. La soumission
// ne recharge jamais la page ; `onSubmit` (facultatif) dit ce qu'elle fait — appliquer les filtres sur `/properties`, rien
// sur `/decorators`, où tout s'applique déjà de lui-même.
//
// Pas de flou d'arrière-plan : le fond est plein, rien de coûteux au défilement sur mobile.
export function CatalogPanel({
  label,
  onSubmit,
  className,
  children,
}: {
  label: string
  onSubmit?: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <form
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.()
      }}
      className={cn(
        "rounded-lg border border-lux-gold/20 bg-lux-surface-1 p-4 sm:p-6",
        className
      )}
    >
      {children}
    </form>
  )
}
