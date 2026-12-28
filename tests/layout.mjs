import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const width of [1366, 390, 320]) {
      const page = await b.newPage({
        viewport: { width, height: 768 },
        reducedMotion: "reduce",
        colorScheme: "dark",
      });
      page.setDefaultTimeout(10000);
      page.on("pageerror", (e) => console.log(e.message));
      await page.goto(process.env.TEST_URL || "http://localhost:3845");
      await page.evaluate(() => document.fonts.ready);
      async function inspect(name) {
        await page.waitForTimeout(150);
        const w = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        assert.equal(w, width, name);
        if (engine === chromium)
          await page.screenshot({
            path: "/tmp/rz-" + name + width + ".png",
            fullPage: true,
          });
      }
      const theme = () =>
        page.evaluate(() => document.documentElement.dataset.theme);
      assert.equal(await theme(), "dark");
      await inspect("home");
      await page.getByRole("button", { name: "Switch to light mode" }).click();
      assert.equal(await theme(), "light");
      await page.reload();
      assert.equal(await theme(), "light");
      await page.getByRole("button", { name: "Switch to dark mode" }).click();
      assert.equal(await theme(), "dark");
      await page.getByText("Start a mock interview", { exact: true }).click();
      await page.locator("#role").waitFor();
      await inspect("role");
      await page.locator("#role").fill("backend");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.equal(
        await page.locator("#role").inputValue(),
        "Backend Developer",
      );
      await page.getByText("Continue", { exact: true }).click();
      await inspect("background");
      await page.getByText("Continue to mic check").click();
      await inspect("check");
      await page.getByRole("button", { name: "Switch to light mode" }).click();
      assert.equal(await theme(), "light");
      await page.getByText("Back", { exact: true }).click();
      await page.getByText("Back", { exact: true }).click();
      assert.equal(
        await page.locator("#role").inputValue(),
        "Backend Developer",
      );
      console.log(engine.name(), width, "passed");
      await page.close();
    }
  } finally {
    await b.close();
  }
}
