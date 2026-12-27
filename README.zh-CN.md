<div align="center">
  <a href="https://bianyh.github.io/AgentTown/?lang=zh"><img width="56" height="56" src="assets/icon.svg" alt=""></a>
  <h1>AgentTown</h1>
  <p><strong>让 Codex 和 Claude Code 住进像素工作室。一个工位对应一份真实日志。</strong></p>
  <p><a href="https://bianyh.github.io/AgentTown/?lang=zh"><strong>▶ 直接体验</strong></a>　·　<a href="https://github.com/bianyh/AgentTown/archive/refs/heads/main.zip">下载源码</a>　·　<a href="https://bianyh.github.io/AgentTown/gallery/?lang=zh">项目馆</a>　·　<a href="README.md">English</a></p>
  <a href="https://bianyh.github.io/AgentTown/?lang=zh"><img src="demo.gif" width="100%" alt="AgentTown · 使用示例数据的实际运行画面"></a>
</div>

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

- 解析在页面内完成，只保存在内存中。默认隐藏文件名和文本。**显示详情** 可能暴露隐私。
- 每份日志只读最后 2 MB，快照回放最多保留最近 5,000 条事件，活动流显示最近 60 条匹配记录。
- 文件夹扫描最多深入四级子目录，遇到 400 份候选日志或 1,500 个目录项就会停止。大目录建议直接选文件。后台标签页的轮询可能变慢。
- 统计基于已读取的事件，累计 Token 报告可能包含此前的工作。未知记录、不完整行和单独的推理块会跳过。

## 本地运行

示例无需构建、注册或提供 API Key。下载上方 ZIP，解压后在项目目录中用单独端口启动本地服务。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

访问 [127.0.0.1:8080](http://127.0.0.1:8080/?lang=zh). 按 **?** 查看帮助，顶部可以切换中英文。



## 测试与贡献

测试需要 Node.js 22 或更新版本。浏览器测试使用 Playwright Core 和本机的 Chromium。

```sh
node --test tests/*.test.cjs
npm install --no-save --package-lock=false playwright-core
CHROME=/path/to/chromium node tests/browser.cjs
CHROME=/path/to/chromium node tests/gallery.cjs
```

欢迎提交可复现的问题。请提供虚构的最小示例、浏览器版本和预期行为，避免将真实私密文件上传到 Issue 或 PR。

## 许可证

[MIT](LICENSE) · 通过 Fontsource 获取的本地字体 · [jetbrains-mono](assets/jetbrains-mono-LICENSE.txt) · [silkscreen](assets/silkscreen-LICENSE.txt) · [space-grotesk](assets/space-grotesk-LICENSE.txt)
