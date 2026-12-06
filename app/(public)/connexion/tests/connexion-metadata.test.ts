// @vitest-environment node
import { expect, test, vi } from "vitest"

import { generateMetadata } from "../page"

vi.mock("@/core/env", () => ({ ENV: { APP_NAME: "Dynasty 8" } }))
// La page tire la redirection (et la base) et le formulaire : aucun n'est rendu ici.
vi.mock("@/lib/redirection", () => ({ isAlreadyLogged: vi.fn() }))
vi.mock("@/components/auth-shell", () => ({ AuthShell: () => null }))
vi.mock("../components/form/login-form", () => ({ LoginForm: () => null }))

test("la page de connexion n'est pas indexée", () => {
  expect(generateMetadata()).toEqual({
    title: "Dynasty 8 - Connexion",
    description: undefined,
    robots: { index: false, follow: false },
  })
})
