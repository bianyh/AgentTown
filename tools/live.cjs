#!/usr/bin/env node
// A loopback-only viewer. Enumerate explicitly selected log roots and return
// allow-listed activity fields to the browser. Never serve files from the log roots.
const fs = require("node:fs/promises");
const { constants } = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const Session = require("../session.js");
const ROOT = path.resolve(__dirname, "..");
const LIMIT = 2_000_000;
const HELP = `AgentTown · live pixel office

  node tools/live.cjs --file ./session.jsonl
  node tools/live.cjs --folder ./my-session-logs
  node tools/live.cjs --codex --claude

  --file PATH      Pin an explicit JSONL log (up to six)
  --folder PATH    Fill open desks with recent JSONL files under this folder
  --codex          Include the sessions directory in CODEX_HOME or ~/.codex
  --claude         Include the projects directory in CLAUDE_CONFIG_DIR or ~/.claude
  --port N         Bind 127.0.0.1 on N (default 0 chooses an available port)
  --help           Show this help

No source is read until you choose it. The browser receives activity categories,
timestamps and totals. Original paths, commands and messages stay out of the API.
Press Ctrl+C to stop.`;
function options(args, env = process.env, home = os.homedir()) {
  const files = new Set(),
    folders = new Set();
  let port = 0;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    const take = () => {
      const value = args[++i];
      if (!value || value.startsWith("--"))
        throw Error("Missing value for " + flag);
      return value;
    };
    if (flag === "--codex")
      folders.add(
        path.resolve(env.CODEX_HOME || path.join(home, ".codex"), "sessions"),
      );
    else if (flag === "--claude")
      folders.add(
        path.resolve(
          env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"),
          "projects",
        ),
      );
    else if (flag === "--folder") folders.add(path.resolve(take()));
    else if (flag === "--file") {
      const file = take();
      if (!/\.jsonl$/i.test(file)) throw Error("Choose a .jsonl file.");
      files.add(path.resolve(file));
    } else if (flag === "--port") {
      const value = take();
      if (!/^\d+$/.test(value) || Number(value) > 65535)
        throw Error("Invalid port.");
      port = Number(value);
    } else throw Error("Unrecognized option. Use --help.");
  }
  if (!files.size && !folders.size)
    throw Error("Choose at least one source. Use --help.");
  if (files.size > 6 || folders.size > 6)
    throw Error("Choose at most six logs and six folders.");
  return { files: [...files], folders: [...folders], port };
}
async function inspect(file) {
  try {
    const st = await fs.lstat(file);
    if (st.isFile())
      return { file, size: st.size, modified: st.mtimeMs, ino: st.ino };
  } catch {
    /* In-progress log rotation and unavailable inputs are recoverable. */
  }
  return null;
}
async function candidates({ files, folders }) {
  const pinned = [],
    found = new Map();
  let capped = false,
    unavailable = 0;
  for (const file of files) {
    const match = await inspect(file);
    if (match) pinned.push(match);
    else unavailable++;
  }
  for (const root of folders) {
    if (pinned.length >= 6) break;
    let seen = 0,
      total = 0;
    async function visit(dir, depth) {
      if (depth > 4 || seen >= 1600 || total >= 400) {
        capped = true;
        return;
      }
      let children = [];
      try {
        if (!(await fs.lstat(dir)).isDirectory()) {
          unavailable++;
          return;
        }
        const handle = await fs.opendir(dir);
        for await (const child of handle) {
          if (++seen > 1600) {
            capped = true;
            break;
          }
          if (
            child.name.startsWith(".") ||
            child.isSymbolicLink() ||
            ["node_modules", "build", "dist", "target"].includes(child.name)
          )
            continue;
          children.push(child);
        }
      } catch {
        unavailable++;
        return;
      }
      // Reverse lexical order visits the latest Codex YYYY/MM/DD directories first.
      children.sort((a, b) => b.name.localeCompare(a.name));
      for (const child of children) {
        if (total >= 400) {
          capped = true;
          return;
        }
        const file = path.join(dir, child.name);
        if (child.isDirectory()) await visit(file, depth + 1);
        else if (
          child.isFile() &&
          /\.jsonl$/i.test(child.name) &&
          !files.includes(file)
        ) {
          const meta = await inspect(file);
          if (meta) {
            found.set(file, meta);
            total++;
          }
        }
      }
    }
    await visit(root, 0);
  }
  const recent = [...found.values()].sort((a, b) => b.modified - a.modified);
  return { entries: [...pinned, ...recent].slice(0, 6), capped, unavailable };
}
async function tail(entry) {
  const file = await fs.open(
    entry.file,
    constants.O_RDONLY | (constants.O_NOFOLLOW || 0),
  );
  try {
    const st = await file.stat();
    if (!st.isFile()) throw Error("Unavailable log");
    const offset = Math.max(0, st.size - LIMIT);
    const bytes = Buffer.alloc(Math.min(st.size, LIMIT));
    const read = await file.read(bytes, 0, bytes.length, offset);
    const data = bytes.subarray(0, read.bytesRead);
    const newline = data.indexOf(10);
    const text =
      offset && newline < 0
        ? ""
        : data.subarray(offset ? newline + 1 : 0).toString("utf8");
    return { text, partial: offset > 0 };
  } finally {
    await file.close();
  }
}
// Intentionally do not spread a parsed event into a public response.
function activity(text, partial = false) {
  const { events, meta } = Session.parse(text, {
    compact: true,
    maxText: 1600,
  });
  const { calls, tokens, errors } = Session.stats(events);
  const state = Session.state(events.findLast((e) => e.type !== "usage"));
  const project = (e) => ({
    type: e.type,
    time: e.time,
    state: Session.state(e),
    duration: e.duration || 0,
    line: e.line,
  });
  const recent = events.slice(-60).map(project);
  return {
    vendor: meta.vendor,
    state,
    calls,
    tokens,
    errors,
    count: events.length,
    partial,
    invalid: meta.invalid,
    recent,
  };
}
function monitor(config) {
  let previous = new Map(),
    inflight = null,
    lastScan = 0,
    lastResult;
  async function update() {
    const { entries, capped, unavailable } = await candidates(config);
    const next = new Map(),
      stable = [...previous.keys()];
    const index = (k) => (previous.has(k) ? stable.indexOf(k) : 6);
    entries.sort((a, b) => index(a.file) - index(b.file));
    let skipped = unavailable;
    for (const entry of entries) {
      const old = previous.get(entry.file),
        signature = [entry.ino, entry.size, entry.modified].join("/");
      if (old?.signature === signature) {
        next.set(entry.file, old);
        continue;
      }
      try {
        const { text, partial } = await tail(entry);
        next.set(entry.file, {
          signature,
          item: {
            id: old?.item.id || randomUUID(),
            ...activity(text, partial),
          },
        });
      } catch {
        skipped++;
      }
    }
    previous = next;
    lastResult = {
      version: 1,
      residents: [...next.values()].map((e) => e.item),
      capped,
      skipped,
    };
    lastScan = Date.now();
    return lastResult;
  }
  return () => {
    if (inflight) return inflight;
    if (lastResult && Date.now() - lastScan < 1200)
      return Promise.resolve(lastResult);
    inflight = update().finally(() => {
      inflight = null;
    });
    return inflight;
  };
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
async function server(config) {
  const allowed = new Map();
  for (const filename of [
    "index.html",
    "base.css",
    "style.css",
    "ui.js",
    "gif.js",
    "vendor/gifenc.js",
    "office.js",
    "watch.js",
    "shift.js",
    "lanes.js",
    "companion.js",
    "app.js",
    "session.js",
    "assets/icon.svg",
    "assets/cover.png",
    "assets/jetbrains-mono-latin-wght-normal.woff2",
    "assets/space-grotesk-latin-wght-normal.woff2",
    "assets/silkscreen-latin-400-normal.woff2",
  ]) {
    allowed.set("/" + filename, filename);
  }
  allowed.set("/", "index.html");
  const scan = monitor(config);
  const srv = http.createServer(async (req, res) => {
    const send = (code, type, data) => {
      res.writeHead(code, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "frame-ancestors 'none'",
      });
      res.end(data);
    };
    const host = "127.0.0.1:" + srv.address().port;
    if (req.headers.host !== host || req.method !== "GET")
      return send(403, "text/plain", "Local GET only");
    try {
      const pathname = req.url.split("?")[0];
      if (pathname === "/activity.json") {
        if (
          req.headers["x-agenttown"] !== "1" ||
          (req.headers.origin && req.headers.origin !== "http://" + host) ||
          (req.headers["sec-fetch-site"] &&
            req.headers["sec-fetch-site"] !== "same-origin")
        )
          return send(403, "text/plain", "Local viewer only");
        return send(200, "application/json", JSON.stringify(await scan()));
      }
      const filename = allowed.get(pathname);
      if (!filename) return send(404, "text/plain", "Not found");
      send(
        200,
        types[path.extname(filename)],
        await fs.readFile(path.join(ROOT, filename)),
      );
    } catch {
      if (!res.headersSent) send(500, "text/plain", "Temporarily unavailable");
    }
  });
  await new Promise((resolve, reject) => {
    srv.once("error", reject);
    srv.listen(config.port, "127.0.0.1", resolve);
  });
  return srv;
}
async function main(args) {
  if (!args.length || args.includes("--help")) {
    console.log(HELP);
    return;
  }
  const config = options(args);
  const srv = await server(config);
  console.log(
    `AgentTown · http://127.0.0.1:${srv.address().port}/?live=1\nRead-only · ${config.files.length} files · ${config.folders.length} folders · Ctrl+C to stop`,
  );
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { options, candidates, activity, monitor, server };
