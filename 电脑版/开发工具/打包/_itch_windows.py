"""Build an offline Windows game and an opt-in local co-op host from the same PC files."""
from contextlib import contextmanager
from pathlib import Path
import hashlib
import re
import shutil
import struct
import subprocess
import tempfile
import zipfile

from _release import ROOT, SOURCE, release_files

# https://www.python.org/downloads/release/python-31411/ Windows embeddable package, x64.
EMBED_SHA = '52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'
HOST = ROOT / '开发工具' / 'Windows试玩'
ROOM = ROOT / '开发工具' / '联机房间'
EXE = 'IsleOfLostChapters.exe'
RUNTIME = {EXE, 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll',
           'WebView2Loader.dll', 'LICENSE.txt', 'NOTICE.txt'}


def pc_files():
    files = release_files('Game')
    # Keep developer access entirely outside public clients, including the local unlock string.
    for key, replacement in {
        'Game/js/features/relics.js': 'function devEnabled(){return false;}\nfunction unlockDev(){return {ok:false};}\n',
        'Game/js/ui/views/title.js': '',
        'Game/js/features/account.js': (
            "async function redeemOnlineCode(){return {ok:false,reason:Locale.current()==='en'?"
            "'Check your code. This edition only accepts offline codes.':'请核对兑换码，电脑版只支持离线通用码。'};}\n"),
    }.items():
        source = files[key].read_text(encoding='utf-8-sig')
        start, end = '/* PC_DEV_ONLY_START */', '/* PC_DEV_ONLY_END */'
        if source.count(start) != 1 or source.count(end) != 1 or source.index(end) < source.index(start):
            raise ValueError('开发功能边界缺失 ' + key)
        public = source.split(start)[0] + replacement + source.split(end)[1]
        if re.search(r'devClicks|devBonus|function unlockDev\(pw\)|remoteRedeemBusy|redeem\.guyuyizhang\.top', public):
            raise ValueError('公开包混入开发入口 ' + key)
        files[key] = public.encode('utf-8')
    key = 'Game/js/ui/views/settings.js'
    help_text = '输入官方兑换码领取奖励。通用码每人一次，专属码只能被一人兑换。'
    settings = files[key].read_text(encoding='utf-8-sig')
    if settings.count(help_text) != 2:
        raise ValueError('请核对离线兑换入口')
    files[key] = settings.replace(help_text, "${Locale.current()==='en'?'This edition accepts offline codes only. Each code works once.':'电脑版只支持离线通用码，每个码可以用一次。'}").encode('utf-8')
    for key, path in files.items():
        if not isinstance(path, bytes) and (path.is_symlink() or not path.resolve().is_relative_to(SOURCE.resolve())):
            raise ValueError('公开文件超出游戏目录 ' + key)
        if Path(key).suffix.lower() in {'.sqlite', '.sqlite3', '.db', '.log', '.bak', '.pem', '.key', '.map', '.env'}:
            raise ValueError('游戏目录包含非发行文件 ' + key)
    return files


def coop_files(embed):
    if not embed or not embed.is_file() or hashlib.sha256(embed.read_bytes()).hexdigest() != EMBED_SHA:
        raise ValueError('需要官方 Python 3.14.11 x64 嵌入包，文件缺失或 SHA256 不一致')
    with zipfile.ZipFile(embed) as kit:
        files = {'Coop/' + name: kit.read(name) for name in kit.namelist()}
    if not all('Coop/' + name in files for name in ('python.exe', 'python314._pth', 'python314.zip', 'LICENSE.txt', '_sqlite3.pyd')):
        raise ValueError('双人运行环境不完整')
    # Only ship the five runtime modules. Neither test fixtures nor room databases belong here.
    for name in ('battle_field', 'battle_store', 'camp', 'play_local', 'server'):
        files['Coop/' + name + '.py'] = ROOM / (name + '.py')
    source = files['Coop/server.py'].read_text(encoding='utf-8')
    source, n = re.subn(r'^WEB = .*?\nORIGINS = \{.*?\}\n',
                        "WEB = Path(__file__).resolve().parents[1] / 'Game'\nORIGINS = set()\n",
                        source, count=1, flags=re.M | re.S)
    if n != 1 or 'guyuyizhang.top' in source or 'def make_server(' not in source:
        raise ValueError('未能隔离本地双人入口')
    files['Coop/server.py'] = source.split("\nif __name__ == '__main__':")[0].encode('utf-8')
    files['Coop/start_isle.py'] = (
        "import os\nos.environ.pop('GUYU_ROOM_ICE_SERVERS', None)\n"
        "from play_local import main\nraise SystemExit(main('Itch', 18088))\n").encode('ascii')
    files['Play-Coop.cmd'] = (
        '@echo off\r\nsetlocal\r\npushd "%~dp0"\r\nif errorlevel 1 exit /b 1\r\n'
        'chcp 65001 >nul\r\n"Coop\\python.exe" -I -B -X utf8 -m start_isle\r\n'
        'if errorlevel 1 pause\r\npopd\r\n').encode('ascii')
    return files


@contextmanager
def windows_files(embed, check=False):
    files = pc_files()
    files.update(coop_files(embed))
    files['.itch.toml'] = ('[[actions]]\nname = "play"\npath = "' + EXE + '"\n').encode('utf-8')
    files['Readme.txt'] = HOST / 'itch-readme.txt'
    if check:
        yield files
        return
    with tempfile.TemporaryDirectory(prefix='isle-itch-') as temp:
        folder = Path(temp) / 'Windows'
        icon = Path(temp) / 'Isle.ico'
        # The original 256 px PNG is already a valid icon payload, no resampling.
        png = (SOURCE / 'assets/img/anim/axe_icon.png').read_bytes()
        if png[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>II', png[16:24]) != (256, 256):
            raise ValueError('启动图标尺寸变动')
        icon.write_bytes(struct.pack('<HHHBBBBHHII', 0, 1, 1, 0, 0, 0, 0, 1, 32, len(png), 22) + png)
        shell = shutil.which('pwsh.exe') or shutil.which('powershell.exe')
        if not shell:
            raise FileNotFoundError('需要 PowerShell 来编译 Windows 入口')
        subprocess.run([shell, '-NoProfile', '-NonInteractive', '-File', str(HOST / 'Start-Isle.ps1'),
                        '-ItchBuild', str(folder), '-GameIcon', str(icon)], check=True,
                       creationflags=subprocess.CREATE_NO_WINDOW)
        if {p.name for p in folder.iterdir()} != RUNTIME:
            raise ValueError('独立启动文件不完整')
        for name in RUNTIME:
            files[name if not name.endswith('.txt') else 'WebView2-' + name] = folder / name
        yield files
