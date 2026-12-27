const office = Office.build($("town"));
const aliases = ["Moss", "Ember", "Kai", "Pip", "Luna", "Cleo"];
const jobs = {
  plan: t("Planning", "规划"),
  code: t("Coding", "编码"),
  test: t("Testing", "测试"),
  read: t("Review", "查阅"),
  reply: t("Reporting", "汇报"),
  sync: t("Handoff", "协作"),
  done: t("Done", "完成"),
  error: t("Error", "出错"),
  idle: t("Idle", "等待"),
};
const kinds = {
  user: t("Prompt", "提问"),
  tool: t("Tool call", "工具调用"),
  result: t("Output", "结果"),
  error: t("Error", "错误"),
  usage: t("Usage", "用量"),
  system: t("Started", "开始"),
  reply: t("Assistant", "回复"),
  done: t("Completed", "完成"),
  checkpoint: t("Checkpoint", "检查点"),
};
const script = [
  ["user", "Prompt", "Build a keyboard shortcut for the command bar."],
  ["tool", "Read", "src/CommandBar.tsx"],
  ["tool", "Edit", "Add a listener for Mod + K."],
  ["tool", "Bash", "npm test -- shortcuts"],
  ["error", "Error", "Expected command bar to close on Escape."],
  ["tool", "Edit", "Close the bar when Escape is pressed."],
  ["tool", "send_message", "Ask the UI team to review the focus order."],
  ["tool", "Bash", "npm test -- shortcuts"],
  ["result", "Output", "24 tests passed."],
  ["reply", "Assistant", "Added the shortcut and restored focus on exit."],
  ["done", "Completed", "Ready for review."],
];
let crew = [],
  selected = 0,
  tick = 0,
  targets = [],
  paused = reduceMotion,
  mode = "demo",
  filter = "focus",
  reveal = false,
  stepNumber = 0,
  frameCounter = 0;
let frames = [],
  streams = [],
  position = 0,
  playing = false;
let source = null,
  cache = new Map(),
  generation = 0,
  reading = false,
  failed = false,
  nextScan = 0;
const $scene = $("scene");
$("reset").title = t("Return to demo", "返回演示");
$("reset").setAttribute("aria-label", $("reset").title);
let shiftIndex = null,
  activityOnly = false,
  reviewSource = null;
const companion = makeCompanion($("float"), pause, () => {
  if (crew.length) select((selected + 1) % crew.length);
});
const renderLanes = makeLanes($("lanes"), gotoEvent, jobs);
function gotoEvent(i, n) {
  selected = i;
  filter = "focus";
  playing = false;
  seek(n);
}
function refreshTimeline() {
  const on = !!shiftIndex;
  $("markers").hidden = $("lanes").hidden = $("laneInfo").hidden = !on;
  $("inspect").hidden = on;
  $("returnWatch").hidden = !reviewSource;
  $("inspect").disabled = $("downloadShift").disabled = !(
    on || crew.some((a) => a.events.length)
  );
  for (const option of $("speed").options)
    if (+option.value > 4) option.hidden = !on;
  if (!on && +$("speed").value > 4) $("speed").value = "1";
  if (on) {
    const errors = shiftIndex.faults.length,
      handoffs = shiftIndex.handoffs.length;
    $("nextFault").textContent = t("Next error", "下个错误") + " · " + errors;
    $("prevFault").disabled = $("nextFault").disabled = !errors;
    $("handoff").textContent = t("Handoff", "任务交接") + " · " + handoffs;
    $("handoff").disabled = !handoffs;
    $("laneHint").textContent = t(
      "Select a mark or use ← → on a row. Horizontal axis counts events.",
      "点击标记或聚焦轨道后按 ← →。横轴为事件序号。",
    );
  } else {
    $("laneHint").textContent = source
      ? t(
          "Review a copy of recent activity while live monitoring pauses.",
          "回看最近的动作副本，实时监看将暂停。",
        )
      : t(
          "Replay six desks side by side or save an activity-only clip.",
          "同步回放六个工位，或导出仅含动作的片段。",
        );
  }
  renderLanes(shiftIndex, crew, position, frames[position], selected);
}
$("prevFault").title = t("Previous error", "上个错误");
$("prevFault").setAttribute("aria-label", $("prevFault").title);
for (const [id, key, direction] of [
  ["prevFault", "faults", -1],
  ["nextFault", "faults", 1],
  ["handoff", "handoffs", 1],
])
  $(id).onclick = () => {
    if (!shiftIndex?.[key].length) return;
    const n = Shift.jump(shiftIndex[key], position, direction);
    gotoEvent(shiftIndex.rows[n - 1][0], n);
  };
function indexStreams() {
  shiftIndex = Shift.build(streams, frames, Session.state);
  position = frames.length - 1;
  $("seek").max = position;
  $("seek").value = position;
  frameCounter = 0;
  streams.forEach((events, i) => {
    events.forEach((e, k) => {
      const event = shiftIndex.lanes[i][k];
      e.sequence = event.at;
      e.state = event.state;
    });
    crew[i].events = events;
    summarize(crew[i]);
  });
}
function collectShift() {
  if (shiftIndex) return shiftIndex;
  const current = crew.map((a) => a.events.slice(-Shift.limit));
  return Shift.build(current, LogSource.timeline(current), Session.state);
}
function openShift(text, back = null) {
  const clip = Shift.parse(text);
  generation++;
  source = null;
  reviewSource = back;
  cache.clear();
  reading = failed = playing = reveal = false;
  activityOnly = true;
  mode = "snapshot";
  paused = reduceMotion;
  filter = "focus";
  selected = 0;
  streams = clip.streams;
  frames = clip.frames;
  crew = streams.map((_, i) => ({
    name: aliases[i],
    meta: { vendor: "AgentTown" },
  }));
  indexStreams();
  update();
  say(
    t(
      "Activity replay · Fictional aliases · Text, time and token counts omitted.",
      "动作回放 · 虚构别名 · 不含正文、时间和用量。",
    ),
  );
}
$("inspect").onclick = () => openShift(Shift.encode(collectShift()), source);
$("returnWatch").onclick = () => {
  if (reviewSource) connect(reviewSource);
};
let exportIndex;
function rangePreview() {
  const from = $("firstStep").valueAsNumber,
    to = $("lastStep").valueAsNumber;
  let size;
  try {
    size = Shift.encode(exportIndex, from, to).length;
  } catch {
    $("shiftSize").textContent =
      t("Choose an inclusive range within ", "请选择有效区间 ") +
      "1 – " +
      exportIndex.rows.length;
    $("confirmShift").disabled = true;
    return;
  }
  $("confirmShift").disabled = false;
  $("shiftSize").textContent =
    `${fmt(to - from + 1)} / ${fmt(exportIndex.rows.length)} ${t("events", "条事件")} · ${fmt(size)} B`;
}
$("firstStep").oninput = $("lastStep").oninput = rangePreview;
$("currentStep").onclick = () => {
  $("lastStep").value = position;
  if ($("firstStep").valueAsNumber > position) $("firstStep").value = 1;
  rangePreview();
};
$("downloadShift").onclick = () => {
  exportIndex = collectShift();
  const total = exportIndex.rows.length;
  $("firstStep").max = $("lastStep").max = total;
  $("firstStep").value = 1;
  $("lastStep").value = total;
  $("currentStep").hidden = !shiftIndex || !position;
  rangePreview();
  $("shareShift").showModal();
};
$("confirmShift").onclick = () => {
  const text = Shift.encode(
    exportIndex,
    $("firstStep").valueAsNumber,
    $("lastStep").valueAsNumber,
  );
  save(new Blob([text], { type: "application/json" }), "agenttown.town");
  $("shareShift").close();
};
$("shareShift").onclose = () => {
  exportIndex = null;
};

function clock(ms) {
  return ms ? new Date(ms).toTimeString().slice(0, 8) : "—";
}
function demoEvent(i, index, time) {
  const [type, title, text] = script[index % script.length];
  return {
    time,
    type,
    title,
    text,
    usage: {
      input: 124 + i * 13,
      cached: 40,
      write: 0,
      output: 58 + (index % 12),
    },
  };
}
function summarize(agent) {
  agent.metrics = Session.stats(agent.events);
  agent.latest = agent.events.findLast((e) => e.type !== "usage");
  agent.state = agent.latest?.state || Session.state(agent.latest);
}
function demo() {
  generation++;
  activityOnly = false;
  reviewSource = null;
  shiftIndex = null;
  source = null;
  cache.clear();
  reading = false;
  failed = false;
  mode = "demo";
  frames = [];
  streams = [];
  playing = false;
  reveal = false;
  stepNumber = 0;
  selected = 0;
  filter = "focus";
  paused = reduceMotion;
  const now = Date.now();
  crew = aliases.map((name, i) => {
    const idx = [2, 7, 6, 0, 8, 10][i] + script.length;
    const events = Array.from({ length: idx + 1 }, (_, k) =>
      demoEvent(i, k, now - ((idx - k) * 6 + i) * 2200),
    );
    const a = {
      name,
      idx,
      events,
      meta: { vendor: i % 2 ? "Claude Code" : "Codex" },
    };
    summarize(a);
    return a;
  });
  say(
    t(
      "Fictional team · Select a resident or drop JSONL files anywhere.",
      "示例团队 · 点击角色或拖入 JSONL 文件。",
    ),
  );
  update();
}
function advance() {
  if (mode !== "demo") return;
  const i = (stepNumber * 5 + 3) % crew.length,
    a = crew[i];
  a.events.push(demoEvent(i, ++a.idx, Date.now()));
  if (a.events.length > 200) a.events.shift();
  summarize(a);
  stepNumber++;
  update();
}
function draw() {
  const view = { tick, weather: $("weather").value, selected };
  targets = office.draw(crew, view);
  if (companion.active()) {
    const mini = crew.map((a, i) => ({
      name: aliases[i],
      state: a.state,
      position: a.position?.slice(),
      lastTick: tick,
    }));
    const label = failed
      ? t("Disconnected", "已断开")
      : mini[selected]
        ? mini[selected].name +
          " · " +
          jobs[mini[selected].state] +
          " · " +
          mini.length +
          "/6"
        : t("Waiting", "等待中");
    companion.paint(mini, view, label, paused);
  }
}
function controls() {
  $("private").hidden = mode === "demo" || !!source?.local || activityOnly;
  $("mode").textContent =
    mode === "demo"
      ? t("Demo team", "演示团队")
      : mode === "snapshot"
        ? activityOnly
          ? t("Activity replay", "动作回放")
          : t("Snapshot", "日志快照")
        : failed
          ? t("Disconnected", "连接中断")
          : paused
            ? t("Monitoring paused", "已暂停监看")
            : activityOnly
              ? t(
                  "This replay contains actions only. No log text was included.",
                  "该回放仅包含动作，不含日志原文。",
                )
              : source?.local
                ? t("Local bridge", "本机助手")
                : t("Watching locally", "本机监看");
  $("led").className = failed ? "stale" : source && !paused ? "live" : "";
  $("pause").innerHTML =
    icon(paused ? "play" : "pause", 15) +
    (paused ? t("Resume", "继续") : t("Pause", "暂停"));
  $("step").hidden = $("speed").hidden = mode === "watch";
  $("replay").hidden = $("seek").hidden = mode !== "snapshot";
  $("replay").querySelector("span").textContent = playing
    ? t("Stop", "停止")
    : t("Replay", "回放");
  $("progress").style.flex = mode === "snapshot" ? "none" : "";
  $("progress").textContent =
    mode === "demo"
      ? t("Simulation", "演示") +
        " · " +
        String(stepNumber + 1).padStart(3, "0")
      : source
        ? t("Last scan ", "上次扫描 ") + clock(source.checked)
        : position + " / " + Math.max(0, frames.length - 1);
  $("reset").hidden = mode === "demo";
  $("private").setAttribute("aria-pressed", reveal);
  $("private").querySelector("span").textContent = reveal
    ? t("Hide details", "隐藏详情")
    : t("Show details", "显示详情");
  $("rename").disabled = !crew.length;
  $("replay").disabled = mode === "snapshot" && !shiftIndex;
  refreshTimeline();
}
function update() {
  controls();
  draw();
  const lastFocus = document.activeElement?.dataset.seat;
  $("count").textContent = crew.length + " / 6";
  $("team").innerHTML = aliases
    .map((_, i) => {
      const a = crew[i];
      if (!a)
        return `<button class="agent vacant" data-seat="${i}"><b>${icon("plus")}</b>${t("Connect logs", "连接日志")}</button>`;
      const color = Office.colors[i];
      return `<button class="agent" data-seat="${i}" aria-pressed="${i === selected}" style="--color:${color}">
    <canvas width="42" height="42" class="portrait" aria-hidden="true"></canvas>
    <span class="grow"><strong class="clamp">${esc(a.name)}</strong><small class="clamp">${esc(a.meta.vendor)} · ${activityOnly ? fmt(a.events.length) + " " + t("events", "条") : compact(a.metrics.tokens) + " tk"}</small></span>
    <span class="job" style="${a.state === "error" ? "--color:#ff9482" : ""}">${jobs[a.state]}</span></button>`;
    })
    .join("");
  document
    .querySelectorAll(".portrait")
    .forEach((c, i) =>
      Office.build(c).person(21, 40, i, 6, false, crew[i].state),
    );
  if (lastFocus != null)
    $("team").children[lastFocus]?.focus({ preventScroll: true });
  const sum = (k) =>
    crew.reduce(
      (s, a) => s + (k === "events" ? a.events.length : a.metrics[k]),
      0,
    );
  $("summary").innerHTML = [
    ["calls", t("Calls", "工具调用")],
    [
      activityOnly ? "events" : "tokens",
      activityOnly ? t("Events", "事件") : t("Tokens", "令牌数"),
    ],
    ["errors", t("Errors", "错误")],
  ]
    .map(
      ([k, title]) =>
        `<div><strong title="${fmt(sum(k))}">${compact(sum(k))}</strong><small>${title}</small></div>`,
    )
    .join("");
  feed();
}
function feed() {
  $("focus").textContent = crew[selected]?.name || "—";
  for (let id of ["focus", "all", "errors"])
    $(id).classList.toggle("active", filter === id);
  const events = crew
    .flatMap((a, i) =>
      filter === "focus" && i !== selected
        ? []
        : a.events
            .filter((e) => filter !== "errors" || e.type === "error")
            .slice(-60)
            .reverse()
            .map((e) => ({ a, i, e })),
    )
    .sort((a, b) => (b.e.sequence ?? b.e.time) - (a.e.sequence ?? a.e.time))
    .slice(0, 60);
  const open = new Set(
    [...$("events").querySelectorAll("details[open]")].map(
      (el) => el.dataset.id,
    ),
  );
  $("events").innerHTML =
    events
      .map(({ a, i, e }) => {
        const id = [i, e.line, e.time].join("-");
        const title = reveal || mode === "demo" ? e.title : kinds[e.type];
        const text =
          reveal || mode === "demo"
            ? e.text
            : source?.local
              ? t(
                  "The local helper omits log text and names.",
                  "本机助手不会发送日志正文或文件名。",
                )
              : t(
                  "Details hidden. Show details only if it is safe to display private log content.",
                  "详情已隐藏。请确认周围环境安全后再显示日志。",
                );
        return `<details data-id="${id}" ${open.has(id) ? "open" : ""}><summary>
    <small>${activityOnly ? "#" + e.sequence : clock(e.time)}</small><b style="color:${Office.colors[i]}" class="clamp">${esc(a.name)}</b>
    <span class="clamp">${esc(title)} ${e.duration ? "<small>" + e.duration + "ms</small>" : ""}</span>
    <small>${esc(jobs[e.state || Session.state(e)])} ＋</small>
    </summary><pre>${esc(text)}</pre></details>`;
      })
      .join("") ||
    "<p>" + t("No matching activity.", "暂无匹配活动。") + "</p>";
}
function select(i) {
  if (!crew[i]) return $("choose").showModal();
  selected = i;
  filter = "focus";
  update();
}
$("team").onclick = (e) => {
  const b = e.target.closest("[data-seat]");
  if (b) select(+b.dataset.seat);
};
$("town").onclick = (e) => {
  const rect = $("town").getBoundingClientRect();
  const scale = Math.min(rect.width / Office.W, rect.height / Office.H);
  const x = (e.clientX - rect.left - rect.width / 2) / scale + Office.W / 2,
    y = (e.clientY - rect.top - rect.height / 2) / scale + Office.H / 2;
  const hit = targets.find(
    (a) => Math.abs(a.x - x) < 32 && Math.abs(a.y - 15 - y) < 32,
  );
  if (hit) select(hit.i);
  else
    Office.desks.forEach(([dx, dy], i) => {
      if (Math.abs(dx - x) < 60 && Math.abs(dy - y) < 30) select(i);
    });
};
for (let id of ["focus", "all", "errors"])
  $(id).onclick = () => {
    filter = id;
    feed();
  };
$("private").onclick = () => {
  if (
    !reveal &&
    mode !== "demo" &&
    !confirm(
      t(
        "Show log excerpts and original filenames? These may contain private data.",
        "显示日志片段与原文件名？其中可能包含隐私信息。",
      ),
    )
  )
    return;
  reveal = !reveal;
  for (const [i, a] of crew.entries())
    a.name =
      a.alias ??
      (reveal && a.key
        ? a.key
            .split("/")
            .at(-1)
            .replace(/\.jsonl$/i, "")
            .slice(0, 12)
        : aliases[i]);
  update();
};
$("rename").onclick = () => {
  const a = crew[selected],
    name = prompt(
      t("Display name (up to 12 characters)", "角色名称（最多 12 个字符）"),
      a.name,
    );
  if (name?.trim()) {
    a.alias = name.trim().slice(0, 12);
    a.name = a.alias;
    update();
  }
};
function pause() {
  paused = !paused;
  controls();
  draw();
  if (!paused && source) poll();
}
$("pause").onclick = pause;
function seek(n) {
  if (!frames.length) return;
  position = clamp(n, 0, frames.length - 1);
  if (position === frames.length - 1) playing = false;
  $("seek").value = position;
  crew.forEach((a, i) => {
    a.events = streams[i].slice(0, frames[position][i]);
    summarize(a);
  });
  update();
}
$("seek").oninput = (e) => {
  playing = false;
  seek(+e.target.value);
};
$("replay").onclick = () => {
  if (!frames.length) return;
  playing = !playing;
  paused = false;
  frameCounter = 0;
  if (playing && position === frames.length - 1) seek(0);
  controls();
};
$("step").onclick = () => {
  if (mode === "snapshot") {
    playing = false;
    seek(position + 1);
  } else {
    paused = true;
    advance();
  }
};
$("weather").onchange = draw;
$("reset").onclick = demo;
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $scene.requestFullscreen();
  } catch {
    toast(t("Full screen is unavailable here.", "此处无法全屏显示。"));
  }
};
$("photo").onclick = async () => {
  await document.fonts.ready;
  const mini = document.createElement("canvas");
  mini.width = Office.W;
  mini.height = Office.H;
  Office.build(mini).draw(
    crew.map((a, i) => ({
      ...a,
      position: a.position?.slice(),
      name: aliases[i],
    })),
    { tick, weather: $("weather").value, selected },
  );
  const out = document.createElement("canvas");
  out.width = 1728;
  out.height = 1080;
  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mini, 0, 0, 1728, 1080);
  out.toBlob((b) => save(b, "agenttown-postcard.png"));
  toast(
    t(
      "Postcard uses fictional names and no log text.",
      "明信片仅显示虚构别名，不含日志。",
    ),
  );
};
async function getEntries(s, alive) {
  if (s.directory) return LogSource.scan(s.directory, alive);
  const entries = [];
  for (const [i, h] of s.handles.entries()) {
    const file = h.getFile ? await h.getFile() : h;
    entries.push({ key: i + "/" + file.name, file });
  }
  return { entries, limited: false };
}
async function read(s, g) {
  const valid = () => g === generation;
  const { entries, limited } = await getEntries(s, valid);
  if (!valid()) return;
  const next = await LogSource.read(entries, cache, Session.parse);
  if (!valid()) return;
  if (s.once && ![...next.values()].some((a) => a.events.length)) {
    toast(
      t(
        "No supported events found. Check the quick guide.",
        "没有可识别的事件，请查看帮助。",
      ),
    );
    demo();
    return;
  }
  const old = crew[selected]?.key;
  const changed =
    cache.size !== next.size || [...next].some(([k, a]) => cache.get(k) !== a);
  s.checked = Date.now();
  failed = false;
  if (changed || !next.size) {
    crew = [...next.values()];
    for (const [i, a] of crew.entries()) {
      a.alias = cache.get(a.key)?.alias;
      a.name =
        a.alias ??
        (reveal
          ? a.key
              .split("/")
              .at(-1)
              .replace(/\.jsonl$/i, "")
              .slice(0, 12)
          : aliases[i]);
      summarize(a);
    }
    if (s.once) {
      streams = crew.map((a) => a.events.slice(-Shift.limit));
      frames = LogSource.timeline(streams);
      indexStreams();
    }
    selected = Math.max(
      0,
      crew.findIndex((a) => a.key === old),
    );
    cache = next;
    update();
  } else controls();
  const msg = [t("Local · last 2 MB per log", "本地 · 每个日志最后 2 MB")];
  if (s.once)
    msg.push(
      t(
        "Replay uses up to 5,000 recent events per log",
        "每份日志最多回放最近 5,000 条事件",
      ),
    );
  if (crew.some((a) => a.tail)) msg.push(t("Partial history", "部分历史"));
  if (limited) msg.push(t("Scan limit reached", "已达扫描上限"));
  if (!crew.length || crew.some((a) => !a.events.length))
    msg.push(t("Waiting for recognizable events", "等待可识别的事件"));
  if (crew.some((a) => a.meta.invalid))
    msg.push(t("Some lines were skipped", "已跳过不完整记录"));
  say(msg.join(" · "));
}
// Local bridge data has already been reduced to enumerated activity and counts.
const localMode =
  location.hostname === "127.0.0.1" && params.get("live") === "1";
async function readLocal(s, g) {
  const response = await fetch("activity.json", {
    headers: { "X-AgentTown": "1" },
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("Local bridge unavailable");
  const data = await response.json();
  if (g !== generation || paused) return;
  if (data.version !== 1 || !Array.isArray(data.residents))
    throw Error("Unexpected response");
  const old = crew[selected]?.key;
  const previous = new Map(crew.map((a) => [a.key, a]));
  crew = data.residents.slice(0, 6).map((r, i) => {
    const prior = previous.get(r.id);
    return {
      name: prior?.alias || aliases[i],
      alias: prior?.alias,
      position: prior?.position,
      key: r.id,
      events: r.recent,
      meta: { vendor: r.vendor },
      state: r.state,
      metrics: { tokens: r.tokens, errors: r.errors, calls: r.calls },
    };
  });
  s.checked = Date.now();
  failed = false;
  selected = Math.max(
    0,
    crew.findIndex((a) => a.key === old),
  );
  const summary = [
    t(
      "127.0.0.1 · Activity only · No log text or filenames in the browser",
      "127.0.0.1 · 仅动作与计数 · 浏览器不接收日志正文或文件名",
    ),
  ];
  if (!crew.length)
    summary.push(t("Waiting for JSONL logs", "等待 JSONL 日志"));
  if (data.capped) summary.push(t("Scan limit reached", "已达扫描上限"));
  if (data.skipped)
    summary.push(t("Some sources unavailable", "部分来源不可用"));
  if (data.residents.some((r) => r.partial))
    summary.push(t("Last 2 MB per log", "每份日志的最后 2 MB"));
  say(summary.join(" · "));
  update();
}
async function poll() {
  if (!source || reading || paused) return;
  const g = generation;
  reading = true;
  try {
    if (source.local) await readLocal(source, g);
    else await read(source, g);
  } catch (e) {
    if (g === generation) {
      failed = true;
      paused = true;
      controls();
      say(
        t(
          source?.local
            ? "Local helper unavailable. Restart it and open the printed address."
            : "File unavailable. Reconnect or resume after restoring access.",
          source?.local
            ? "本机助手已断开，请重启并打开它显示的地址。"
            : "无法读取日志，请检查权限后继续或重新连接。",
        ),
      );
    }
  } finally {
    if (g === generation) reading = false;
  }
}
async function connect(s) {
  generation++;
  activityOnly = false;
  reviewSource = null;
  shiftIndex = null;
  reading = false;
  selected = 0;
  crew = [];
  filter = "focus";
  paused = false;
  cache.clear();
  failed = false;
  reveal = false;
  mode = s.once ? "snapshot" : "watch";
  frames = [];
  streams = [];
  position = 0;
  playing = false;
  source = s.once ? null : s;
  update();
  if (s.once) {
    try {
      await read(s, generation);
    } catch {
      demo();
      toast(t("Could not read this file.", "无法读取文件。"));
    }
  } else await poll();
}
async function snapshot(files) {
  if (files.some((f) => /\.town$/i.test(f.name))) {
    if (files.length !== 1)
      return toast(
        t("Open one .town file at a time.", "一次只能打开一个 .town 文件。"),
      );
    const gen = generation;
    try {
      if (files[0].size > 500000) throw Error();
      const text = await files[0].text();
      if (gen === generation) openShift(text);
    } catch {
      toast(
        t("This .town file is invalid or too large.", "该回放文件无效或过大。"),
      );
    }
    return;
  }
  if (files.length > 6)
    toast(t("Opening the first six logs.", "仅打开前六个日志。"));
  if (files.length) connect({ once: true, handles: files.slice(0, 6) });
}
$("connect").onclick = () => $("choose").showModal();
$("watch").disabled = !window.showOpenFilePicker;
$("folder").disabled = !window.showDirectoryPicker;
$("support").textContent = window.showOpenFilePicker
  ? t(
      "Watch checks every two seconds. Folder scans run every eight seconds.",
      "单文件每 2 秒检查一次，文件夹每 8 秒扫描一次。",
    )
  : t(
      "For live watching use a Chromium desktop browser on HTTPS or localhost. Snapshot import works here.",
      "实时监看需在桌面版 Chromium 中使用 HTTPS 或 localhost。当前可导入快照。",
    );
$("watch").onclick = $("folder").onclick = async (e) => {
  try {
    const s =
      e.currentTarget.id === "watch"
        ? {
            handles: (await showOpenFilePicker({ multiple: true })).slice(0, 6),
          }
        : { directory: await showDirectoryPicker() };
    $("choose").close();
    await connect(s);
  } catch (err) {
    if (err.name !== "AbortError")
      $("support").textContent = t(
        "Permission denied. Use a snapshot or choose another folder.",
        "无法获取权限，请导入快照或选择其他目录。",
      );
  }
};
$("snapshot").onclick = $("files-btn").onclick = () => {
  $("choose").close();
  $("files").click();
};
$("files").onchange = (e) => {
  snapshot([...e.target.files]);
  e.target.value = "";
};
fileDrop(
  t("Drop session logs or one .town replay", "放下会话日志或一个 .town 回放"),
  snapshot,
);
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || typing(e) || e.target.tagName === "BUTTON") return;
  if (/^[1-6]$/.test(e.key)) select(+e.key - 1);
  if (e.code === "Space") {
    e.preventDefault();
    pause();
  }
  if (e.key === "ArrowLeft" && shiftIndex) {
    playing = false;
    seek(position - 1);
  }
  if (e.key === "ArrowRight" && mode !== "watch") $("step").click();
});
guide(
  [
    t("Bring a real team", "连接真实团队"),
    t(
      "Drop up to six Codex rollout or Claude Code JSONL files. Connect agents follows changes until you choose Demo.",
      "拖入最多六个 Codex 或 Claude Code JSONL 文件。「实时连接」持续监看，返回演示即可停止。",
    ),
  ],
  [
    t("Read the floor", "如何解读"),
    t(
      "The latest event sets the pose. A meeting means a delegation tool was called. Positions and gestures are illustrative. Counts cover the loaded slice.",
      "最近事件决定角色动作。讨论表示发现了委派工具调用。位置和动作仅为示意，统计仅覆盖已加载的片段。",
    ),
  ],
  [
    t("Studio replay & mini office", "动作回放与悬浮办公室"),
    t(
      "Review activity pauses monitoring. Pick an error or handoff and use the arrow keys to inspect a lane. Save a .town clip or drop one here. The mini office uses fictional aliases and may open as a popup.",
      "查看回放会暂停监看。跳转到错误或协作事件，聚焦轨道后用方向键逐条查看。可导出或拖入 .town 片段。悬浮办公室使用虚构名字，部分浏览器会打开独立窗口。",
    ),
  ],
  [
    t("Shortcuts & privacy", "快捷键与隐私"),
    t(
      "1–6 select a desk. Space pauses, → steps the demo. The camera exports a nameless PNG with fictional aliases. Actual logs never leave this page.",
      "1–6 选择角色，空格暂停，方向右键单步演示。相机导出使用虚构别名的 PNG，日志不会离开本页。",
    ),
  ],
);
setInterval(() => {
  if (source && !paused && Date.now() >= nextScan) {
    nextScan = Date.now() + (source.directory ? 7900 : 1900);
    poll();
  }
}, 500);
setInterval(() => {
  if (!paused && (!document.hidden || companion.active())) {
    tick++;
    if (mode === "demo" && (frameCounter += +$("speed").value) >= 32) {
      frameCounter = 0;
      advance();
    } else if (playing && (frameCounter += +$("speed").value) >= 14) {
      const amount = Math.floor(frameCounter / 14);
      frameCounter %= 14;
      const stop =
        $("breakOnError").checked &&
        shiftIndex.faults.find((n) => n > position && n <= position + amount);
      if (stop) gotoEvent(shiftIndex.rows[stop - 1][0], stop);
      else seek(position + amount);
    } else draw();
  }
}, 1000 / 14);
$("resumeLocal").hidden = !localMode;
$("resumeLocal").onclick = () => {
  $("choose").close();
  connect({ local: true });
};
if (localMode) connect({ local: true });
else {
  demo();
  if (params.get("tour") === "shift") {
    $("inspect").click();
    $("nextFault").click();
    $("breakOnError").checked = true;
    $("speed").value = "4";
  }
}
document.fonts.ready.then(draw);

// A deterministic six-second clip. Render only the office with fictional names.
// Snapshot exports sample every stream across the synchronized replay.
$("gif").onclick = async () => {
  const replay = mode === "snapshot" && frames.length > 1;
  const training = mode === "demo";
  const team = crew.map((a, i) => ({
    name: aliases[i],
    state: a.state,
    position: replay ? undefined : a.position?.slice(),
    idx: a.idx,
  }));
  const frameMap = replay ? frames : null,
    events = replay ? streams : null;
  const weather = $("weather").value,
    start = tick,
    focus = selected,
    step = stepNumber;
  let painter;
  await animatedGif({
    width: Office.W,
    height: Office.H,
    frames: 60,
    delay: 100,
    filename: "agenttown-postcard.gif",
    paint(canvas, i, progress) {
      if (!painter) painter = Office.build(canvas);
      if (replay) {
        const counts = frameMap[Math.round(progress * (frameMap.length - 1))];
        for (const [j, a] of team.entries()) {
          let cursor = counts[j] - 1;
          while (cursor >= 0 && events[j][cursor].type === "usage") cursor--;
          a.state =
            events[j][cursor]?.state || Session.state(events[j][cursor]);
        }
      } else if (training && i > 0 && i % 10 === 0) {
        const j = ((step + Math.floor(i / 10)) * 5 + 3) % team.length;
        team[j].state = Session.state(demoEvent(j, ++team[j].idx, 0));
      }
      painter.draw(team, { tick: start + i, weather, selected: focus });
    },
  });
};
