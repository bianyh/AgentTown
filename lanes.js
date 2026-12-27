// The horizontal axis counts events, not elapsed time. Paint each lane once.
// Moving the playhead only changes a CSS variable and the accessible labels.
function makeLanes(parent, onSeek, jobs) {
  const colors = {
    plan: "#c5affd",
    code: "#66cdff",
    test: "#67e4cc",
    read: "#698399",
    reply: "#d790bc",
    sync: "#ffcb69",
    done: "#9aef86",
    error: "#ff8576",
    idle: "#54616e",
  };
  $("legend").innerHTML = ["code", "test", "sync", "error", "done"]
    .map((k) => `<span style="--swatch:${colors[k]}">${jobs[k]}</span>`)
    .join("");
  let current;
  function build(index) {
    current = index;
    parent.replaceChildren();
    const total = index.rows.length;
    for (const [i, lane] of index.lanes.entries()) {
      const bar = document.createElement("div");
      bar.className = "lane";
      const label = document.createElement("strong");
      label.className = "clamp";
      label.style.color = Office.colors[i];
      const strip = document.createElement("canvas");
      strip.width = 2048;
      strip.height = 40;
      const c = strip.getContext("2d");
      const step = strip.width / total;
      // When many events fall on the same pixel, keep errors and handoffs visible.
      for (const priority of [0, 1, 2])
        for (const { at, state, type } of lane) {
          if ((state === "error" ? 2 : state === "sync" ? 1 : 0) !== priority)
            continue;
          const w = Math.max(priority ? 5 : 2, Math.min(28, step * 0.85));
          const h = priority
            ? 40
            : type === "usage"
              ? 8
              : state === "done"
                ? 34
                : 24;
          c.fillStyle = colors[state];
          c.fillRect(
            Math.max(0, Math.min(strip.width - w, step * (at - 0.5) - w / 2)),
            (40 - h) / 2,
            w,
            h,
          );
        }
      if (lane.length) {
        strip.tabIndex = 0;
        strip.setAttribute("role", "slider");
        strip.setAttribute("aria-valuemin", "0");
        strip.setAttribute("aria-valuemax", lane.length);
        strip.onclick = (e) => {
          const rect = strip.getBoundingClientRect();
          const n = Shift.nearest(
            lane,
            ((e.clientX - rect.left) / rect.width) * total + 0.5,
          );
          onSeek(i, n);
        };
        strip.onkeydown = (e) => {
          const pos = Number(strip.getAttribute("aria-valuenow"));
          const move = {
            ArrowLeft: pos - 1,
            ArrowDown: pos - 1,
            ArrowRight: pos + 1,
            ArrowUp: pos + 1,
            Home: 0,
            End: lane.length,
            PageUp: pos + 10,
            PageDown: pos - 10,
          };
          if (!Object.hasOwn(move, e.key)) return;
          e.preventDefault();
          onSeek(i, lane[clamp(move[e.key], 0, lane.length) - 1]?.at || 0);
        };
      } else strip.setAttribute("aria-hidden", "true");
      bar.append(label, strip);
      parent.append(bar);
    }
  }
  return (index, seats, position, counts, selected) => {
    if (!index) {
      current = null;
      parent.replaceChildren();
      return;
    }
    if (index !== current) build(index);
    parent.style.setProperty("--percent", position / index.rows.length);
    seats.forEach(({ name }, i) => {
      const bar = parent.children[i],
        strip = bar.lastElementChild;
      bar.firstElementChild.textContent = name;
      bar.classList.toggle("current", i === selected);
      if (!index.lanes[i].length) return;
      strip.setAttribute("aria-label", name + " · " + t("Event", "事件"));
      strip.setAttribute("aria-valuenow", counts[i]);
      strip.setAttribute(
        "aria-valuetext",
        counts[i] +
          " / " +
          index.lanes[i].length +
          " · " +
          jobs[seats[i].state],
      );
    });
  };
}
