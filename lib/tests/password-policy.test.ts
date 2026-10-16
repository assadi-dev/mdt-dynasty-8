import { describe, expect, test } from "vitest"

import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_TOO_SHORT_MESSAGE,
} from "../password-policy"

describe("politique de mot de passe", () => {
  test("8 caractères minimum", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(PASSWORD_TOO_SHORT_MESSAGE).toBe("8 caractères minimum.")
  })
})
