[CmdletBinding()]
param(
    [switch]$Verify,
    [string]$PreviousSource,
    [string]$SdkFile,
    [string]$OutputDirectory,
    [string]$ItchBuild,
    [string]$GameIcon,
    [string]$VerifySource
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$sourceRoot = [IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot, '..', '..', '孤屿遗章-游戏 - 发布'))
if ($VerifySource) {
    if (-not $Verify) { throw '仅验证模式可以指定测试来源。' }
    $sourceRoot = (Resolve-Path -LiteralPath $VerifySource).Path
}
$cache = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'GuyuYizhang\DevKit'
$version = '1.0.4402.50'
$expected = 'ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b'
$baseName = 'microsoft.web.webview2.' + $version + '.nupkg'
if (-not $SdkFile) { $SdkFile = Join-Path $cache $baseName }
if ($Verify -and $OutputDirectory) { $cache = Join-Path $OutputDirectory 'Host' }
if (-not $ItchBuild) { [IO.Directory]::CreateDirectory($cache) | Out-Null }
function Assert-WebViewPackage([string]$Path) {
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash.ToLowerInvariant() -ne $expected) {
        throw 'WebView2 依赖校验失败，已停止。'
    }
}
if (-not (Test-Path -LiteralPath $SdkFile -PathType Leaf)) {
    throw "需要已校验的离线 SDK。请按 README.md 将官方 $baseName 放入 $cache"
}
Assert-WebViewPackage $SdkFile
$codeFile = Join-Path $PSScriptRoot 'IsleDesktop.cs'
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $codeFile).Hash.Substring(0,16)
$binaryPath = Join-Path $cache ($version + '-' + $hash)
$exeName = 'IsleDesktop.exe'
$options = @()
if ($ItchBuild) {
    if ($Verify -or (Test-Path -LiteralPath $ItchBuild)) { throw '发行入口必须在全新的目录中编译。' }
    $binaryPath = [IO.Path]::GetFullPath($ItchBuild)
    $exeName = 'IsleOfLostChapters.exe'
    $options = @('/define:ITCH_WINDOWS', "/win32icon:$GameIcon")
}
[IO.Directory]::CreateDirectory($binaryPath) | Out-Null
$exe = Join-Path $binaryPath $exeName
Add-Type -AssemblyName System.IO.Compression.FileSystem
$package = [IO.Compression.ZipFile]::OpenRead($SdkFile)
try {
    foreach ($name in @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','build/native/x64/WebView2Loader.dll','LICENSE.txt','NOTICE.txt')) {
        $entry = $package.GetEntry($name)
        $dest = Join-Path $binaryPath $entry.Name
        $stream = $entry.Open()
        try { $entryHash = (Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash } finally {$stream.Dispose()}
        if (-not (Test-Path -LiteralPath $dest -PathType Leaf) -or (Get-FileHash -Algorithm SHA256 -LiteralPath $dest).Hash -ne $entryHash) {
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $dest, $true)
        }
    }
} finally { $package.Dispose() }
if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) {
    $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (-not (Test-Path -LiteralPath $csc)) {throw '需要 Windows x64 和 .NET Framework 4.8。'}
    $core = Join-Path $binaryPath 'Microsoft.Web.WebView2.Core.dll'
    $forms = Join-Path $binaryPath 'Microsoft.Web.WebView2.WinForms.dll'
    & $csc @options /nologo /target:winexe /platform:x64 /optimize+ "/out:$exe" "/r:$core" "/r:$forms" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll $codeFile
    if ($LASTEXITCODE) { throw "无法编译 Windows 试玩入口 $LASTEXITCODE" }
}
if ($ItchBuild) { return }
if (-not $Verify) {
    & $exe $sourceRoot
    return
}
if (-not $OutputDirectory) { $OutputDirectory = [IO.Path]::GetTempPath() }
$testPath = Join-Path ([IO.Path]::GetFullPath($OutputDirectory)) ('IsleProbe-' + [guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($testPath) | Out-Null
[IO.File]::WriteAllText((Join-Path $testPath 'disposable.test'),'synthetic')
Write-Output $testPath
foreach($mode in @('fresh','upgrade','import')){
    $game = if ($mode -eq 'fresh' -and $PreviousSource) { (Resolve-Path -LiteralPath $PreviousSource).Path } else { $sourceRoot }
    $process = Start-Process -FilePath $exe -WorkingDirectory $binaryPath -ArgumentList ('"' + $game + '" ' + $mode + ' "' + $testPath + '"') -WindowStyle Hidden -PassThru
    if (-not $process.WaitForExit(75000)) {
        throw "独立测试窗口超时 $mode"
    }
    $log = Join-Path $testPath ($mode + '.log')
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Encoding UTF8 }
    if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $log) -or -not (Select-String -LiteralPath $log -SimpleMatch 'RESULT:PASS' -Quiet)) {
        throw "独立测试未通过 $mode $($process.ExitCode)"
    }
}
Write-Output 'RESULT:PASS'