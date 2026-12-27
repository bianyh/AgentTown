const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises"),
  os = require("node:os"),
  path = require("node:path");
const {
  options,
  candidates,
  activity,
  monitor,
  server,
} = require("../tools/live.cjs");
const prompt = JSON.stringify({
  type: "user",
  text: "private note",
  title: "Private command",
});
const tool = JSON.stringify({
  type: "tool",
  text: "npm test sensitive_project",
  title: "Bash",
  paths: ["/private/folder"],
  usage: { input: 57, output: 9 },
});
async function fixture(fn) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "agenttown-"));
  try {
    await fn(temp);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}
test("only user-selected log paths are considered", () => {
  assert.throws(() => options([]), /source/);
  assert.throws(() => options(["--file", "file.txt"]), /jsonl/);
  assert.throws(() => options(["--folder", "--codex"]), /value/);
  assert.throws(() => options(["--codex", "--port", "70000"]), /port/);
  const o = options(
    ["--codex", "--claude"],
    { CODEX_HOME: "codex-dir" },
    "fake-home",
  );
  assert.equal(o.folders.length, 2);
  assert.equal(o.folders[0], path.resolve("codex-dir", "sessions"));
  assert.equal(o.folders[1], path.resolve("fake-home", ".claude", "projects"));
});
test("the browser payload contains activity, no titles, paths, commands or names", () => {
  const sample = activity(prompt + "\n" + tool);
  assert.equal(sample.state, "test");
  assert.equal(sample.calls, 1);
  assert.equal(sample.tokens, 66);
  assert.deepEqual(Object.keys(sample.recent[0]), [
    "type",
    "time",
    "state",
    "duration",
    "line",
  ]);
  assert.doesNotMatch(
    JSON.stringify(sample),
    /private|sensitive_project|command|Bash/i,
  );
});
test("selected logs stay pinned ahead of newest folder files and links are ignored", () =>
  fixture(async (root) => {
    const pinned = path.join(root, "pinned.jsonl");
    await fs.writeFile(pinned, prompt);
    for (let i = 0; i < 8; i++) {
      const file = path.join(root, i + ".jsonl");
      await fs.writeFile(file, prompt);
      await fs.utimes(file, 10000 + i, 10000 + i);
    }
    await fs.writeFile(path.join(root, ".hidden.jsonl"), prompt);
    if (process.platform !== "win32")
      await fs.symlink(pinned, path.join(root, "extra.jsonl"));
    const result = await candidates(
      options(["--file", pinned, "--folder", root]),
    );
    assert.deepEqual(
      result.entries.map((e) => path.basename(e.file)),
      ["pinned.jsonl", "7.jsonl", "6.jsonl", "5.jsonl", "4.jsonl", "3.jsonl"],
    );
  }));
test("local viewer serves a fixed asset set and anonymous activity only", () =>
  fixture(async (root) => {
    const file = path.join(root, "private.jsonl");
    await fs.writeFile(file, prompt + "\n" + tool);
    const config = options(["--file", file]),
      srv = await server(config);
    try {
      const host = "http://127.0.0.1:" + srv.address().port;
      assert.equal(srv.address().address, "127.0.0.1");
      const res = await fetch(host + "/?live=1");
      assert.match(await res.text(), /AgentTown/);
      for (const path of ["private.jsonl", "tools/live.cjs", "README.md"])
        assert.equal((await fetch(host + "/" + path)).status, 404);
      assert.equal((await fetch(host + "/activity.json")).status, 403);
      const headers = { "X-AgentTown": "1" };
      const denied = await fetch(host + "/activity.json", {
        headers: { ...headers, Origin: "https://example.org" },
      });
      assert.equal(denied.status, 403);
      const safe = await (
        await fetch(host + "/activity.json", { headers })
      ).text();
      assert.equal(JSON.parse(safe).residents[0].state, "test");
      assert.doesNotMatch(safe, /private|command|sensitive_project|Bash/i);
    } finally {
      await new Promise((r) => srv.close(r));
    }
  }));
test("monitor reads bounded tails and degrades gracefully when a file disappears", () =>
  fixture(async (root) => {
    const file = path.join(root, "a.jsonl");
    await fs.writeFile(
      file,
      "x".repeat(2_000_120) + "\n" + prompt + "\n" + tool,
    );
    const scan = monitor(options(["--file", file]));
    const [a, b] = await Promise.all([scan(), scan()]);
    assert.equal(a, b);
    assert.equal(a.residents[0].partial, true);
    assert.equal(a.residents[0].count, 2);
    const empty = await monitor(
      options(["--file", path.join(root, "absent.jsonl")]),
    )();
    assert.equal(empty.skipped, 1);
    assert.deepEqual(empty.residents, []);
  }));
