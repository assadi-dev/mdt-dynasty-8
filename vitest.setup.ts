import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

// Vitest n'expose pas ses globaux : sans ceci, Testing Library ne démonte pas les rendus
// entre deux tests et les requêtes trouvent plusieurs éléments.
afterEach(() => {
  cleanup()
})
