import { readdirSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"

const APP_DIR = join(process.cwd(), "app")

// URL de chaque `page.tsx` du dossier `app/` (les groupes de routes `(x)` n'en font pas
// partie ; les segments dynamiques restent tels quels : `/clients/[id]`).
export function pageUrls(): string[] {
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
