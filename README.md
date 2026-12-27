<div align="center">
  <a href="https://bianyh.github.io/AgentTown/"><img width="56" height="56" src="assets/icon.svg" alt=""></a>
  <h1>AgentTown</h1>
  <p><strong>Watch Codex and Claude Code work in a pixel office. Every desk follows a real log.</strong></p>
  <p><a href="https://bianyh.github.io/AgentTown/"><strong>▶ Try it in your browser</strong></a>　·　<a href="https://github.com/bianyh/AgentTown/archive/refs/heads/main.zip">Download ZIP</a>　·　<a href="https://bianyh.github.io/AgentTown/gallery/">Project gallery</a>　·　<a href="README.zh-CN.md">简体中文</a></p>
  <a href="https://bianyh.github.io/AgentTown/"><img src="demo.gif" width="100%" alt="AgentTown · interactive demo with fictional data"></a>
</div>

## Go live with one command

Run from the downloaded project with Node.js 22+. No npm install is needed. Choose only the log sources you want to include.

```sh
node tools/live.cjs --codex --claude
```

Open the `http://127.0.0.1:…/?live=1` address printed in your terminal. Use either flag alone, `--folder ./my-logs` for a dedicated folder or `--file ./session.jsonl` to pin an individual log. Press Ctrl+C to stop.

- `--codex` reads the sessions folder under `CODEX_HOME` or `~/.codex`. `--claude` reads projects under `CLAUDE_CONFIG_DIR` or `~/.claude`.
- The helper binds to loopback. It scans on browser requests and returns only activity types, timing, counts, tool states, vendor labels and temporary desk IDs. No filenames, prompts or command text are sent to the viewer. The browser hides **Show details** in this mode.
- Up to six pinned or recently modified files are shown. Discovery looks four subdirectories deep and stops at 1,600 directory entries or 400 logs per root. The last 2 MB of each log drive totals and the most recent 60 events go to the viewer. Use explicit files if your session tree is larger.
- **GIF ↓** creates a six-second, 576 × 360 animated postcard. It samples the full timeline for imported snapshots and animates the latest poses for a live team. It draws only the office with fictional aliases. Review activity patterns before sharing.

## Replay a whole team in 30 seconds

[**Open the six-desk replay →**](https://bianyh.github.io/AgentTown/?tour=shift) · [Example .town file](examples/demo.town)

1. The demo opens at the first failed test. Hit **Replay**. It stops at the next red mark, even at 100×. Use **Handoff** to jump to a delegation. Focus a track and press **← →** to step through just that desk.
2. Choose **Save .town** and select an inclusive event range. The file contains only desk numbers, event types and poses in order. It leaves out prompts, code, clocks, filenames, aliases, usage and providers. The sequence still reveals activity patterns. Check it before sharing.
3. Drop the file back onto the office. Desks start idle, and the horizontal axis counts events. A clip supports up to 5,000 steps per desk. **Review activity** temporarily pauses live monitoring. **Return to live** resumes it.

### Keep the office next to your editor

<p align="center"><img width="480" src="assets/mini-office.png" alt="A mini office with six residents and a pause button"></p>

Click the small window between the camera and full screen. Switch desks and pause from the companion. It always uses fictional names. Keep the main tab open. AgentTown tries [Document Picture-in-Picture](https://developer.mozilla.org/en-US/docs/Web/API/DocumentPictureInPicture/requestWindow) where available and offers a regular popup elsewhere. Popups may need permission and background updates can slow down.

## From a terminal to a tiny team

1. [Enter the office](https://bianyh.github.io/AgentTown/). Try **Moonlight**, press **1–6** to pick a desk, or use **Space** to freeze the scene.
2. Drop up to six session files. Press **Replay** to watch the team in timestamp order, or scrub the timeline to a specific event.
3. For a session in progress choose **Connect agents**. Select files to poll every two seconds or a directory to follow the six newest JSONL files every eight seconds. **Demo** disconnects.

Use a desktop Chromium browser on HTTPS or localhost for live access. Other browsers can import a snapshot. Local Codex rollout files and Claude Code project transcripts use JSON Lines. Choose the files explicitly. AgentTown never scans your home directory on startup.

| When a log reports… | The office shows… |
| --- | --- |
| A prompt or task start | A resident pacing and planning |
| A shell command, edit or test | A workstation in coding or test mode |
| A delegation tool | A walk to the meeting table |
| A failed tool result | A red alert and an entry in **Errors** |
| A task completion | A small celebration |

These are interpretations of the latest logged event. A resident at the meeting table does not prove the other agent received a message. The viewer cannot control an agent.

## Try your own event source

Save these lines as `studio.jsonl` and drop the file on the page. Every line is an independent JSON object. ISO timestamps are optional but help coordinate a replay.

```jsonl
{"time":"2026-04-12T08:00:00Z","type":"user","title":"Prompt","text":"Add a keyboard shortcut"}
{"time":"2026-04-12T08:00:02Z","type":"tool","title":"Edit","text":"src/commands.ts"}
{"time":"2026-04-12T08:00:04Z","type":"tool","title":"Shell","text":"npm test"}
{"time":"2026-04-12T08:00:06Z","type":"done","title":"Completed","text":"Tests passed"}
```

Use the camera for a 1728 × 1080 PNG. The postcard substitutes fictional names and leaves out all log text. For a closer look at individual commands, open the original file in [DevTimeMachine](https://github.com/bianyh/DevTimeMachine).

## Privacy and limits

- With direct browser import, parsing happens in the page. Filenames and text are hidden by default. **Show details** can reveal sensitive data. Imported data stays in memory only.
- The viewer reads the last 2 MB per file. Snapshot replay uses at most 5,000 recent events per file. The feed displays the latest 60 matches.
- Browser folder discovery stops after four nested directory levels, 400 candidate logs or 1,500 entries. For larger folders, choose individual files. Background tabs can poll more slowly.
- Totals are derived from available records. A cumulative token report can include earlier work outside the visible slice. Unknown record types, incomplete lines and private reasoning blocks are ignored.

## Run locally

Extract the ZIP and run the built-in local server from the project directory with Node.js 22+. It serves only app files on loopback and requires no npm install. You can also generate a self-contained `AgentTown.html` with `node tools/portable.cjs` and open it directly. The demo and local imports work offline.

```sh
node tools/serve.cjs
```

Open [127.0.0.1:8080](http://127.0.0.1:8080/). Press **?** for help. Switch between English and Chinese in the header.

## Tests and contributions

Use Node.js 22+ for the tests. The browser checks use Playwright Core. The default engine is Chromium. Set `BROWSER=firefox` or `BROWSER=webkit` for another Playwright engine and `BROWSER_PATH` to specify a matching binary.

```sh
node --test tests/*.test.cjs
npm install --no-save --package-lock=false playwright-core
CHROME=/path/to/chromium node tests/browser.cjs
CHROME=/path/to/chromium node tests/gallery.cjs
```

When reporting a bug, include a minimal example with fictional data, browser version and expected behavior. Please keep private files out of issues and pull requests.

## License

[MIT](LICENSE) · Self-hosted fonts distributed via Fontsource · [jetbrains-mono](assets/jetbrains-mono-LICENSE.txt) · [silkscreen](assets/silkscreen-LICENSE.txt) · [space-grotesk](assets/space-grotesk-LICENSE.txt)

[gifenc 1.0.3](vendor/gifenc-LICENSE.txt) · [Source](https://github.com/mattdesl/gifenc)
