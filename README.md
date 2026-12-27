# AgentTown

Watch coding agents work in a tiny pixel office.

![AgentTown screenshot with example data](demo.gif)

## Run locally

Download the [ZIP](https://github.com/bianyh/AgentTown/archive/refs/heads/main.zip) and open `index.html` in a modern desktop browser. For a stable local origin and access to browser features that require localhost, run the following from the project folder.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080. No build, account or package installation required.

## Bring your own team

Choose **Import JSONL** to inspect up to six Codex CLI rollout or Claude Code JSONL files. For live updates use **Watch logs** on localhost in a Chromium browser and select active files. The app polls every two seconds. Pause stops animation and polling. Refresh to return to the simulation.

Only the last 2 MB per file is parsed. One file represents one desk. Activities are inferred from the latest supported prompt, tool call, output or completion event. Animations and seating are illustrative. The app cannot control agents. Log excerpts may contain private text, so check the detail pane before sharing your screen.

## Development

Edit the plain HTML, CSS and JavaScript directly. Reload the page to test. The preview uses fictional demo data. Contributions with a reproducible example are welcome. Please remove personal information from examples and screenshots.

## License

[MIT](LICENSE)
