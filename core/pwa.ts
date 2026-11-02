// Identité de l'application installée (PWA) : lue par `app/manifest.ts` et par le `viewport`
// de `app/layout.tsx`, pour que la barre du navigateur, l'écran de lancement et l'icône
// (le logo de `public/logo.png` sans son texte, sur fond `lux-ink`) aient la même couleur.
export const APP_DESCRIPTION = "Agence immobilière Dynasty 8"

export const PWA_SHORT_NAME = "Dynasty 8"

// Fond des icônes et couleur de la barre d'état : `--color-lux-ink` (`app/globals.css`).
export const PWA_THEME_COLOR = "#0b0908"
export const PWA_BACKGROUND_COLOR = PWA_THEME_COLOR

export const PWA_ICONS = {
  icon192: "/icons/icon-192.png",
  icon512: "/icons/icon-512.png",
  // Marge autour du logo : la zone sûre d'une icône « maskable » (cercle de 80 %) le garde entier.
  maskable512: "/icons/icon-maskable-512.png",
} as const
