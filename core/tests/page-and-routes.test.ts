// @vitest-environment node
import { describe, expect, test } from "vitest"

import { pageUrls } from "../../tests/helpers/page-urls"
import type { AppPageRoute } from "../interfaces/routes-path"
import { APP_PAGES, PAGE_DESCRIPTION_MAX_LENGTH } from "../page-and-routes"

// `/clients/[id]` : tous les segments dynamiques se comparent sans leur nom.
const normalize = (path: string) => path.replace(/\[[^\]]+\]/g, "[]")

// Pages qui existaient avant le registre et n'y sont pas encore. Cette liste ne grandit
// jamais : une nouvelle page se déclare dans APP_PAGES (convention-pages-routes.md).
const NOT_YET_REGISTERED = ["/", "/connexion", "/creer-admin"]

// Une page à segment dynamique est une fonction : on l'appelle avec un segment fictif
// écrit comme dans le dossier (`[param]`), pour retrouver l'URL de son `page.tsx`.
const pages = Object.entries(APP_PAGES).map(([key, definition]) => {
  const page: AppPageRoute =
    typeof definition === "function"
      ? definition(...Array<string>(definition.length).fill("[param]"))
      : definition
  return { key, page }
})

describe("APP_PAGES : chaque page est complète", () => {
  test.each(pages)("$key", ({ page }) => {
    expect(page.label.trim()).not.toBe("")
    expect(page.path).toMatch(/^\//)
    expect(page.description.trim()).not.toBe("")
    expect(page.description.length).toBeLessThanOrEqual(
      PAGE_DESCRIPTION_MAX_LENGTH
    )
  })

  test("deux pages n'ont pas la même route", () => {
    const paths = pages.map(({ page }) => normalize(page.path))
    expect(new Set(paths).size).toBe(paths.length)
  })
})

describe("APP_PAGES : chaque page.tsx est déclarée", () => {
  const registered = new Set(pages.map(({ page }) => normalize(page.path)))

  test.each(pageUrls().map(normalize))("%s", (url) => {
    if (NOT_YET_REGISTERED.includes(url)) return
    expect(
      registered,
      `${url} n'est pas dans APP_PAGES (core/page-and-routes.ts)`
    ).toContain(url)
  })

  test("la liste des pages non migrées ne contient que des pages qui existent", () => {
    const urls = pageUrls().map(normalize)
    for (const url of NOT_YET_REGISTERED) expect(urls).toContain(url)
  })
})
