// @vitest-environment node
import { describe, expect, test } from "vitest"

import { pageUrls } from "../../tests/helpers/page-urls"
import { ROUTES } from "../routes"

// Les redirections d'authentification ne doivent jamais mener à une 404. `backOffice` n'est
// pas testée : son URL prévue (`/tableau-de-bord`) n'a pas encore de page.
describe("ROUTES : les redirections mènent à de vraies pages", () => {
  const urls = pageUrls()

  test.each([
    ["signIn", ROUTES.signIn],
    ["createAdmin", ROUTES.createAdmin],
    ["dashboard", ROUTES.dashboard],
  ])("%s → %s", (_name, url) => {
    expect(urls).toContain(url)
  })

  test("le tableau de bord de la création d'Admin est /dashboard", () => {
    expect(ROUTES.dashboard).toBe("/dashboard")
  })
})
