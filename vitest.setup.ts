import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { MotionGlobalConfig } from "motion/react"
import { afterEach } from "vitest"

// La page Clients appelle l'API réelle ; les tests de composants tournent sur son mock (le test
// `clients-api.test.ts` vise, lui, la voie réseau).
process.env.NEXT_PUBLIC_USE_CLIENTS_MOCK = "true"

// Même chose pour le tableau de bord (`dashboard-api.test.ts` vise la voie réseau).
process.env.NEXT_PUBLIC_USE_DASHBOARD_MOCK = "true"

// Les animations d'apparition (Motion) partent d'un état masqué (opacité 0) : sans ceci, un
// élément fraîchement rendu n'est pas encore « visible » pour `toBeVisible()`. Motion saute
// alors directement à l'état final.
MotionGlobalConfig.skipAnimations = true

// Vitest n'expose pas ses globaux : sans ceci, Testing Library ne démonte pas les rendus
// entre deux tests et les requêtes trouvent plusieurs éléments.
afterEach(() => {
  cleanup()
})

// jsdom n'a pas `IntersectionObserver` (le défilement infini de la vue cartes l'emploie) : un observateur qui ne
// voit rien. Un test qui veut simuler l'arrivée en bas de page le remplace (`properties-cards.test.tsx`).
if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = class {
    readonly root = null
    readonly rootMargin = ""
    readonly thresholds = []
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
}

// jsdom ne mesure rien : ProseMirror (l'éditeur de texte riche, `components/shared/RichText/`) demande les rectangles
// d'une sélection pour la faire défiler dans la vue. Sans eux, la moindre mise en forme lève une erreur.
if (typeof Range !== "undefined" && !Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () =>
    ({
      length: 0,
      item: () => null,
      [Symbol.iterator]: function* () {},
    }) as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()
}
