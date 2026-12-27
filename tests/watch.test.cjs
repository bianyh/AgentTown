const { test } = require("node:test");
const assert = require("node:assert/strict");
const { read, scan } = require("../watch.js");
const { parse } = require("../session.js");
const entry = (key, text, time = 45) => ({
  key,
  file: new File([text], key, { lastModified: time }),
});
const line = JSON.stringify({ title: "Read", type: "tool", text: "a" });
test("append, rewrite, truncate, cache and preserve seat order", async () => {
  const a = entry("a", line),
    b = entry("b", line);
  const old = await read([a, b], new Map(), parse);
  const next = await read([b, entry("a", line + "\n" + line)], old, parse);
  assert.deepEqual([...next.keys()], ["a", "b"]);
  assert.equal(next.get("b"), old.get("b"));
  assert.equal(next.get("a").events.length, 2);
  const smaller = await read([entry("a", line)], next, parse);
  assert.equal(smaller.get("a").events.length, 1);
  assert.ok(!smaller.has("b"));
  const different = await read(
    [entry("a", line.replace("Read", "Code"), 91)],
    smaller,
    parse,
  );
  assert.equal(different.get("a").events[0].title, "Code");
});
test("folder scan ignores unrelated files and takes newest six sessions", async () => {
  const dir = {
    async *entries() {
      for (let n = 0; n < 10; n++)
        yield [
          n + ".jsonl",
          { kind: "file", getFile: () => entry(n, line, n).file },
        ];
      yield ["skip.txt", { kind: "file", getFile: () => assert.fail() }];
    },
  };
  const { entries } = await scan(dir);
  assert.deepEqual(
    entries.map((e) => e.key),
    ["9.jsonl", "8.jsonl", "7.jsonl", "6.jsonl", "5.jsonl", "4.jsonl"],
  );
});

test("replay merges timestamps while retaining the order within each file", () => {
  const { timeline } = require("../watch.js");
  assert.deepEqual(
    timeline([
      [{ time: 3 }, { time: 5 }],
      [{ time: 1 }, { time: 4 }, { time: 0 }],
    ]),
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
  );
});
