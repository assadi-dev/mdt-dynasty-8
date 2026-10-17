import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { MotionGlobalConfig } from "motion/react"
import { afterEach } from "vitest"

// Les animations d'apparition (Motion) partent d'un état masqué (opacité 0) : sans ceci, un
// élément fraîchement rendu n'est pas encore « visible » pour `toBeVisible()`. Motion saute
// alors directement à l'état final.
MotionGlobalConfig.skipAnimations = true

// Vitest n'expose pas ses globaux : sans ceci, Testing Library ne démonte pas les rendus
// entre deux tests et les requêtes trouvent plusieurs éléments.
afterEach(() => {
  cleanup()
})
