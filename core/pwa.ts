// Identité de l'application installée (PWA) : lue par `app/manifest.ts` et par le `viewport`
// de `app/layout.tsx`, pour que la barre du navigateur, l'écran de lancement et l'icône
// (le logo de `public/logo.png` sans son texte, sur fond `lux-ink`) aient la même couleur.
export const APP_DESCRIPTION =
  "Agence immobilière Dynasty 8, serveur GTA RP Flashback WL"

// Accroche de la carte de partage (`lib/open-graph-image.tsx`), sous le logo qui porte déjà
// le nom : elle ne le répète pas.
export const APP_TAGLINE = "Agence immobilière · Los Santos"

export const PWA_SHORT_NAME = "D8"

// L'encre `--color-lux-ink` (`app/globals.css`), **dans les deux modes** : la barre d'état et la barre du navigateur
// (`theme-color`, `app/layout.tsx`), le fond de l'app installée et celui des icônes (le logo blanc et or du manifeste).
// Elle ne suit pas le mode clair : le haut de l'accueil (le hero) et le bas de chaque page du catalogue (le pied de
// page) sont sombres, et une barre ivoire y ferait une bande claire, surtout sur iPhone, où elle passe pour du blanc.
export const PWA_THEME_COLOR = "#0b0908"
export const PWA_BACKGROUND_COLOR = PWA_THEME_COLOR

export const PWA_ICONS = {
  favicon: "/icons/favicon.ico",
  icon16: "/icons/icon-16.png",
  icon32: "/icons/icon-32.png",
  icon144: "/icons/icon-144.png",
  icon180: "/icons/icon-180.png",
  icon192: "/icons/icon-192.png",
  icon512: "/icons/icon-512.png",
  // Marge autour du logo : la zone sûre d'une icône « maskable » (cercle de 80 %) le garde entier.
  maskable512: "/icons/icon-maskable-512.png",
} as const

// Captures du tableau de bord pour la fenêtre d'installation enrichie de Chrome : une large
// (bureau) et une étroite (mobile). Prises en local avec le compte QA, compte anonymisé
// (« Employé Dynasty ») et outils de dev masqués ; `sizes` = taille réelle en pixels.
export const PWA_SCREENSHOTS = {
  wide: { src: "/screenshots/dashboard-wide.webp", sizes: "1280x720" },
  narrow: { src: "/screenshots/dashboard-narrow.webp", sizes: "824x1830" },
} as const
