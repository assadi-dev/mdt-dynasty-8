import { expect, test } from "vitest"

import { toPhotoLoading } from "../lib/photo-loading"

test("les quatre premières photos n'attendent pas, la première passe devant", () => {
  expect(toPhotoLoading(0)).toEqual({ loading: "eager", fetchPriority: "high" })
  expect(toPhotoLoading(3)).toEqual({ loading: "eager" })
  expect(toPhotoLoading(4)).toEqual({})
})
