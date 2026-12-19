import { expect, test } from "@playwright/test";

test.describe("VISTACINÉ Phase 2 Full-Stack Browser Verification", () => {
  test("homepage, /movies catalogue, live FastAPI filtering, movie detail cast/crew, and routes work with zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // 1. Homepage loads & hero visible
    await expect(
      page.getByRole("heading", {
        name: /Where architecture, acoustic craft, and cinema converge/i,
      })
    ).toBeVisible();

    // 2. Search filters records via live API / catalog
    const searchInput = page.getByLabel("Search sample movies");
    await searchInput.fill("Solar");
    await expect(page.getByText("Solar Archive")).toBeVisible();
    await expect(page.getByText("Monsoon Meridian")).toBeHidden();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText("Monsoon Meridian")).toBeVisible();

    // 3. City selector updates active city & persists across reload
    await page
      .getByRole("button", { name: /Select city \(current: Mumbai\)/i })
      .first()
      .click();
    await page.getByRole("button", { name: /Bengaluru/i }).click();
    await expect(
      page.getByRole("heading", { name: /Premium Cinemas in Bengaluru/i })
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: /Premium Cinemas in Bengaluru/i })
    ).toBeVisible();

    // 4. Optional 3D Panorama works
    await page.getByRole("button", { name: /Launch 3D Panorama/i }).click();
    await expect(page.getByText(/Active Selection \(1\/4\)/i)).toBeVisible();
    await page.getByRole("button", { name: /Next featured film/i }).click();
    await expect(page.getByText(/Active Selection \(2\/4\)/i)).toBeVisible();

    // 5. Keyboard shortcut `/` opens global search overlay and `Escape` closes it
    await page.locator("body").click({ position: { x: 10, y: 10 } });
    await page.keyboard.press("/");
    await expect(
      page.getByRole("dialog", { name: /Featured Sample Fixtures/i })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: /Featured Sample Fixtures/i })
    ).toBeHidden();

    // 6. Navigate to Movie Detail and inspect Cast & Crew
    await page.getByLabel("View details for Monsoon Meridian").first().click();
    await expect(page).toHaveURL(/\/movies\/monsoon-meridian/);
    await expect(
      page.getByRole("heading", { name: "Monsoon Meridian" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Cast & Crew/i })
    ).toBeVisible();
    await expect(page.getByText("Aarav Menon")).toBeVisible();
    await expect(page.getByText("Meera Nair")).toBeVisible();

    // 7. Navigate to dedicated /movies catalogue + other routes
    await page.goto("/movies");
    await expect(
      page.getByRole("heading", { name: /Movie Catalogue/i })
    ).toBeVisible();

    await page.goto("/cinemas");
    await expect(
      page.getByRole("heading", { name: /VISTACINÉ Theatre Directory/i })
    ).toBeVisible();

    await page.goto("/offers");
    await expect(
      page.getByRole("heading", { name: /Privileges & Experiences/i })
    ).toBeVisible();

    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: /Patron Account & Preferences/i })
    ).toBeVisible();

    await page.goto("/info/accessibility");
    await expect(
      page.getByRole("heading", { name: /Inclusive Cinema Discovery/i })
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("mobile layout is usable without horizontal overflow and mobile menu works", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const hasHorizontalOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
      );
    });
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Mobile Navigation" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Mobile Navigation" })
    ).toBeHidden();

    expect(consoleErrors).toEqual([]);
  });
});
