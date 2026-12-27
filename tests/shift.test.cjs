const test = require("node:test");
const assert = require("node:assert/strict");
const Shift = require("../shift.js");
const LogSource = require("../watch.js");
const Session = require("../session.js");
const events = [
  [
    {
      type: "user",
      time: 1712345678000,
      text: "internal",
      title: "private",
      usage: { input: 4111 },
    },
    {
      type: "tool",
      time: 1712345679000,
      text: "npm test",
      title: "bash",
      paths: ["src/secret.js"],
    },
    { type: "error", time: 1712345688000, text: "private", title: "private" },
  ],
  [
    {
      type: "tool",
      time: 1712345678500,
      text: "private",
      title: "send_message",
    },
    { type: "done", time: 1712345699000, text: "private", title: "private" },
  ],
];
const index = Shift.build(events, LogSource.timeline(events), Session.state);
test("activity export is a fixed numeric allow list, with exact interleaved playback", () => {
  const raw = Shift.encode(index);
  assert.deepEqual(JSON.parse(raw), {
    format: "agenttown/shift-v1",
    desks: 2,
    steps: [
      [0, 0, 1],
      [1, 1, 6],
      [0, 1, 3],
      [0, 3, 8],
      [1, 7, 7],
    ],
  });
  const { frames, streams } = Shift.parse(raw);
  assert.deepEqual(frames, LogSource.timeline(events));
  assert.equal(Shift.encode(Shift.build(streams, frames, Session.state)), raw);
  assert.deepEqual(index.faults, [4]);
  assert.deepEqual(index.handoffs, [2]);
  assert.throws(() =>
    Shift.build([[{ type: "malformed" }]], [[0], [1]], Session.state),
  );
});
test("clips include both requested endpoints, preserve missing seats and reset earlier states", () => {
  const raw = Shift.encode(index, 3, 4);
  const { frames, streams } = Shift.parse(raw);
  assert.deepEqual(frames, [
    [0, 0],
    [1, 0],
    [2, 0],
  ]);
  assert.equal(streams[1].length, 0);
  assert.equal(streams[0][0].state, "test");
  for (const bounds of [
    [0, 1],
    [2, 1],
    [2, 6],
    [NaN, 3],
    [1.5, 3],
  ])
    assert.throws(() => Shift.encode(index, ...bounds));
});
test("jump markers wrap and arrow keys can target the first or last event", () => {
  assert.equal(Shift.jump([], 1, 1), 1);
  for (const [at, direction, expected] of [
    [1, -1, 10],
    [5, 1, 10],
    [10, 1, 1],
    [4, -1, 1],
  ])
    assert.equal(Shift.jump([1, 5, 10], at, direction), expected);
  const lane = index.lanes[0];
  for (const [at, expected] of [
    [0, 1],
    [2, 1],
    [2.1, 3],
    [3.7, 4],
    [15, 4],
  ])
    assert.equal(Shift.nearest(lane, at), expected);
  assert.equal(Shift.nearest([], 7), 0);
});
test("bad types, extra fields and oversized files fail before use", () => {
  const valid = JSON.parse(Shift.encode(index));
  const invalid = [
    { format: 1 },
    { extra: 42 },
    { desks: 7 },
    { desks: 0 },
    { steps: [] },
    { steps: Array(5001).fill([0, 1, 1]) },
    ...[
      [7, 1, 0],
      [0, -1, 0],
      [0, 1, 9],
      [0, "1", 2],
      [0, 1, 1, "private"],
      [-1, 1, 1],
      [0, 0.5, 1],
      null,
      {},
    ].map((row) => ({ steps: [row] })),
  ];
  for (const mix of invalid)
    assert.throws(() => Shift.parse(JSON.stringify({ ...valid, ...mix })));
  assert.throws(() => Shift.parse(" ".repeat(500001)));
  assert.throws(() => Shift.parse("null"));
});
test("30k events round-trip at the six-desk capacity", () => {
  const data = Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 5000 }, (_, j) => ({
      time: 1 + i + j * 6,
      type: "tool",
      state: j % 2 ? "test" : "code",
    })),
  );
  const raw = Shift.encode(
    Shift.build(data, LogSource.timeline(data), Session.state),
  );
  assert.ok(raw.length < 250000);
  const result = Shift.parse(raw);
  assert.deepEqual(result.frames.at(-1), [5000, 5000, 5000, 5000, 5000, 5000]);
  assert.deepEqual(result.frames[23], [4, 4, 4, 4, 4, 3]);
});
