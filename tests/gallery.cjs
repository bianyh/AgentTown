// Pass GALLERY_URL to check all six deployed GIFs on a multi-project host.
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const engine = process.env.BROWSER || "chromium";
if (!["chromium", "firefox", "webkit"].includes(engine))
  throw Error("Unknown BROWSER");
const driver = require("playwright-core")[engine];
async function check() {
  const browser = await driver.launch({
    executablePath:
      process.env.BROWSER_PATH ||
      (engine === "chromium" ? process.env.CHROME : undefined),
  });
  try {
    const page = await browser.newPage({
      locale: "en-US",
      viewport: { width: 1280, height: 850 },
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    const home =
      process.env.GALLERY_URL ||
      pathToFileURL(path.resolve(__dirname, "../gallery/index.html")).href;
    const ids = [
      "AgentTown",
      "RepoCinema",
      "GitHub-Wrapped",
      "DevTimeMachine",
      "RepoLens",
      "OpenReplayMe",
    ];
    await page.goto(home + "?lang=zh#RepoLens");
    await page.waitForSelector('#front[href*="RepoLens"]');
    await page.click("[data-g=work]");
    assert.equal(await page.locator("article").count(), 2);
    await page.click("[data-g=all]");
    assert.equal(await page.locator("article").count(), 6);
    for (const [i, id] of ids.entries()) {
      await page.click(`[data-i="${i}"]`);
      const url = new URL(
        await page.getAttribute("#front", "href"),
        page.url(),
      );
      assert.equal(url.pathname, "/" + id + "/");
      assert.equal(url.searchParams.get("lang"), "zh");
      assert.equal(
        await page.getAttribute(
          `article:nth-child(${i + 1}) a:last-child`,
          "href",
        ),
        "https://github.com/bianyh/" + id,
      );
      if (process.env.GALLERY_URL) {
        await page.waitForFunction(
          (id) => {
            const img = document.querySelector("#demo");
            return (
              !img.hidden &&
              img.src.endsWith("/" + id + "/demo.gif") &&
              img.naturalWidth > 400
            );
          },
          id,
          { timeout: 40000 },
        );
      }
    }
    if (process.env.GALLERY_URL) {
      await page.click("#motion");
      assert.ok(await page.isVisible("#preview"));
    }
    await page.keyboard.press("ArrowRight");
    await page.waitForSelector('#featured:has-text("AgentTown")');
    await page.click("#locale");
    await page.waitForSelector('html[lang="en"] #front[href*="lang=en"]');
    for (const width of [1030, 840, 680, 390, 320]) {
      await page.setViewportSize({ width, height: 825 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Gallery checks passed");
  } finally {
    await browser.close();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
