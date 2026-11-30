import { expect, test } from "@playwright/test";
import { t } from "../src/i18n";
import { watchForErrors } from "./helpers";

// Sunita (the sample phone holder) hears read-backs in Hindi; the screens are in English.
const hi = (key: Parameters<typeof t>[1]) => t("hi-IN", key);

test("a judge with no key can run the whole sample visit", async ({ page }) => {
  const noErrors = watchForErrors(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Voice health card");
  await page.getByRole("button", { name: "Try with a sample family" }).first().click();

  // Home: the family, with Sunita picked.
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: "Hello, Sunita" })).toBeVisible();
  const family = page.getByRole("radiogroup", { name: "Who is this visit for?" });
  await expect(family.getByRole("radio")).toHaveCount(3);
  await expect(family.getByRole("radio", { name: /Sunita/ })).toHaveAttribute("aria-checked", "true");

  // Home is in the set-up language (English). The doctor holds the phone for
  // the recording and the photo, so those screens are English even for Sunita.
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  await expect(page.getByText(hi("done"), { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: t("en-IN", "useSamplePhoto") }).click();

  // The read-back, in Hindi, with the unclear name flagged.
  await expect(page.getByRole("heading", { name: new RegExp(hi("isThisRight")) })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("Amlodipine", { exact: true })).toBeVisible();
  await expect(page.getByText("Metformin", { exact: true })).toBeVisible();
  await expect(page.getByText(hi("pleaseCheck")).first()).toBeVisible();
  await expect(page.locator('[lang="hi"]').first()).toBeVisible();
  // One language per screen: no English captions on Sunita's Hindi read-back.
  await expect(page.getByText("Is this right?", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Yes, correct", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: new RegExp(hi("yesCorrect")) }).click();
  // The saved moment names who it was saved for, and offers to hear it again.
  await expect(page.getByRole("status").filter({ hasText: "Sunita" })).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(hi("hearAgain")) })).toBeVisible();

  // Medicines: mark one taken, and it stays taken after a reload.
  // Sunita's Medicines screen is in her language, Hindi, title included.
  await page.getByRole("button", { name: new RegExp(hi("todayMedicines")) }).click();
  await expect(page.getByRole("heading", { name: hi("tab.medicines"), level: 1 })).toBeVisible();
  // Each Taken button is named in Hindi with the English after it: "ले ली (Taken): Metformin".
  const takeButtons = page.getByRole("button", { name: new RegExp(`^${hi("taken")} \\(Taken\\):`) });
  const before = await takeButtons.count();
  expect(before).toBeGreaterThan(0);
  await takeButtons.last().click();
  await expect(takeButtons).toHaveCount(before - 1);

  // After a reload the app opens on Home, in English; its Medicines tab opens Sunita's Hindi screen.
  await page.reload();
  await page.getByRole("button", { name: "Medicines", exact: true }).click();
  await expect(page.getByRole("heading", { name: hi("tab.medicines"), level: 1 })).toBeVisible();
  await expect(takeButtons).toHaveCount(before - 1);

  // Doctor card (its tab is labelled in Hindi on her screen): always in English.
  await page.getByRole("button", { name: hi("tab.doctor") }).click();
  await expect(page.getByText("Sunita Sharma").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("name unclear, check prescription")).toBeVisible();

  // Ramesh's card shows his own earlier visit, not Sunita's.
  // Whose card: the chip in the title bar unfolds the family row.
  await page.getByRole("button", { name: /Whose card/ }).click();
  await page.getByRole("radio", { name: /Ramesh/ }).click();
  await expect(page.getByText("Ramesh Sharma").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Fever and cough").first()).toBeVisible();

  noErrors();
});

test("a direct link opens the sample family inside the app, with no clicks", async ({ page }) => {
  const noErrors = watchForErrors(page);

  await page.goto("/app?sample=1");
  await expect(page.getByRole("heading", { name: "Hello, Sunita" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Who is this visit for?" }).getByRole("radio")).toHaveCount(3);
  // The link is tidied away, so a reload or a shared screenshot shows the plain address.
  await expect(page).toHaveURL(/\/app$/);

  // English names reach buttons labelled in the patient's language.
  await page.getByRole("button", { name: /Medicines/ }).click();
  await expect(page.getByRole("button", { name: /\(Taken\): Metformin/ }).first()).toBeVisible();

  noErrors();
});

test("the read-back asks before Back throws the visit away", async ({ page }) => {
  const noErrors = watchForErrors(page);
  await page.goto("/app?sample=1");
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.locator("[class*=footer] button").first().click();
  await expect(page.getByRole("heading", { name: new RegExp(hi("isThisRight")) })).toBeVisible({ timeout: 10_000 });

  // Back first asks; keeping it stays on the read-back.
  await page.locator("header button").first().click();
  const ask = page.getByRole("alertdialog");
  await expect(ask).toBeVisible();
  await ask.getByRole("button").first().click();
  await expect(ask).toHaveCount(0);
  await expect(page.getByRole("heading", { name: new RegExp(hi("isThisRight")) })).toBeVisible();

  // Discarding goes home without saving.
  await page.locator("header button").first().click();
  await page.getByRole("alertdialog").getByRole("button").last().click();
  await expect(page.getByRole("heading", { name: "Hello, Sunita" })).toBeVisible();
  noErrors();
});

test("a tick is drawn once, not again when Medicines is reopened", async ({ page }) => {
  await page.goto("/app?sample=1");
  await page.getByRole("button", { name: "Medicines", exact: true }).click();
  await page.getByRole("button", { name: /\(Taken\):/ }).first().click();
  const tick = page.getByRole("img", { name: /\(Taken\)/ }).first();
  await expect(tick).toBeVisible();
  // Leave and come back after the moment has passed: the tick is already drawn, not animated.
  await page.waitForTimeout(1600);
  await page.getByRole("button", { name: hi("tab.home") }).click();
  await page.getByRole("button", { name: "Medicines", exact: true }).click();
  const animation = await page.getByRole("img", { name: /\(Taken\)/ }).first().evaluate((el) => getComputedStyle(el).animationName);
  expect(animation).toBe("none");
});
