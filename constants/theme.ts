// Thème de l'interface : « system » suit le réglage de l'appareil. Les valeurs sont celles de `next-themes`
// (`useTheme`, `components/theme-provider.tsx`), qui garde le choix dans le navigateur (cet appareil seulement).
// Partagé par « Mon profil › Apparence » et par le sélecteur des barres du catalogue (`ThemeSelect`).
export const THEME_OPTIONS = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
] as const
export type ThemeChoice = (typeof THEME_OPTIONS)[number]["value"]

export const THEME = {
  // Le nom accessible du sélecteur à icône seule : l'icône montre le thème choisi, pas son nom.
  selectLabel: "Changer de thème",
} as const
