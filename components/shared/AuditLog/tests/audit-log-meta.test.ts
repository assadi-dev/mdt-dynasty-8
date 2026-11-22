import { expect, test } from "vitest"

import { actionTypeOf } from "../audit-log-meta"

test("le type d'une action se lit sur le suffixe de sa clé", () => {
  expect(actionTypeOf("client.created")).toBe("created")
  expect(actionTypeOf("property.updated")).toBe("updated")
  expect(actionTypeOf("transaction.deleted")).toBe("deleted")
  expect(actionTypeOf("client.restored")).toBe("restored")
})

test("une connexion, un mot de passe ou une déconnexion sont des événements, comme une clé inconnue", () => {
  expect(actionTypeOf("account.sign-in")).toBe("event")
  expect(actionTypeOf("account.password-changed")).toBe("event")
  expect(actionTypeOf("account.sessions-revoked")).toBe("event")
  expect(actionTypeOf("quelque-chose")).toBe("event")
})

// `account.deleted` est une suppression comme les autres.
test("la suppression d'un compte est une suppression", () => {
  expect(actionTypeOf("account.deleted")).toBe("deleted")
})
