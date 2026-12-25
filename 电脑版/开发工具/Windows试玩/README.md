# Windows 试玩窗口

玩家直接使用 itch.io 随包提供的启动程序即可。操作和进度说明见 [itch-readme.txt](itch-readme.txt)。

开发时，先准备 WebView2 Runtime 和 [Microsoft.Web.WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4402.50)。以 `Start-Isle.ps1` 中固定的版本和 SHA-256 为准。

将 SDK 原始包 `microsoft.web.webview2.1.0.4402.50.nupkg` 放到 `%LOCALAPPDATA%\GuyuYizhang\DevKit`，或用 `-SdkFile` 指定文件。脚本会先校验文件。请勿将 SDK、运行库、个人配置或存档提交到仓库。

在此目录可用 PowerShell 运行 `.\Start-Isle.ps1 -Verify` 进行隔离校验。日常游玩请使用正式发行包。
