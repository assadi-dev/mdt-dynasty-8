// @vitest-environment node
import { expect, test } from "vitest"

import { showUserInitials } from "../user-session"

test.each([
  ["Admin Admin", "AA"],
  ["weston dominic", "WD"],
  ["Jean Pierre Martin", "JP"],
  ["Madonna", "MA"],
  ["  ", "U"],
  ["", "U"],
])("showUserInitials(%j) → %s", (name, initials) => {
  expect(showUserInitials(name)).toBe(initials)
})
