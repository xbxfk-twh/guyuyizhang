# 孤屿遗章 · Windows 版

[下载 Windows x64 版](https://xbxfk.itch.io/isle-of-lost-chapters) · [移动版与项目说明](../README.md) · [本轮校读](../文档/v1.20-校读与试玩.md)

把下载的 ZIP 完整解压，双击 `IsleOfLostChapters.exe`。在制作页，右键点「制作」或按 Shift + Enter 就能一次做多份。点配方图标开始追踪，再点一次取消。F11 或 Alt + Enter 可以切换全屏。

同一个 Windows 用户更新游戏后可以沿用单人进度。换电脑时，先在「备份·读档」导出文件。双人试玩单独运行 `Play-Coop.cmd`，进度与单人分开，支持本机或可信局域网。详见[随包说明](开发工具/Windows试玩/itch-readme.txt)。

## 开发与校验

从本目录执行下列命令。浏览器预览版、Windows 单人版和双人试玩各有自己的进度。请使用独立测试配置。

```powershell
python -m http.server 8001 --bind 127.0.0.1 --directory "孤屿遗章-游戏 - 发布"
```

打开 <http://127.0.0.1:8001>。可在另一个终端运行检查。

```powershell
node 回归测试/run.js
node 回归测试/run.js --browser --steam
python -B -X utf8 回归测试/test_release.py
python -B -X utf8 开发工具/打包/_pack.py --check
```

`--steam` 是桌面端专项检查的历史参数。游戏当前的 Windows 分发渠道是 itch.io。[启动器开发说明](开发工具/Windows试玩/README.md) 列出了在 Windows 上预览所需的组件。版权与使用限制见[根目录](../README.md#版权)。
