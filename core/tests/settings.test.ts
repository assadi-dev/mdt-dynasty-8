// @vitest-environment node
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, test } from "vitest"

// `convention-settings.md` : `.claude/settings.json` est versionné et partagé, donc sans rien qui soit
// propre au poste de quelqu'un. Claude Code y écrit les autorisations accordées pendant une session
// (« ne plus demander ») : sans ce test, une règle à chemin machine part dans un commit de feature, puis
// il faut un commit de nettoyage (c'est déjà arrivé : `92e8a7a`).
//
// Chemins du poste : `/Users/<user>/` (donc aussi `//Users/…`), `~/`, `$HOME`, les dossiers temporaires et
// les scratchpads de session.
const MACHINE_PATH = /\/Users\/|\/home\/|\/private\/tmp\/|\/tmp\/|~\/|\$HOME/

const ROOT = process.cwd()

type Settings = {
  permissions?: {
    allow?: string[]
    deny?: string[]
    ask?: string[]
    additionalDirectories?: string[]
  }
}

function readSharedSettings(): Settings {
  return JSON.parse(
    readFileSync(join(ROOT, ".claude/settings.json"), "utf8")
  ) as Settings
}

describe(".claude/settings.json (partagé)", () => {
  test("aucune règle ni aucun dossier ne porte un chemin du poste", () => {
    const { permissions = {} } = readSharedSettings()
    const entries = [
      ...(permissions.allow ?? []),
      ...(permissions.deny ?? []),
      ...(permissions.ask ?? []),
      ...(permissions.additionalDirectories ?? []),
    ]
    expect(
      entries.filter((entry) => MACHINE_PATH.test(entry)),
      "À déplacer dans .claude/settings.local.json (non versionné), cf. convention-settings.md"
    ).toEqual([])
  })

  test("le fichier local, lui, reste hors de git", () => {
    const gitignore = readFileSync(join(ROOT, ".gitignore"), "utf8")
    expect(gitignore.split("\n").map((line) => line.trim())).toContain(
      ".claude/settings.local.json"
    )
  })
})
