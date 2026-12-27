const $ = (id) => document.getElementById(id);
const lang = new URLSearchParams(location.search).get("lang");
const chinese = lang === "zh" || (!lang && navigator.language.startsWith("zh"));
const t = (a, b) => (chinese ? b : a);
if (chinese) {
  document.documentElement.lang = "zh-CN";
  document
    .querySelectorAll("[data-zh]")
    .forEach((el) => (el.textContent = el.dataset.zh));
  $("locale").textContent = "EN";
}
$("locale").onclick = () => (location.search = "?lang=" + t("zh", "en"));
const items = [
  [
    "AgentTown",
    "agents",
    t(
      "Watch real coding sessions in a living pixel office. Follow six logs or rewind a team handoff.",
      "在像素办公室看编程助手工作。连接六份日志，回放团队协作的瞬间。",
    ),
  ],
  [
    "RepoCinema",
    "git",
    t(
      "Direct a short film from Git history and export a video of the people and commits behind a project.",
      "用 Git 历史导演一部短片，把项目背后的开发者和提交导出为视频。",
    ),
  ],
  [
    "GitHub-Wrapped",
    "git",
    t(
      "Make a six-card yearbook, compare two language profiles and export posters at full resolution.",
      "生成六张开发者年鉴卡片，对比两人的编程语言偏好，导出高清海报。",
    ),
  ],
  [
    "DevTimeMachine",
    "agents",
    t(
      "Rewind a coding session to inspect the tool call behind an error, trace edits and estimate costs.",
      "倒带到报错现场，找出出错的工具调用，追踪修改并估算会话费用。",
    ),
  ],
  [
    "RepoLens",
    "work",
    t(
      "Map a codebase in 3D. Find a cycle or trace the impact of a change down to the exact import line.",
      "用 3D 地图查看项目，追踪改动的影响范围，从循环依赖定位到导入语句。",
    ),
  ],
  [
    "OpenReplayMe",
    "work",
    t(
      "Read text from a screenshot and find it later in an encrypted journal. Search happens on your device.",
      "从截图提取文字，在加密日记里找回原文。识别与搜索都在本机完成。",
    ),
  ],
];
const published = "https://bianyh.github.io/";
const previewPath =
  location.protocol === "file:" ||
  !location.pathname.includes("/AgentTown/gallery/")
    ? published
    : "../../";
const category = {
  agents: t("Coding agents", "编程助手"),
  git: t("Git stories", "代码故事"),
  work: t("Workspace", "工作区"),
};
const repo = (i) => "https://github.com/bianyh/" + items[i][0];
const app = (i) =>
  previewPath +
  items[i][0] +
  "/" +
  t(lang === "en" ? "?lang=en" : "", "?lang=zh");
const title = (i) => items[i][0].replace("-", " ");
function art(canvas, i, phase = 0) {
  const c = canvas.getContext("2d");
  c.save();
  c.scale(canvas.width / 600, canvas.height / 300);
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const dot = (x, y, rad, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, rad, 0, 7);
    c.fill();
  };
  const label = (txt, x, y, size, col, font = "Mono") => {
    c.fillStyle = col;
    c.font = "bold " + size + "px " + font;
    c.fillText(txt, x, y);
  };
  r(
    0,
    0,
    600,
    300,
    ["#131e24", "#1c1620", "#d1ff5e", "#231e29", "#13172d", "#efe7d6"][i],
  );
  if (i === 0) {
    const src = document.createElement("canvas");
    src.width = 576;
    src.height = 360;
    Office.build(src).draw(
      ["code", "read", "test", "plan", "done", "reply"].map((state, j) => ({
        state,
        name: ["Moss", "Ember", "Kai", "Pip", "Luna", "Cleo"][j],
      })),
      { tick: phase + 5 },
    );
    c.imageSmoothingEnabled = false;
    c.drawImage(src, 0, 0, 576, 288, 0, 0, 600, 300);
  } else if (i === 1) {
    const g = c.createRadialGradient(300, 150, 0, 300, 150, 290);
    g.addColorStop(0, "#b4472a");
    g.addColorStop(1, "#16121c");
    r(0, 0, 600, 300, g);
    c.translate(300, 150);
    c.rotate(-0.33);
    for (let k = 0; k < 170; k++)
      dot(
        ((k * 421) % 680) - 340,
        ((k * k * 23) % 510) - 255,
        0.85,
        "#fff5d488",
      );
    for (let k = 1; k <= 7; k++) {
      c.beginPath();
      c.ellipse(0, 0, 47 * k, 20 * k, 0, 0, 7);
      c.strokeStyle = "#ffb56966";
      c.stroke();
      for (let j = 0; j < k * 2; j++) {
        const a = 1.2 * j + k + phase / (k + 7);
        dot(
          47 * k * Math.sin(a),
          20 * k * Math.cos(a),
          2 + (j % 4),
          ["#fedda0", "#f4774b", "#f7c2e5"][j % 3],
        );
      }
    }
    c.shadowColor = "#ffc880";
    c.shadowBlur = 46;
    dot(0, 0, 33, "#ffdeb5");
    c.rotate(0.33);
    c.beginPath();
    c.moveTo(-8, -15);
    c.lineTo(16, 0);
    c.lineTo(-8, 15);
    c.fillStyle = "#762e29";
    c.fill();
  } else if (i === 2) {
    label("GITHUB / WRAPPED", 28, 44, 16, "#1c231a");
    label("1,743", 22, 175, 83, "#131914", "Sans");
    label("TOTAL STARS", 30, 209, 19, "#1c231a");
    r(30, 247, 185, 17, "#171b16");
    r(220, 247, 45, 17, "#955af7");
    c.translate(435, 150);
    c.rotate(phase / 100);
    for (let k = 0; k < 32; k++) {
      c.rotate(Math.PI / 16);
      r(26, -6, 93 + 27 * Math.sin(k * 0.8), 12, k % 3 ? "#1d241c" : "#965de9");
    }
  } else if (i === 3) {
    const palette = [
      "#fab5d0",
      "#ba9df8",
      "#7ae1c7",
      "#ff9585",
      "#c1a4ff",
      "#90ceff",
    ];
    for (let j = 0; j < 90; j++) {
      const h =
        16 +
        Math.abs(
          115 * Math.sin(j * 0.18) * Math.sin(0.09 * j + 1.8 + phase * 0.06),
        );
      r(30 + j * 6, 140 - h / 2, 4, h, palette[Math.floor(j / 15)]);
    }
    r(270, 38, 2, 202, "#fff");
    r(267, 38, 8, 6, "#fff");
    label("00:12", 29, 261, 15, "#f5b0c9");
    label("↶  REPLAY", 465, 261, 15, "#f5b0c9");
  } else if (i === 4) {
    for (let x = 0; x < 600; x += 16)
      for (let y = 0; y < 300; y += 16) dot(x, y, 1, "#7c8db955");
    c.translate(300, 150);
    c.rotate(phase * 0.005);
    for (let k = 0; k < 7; k++) {
      let a = (k * Math.PI * 2) / 7,
        bx = 154 * Math.cos(a),
        by = 82 * Math.sin(a);
      for (let j = 0; j < 4; j++) {
        let endX = bx + 62 * Math.cos(a + j - 1),
          endY = by + 38 * Math.sin(a + j - 1);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(bx, by);
        c.lineTo(endX, endY);
        c.strokeStyle = "#a5b5f482";
        c.stroke();
        dot(endX, endY, 5, "#b3c4ff");
      }
      dot(bx, by, 12, k % 2 ? "#bca3ff" : "#84dfcd");
    }
    c.shadowBlur = 25;
    c.shadowColor = "#a4b6ff";
    dot(0, 0, 23, "#d7ddff");
  } else {
    for (let k = -1; k <= 1; k++) {
      c.save();
      c.translate(300 + k * 115, 172 - Math.cos(phase * 0.05 + k) * 10);
      c.rotate(k * 0.14);
      c.shadowColor = "#3927112a";
      c.shadowBlur = 15;
      r(
        -118,
        -105,
        236,
        208,
        k === 1 ? "#fffcf2" : k === 0 ? "#aad0b0" : "#1d634e",
      );
      c.shadowBlur = 0;
      r(-94, -77, 68, 9, k === -1 ? "#c3e3b7" : "#267457");
      for (let y = -44; y < 80; y += 21)
        r(-94, y, 158 + (y % 39), 4, k === -1 ? "#c3e3b766" : "#24544566");
      c.restore();
    }
    c.lineWidth = 12;
    c.strokeStyle = "#1b573f";
    c.beginPath();
    c.arc(324, 119, 48, 0, 7);
    c.moveTo(358, 153);
    c.lineTo(408, 203);
    c.stroke();
  }
  c.restore();
}
let current = 0,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shareLabel = $("share").textContent;
let shareTimer;
function initial() {
  const id = location.hash.slice(1);
  return Math.max(
    0,
    items.findIndex((row) => row[0] === id),
  );
}
$("motion").onclick = () => {
  paused = !paused;
  select(current);
};
$("share").onclick = async () => {
  const url =
    published +
    "AgentTown/gallery/" +
    t("?lang=en", "?lang=zh") +
    "#" +
    items[current][0];
  try {
    await navigator.clipboard.writeText(url);
    $("share").textContent = t("Copied", "已复制");
    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => ($("share").textContent = shareLabel), 1800);
  } catch {
    prompt(t("Copy preview link", "复制预览链接"), url);
  }
};
window.addEventListener("hashchange", () => {
  if (items.some((row) => row[0] === location.hash.slice(1))) select(initial());
});
function select(i, remember = true) {
  current = (i + items.length) % items.length;
  const [id] = items[current];
  if (remember) history.replaceState(null, "", "#" + id);
  $("motion").textContent = paused ? t("Play", "播放") : t("Pause", "暂停");
  $("front").setAttribute("aria-label", t("Open ", "打开 ") + title(current));
  $("share").textContent = shareLabel;
  $("number").textContent = "0" + (current + 1) + " / 06";
  $("front").href = $("featured").href = app(current);
  $("featured").textContent = title(current) + " ↗";
  $("address").textContent = "bianyh / " + id;
  $("demo").hidden = true;
  $("preview").hidden = false;
  art($("preview"), current);
  $("demo").onload = null;
  $("demo").removeAttribute("src");
  $("motion").hidden = previewPath === published;
  if (!paused && previewPath !== published) {
    $("demo").alt = title(current) + t(" in action", " 动态预览");
    $("demo").onload = () => {
      if (!paused && items[current][0] === id) {
        $("demo").hidden = false;
        $("preview").hidden = true;
      }
    };
    $("demo").src = previewPath + id + "/demo.gif";
  }
}
function render(group = "all") {
  $("cards").innerHTML = items
    .map(([id, type, desc], i) => {
      if (group !== "all" && group !== type) return "";

      return `<article><button data-i="${i}" aria-label="${t("Preview ", "预览 ")}${title(i)}"><canvas width="900" height="450"></canvas></button>
   <div class="content"><div class="eyebrow">0${i + 1} / ${category[type]}</div><h3>${title(i)}</h3><p>${desc}</p>
    <div class="row"><a class="open" href="${app(i)}" target="_blank" rel="noreferrer">${t("Open app", "打开应用")} ↗</a><a href="${repo(i)}" target="_blank" rel="noreferrer">GitHub ↗</a></div>
   </div></article>`;
    })
    .join("");
  document.querySelectorAll("[data-i]").forEach((b) => {
    art(b.firstElementChild, +b.dataset.i);
    b.onclick = () => {
      select(+b.dataset.i);
      $("front").focus({ preventScroll: true });
      document.querySelector(".feature").scrollIntoView({ block: "center" });
    };
  });
}
$("groups").onclick = (e) => {
  if (e.target.dataset.g) {
    for (const b of $("groups").children) {
      b.classList.toggle("active", b === e.target);
      b.setAttribute("aria-pressed", String(b === e.target));
    }
    render(e.target.dataset.g);
  }
};
$("prev").onclick = () => select(current - 1);
$("next").onclick = () => select(current + 1);
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "ArrowRight") select(current + 1);
  if (e.key === "ArrowLeft") select(current - 1);
});
for (const b of $("groups").children)
  b.setAttribute("aria-pressed", String(b.classList.contains("active")));
render();
select(initial(), false);
document.fonts.ready.then(() => {
  render($("groups").querySelector(".active").dataset.g);
  if (!$("preview").hidden) art($("preview"), current);
});
