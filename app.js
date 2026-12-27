const $ = (id) => document.getElementById(id),
  say = (s) => ($("notice").textContent = s),
  esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (x) => "&#" + x.charCodeAt(0) + ";");

function parseLog(raw) {
  let events = [];
  for (let line of raw.split("\n")) {
    try {
      let r = JSON.parse(line),
        p = r.payload || r,
        kind = p.type,
        time = r.timestamp || r.time || "",
        m = r.message || p;
      function push(type, title, text) {
        if (text != null)
          events.push({
            time,
            type,
            title,
            text:
              typeof text === "string" ? text : JSON.stringify(text, null, 2),
          });
      }
      if (r.type === "response_item" || r.type === "event_msg") {
        if (kind === "function_call" || kind === "custom_tool_call") {
          let a = p.arguments ?? p.input;
          try {
            a = JSON.parse(a);
          } catch {}
          push("tool", p.name, a?.cmd ?? a);
        }
        if (
          kind === "function_call_output" ||
          kind === "custom_tool_call_output"
        )
          push("result", "Output", p.output);
        if (kind === "user_message" || kind === "agent_message")
          push(
            kind === "user_message" ? "user" : "reply",
            kind === "user_message" ? "Prompt" : "Assistant",
            p.message,
          );
        if (kind === "token_count" && p.info?.total_token_usage)
          push("usage", "Cumulative tokens", p.info.total_token_usage);
        if (kind === "task_complete")
          push("done", "Completed", p.last_agent_message || "Task complete");
      } else if (["assistant", "user"].includes(r.type)) {
        for (let c of Array.isArray(m.content)
          ? m.content
          : [{ type: "text", text: m.content }]) {
          if (c.type === "text")
            push(
              r.type === "user" ? "user" : "reply",
              r.type === "user" ? "Prompt" : "Assistant",
              c.text,
            );
          if (c.type === "tool_use") push("tool", c.name, c.input);
          if (c.type === "tool_result")
            push("result", c.is_error ? "Error" : "Output", c.content);
        }
      } else if (r.title && r.text) push(r.type || "reply", r.title, r.text);
    } catch {}
  }
  return events;
}

const ctx = $("town").getContext("2d"),
  colors = ["#85f5b4", "#feae77", "#9ed2ff", "#ff90b8", "#efd77b", "#bcb2ff"],
  jobs = ["Thinking", "Coding", "Testing", "Review", "Done", "Error"],
  actions = [
    "Planning a new route",
    "Editing src/layout.ts",
    "Running npm test",
    "Checking the diff",
    "All checks passed",
    "Build failed",
  ];
let team = ["Moss", "Ember", "Sky", "Pip", "Sunny", "Luna"].map((name, i) => ({
    name,
    state: i % 5,
    text: actions[i % 5],
  })),
  frame = 0,
  paused = false,
  live = false,
  selected = 0;
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function draw() {
  let r = rect;
  r(0, 0, 360, 242, "#263445");
  for (let i = 0; i < 360; i += 24)
    for (let j = 56; j < 242; j += 12)
      r(i - (j % 24 ? 12 : 0), j, 23, 11, "#384859");
  for (let i = 0; i < 3; i++) {
    let x = 19 + i * 120;
    r(x, 6, 82, 41, "#121e32");
    r(x + 3, 9, 76, 34, "#8074b1");
    r(x + 3, 24, 76, 19, "#ec9384");
    for (let j = 0; j < 10; j++) {
      let h = 6 + ((j * 13 + i * 7) % 22);
      r(x + 3 + j * 7, 43 - h, 7, h, "#424069");
      for (let k = 3; k < h; k += 6) r(x + 5 + j * 7, 43 - k, 2, 2, "#ffe3a1");
    }
    r(x + 38, 7, 4, 38, "#1b293e");
    r(x - 2, 45, 86, 4, "#687789");
  }
  for (let x of [7, 115, 237, 350]) {
    r(x - 4, 51, 9, 10, "#cb795f");
    r(x - 6, 43, 13, 9, "#51a47f");
    r(x - 3, 36, 6, 14, "#89d595");
  }
  team.forEach(({ name, state: s }, i) => {
    let x = 60 + (i % 3) * 120,
      y = 80 + Math.floor(i / 3) * 90,
      c = colors[i],
      b = Math.floor(frame / 5 + i) % 2;
    r(x - 40, y + 9, 80, 27, "#1e2b38");
    r(x - 38, y + 5, 76, 20, "#95564c");
    r(x - 38, y, 76, 19, "#e3a474");
    r(x - 15, y - 14, 30, 22, "#142035");
    r(x - 12, y - 11, 24, 15, "#294058");
    for (let k = 0; k < 3; k++)
      r(x - 10, y - 9 + k * 4, 5 + ((frame + k * 7) % 15), 2, c);
    r(x + 21, y + 4, 7, 8, "#faf1cf");
    r(x - 12, y + 11, 24, 5, "#47536b");
    let a = x + (s === 0 ? Math.sin(frame / 10) * 31 : 0),
      d = y + 26 + b - (s === 4 ? Math.abs(Math.sin(frame / 3)) * 8 : 0);
    r(a - 7, y + 42, 5, 5, "#101e31");
    r(a + 2, y + 42, 5, 5, "#101e31");
    r(a - 10, d + 4, 20, 12, c);
    r(a - 12, d - 11, 24, 17, "#182238");
    r(a - 10, d - 14, 20, 6, c);
    r(a - 9, d - 8, 18, 12, "#ffce9c");
    for (let k of [-1, 1]) {
      r(a + k * 5 - 1, d - 5, 2, 4, "#192738");
      r(a + k * 12 - 2, d + (s === 4 ? -9 : b * 3), 4, 7, c);
    }
    ctx.textAlign = "center";
    ctx.font = "bold 9px monospace";
    ctx.fillStyle = c;
    ctx.fillText(["...", "</>", ">_", "?", "★", "!"][s], a + 21, d - 8);
    r(x - 29, y + 50, 58, 14, selected === i ? c : "#172333");
    ctx.fillStyle = selected === i ? "#152131" : c;
    ctx.fillText(name.slice(0, 10), x, y + 60);
  });
}
function panel() {
  $("count").textContent = team.length + " agents";
  $("team").innerHTML = team
    .map(
      (a, i) =>
        `<button data-i="${i}" class="row ${i === selected ? "active" : ""}" style="width:100%;margin-top:9px"><span style="color:${colors[i]}">■</span>${esc(a.name.slice(0, 14))}<small style="margin-left:auto">${jobs[a.state]}</small></button>`,
    )
    .join("");
  $("latest").textContent = team[selected]?.text || "Waiting";
}
$("team").onclick = (e) => {
  let b = e.target.closest("button");
  if (b) {
    selected = +b.dataset.i;
    panel();
    draw();
  }
};
$("pause").onclick = () => {
  paused = !paused;
  $("pause").textContent = paused ? "▶ Resume" : "Ⅱ Pause";
};
setInterval(() => {
  if (paused) return;
  frame++;
  if (!live && frame % 32 === 0) {
    let a = team[Math.floor(frame / 32) % 6];
    a.state = (a.state + 1) % 6;
    a.text = actions[a.state];
    panel();
  }
  draw();
}, 100);
async function load(files, watch = false) {
  let next = [];
  for (let f of files.slice(0, 6)) {
    let e = parseLog(await f.slice(-2000000).text())
      .filter((e) => e.type !== "usage")
      .at(-1);
    if (e)
      next.push({
        name: f.name.replace(/\.jsonl$/, ""),
        text: e.title + " · " + e.text.slice(0, 500),
        state:
          e.title === "Error"
            ? 5
            : e.type === "done"
              ? 4
              : e.type === "tool"
                ? /test|pytest/i.test(e.text)
                  ? 2
                  : 1
                : e.type === "user"
                  ? 0
                  : 3,
      });
  }
  if (!next.length) {
    say("No supported events found.");
    return;
  }
  live = true;
  team = next;
  if (selected >= team.length) selected = 0;
  $("mode").textContent = watch ? "● Watching" : "● Snapshot";
  panel();
  draw();
  say("Showing up to six local logs.");
}
let timer;
$("files").onchange = (e) => {
  clearInterval(timer);
  load([...e.target.files]).catch((e) => say(e.message));
};
$("watch").onclick = async () => {
  try {
    if (!window.showOpenFilePicker)
      return say(
        "Watch requires Chromium on localhost. Use Import for a snapshot.",
      );
    let handles = await showOpenFilePicker({ multiple: true });
    clearInterval(timer);
    async function tick() {
      try {
        await load(
          await Promise.all(handles.slice(0, 6).map((h) => h.getFile())),
          true,
        );
      } catch (e) {
        say(e.message);
      }
    }
    await tick();
    timer = setInterval(() => {
      if (!paused) tick();
    }, 2000);
  } catch (e) {
    say(e.message);
  }
};
panel();
draw();
say("Demo team · Select an agent for details.");
