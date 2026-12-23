/**
 * Real pointer and keyboard input, accessible names and announcements.
 *
 * Run with `npx playwright test tests/browser`.
 */

import { expect, type Page, test } from "@playwright/test";
import type { PlanetChoice } from "../../src/common/model/PlanetChoice.js";
import type { SynodicMotionModel } from "../../src/synodic/model/SynodicMotionModel.js";

type SimWindow = {
  phet: { joist: { sim: { selectedScreenProperty: { value: { hasView(): boolean; model: SynodicMotionModel } } } } };
  announcements: string[];
};

async function open(page: Page, screen: number): Promise<void> {
  await page.goto(`/?screens=${screen}&ea`);
  await page.waitForFunction(
    () => (window as unknown as Partial<SimWindow>).phet?.joist?.sim?.selectedScreenProperty?.value?.hasView() === true,
    undefined,
    { timeout: 60_000 },
  );
  // The splash screen covers the sim, and catches the mouse, until it has faded out.
  await expect(page.locator("#splash-container")).toHaveCount(0);
  // Record everything written to the live regions; the sim clears them soon after.
  await page.evaluate(() => {
    const announcements: string[] = [];
    (window as unknown as SimWindow).announcements = announcements;
    new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const element = mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
        const text = element?.closest("[aria-live]")?.textContent;
        if (text) {
          announcements.push(text);
        }
      }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  });
}

/** Waits for an announcement matching `pattern`. */
async function expectAnnouncement(page: Page, pattern: RegExp): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => (window as unknown as SimWindow).announcements.join("\n")))
    .toMatch(pattern);
}

function synodicTime(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value.model.timeProperty.value,
  );
}

/** Waits until the sim has handled pending input, which it does once per animation frame. */
async function nextFrames(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

test("grabbing Saturn off-centre does not move time", async ({ page }) => {
  await open(page, 3);
  await page.evaluate(() => {
    const model = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value.model;
    const choices = model.targetChoiceProperty.value.constructor as typeof PlanetChoice;
    model.targetChoiceProperty.value = choices.SATURN;
    model.snapProperty.value = false;
  });
  const geometry = await page.evaluate(() => {
    type ViewNode = { globalBounds: { centerX: number; centerY: number }; children: ViewNode[]; planetNodes?: Body[] };
    type Body = ViewNode & { disc: ViewNode };
    const view = (
      window as unknown as { phet: { joist: { sim: { selectedScreenProperty: { value: { view: ViewNode } } } } } }
    ).phet.joist.sim.selectedScreenProperty.value.view;
    const find = (node: ViewNode): Body[] | undefined => {
      if (node.planetNodes !== undefined) {
        return node.planetNodes;
      }
      for (const child of node.children) {
        const found = find(child);
        if (found !== undefined) {
          return found;
        }
      }
      return undefined;
    };
    const target = find(view)?.[1];
    if (target === undefined) {
      throw new Error("no target planet");
    }
    const angle = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value.model
      .targetLongitudeProperty.value;
    return { x: target.disc.globalBounds.centerX, y: target.disc.globalBounds.centerY, angle };
  });

  const before = await synodicTime(page);
  // 5 px to the side of the centre, then 1 px straight outward.
  const outward = { x: Math.cos(geometry.angle), y: -Math.sin(geometry.angle) };
  const grab = { x: geometry.x - 5 * outward.y, y: geometry.y + 5 * outward.x };
  await page.mouse.move(grab.x, grab.y);
  await page.mouse.down();
  await page.mouse.move(grab.x + outward.x, grab.y + outward.y);
  await nextFrames(page);
  const nudged = await synodicTime(page);
  expect(Math.abs(nudged - before) * 365.25).toBeLessThan(1);
  // A real sideways drag still works.
  await page.mouse.move(grab.x - 20 * outward.y, grab.y + 20 * outward.x);
  await nextFrames(page);
  expect(Math.abs((await synodicTime(page)) - before) * 365.25).toBeGreaterThan(50);
  await page.mouse.up();
});

test("arrow keys move the focused planet", async ({ page }) => {
  await open(page, 3);
  const before = await synodicTime(page);
  await page
    .getByText(/^Earth, heliocentric longitude/)
    .first()
    .focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => synodicTime(page)).toBeGreaterThan(before);
});

test("step buttons have different names", async ({ page }) => {
  for (const screen of [1, 3, 5]) {
    await open(page, screen);
    await expect(page.getByRole("button", { name: "Step Backward" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Step Forward" })).toHaveCount(1);
  }
});

test("Synodic Motion announces jumps and Zero Counter, and describes the sky", async ({ page }) => {
  await open(page, 3);
  await expect(page.getByText(/No reference marks are set/)).toBeAttached();
  await page.getByRole("button", { name: "Jump to the next configuration" }).press("Enter");
  await expectAnnouncement(page, /reached\. Counter/);
  await page.getByRole("button", { name: "Zero the counter" }).press("Enter");
  await expectAnnouncement(page, /Counter zeroed\. .*the Sun appears at ecliptic longitude [\d.]+ degrees/);
  await expect(page.getByText(/reference marks set when the counter was zeroed: Sun 0\.0°/)).toBeAttached();
});

test("Orbits lists the orbital data", async ({ page }) => {
  await open(page, 1);
  await expect(page.getByRole("listitem").filter({ hasText: "sidereal period" })).toHaveCount(6);
  await expect(
    page.getByText(/^Mars: distance 1\.524 AU, sidereal period 1\.88 years, speed 24\.1 km\/s$/),
  ).toBeAttached();
});

test("the calculator names its entry and announces results", async ({ page }) => {
  await open(page, 4);
  await page.getByRole("button", { name: "Enter period: Synodic period S, 1.090 yr" }).press("Enter");
  for (const key of ["0", ".", "8"]) {
    await page.keyboard.press(key);
  }
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Enter period: Synodic period S, 0.800 yr" })).toBeAttached();
  await expectAnnouncement(page, /a superior planet needs S > 1 yr/);
  await page.getByRole("radio", { name: "Inferior" }).press("Space");
  await expectAnnouncement(page, /Sidereal period P: 0\.444 yr/);
});
