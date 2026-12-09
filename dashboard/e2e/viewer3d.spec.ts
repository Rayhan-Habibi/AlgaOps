// E2E verification of the dedicated WebGL2 3D Hardware & PBR Digital Twin (/3d/)
// and high-DPI PNG render export of the Evolved Architecture SVG.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("interactive 3D hardware viewer loads under strict CSP, orbits, and switches Trust-Gated scenarios", async ({ page }) => {
  const cspErrors: string[] = [];
  page.on("pageerror", (err) => cspErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().toLowerCase().includes("content security policy")) {
      cspErrors.push(msg.text());
    }
  });

  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto("/3d/");
  await expect(page.locator("#gl-canvas")).toBeVisible();
  await expect(page.getByTestId("hud-telemetry")).toContainText("NORMAL");
  await expect(page.getByTestId("hud-telemetry")).toContainText("OPEN -> LAYER 2");

  // Orbit drag 360 interaction on the 3D WebGL canvas
  const box = await page.locator("#gl-canvas").boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.68, box.y + box.height * 0.42, { steps: 8 });
    await page.mouse.up();
  }

  // Switch to Sensor Fault -> verify Trust Gate LOCKS and suppresses pump alert
  await page.locator('.sc-btn[data-sc="sensor_fault"]').click();
  await expect(page.getByTestId("hud-telemetry")).toContainText("CHECK SENSOR");
  await expect(page.getByTestId("hud-telemetry")).toContainText("LOCKED (LAYER 2 SUPPRESSED)");

  // Switch to Sparger Biofouling -> verify PBR hydraulic regime updates
  await page.locator('.sc-btn[data-sc="sparger_fouling"]').click();
  await expect(page.getByTestId("hud-telemetry")).toContainText("CHECK EQUIPMENT");
  await expect(page.getByTestId("hud-telemetry")).toContainText("sparger_fouling_or_headloss_watch");

  // Select PBR 6-column subassembly & verify detail specs update
  await page.locator('#part-tree button[data-part="pbr_columns"]').click();
  await expect(page.getByTestId("part-detail")).toContainText("Photobioreactor");

  // Return to overview + normal for clean preview capture
  await page.locator('.sc-btn[data-sc="normal"]').click();
  await page.locator('#camera-presets button[data-cam="overview"]').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(ROOT, "docs", "assets", "design", "AlgaOps_3D_WebViewer_Preview.png") });

  expect(cspErrors).toEqual([]);
});

test("renders AlgaOps_Evolved_Architecture.svg into crisp PNG artifact", async ({ page }) => {
  const svgPath = path.join(ROOT, "docs", "assets", "design", "AlgaOps_Evolved_Architecture.svg");
  const svgText = readFileSync(svgPath, "utf8");
  await page.setViewportSize({ width: 1800, height: 1040 });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#071312">${svgText}</body></html>`);
  await expect(page.locator("svg")).toBeVisible();
  await page.locator("svg").screenshot({
    path: path.join(ROOT, "docs", "assets", "design", "AlgaOps_Evolved_Architecture.png"),
  });
});
