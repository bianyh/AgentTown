// A second renderer. The companion only receives the poses, positions,
// fictional labels and a short status line, even with details enabled.
function makeCompanion(button, onPause, onCycle) {
  let pane,
    usePopup = false;
  function setButton() {
    button.setAttribute("aria-pressed", !!pane);
    button.title = button.ariaLabel = pane
      ? t("Close mini office", "关闭悬浮办公室")
      : t("Open mini office", "打开悬浮办公室");
    button.setAttribute("aria-label", button.title);
  }
  function clear(previous) {
    if (pane !== previous) return;
    pane = null;
    setButton();
  }
  function active() {
    if (!pane) return false;
    try {
      if (!pane.win.closed && pane.win.document === pane.doc) return true;
    } catch {
      /* the user navigated the popup */
    }
    clear(pane);
    return false;
  }
  function close() {
    if (!active()) return;
    const { win } = pane;
    clear(pane);
    win.close();
  }
  async function toggle() {
    if (active()) return close();
    const pip = !usePopup && window.documentPictureInPicture;
    button.disabled = true;
    let win;
    try {
      win = pip
        ? await pip.requestWindow({ width: 480, height: 348 })
        : window.open("", "_blank", "popup,width=480,height=348");
      if (!win || win.closed) throw Error("Unavailable");
      if (!pip) win.opener = null;
      const doc = win.document;
      doc.documentElement.lang = document.documentElement.lang;
      doc.title = t("Mini office · AgentTown", "悬浮办公室 · AgentTown");
      const style = doc.createElement("style");
      style.textContent = `*{box-sizing:border-box}
      body{margin:0;display:grid;grid-template-rows:minmax(0,1fr) auto;
      height:100vh;background:#111821;color:#f0fffa;font:13px system-ui,sans-serif}
      canvas{width:100%;height:100%;image-rendering:pixelated;object-fit:contain}
      footer{display:flex;align-items:center;gap:8px;padding:7px 10px;background:#172429}
      strong{flex:1;color:#93f2c1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      button{font:inherit;color:inherit;cursor:pointer;padding:7px 10px;background:#233439;border:1px solid #42605f;border-radius:8px}
      button:hover{color:#93f2c1}button:focus-visible{outline:2px solid #93f2c1}
      @media(max-width:280px){footer{padding:4px;font-size:11px;gap:4px}button{padding:5px}}`;
      doc.head.append(style);
      const canvas = doc.createElement("canvas");
      canvas.width = Office.W;
      canvas.height = Office.H;
      canvas.setAttribute("aria-label", doc.title);
      const footer = doc.createElement("footer");
      const status = doc.createElement("strong");
      const cycle = doc.createElement("button");
      cycle.textContent = t("Next desk", "下个工位");
      cycle.onclick = onCycle;
      const pause = doc.createElement("button");
      pause.onclick = onPause;
      footer.append(status, cycle, pause);
      doc.body.replaceChildren(canvas, footer);
      const buffer = document.createElement("canvas");
      buffer.width = Office.W;
      buffer.height = Office.H;
      const current = {
        win,
        doc,
        status,
        pause,
        cycle,
        office: Office.build(buffer),
        buffer,
        context: canvas.getContext("2d"),
      };
      pane = current;
      win.addEventListener("pagehide", () => clear(current), { once: true });
      setButton();
      draw();
    } catch {
      win?.close();
      clear(pane);
      if (pip) {
        usePopup = true;
        toast(
          t(
            "Picture-in-picture unavailable. Click again for a separate window.",
            "画中画不可用。再次点击可打开独立窗口。",
          ),
        );
      } else
        toast(
          t(
            "Allow popups for this site to open a mini office.",
            "请允许本站弹出独立窗口。",
          ),
        );
    } finally {
      button.disabled = false;
    }
  }
  function paint(seats, options, label, paused) {
    if (!active()) return;
    pane.office.draw(seats, options);
    pane.context.drawImage(pane.buffer, 0, 0);
    if (pane.status.textContent !== label) pane.status.textContent = label;
    const caption = paused ? t("Resume", "继续") : t("Pause", "暂停");
    if (pane.pause.textContent !== caption) pane.pause.textContent = caption;
    pane.cycle.disabled = seats.length < 2;
  }
  setButton();
  button.onclick = toggle;
  window.addEventListener("pagehide", close);
  return { active, paint };
}
