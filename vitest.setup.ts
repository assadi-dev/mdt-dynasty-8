import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { MotionGlobalConfig } from "motion/react"
import { afterEach } from "vitest"

// La page Clients appelle l'API réelle ; les tests de composants tournent sur son mock (le test
// `clients-api.test.ts` vise, lui, la voie réseau).
process.env.NEXT_PUBLIC_USE_CLIENTS_MOCK = "true"

// Les animations d'apparition (Motion) partent d'un état masqué (opacité 0) : sans ceci, un
// élément fraîchement rendu n'est pas encore « visible » pour `toBeVisible()`. Motion saute
// alors directement à l'état final.
MotionGlobalConfig.skipAnimations = true

// Vitest n'expose pas ses globaux : sans ceci, Testing Library ne démonte pas les rendus
// entre deux tests et les requêtes trouvent plusieurs éléments.
afterEach(() => {
  cleanup()
})
