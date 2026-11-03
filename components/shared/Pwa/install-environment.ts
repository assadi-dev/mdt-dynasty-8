// Où tourne l'app : dans son propre onglet (« browser »), déjà installée (« installed »), ou sur un
// iPhone / iPad (« ios », où l'installation passe par Safari et n'a pas de bouton). Lu dans le
// navigateur, jamais côté serveur.
export type InstallEnvironment = "browser" | "installed" | "ios"

// Modes d'affichage d'une app installée. `fullscreen` est exclu : le plein écran d'un onglet
// (F11, vidéo) y répond aussi. `display_override` de `app/manifest.ts` choisit l'un de ces trois
// selon la plateforme (fenêtre bureau : `window-controls-overlay`).
const INSTALLED_DISPLAY_MODES = [
  "standalone",
  "minimal-ui",
  "window-controls-overlay",
] as const

function displayModeQueries() {
  if (typeof window.matchMedia !== "function") return []
  return INSTALLED_DISPLAY_MODES.map((mode) =>
    window.matchMedia(`(display-mode: ${mode})`)
  )
}

function isInstalled() {
  // Safari iOS n'a pas `display-mode` pour une app ajoutée à l'écran d'accueil : `navigator.standalone`.
  const iosStandalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || displayModeQueries().some((query) => query.matches)
}

function isIos() {
  const { userAgent, platform, maxTouchPoints } = navigator
  // Un iPad récent se présente comme un Mac : seul son écran tactile le trahit.
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  )
}

export function getInstallEnvironment(): InstallEnvironment {
  if (isInstalled()) return "installed"
  return isIos() ? "ios" : "browser"
}

// Pour `useSyncExternalStore` : l'app s'ouvre dans une fenêtre dès qu'elle est installée.
export function subscribeInstallEnvironment(onChange: () => void) {
  const queries = displayModeQueries()
  queries.forEach((query) => query.addEventListener("change", onChange))
  return () =>
    queries.forEach((query) => query.removeEventListener("change", onChange))
}
