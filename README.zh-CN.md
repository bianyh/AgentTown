<div align="center">
  <a href="https://bianyh.github.io/AgentTown/?lang=zh"><img width="56" height="56" src="assets/icon.svg" alt=""></a>
  <h1>AgentTown</h1>
  <p><strong>让 Codex 和 Claude Code 住进像素工作室。一个工位对应一份真实日志。</strong></p>
  <p><a href="https://bianyh.github.io/AgentTown/?lang=zh"><strong>▶ 直接体验</strong></a>　·　<a href="https://github.com/bianyh/AgentTown/archive/refs/heads/main.zip">下载源码</a>　·　<a href="https://bianyh.github.io/AgentTown/gallery/?lang=zh">项目馆</a>　·　<a href="README.md">English</a></p>
  <a href="https://bianyh.github.io/AgentTown/?lang=zh"><img src="demo.gif" width="100%" alt="AgentTown · 使用示例数据的实际运行画面"></a>
</div>

## 一条命令连接真实会话

在下载的项目目录中运行，需要 Node.js 22 或更新版本，无需安装依赖。请只选择你希望展示的日志来源。

```sh
node tools/live.cjs --codex --claude
```

打开终端打印的 `http://127.0.0.1:…/?live=1` 地址。两个选项可单独使用，也可指定 `--folder ./my-logs` 选择专用目录，或使用 `--file ./session.jsonl` 固定单个会话。按 Ctrl+C 停止服务。

- `--codex` 读取 `CODEX_HOME` 或 `~/.codex` 下的 sessions 目录。`--claude` 读取 `CLAUDE_CONFIG_DIR` 或 `~/.claude` 下的 projects 目录。
- 助手只监听本机回环地址，收到浏览器请求时才检查日志。只返回事件类型、时间、计数、动作状态、工具来源和临时工位编号。浏览器拿不到文件名、提示词或命令正文，此模式下会隐藏「显示详情」。
- 最多展示六份固定或最近修改的日志。每个目录最多检查四层子目录、1,600 个目录项或 400 份日志。统计使用每份文件最后 2 MB，浏览器显示最新 60 条活动。更大目录可以单独指定文件。
- **GIF ↓** 生成六秒、576 × 360 的动态明信片。快照模式取样整个回放，实时模式展示当前各工位的动作。只绘制使用虚构别名的办公室，分享前也请检查活动状态是否适合公开。

## 30 秒回放六个工位

[**从第一次测试失败开始 →**](https://bianyh.github.io/AgentTown/?lang=zh&tour=shift) · [示例 .town 文件](examples/demo.town)

1. 点击 **回放**，角色会在下一次出错时停下。即使调到 100 倍，勾选 **遇错暂停回放** 也不会跳过错误。点击 **任务交接** 定位委派动作，聚焦任意轨道后用 **← →** 在该角色的事件间移动。
2. 点击 **导出 .town**，指定起止事件，包含两端。文件只含工位编号、事件类型和动作顺序，没有原文、代码、时间、文件名、别名、用量或工具来源。动作规律仍然可见，分享前请检查。
3. 拖入文件即可重新播放。每个工位从空闲开始，横轴按事件序号排列。每个角色最多保留 5,000 条事件。实时模式下点 **查看回放** 会暂时停下监看，**返回监看** 即可恢复。

### 在编辑器旁放一间小办公室

<p align="center"><img width="480" src="assets/mini-office.png" alt="六个工位和暂停按钮组成的悬浮办公室"></p>

点击相机与全屏按钮之间的小窗图标。你可以在小窗里切换角色或暂停，名字始终是虚构别名。使用时请保留主标签页。支持时使用[文档画中画](https://developer.mozilla.org/en-US/docs/Web/API/DocumentPictureInPicture/requestWindow)，其他环境提供普通弹窗，可能需要允许弹窗。后台标签页的更新速度可能降低。

## 把终端里的会话放到工位上

1. [打开工作室](https://bianyh.github.io/AgentTown/?lang=zh)，切换不同天气，按 **1–6** 选择角色，按 **空格** 暂停。
2. 拖入最多六个 Codex 或 Claude Code 的 JSONL 日志，用 **回放** 按时间顺序观看，也可拖动时间轴。
3. 在桌面版 Chromium 中通过 HTTPS 或 localhost 打开 **实时连接**，选择文件每两秒检查一次，也可以选择文件夹，每八秒寻找最新六份会话。点击 **演示** 停止连接。其他浏览器可使用快照。

| 日志内容 | 角色动作 |
| --- | --- |
| 用户指令或任务开始 | 来回踱步，规划工作 |
| 编程、执行命令或测试 | 在工位上进入对应状态 |
| 委派调用 | 走到讨论桌 |
| 工具错误 | 红色警报，进入错误列表 |
| 任务完成 | 跳跃庆祝 |

角色动作由最近一条日志推断。走到讨论桌表示发起了委派调用，无法证明另一个助手已收到消息。工作室不会控制助手。

## 试试自定义数据

将以下内容保存为 `studio.jsonl` 并拖入页面，每行一个独立的 JSON 对象。ISO 时间戳有助于跨会话回放。

```jsonl
{"time":"2026-04-12T08:00:00Z","type":"user","title":"提问","text":"增加快捷键"}
{"time":"2026-04-12T08:00:02Z","type":"tool","title":"Edit","text":"src/commands.ts"}
{"time":"2026-04-12T08:00:04Z","type":"tool","title":"Shell","text":"npm test"}
{"time":"2026-04-12T08:00:06Z","type":"done","title":"完成","text":"测试通过"}
```

相机可导出 1728 × 1080 的 PNG，使用虚构别名且不包含日志文字。想看具体命令和修改，可以用 [DevTimeMachine](https://github.com/bianyh/DevTimeMachine) 打开原始日志。

## 隐私与边界

- 直接在网页内选择文件时，解析在页面内完成，只保存在内存中。默认隐藏文件名和文本。**显示详情** 可能暴露隐私。
- 每份日志只读最后 2 MB，快照回放最多保留最近 5,000 条事件，活动流显示最近 60 条匹配记录。
- 浏览器文件夹扫描最多深入四级子目录，遇到 400 份候选日志或 1,500 个目录项就会停止。大目录建议直接选文件。后台标签页的轮询可能变慢。
- 统计基于已读取的事件，累计 Token 报告可能包含此前的工作。未知记录、不完整行和单独的推理块会跳过。

## 本地运行

解压 ZIP 后在项目目录中运行内置启动器，需要 Node.js 22 或更新版本。它只在本机回环地址提供应用文件，无需安装 npm 依赖。 也可以运行 `node tools/portable.cjs` 生成独立的 `AgentTown.html`，双击即可使用。内置演示和本地导入支持离线运行。

```sh
node tools/serve.cjs
```

访问 [127.0.0.1:8080](http://127.0.0.1:8080/?lang=zh). 按 **?** 查看帮助，顶部可以切换中英文。

## 测试与贡献

测试需要 Node.js 22 或更新版本。浏览器测试使用 Playwright Core，默认选择 Chromium。可设置 `BROWSER=firefox` 或 `BROWSER=webkit` 选择其他内核，用 `BROWSER_PATH` 指向对应的 Playwright 浏览器。

```sh
node --test tests/*.test.cjs
npm install --no-save --package-lock=false playwright-core
CHROME=/path/to/chromium node tests/browser.cjs
CHROME=/path/to/chromium node tests/gallery.cjs
```

欢迎提交可复现的问题。请提供虚构的最小示例、浏览器版本和预期行为，避免将真实私密文件上传到 Issue 或 PR。

## 许可证

[MIT](LICENSE) · 通过 Fontsource 获取的本地字体 · [jetbrains-mono](assets/jetbrains-mono-LICENSE.txt) · [silkscreen](assets/silkscreen-LICENSE.txt) · [space-grotesk](assets/space-grotesk-LICENSE.txt)

[gifenc 1.0.3](vendor/gifenc-LICENSE.txt) · [Source](https://github.com/mattdesl/gifenc)
