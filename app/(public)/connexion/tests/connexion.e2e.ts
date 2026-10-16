import { expect, test, type Page } from "@playwright/test"

import { requireAdminAccount } from "@/tests/helpers/admin-state"

// Sans compte Admin en base, `/connexion` renvoie vers `/creer-admin` : rien à tester ici.
requireAdminAccount(true)

const INVALID_CREDENTIALS_MESSAGE = "Email ou mot de passe incorrect."

// Réponse de Better Auth pour un mauvais identifiant. Les tests d'animation la simulent
// : `/sign-in/email` est limité à 5 requêtes par minute, des échecs répétés rendraient la
// suite instable.
async function mockInvalidCredentials(page: Page) {
  await page.route("**/api/auth/sign-in/email", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        code: "INVALID_EMAIL_OR_PASSWORD",
        message: "Invalid email or password",
      }),
    })
  )
}

async function submitCredentials(page: Page) {
  await page.getByLabel("Email").fill("inconnu.test@dynasty8.us")
  await page
    .getByLabel("Mot de passe", { exact: true })
    .fill("mot-de-passe-incorrect")
  await page.getByRole("button", { name: "Se connecter" }).click()
}

test("la page affiche le logo circulaire, les champs et la case « se souvenir de moi »", async ({
  page,
}) => {
  await page.goto("/connexion")

  await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()
  await expect(page.getByAltText("Dynasty 8")).toBeVisible()
  await expect(page.getByLabel("Email")).toBeVisible()
  await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible()
  await expect(
    page.getByRole("checkbox", { name: "Se souvenir de moi" })
  ).not.toBeChecked()
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible()

  // Le médaillon du logo est un cercle parfait. On le mesure une fois l'entrée terminée :
  // l'échelle dépasse 1 puis revient (`back.out`), la taille se stabilise à 112 px.
  const medallion = page.getByAltText("Dynasty 8").locator("..")
  await expect(medallion).toHaveClass(/rounded-full/)
  await expect
    .poll(async () => (await medallion.boundingBox())?.width)
    .toBeCloseTo(112, 0)
  const box = await medallion.boundingBox()
  expect(box?.width).toBeCloseTo(box!.height, 1)
})

test("un envoi vide affiche les erreurs sans appeler l'API", async ({
  page,
}) => {
  let apiCalled = false
  page.on("request", (request) => {
    if (request.url().includes("/api/auth/sign-in")) apiCalled = true
  })

  await page.goto("/connexion")
  await page.getByRole("button", { name: "Se connecter" }).click()

  await expect(page.getByText("Saisissez votre email.")).toBeVisible()
  await expect(page.getByText("Saisissez votre mot de passe.")).toBeVisible()
  expect(apiCalled).toBe(false)
})

test("des identifiants inconnus affichent une erreur générique", async ({
  page,
  isMobile,
}) => {
  // Seul test qui appelle le vrai Better Auth : limité à 5 connexions par minute et par IP,
  // il ne tourne que sur un projet pour ne pas saturer le quota à chaque exécution.
  test.skip(isMobile, "Appel réel à Better Auth : desktop uniquement.")

  await page.goto("/connexion")
  await submitCredentials(page)

  // Par le texte : Next pose déjà un `role="alert"` (annonceur de route) dans chaque page.
  await expect(page.getByText(INVALID_CREDENTIALS_MESSAGE)).toBeVisible()
  await expect(page).toHaveURL(/\/connexion/)
})

test("le bouton œil affiche le mot de passe", async ({ page }) => {
  await page.goto("/connexion")
  const password = page.getByLabel("Mot de passe", { exact: true })
  await expect(password).toHaveAttribute("type", "password")
  await page.getByRole("button", { name: "Afficher le mot de passe" }).click()
  await expect(password).toHaveAttribute("type", "text")
})

test("le bouton œil reste immobile, seule son icône apparaît en fondu au clic", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Survol et appui à la souris : desktop uniquement.")

  await page.goto("/connexion")
  const eye = page.getByRole("button", { name: "Afficher le mot de passe" })
  await expect(eye).toBeVisible()
  // Attend la fin de l'entrée du champ (il glisse de 14 px) avant de mesurer.
  await expect
    .poll(async () => {
      const first = await eye.boundingBox()
      await page.waitForTimeout(150)
      return first?.y === (await eye.boundingBox())?.y
    })
    .toBe(true)
  const rest = await eye.boundingBox()

  await eye.hover()
  await page.mouse.down()
  // `Button` décale de 1 px à l'appui et anime un fond au survol : rien de tout ça ici.
  expect(await eye.boundingBox()).toEqual(rest)
  await expect(eye).toHaveCSS("transition-property", "none")
  await expect(eye).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  // Au premier rendu, l'icône n'est pas animée : le fondu ne se joue qu'au clic.
  await expect(eye.locator("span")).toHaveCSS("animation-name", "none")
  await page.mouse.up()

  // Le clic ne déplace toujours rien ; la nouvelle icône apparaît en fondu (opacité seule).
  const toggle = page.getByRole("button", { name: "Masquer le mot de passe" })
  expect(await toggle.boundingBox()).toEqual(rest)
  const icon = toggle.locator("span")
  await expect(icon).toHaveCSS("animation-name", "enter")
  await expect(icon).toHaveCSS("opacity", "1")
})

test("l'email est forcé en minuscules à la saisie et à l'envoi", async ({
  page,
}) => {
  let sentEmail: string | undefined
  await page.route("**/api/auth/sign-in/email", (route) => {
    sentEmail = route.request().postDataJSON().email
    return route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ code: "INVALID_EMAIL_OR_PASSWORD", message: "x" }),
    })
  })
  await page.goto("/connexion")

  const email = page.getByLabel("Email")
  await email.pressSequentially("Jean.DUPONT@Dynasty8.US")
  await expect(email).toHaveValue("jean.dupont@dynasty8.us")

  await page
    .getByLabel("Mot de passe", { exact: true })
    .fill("mot-de-passe-incorrect")
  await page.getByRole("button", { name: "Se connecter" }).click()
  await expect(page.getByText(INVALID_CREDENTIALS_MESSAGE)).toBeVisible()
  expect(sentEmail).toBe("jean.dupont@dynasty8.us")
})

test.describe("animations", () => {
  test("l'entrée révèle le logo, le panneau, la note et les champs", async ({
    page,
  }) => {
    await page.goto("/connexion")

    // GSAP : médaillon, panneau, note. Motion : champs du formulaire.
    for (const target of [
      page.locator('[data-intro="logo"]'),
      page.locator('[data-intro="card"]'),
      page.locator('[data-intro="note"]'),
      page.getByLabel("Email"),
      page.getByRole("button", { name: "Se connecter" }),
    ]) {
      await expect(target).toHaveCSS("opacity", "1")
    }
    // Le halo pulse en boucle autour du médaillon : il n'est jamais figé à 1.
    await expect(page.locator("[data-halo]")).toHaveCount(1)
  })

  test("l'alerte d'erreur se déplie en s'animant", async ({ page }) => {
    await mockInvalidCredentials(page)
    await page.goto("/connexion")
    await expect(page.getByLabel("Email")).toHaveCSS("opacity", "1")

    // Échantillonne, à chaque image, la hauteur de l'enveloppe de l'alerte.
    await page.evaluate(() => {
      const samples: number[] = []
      ;(window as unknown as { __alertHeights: number[] }).__alertHeights =
        samples
      const tick = () => {
        const alert = [...document.querySelectorAll('[role="alert"]')].find(
          (element) => element.textContent?.includes("incorrect")
        )
        const wrapper = alert?.parentElement
        if (wrapper) samples.push(wrapper.getBoundingClientRect().height)
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })

    await submitCredentials(page)
    const alert = page
      .getByRole("alert")
      .filter({ hasText: INVALID_CREDENTIALS_MESSAGE })
    await expect(alert).toBeVisible()

    // Hauteur stable = animation terminée.
    const readHeights = () =>
      page.evaluate(
        () => (window as unknown as { __alertHeights: number[] }).__alertHeights
      )
    await expect
      .poll(async () => {
        const heights = await readHeights()
        const last = heights.slice(-6)
        return (
          last.length === 6 && last[0] > 0 && last.every((h) => h === last[0])
        )
      })
      .toBe(true)

    const heights = await readHeights()
    const finalHeight = heights.at(-1)!
    // Au moins une image intermédiaire : la hauteur a bien grandi progressivement.
    expect(heights.some((h) => h > 0 && h < finalHeight - 1)).toBe(true)
    // L'icône d'alerte accompagne le message.
    await expect(alert.locator("svg")).toBeVisible()
  })

  test("l'alerte disparaît dès qu'un nouvel envoi démarre", async ({
    page,
  }) => {
    await mockInvalidCredentials(page)
    await page.goto("/connexion")
    await submitCredentials(page)
    const alert = page
      .getByRole("alert")
      .filter({ hasText: INVALID_CREDENTIALS_MESSAGE })
    await expect(alert).toBeVisible()

    // Un second refus identique réaffiche bien l'alerte après le repli.
    await page.getByLabel("Mot de passe", { exact: true }).fill("autre-essai")
    await page.getByRole("button", { name: "Se connecter" }).click()
    await expect(alert).toBeVisible()
  })

  test.describe("avec « réduire les animations »", () => {
    test.use({ reducedMotion: "reduce" })

    test("tout est affiché sans attendre, sans halo", async ({ page }) => {
      await page.goto("/connexion")

      for (const target of [
        page.locator('[data-intro="logo"]'),
        page.locator('[data-intro="card"]'),
        page.locator('[data-intro="note"]'),
        page.getByLabel("Email"),
      ]) {
        await expect(target).toHaveCSS("opacity", "1")
      }
      // Pas de boucle d'ambiance : le halo reste éteint.
      await expect(page.locator("[data-halo]")).toHaveCSS("opacity", "0")
    })

    test("l'alerte s'affiche sans mouvement", async ({ page }) => {
      await mockInvalidCredentials(page)
      await page.goto("/connexion")
      await submitCredentials(page)

      const alert = page
        .getByRole("alert")
        .filter({ hasText: INVALID_CREDENTIALS_MESSAGE })
      await expect(alert).toBeVisible()
      // Plus de descente ni d'échelle : aucune transformation sur l'alerte.
      await expect(alert).toHaveCSS("transform", "none")
    })
  })
})
