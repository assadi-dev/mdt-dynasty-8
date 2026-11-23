// Thème de l'interface : « system » suit le réglage de l'appareil (Clair ou Sombre, jamais Dynasty). Les valeurs sont
// celles de `next-themes` (`useTheme`, `components/theme-provider.tsx`), qui garde le choix dans le navigateur (cet
// appareil seulement). Partagé par « Mon profil › Apparence » et par le sélecteur des barres du catalogue (`ThemeSelect`).
// « Dynasty » (ivoire, vert, jaune, encre) est le quatrième choix et le thème par défaut : `decisions/theme-dynasty.md`.
export const THEME_OPTIONS = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
  { value: "dynasty", label: "Dynasty" },
] as const
export type ThemeChoice = (typeof THEME_OPTIONS)[number]["value"]

// Les thèmes qui ont une classe sur <html> (`.dark`, `.dynasty` ; `light` = `:root`). « system » n'en a pas : `next-themes`
// l'ajoute de lui-même (`enableSystem`) et le résout en `light` ou `dark`. Passer `themes` REMPLACE la liste par défaut.
export const THEME_NAMES = [
  "light",
  "dark",
  "dynasty",
] as const satisfies readonly ThemeChoice[]

// Le thème de qui n'a encore rien choisi, catalogue et back-office (décidé le 23/11/2026).
export const DEFAULT_THEME = "dynasty" as const satisfies ThemeChoice

export const THEME = {
  // Le nom accessible du sélecteur à icône seule : l'icône montre le thème choisi, pas son nom.
  selectLabel: "Changer de thème",
} as const
