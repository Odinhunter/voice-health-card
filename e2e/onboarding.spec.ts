import { expect, test } from "@playwright/test";
import { t } from "../src/i18n";
import { watchForErrors } from "./helpers";

const ta = (key: Parameters<typeof t>[1]) => t("ta-IN", key);

test("a new family sets up on the phone, and it is remembered", async ({ page }) => {
  const noErrors = watchForErrors(page);

  await page.goto("/");
  await page.getByRole("link", { name: "Set up my family" }).first().click();
  await expect(page).toHaveURL(/\/start$/);

  // Hello: welcome and language on one screen. Picking Tamil switches the screen to Tamil.
  await expect(page.getByRole("heading", { name: /language/ })).toBeVisible();
  await page.getByRole("button", { name: /தமிழ்/ }).click();
  await expect(page.getByRole("heading", { name: ta("onb.welcome") })).toBeVisible();
  await page.getByRole("button", { name: ta("onb.start") }).click();

  // About you: only the name is needed.
  await expect(page.getByRole("heading", { name: ta("onb.you") })).toBeVisible();
  await page.getByLabel(ta("patientName")).fill("Ravi Kumar");
  await page.getByRole("button", { name: ta("onb.next") }).click();

  // Family: add a mother who speaks Hindi.
  await expect(page.getByRole("heading", { name: ta("onb.family") })).toBeVisible();
  await page.getByRole("button", { name: ta("addPerson") }).click();
  await page.getByLabel(ta("patientName")).fill("Kamala");
  await page.getByRole("button", { name: ta("relation.mother"), exact: true }).click();
  // Her language starts as yours; "Change" shows them all.
  await page.getByRole("button", { name: new RegExp(`^(${ta("change")}|Change)$`) }).click();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await page.getByLabel(ta("patientAge")).fill("70");
  await page.getByRole("button", { name: ta("addPerson"), exact: true }).click();
  await expect(page.getByText("Kamala")).toBeVisible();
  await page.getByRole("button", { name: ta("onb.finish") }).click();

  // The app opens on the phone holder's card, in Tamil.
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: ta("greeting").replace("{name}", "Ravi") })).toBeVisible();

  // Remembered after a reload; /start now goes straight to the app.
  await page.reload();
  await expect(page.getByRole("radio", { name: /Kamala/ })).toBeVisible();
  await page.goto("/start");
  await expect(page).toHaveURL(/\/app$/);

  // Home stays in the set-up language (Tamil) whoever is picked, with no second language.
  await page.getByRole("radio", { name: /Kamala/ }).click();
  await expect(page.getByRole("button", { name: ta("speak"), exact: true })).toBeVisible();
  await expect(page.getByText(t("hi-IN", "speak"), { exact: true })).toHaveCount(0);

  // Kamala's own screens are in her language (Hindi), title and tab bar included.
  await page.getByRole("button", { name: ta("tab.medicines") }).first().click();
  await expect(page.getByRole("heading", { name: t("hi-IN", "tab.medicines"), level: 1 })).toBeVisible();
  await expect(page.getByText(ta("tab.medicines"), { exact: true })).toHaveCount(0);

  noErrors();
});

test("the app sends someone with no family to onboarding", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/start$/);
});
