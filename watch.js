// Browser File System Access handles never leave this page.
const LogSource = (() => {
  const LIMIT = 2_000_000;
  async function scan(root, alive = () => true) {
    const found = [];
    let checked = 0,
      limited = false;
    async function visit(dir, prefix = "", depth = 0) {
      for await (const [name, entry] of dir.entries()) {
        if (!alive()) return;
        if (++checked > 1500 || found.length >= 400) {
          limited = true;
          break;
        }
        if (
          name.startsWith(".") ||
          ["node_modules", "dist", "build", "coverage", "target"].includes(name)
        )
          continue;
        if (entry.kind === "directory" && depth < 4)
          await visit(entry, prefix + name + "/", depth + 1);
        if (entry.kind === "file" && /\.jsonl$/i.test(name)) {
          try {
            found.push({ key: prefix + name, file: await entry.getFile() });
          } catch (error) {
            if (error.name !== "NotFoundError") throw error;
          }
        }
      }
    }
    await visit(root);
    found.sort((a, b) => b.file.lastModified - a.file.lastModified);
    return { entries: found.slice(0, 6), limited };
  }
  // Cache only the most recent slice. Timestamps also detect rewrites with equal size.
  async function read(entries, previous, parse) {
    const next = new Map();
    const sorted = [...entries].sort((a, b) => {
      const keys = [...previous.keys()];
      const order = (k) => (previous.has(k) ? keys.indexOf(k) : keys.length);
      return order(a.key) - order(b.key);
    });
    for (const { key, file } of sorted) {
      const signature = file.size + "/" + file.lastModified;
      const old = previous.get(key);
      if (old?.signature === signature) {
        next.set(key, old);
        continue;
      }
      let text = await file.slice(-LIMIT).text();
      const tail = file.size > LIMIT;
      if (tail) text = text.slice(text.indexOf("\n") + 1);
      const { events, meta } = parse(text, { compact: true, maxText: 1600 });
      next.set(key, {
        key,
        signature,
        events,
        meta,
        tail,
        name: old?.name,
        position: old?.position,
        modified: file.lastModified,
      });
    }
    return next;
  }
  // Merge without re-ordering records in any one file. Missing timestamps
  // inherit the prior event time in their own stream.
  function timeline(streams) {
    const offsets = streams.map(() => 0),
      prior = streams.map((s) => s.find((e) => e.time)?.time || 0);
    const frames = [offsets.slice()];
    while (true) {
      let pick = -1,
        best = Infinity;
      streams.forEach((stream, i) => {
        const event = stream[offsets[i]];
        if (!event) return;
        const time = event.time || prior[i];
        if (time < best) {
          pick = i;
          best = time;
        }
      });
      if (pick === -1) break;
      prior[pick] = best;
      offsets[pick]++;
      frames.push(offsets.slice());
    }
    return frames;
  }
  return { scan, read, timeline };
})();
if (typeof module !== "undefined") module.exports = LogSource;
