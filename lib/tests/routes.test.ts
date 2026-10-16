// @vitest-environment node
import { readdirSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, test } from "vitest"

import { ROUTES } from "../routes"

const APP_DIR = join(process.cwd(), "app")

// URL de chaque `page.tsx` du dossier `app/` (les groupes de routes `(x)` n'en font pas
// partie).
function pageUrls(): string[] {
  const urls: string[] = []
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry)
      if (statSync(path).isDirectory()) walk(path)
      else if (entry === "page.tsx") {
        const segments = relative(APP_DIR, directory)
          .split(sep)
          .filter((segment) => segment && !/^\(.*\)$/.test(segment))
        urls.push("/" + segments.join("/"))
      }
    }
  }
  walk(APP_DIR)
  return urls
}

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
