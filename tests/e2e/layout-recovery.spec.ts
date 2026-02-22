import { expect, test, type Locator, type Page } from "@playwright/test"

async function getViewportRatio(locator: Locator) {
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const w = Math.max(0, Math.min(rect.right, vw) - Math.max(rect.left, 0))
    const h = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0))
    const area = w * h
    const total = Math.max(1, rect.width * rect.height)
    return area / total
  })
}

async function expectMostlyVisible(locator: Locator, minRatio: number, timeout = 4000) {
  await expect(locator).toBeVisible()
  await expect
    .poll(async () => getViewportRatio(locator), { timeout, intervals: [100, 150, 250, 350] })
    .toBeGreaterThan(minRatio)
}

function clearStorageOnLoad(page: Page) {
  return page.addInitScript(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })
}

function installDiagnostics(page: Page) {
  const events: string[] = []
  page.on("pageerror", (error) => {
    events.push(`pageerror: ${error.message}`)
  })
  page.on("console", (msg) => {
    const type = msg.type()
    if (type === "error" || type === "warning") {
      events.push(`console.${type}: ${msg.text()}`)
    }
  })
  return events
}

test("home core panels are visible on initial load", async ({ page }) => {
  await clearStorageOnLoad(page)
  const events = installDiagnostics(page)
  await page.goto("/")
  await page.waitForTimeout(600)

  if ((await page.locator('[data-modular-id="main_window_shell"]').count()) === 0) {
    const readyState = await page.evaluate(() => document.readyState)
    const bodyText = await page.locator("body").innerText().catch(() => "")
    throw new Error(
      [
        `main_window_shell missing`,
        `readyState=${readyState}`,
        `events=${events.join(" || ") || "<none>"}`,
        `body=${bodyText.slice(0, 260)}`,
      ].join("\n")
    )
  }

  const mainShell = page.locator('[data-modular-id="main_window_shell"]')
  const today = page.locator('[data-modular-id="main_session_log"]')
  const widgets = page.locator('[data-modular-id="main_widget_dock"]')

  await expectMostlyVisible(mainShell, 0.45)
  await expect(page.getByTestId("timer-readout")).toBeVisible()
  await expectMostlyVisible(today, 0.2)
  await expectMostlyVisible(widgets, 0.2)
})

test("home panels remain visible after tab switching", async ({ page }) => {
  await clearStorageOnLoad(page)
  await page.goto("/")

  await page.getByRole("link", { name: "Stats" }).click()
  await expect(page).toHaveURL(/\/stats$/)

  await page.getByRole("link", { name: "Settings" }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(page.getByRole("button", { name: /Reset Panel Layout/i })).toBeVisible()
  await expect(page.getByRole("button", { name: /Enter Full Screen|Exit Full Screen/i })).toBeVisible()

  await page.getByRole("link", { name: "Player" }).click()
  await expect(page).toHaveURL(/\/$/)

  await expectMostlyVisible(page.locator('[data-modular-id="main_window_shell"]'), 0.45)
  await expectMostlyVisible(page.locator('[data-modular-id="main_session_log"]'), 0.2)
  await expectMostlyVisible(page.locator('[data-modular-id="main_widget_dock"]'), 0.2)
})

test("corrupted modular layout storage is auto-recovered", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "modular_card_main_window_shell",
      JSON.stringify({ x: 99999, y: 99999, w: 620, h: 140 })
    )
    window.localStorage.setItem(
      "modular_card_main_session_log",
      JSON.stringify({ x: 99999, y: 99999, w: 900, h: 120 })
    )
    window.localStorage.setItem(
      "modular_card_main_widget_dock",
      JSON.stringify({ x: -99999, y: 99999, w: 900, h: 120 })
    )
  })

  await page.goto("/")

  await expectMostlyVisible(page.locator('[data-modular-id="main_window_shell"]'), 0.45, 6000)
  await expectMostlyVisible(page.locator('[data-modular-id="main_session_log"]'), 0.2, 6000)
  await expectMostlyVisible(page.locator('[data-modular-id="main_widget_dock"]'), 0.2, 6000)
})
