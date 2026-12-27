// v1 contains only the number of desks and an ordered list of three small integers.
// Never serialize a log event, seat object or file handle, even in details mode.
const Shift = (() => {
  const types = [
    "user",
    "tool",
    "result",
    "error",
    "usage",
    "system",
    "reply",
    "done",
    "checkpoint",
  ];
  const poses = [
    "idle",
    "plan",
    "code",
    "test",
    "read",
    "reply",
    "sync",
    "done",
    "error",
  ];
  const format = "agenttown/shift-v1";
  const limit = 5000;
  function check(condition) {
    if (!condition) throw Error("Invalid AgentTown shift");
  }
  function build(streams, frames, getState) {
    check(streams.length >= 1 && streams.length <= 6);
    check(streams.every((s) => s.length <= limit));
    const rows = [],
      faults = [],
      handoffs = [],
      lanes = streams.map(() => []);
    for (let n = 1; n < frames.length; n++) {
      const seat = frames[n].findIndex(
        (count, i) => frames[n - 1][i] !== count,
      );
      const event = streams[seat][frames[n][seat] - 1];
      const state = event.state || getState(event);
      const type = types.indexOf(event.type),
        pose = poses.indexOf(state);
      check(type !== -1 && pose !== -1);
      rows.push([seat, type, pose]);
      lanes[seat].push({ at: n, state, type: event.type });
      if (event.type === "error") faults.push(n);
      if (state === "sync") handoffs.push(n);
    }
    return { rows, faults, handoffs, lanes };
  }
  function encode(index, from = 1, to = index.rows.length) {
    check(
      Number.isInteger(from) &&
        Number.isInteger(to) &&
        from >= 1 &&
        to >= from &&
        to <= index.rows.length,
    );
    return JSON.stringify({
      format,
      desks: index.lanes.length,
      steps: index.rows.slice(from - 1, to),
    });
  }
  function parse(text) {
    check(typeof text === "string" && text.length <= 500000);
    const data = JSON.parse(text);
    check(data?.format === format && Object.keys(data).length === 3);
    const { desks, steps } = data;
    check(Number.isInteger(desks) && desks >= 1 && desks <= 6);
    check(
      Array.isArray(steps) && steps.length && steps.length <= desks * limit,
    );
    const streams = Array.from({ length: desks }, () => []);
    const offsets = streams.map(() => 0),
      frames = [offsets.slice()];
    for (const row of steps) {
      check(
        Array.isArray(row) && row.length === 3 && row.every(Number.isInteger),
      );
      const [i, kind, pose] = row;
      check(
        i >= 0 && i < desks && offsets[i] < limit && types[kind] && poses[pose],
      );
      const type = types[kind];
      streams[i].push({
        type,
        state: poses[pose],
        line: frames.length,
        time: 0,
        title: type,
        text: "",
      });
      offsets[i]++;
      frames.push(offsets.slice());
    }
    return { streams, frames };
  }
  // Binary search on the merged event numbers. Ties go to the earlier event.
  function nearest(lane, at) {
    if (!lane.length) return 0;
    let left = 0,
      right = lane.length;
    while (left < right) {
      const mid = (left + right) >> 1;
      if (lane[mid].at < at) left = mid + 1;
      else right = mid;
    }
    if (!left) return lane[0].at;
    if (left === lane.length || at - lane[left - 1].at <= lane[left].at - at)
      return lane[left - 1].at;
    return lane[left].at;
  }
  function jump(index, at, direction) {
    if (!index.length) return at;
    return direction < 0
      ? (index.findLast((n) => n < at) ?? index.at(-1))
      : (index.find((n) => n > at) ?? index[0]);
  }
  return { build, encode, parse, nearest, jump, limit };
})();
if (typeof module !== "undefined") module.exports = Shift;
