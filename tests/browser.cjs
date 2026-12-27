const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const engine = process.env.BROWSER || "chromium";
if (!["chromium", "firefox", "webkit"].includes(engine))
  throw Error("Unknown BROWSER");
const driver = require("playwright-core")[engine];
const file = (name, raw) => ({
  name,
  mimeType: "text/plain",
  buffer: Buffer.from(raw),
});
async function check(run) {
  const browser = await driver.launch({
    executablePath:
      process.env.BROWSER_PATH ||
      (engine === "chromium" ? process.env.CHROME : undefined),
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 900 },
      locale: "en-US",
    });
    const errors = [];
    p.setDefaultTimeout(15000);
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
    console.log(engine + " browser checks passed");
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
  // Test popup fallback with the source file name deliberately revealed.
  await p.evaluate(() =>
    Object.defineProperty(window, "documentPictureInPicture", {
      value: undefined,
      configurable: true,
    }),
  );
  const [mini] = await Promise.all([
    p.context().waitForEvent("page"),
    p.click("#float"),
  ]);
  await mini.waitForSelector("canvas");
  assert.doesNotMatch(
    await mini.content(),
    /private example|sensitive|npm test/,
  );
  assert.match(await mini.innerText("strong"), /Moss.*Testing/);
  await mini.locator("button").first().click();
  assert.match(await mini.innerText("strong"), /Ember/);
  await mini.locator("button").last().click();
  assert.match(await p.innerText("#pause"), /Resume/);
  await p.click("#pause");
  await p.click("#float");
  await p.waitForSelector("#float[aria-pressed=false]");
  await p.click("#downloadShift");
  await p.fill("#firstStep", "5");
  assert.equal(await p.isDisabled("#confirmShift"), true);
  await p.fill("#firstStep", "2");
  await p.click("#currentStep");
  const clip = await download("#confirmShift");
  assert.deepEqual(JSON.parse(clip), {
    format: "agenttown/shift-v1",
    desks: 2,
    steps: [
      [1, 0, 1],
      [0, 1, 3],
    ],
  });
  await p.click("#private");
  assert.doesNotMatch(await p.innerText("#team"), /sensitive/);
  await p.selectOption("#weather", "rain");
  const png = await download("#photo");
  assert.equal(png.readUInt32BE(16), 1728);
  p.setDefaultTimeout(35000);
  const gif = await download("#gif");
  assert.equal(gif.subarray(0, 6).toString(), "GIF89a");
  assert.equal(gif.readUInt16LE(6), 576);
  assert.equal(gif.readUInt16LE(8), 360);
  assert.ok(gif.length > 2000);
  require("./check-gif.cjs")(gif, { frames: 60, milliseconds: 6000 });
  if (process.env.GIF_FILE)
    require("node:fs").writeFileSync(process.env.GIF_FILE, gif);
  p.setDefaultTimeout(12000);

  await p.setInputFiles("#files", file("clip.town", clip));
  await p.waitForSelector('#mode:has-text("Activity replay")');
  assert.equal(await p.isVisible("#private"), false);
  assert.match(await p.innerText("#progress"), /2 \/ 2/);
  await p.click("#all");
  assert.equal(await p.locator("#events details").count(), 2);
  await p.locator("#lanes canvas").first().press("Home");
  assert.match(await p.innerText("#progress"), /0 \/ 2/);
  await p.locator("#lanes canvas").last().press("ArrowRight");
  assert.match(await p.innerText("#progress"), /1 \/ 2/);
  await p.locator("#lanes canvas").first().click();
  assert.match(await p.innerText("#team"), /Testing/);
  await p.setInputFiles("#files", file("bad.town", '{"format":1}'));
  await p.waitForSelector('#toast:has-text("invalid")');
  assert.match(await p.innerText("#progress"), /2 \/ 2/);

  await p.click("#reset");
  await p.click("#inspect");
  assert.equal(await p.locator("#lanes canvas").count(), 6);
  await p.click("#nextFault");
  assert.match(await p.innerText("#team .agent[aria-pressed=true]"), /Error/);
  await p.click("#handoff");
  assert.match(await p.innerText("#team .agent[aria-pressed=true]"), /Handoff/);
  await p.locator("#lanes canvas").first().press("Home");
  await p.selectOption("#speed", "100");
  await p.check("#breakOnError");
  await p.click("#replay");
  await p.waitForSelector(
    '#team .agent[aria-pressed=true] .job:has-text("Error")',
  );
  assert.equal((await p.innerText("#replay")).trim(), "Replay");
  assert.match(await p.innerText("#progress"), /^8 \/ 105/);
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
  // Exercise the dependency-free helper with generated local files only.
  const fs = require("node:fs/promises");
  const live = require("../tools/live.cjs");
  const root = await fs.mkdtemp(
    path.join(require("node:os").tmpdir(), "pixel-office-"),
  );
  let srv;
  try {
    const log = path.join(root, "sensitive.jsonl");
    await fs.writeFile(log, lines);
    srv = await live.server(live.options(["--file", log]));
    await p.goto("http://127.0.0.1:" + srv.address().port + "/?live=1&lang=en");
    await p.waitForSelector('#mode:has-text("Local bridge")');
    await p.waitForSelector('.job:has-text("Done")');
    assert.equal(await p.isVisible("#private"), false);
    assert.doesNotMatch(
      await p.content(),
      /private example|sensitive\.jsonl|npm test/,
    );
    await fs.appendFile(
      log,
      '\n{"type":"error","title":"Error","text":"Failed privately"}',
    );
    await p.waitForSelector('.job:has-text("Error")', { timeout: 10000 });
    assert.doesNotMatch(await p.content(), /Failed privately/);
    await p.click("#inspect");
    await p.waitForSelector('#mode:has-text("Activity replay")');
    await p.click("#nextFault");
    assert.match(await p.innerText("#team .job"), /Error/);
    await p.click("#returnWatch");
    await p.waitForSelector('.job:has-text("Error")');
    assert.match(await p.innerText("#mode"), /Local bridge/);
    await p.click("#reset");
  } finally {
    if (srv) await new Promise((done) => srv.close(done));
    await fs.rm(root, { recursive: true, force: true });
  }
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
