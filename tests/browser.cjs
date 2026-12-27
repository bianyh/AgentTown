const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright-core");
const file = (name, raw) => ({
  name,
  mimeType: "text/plain",
  buffer: Buffer.from(raw),
});
async function check(run) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 900 },
      locale: "en-US",
    });
    const errors = [];
    p.setDefaultTimeout(6000);
    p.on("pageerror", (err) => errors.push(String(err)));
    const url =
      process.env.TEST_URL ||
      pathToFileURL(path.resolve(__dirname, "../index.html")).href;
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    const download = async (selector) => {
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.click(selector),
      ]);
      return require("node:fs").readFileSync(await d.path());
    };
    await run(p, download);
    for (const width of [1280, 768, 390, 320]) {
      await p.setViewportSize({ width, height: 850 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        "horizontal overflow at " + width,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Browser checks passed");
  } finally {
    await browser.close();
  }
}

check(async (p, download) => {
  const lines = [
    {
      timestamp: 1,
      type: "event_msg",
      payload: { type: "user_message", message: "private example" },
    },
    {
      timestamp: 3,
      type: "response_item",
      payload: {
        type: "function_call",
        name: "shell",
        arguments: '{"cmd":"npm test"}',
      },
    },
    { timestamp: 4, type: "event_msg", payload: { type: "task_complete" } },
  ]
    .map((x) => JSON.stringify(x))
    .join("\n");
  await p.click("#step");
  assert.match(await p.innerText("#progress"), /002/);
  await p.setInputFiles("#files", [
    file("sensitive.jsonl", lines),
    file(
      "log.jsonl",
      '{"type":"user","timestamp":2,"message":{"content":"hello"}}',
    ),
  ]);
  await p.waitForSelector('#mode:has-text("Snapshot")');
  assert.ok(!(await p.content()).includes("private example"));
  assert.match(await p.innerText("#team"), /Done/);
  await p.evaluate(() => {
    document.querySelector("#seek").value = "2";
    document.querySelector("#seek").dispatchEvent(new Event("input"));
  });
  await p.click("#step");
  assert.match(await p.innerText("#team"), /Testing/);
  await p.click("#all");
  assert.equal(await p.locator("#events details").count(), 3);
  p.on("dialog", (d) => d.accept());
  await p.click("#private");
  assert.match(await p.innerText("#team"), /sensitive/);
  await p.click("#private");
  assert.doesNotMatch(await p.innerText("#team"), /sensitive/);
  await p.selectOption("#weather", "rain");
  const png = await download("#photo");
  assert.equal(png.readUInt32BE(16), 1728);
  await p.click("#reset");
  // Simulate a browser handle whose file is appended after monitoring begins.
  await p.evaluate((log) => {
    window.appendLog = log;
    window.showOpenFilePicker = async () => [
      { getFile: async () => new File([window.appendLog], "work.jsonl") },
    ];
    document.querySelector("#watch").disabled = false;
  }, lines);
  await p.click("#connect");
  await p.click("#watch");
  await p.waitForSelector('.job:has-text("Done")');
  await p.click("#pause");
  await p.evaluate(
    () =>
      (window.appendLog +=
        '\n{"type":"error","title":"Error","text":"Failed"}'),
  );
  await p.waitForTimeout(2300);
  assert.match(await p.innerText("#team"), /Done/);
  await p.click("#pause");
  await p.waitForSelector('.job:has-text("Error")');
  await p.click("#reset");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
