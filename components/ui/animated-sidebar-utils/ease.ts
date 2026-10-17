// Courbes et ressorts partagés par AnimatedSidebar.

// Sortie franche : démarre vite, se pose en douceur (labels, sous-menus).
export const EASE_OUT = [0.23, 1, 0.32, 1] as const

// Tiroir : accélération courte puis longue décélération (panneau mobile).
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const

// Déplacements de mise en page (pill actif, pill de survol, chevron).
export const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 520,
  damping: 42,
  mass: 0.8,
} as const

// Retour d'appui (`whileTap`) : court et sans rebond visible.
export const SPRING_PRESS = {
  type: "spring",
  stiffness: 700,
  damping: 35,
} as const
