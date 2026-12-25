# 孤屿遗章

一座用黑白版画画成的岛。第一天，你得在天黑前找到水，给自己留点柴。后来河面冻了，家里多了要照料的伙伴。等你走到海底聚落，修不修那道闸，又关系到谁还能回来。

## 在哪儿玩

| 版本 | 入口 | 操作 |
| --- | --- | --- |
| 手机横屏 | [TapTap · 孤屿遗章](https://www.taptap.cn/app/921745) | 触控，默认底栏，也可以切换到悬浮导航 |
| Windows x64 | [itch.io · Isle of Lost Chapters](https://xbxfk.itch.io/isle-of-lost-chapters) | 键鼠，右键批量制作，另附双人试玩 |

两个版本都有三章内容，能切换中英文。渠道的可用版本以各自的页面为准。根目录是移动版工程，电脑工程放在 [电脑版](电脑版/)。[本次校读记录](文档/v1.20-校读与试玩.md) 不透露结局。

## 本地运行

先安装 Python 3，再从仓库根目录运行以下命令。

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory "孤屿遗章-游戏 - 发布"
```

用现代浏览器打开 <http://127.0.0.1:8000>。开发请使用独立的浏览器配置，避免与日常游玩进度混用。两个版本均为 HTML、CSS 和 JavaScript，网页预览无需编译。

## 目录入口

| 目录 | 职责 |
| --- | --- |
| [孤屿遗章-游戏 - 发布/](孤屿遗章-游戏%20-%20发布/) | 移动版源码及资源 |
| [电脑版/](电脑版/) | 键鼠版、Windows 启动器与双人试玩工具 |
| [回归测试/](回归测试/) | 自动回归、隔离存储与测试夹具 |
| [开发工具/](开发工具/) | 检查、清单同步、预览、打包及独立存档服务 |
| [安卓包装/](安卓包装/README.md) | 从同一份网页源码构建原生外壳 |
| [官网/](官网/README.md) | 独立官网、下载页与轻量后端 |
| [文档/](文档/README.md) | 当前维护状态、开发计划、验收与发布记录 |
| 荒岛日记-设计文档/、亚克兰蒂斯-设计文档/ | 历史设计参考，现行规则须与代码核对 |

详细职责、工具副作用与产物边界见 [目录说明](README_目录说明.md)。APK/ZIP、玩家存档、凭据、私人档案和测试输出不进入 Git。

## 开发与验证

使用 Node.js 22、Python 3.12 和 Chrome 可以在本机运行以下检查。

```powershell
python -X utf8 开发工具/检查/_verify_repository.py
node 回归测试/run.js
python -X utf8 回归测试/test_release.py
python -X utf8 开发工具/打包/_pack.py --check
# 界面专项使用隔离 Chrome；可用 CHROME_PATH 指定路径
node 回归测试/run.js --browser --only=_verify_oct29_saves
```

全套界面检查命令为 `node 回归测试/run.js --browser`。日志位于忽略目录 `回归测试/_out/`。[GitHub Actions](https://github.com/xbxfk-twh/guyuyizhang/actions/workflows/verify.yml) 执行核心、仓库边界、打包只读校验和重点浏览器检查。测试使用独立的存储。

`runtime-manifest.json` 是脚本加载顺序的单一清单。新增脚本后运行 `node 开发工具/生成/_sync_runtime.js` 同步静态 HTML。存档模块在 `js/storage/`，已迁功能规则在 `js/features/`，界面输入、提交和功能视图在 `js/ui/`。`game.js` 与 `ui.js` 仍有待迁移职责，整体重构尚未全部完成。

开始修改前阅读 [开发约定](AGENTS.md)、[参与维护](CONTRIBUTING.md) 和 [维护现状](文档/维护现状.md)。当前已知问题和完整测试边界以维护现状为准，不能把重点检查通过理解为全套界面通过。

## 版本与旧工程

两端各自以游戏目录下的 `index.html` 为准。改动脚本清单或界面后，请分别在两个工程里核对。公开仓库用示例值替代本次活动的兑换信息。手机和 Windows 的发行包请从上面的渠道获取。仓库中保留的 [安卓包装](安卓包装/README.md) 与 [官网](官网/README.md) 用于查阅旧的分发流程。

## 版权

许可证尚未确定。代码与美术资源版权归作者所有；未经作者许可，请勿商用或二次分发。保留各素材自带的第三方许可和来源说明。
