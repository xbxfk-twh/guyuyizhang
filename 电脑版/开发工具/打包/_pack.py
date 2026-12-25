"""显式打包；版本取自 index.html，默认不覆盖已有发布包。"""
import argparse
from contextlib import nullcontext
import hashlib
import zipfile
from _release import build_version, default_output, release_files, verify
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--force', action='store_true', help='覆盖同版本的现有发布包')
    parser.add_argument('--check', action='store_true', help='仅检查版本和源文件，不写包')
    parser.add_argument('--output', type=Path, help='指定渠道包路径；默认不覆盖')
    parser.add_argument('--web-root', action='store_true', help='网页渠道：index.html放ZIP根目录')
    parser.add_argument('--bundle-scripts', action='store_true', help='网页包合并首屏脚本')
    parser.add_argument('--taptap', action='store_true', help='旧参数，Steam PC 工程禁止使用')
    parser.add_argument('--itch-windows', action='store_true', help='导出 itch.io 的 Windows x64 版')
    parser.add_argument('--python-embed', type=Path, help='已下载并经校验的 Python 3.14.11 嵌入包')
    args = parser.parse_args()
    if args.itch_windows and (args.web_root or args.bundle_scripts or not (args.check or args.output)):
        parser.error('Windows 版应单独提供 --output，不使用网页选项')
    if args.taptap:
        parser.error('Steam PC 工程不生成 TapTap 包，请切回 TapTap 源工程')
    output = args.output or default_output()
    top = '' if args.web_root else 'guyuyizhang'
    if args.itch_windows:
        from _itch_windows import windows_files
        wrapper = windows_files(args.python_embed, args.check)
        top = 'Game'
    else:
        wrapper = nullcontext(release_files(top, args.bundle_scripts, taptap=args.taptap))
    with wrapper as files:
        prepare(args, output, top, files)


def prepare(args, output, top, files):
    entry = files[(top + '/' if top else '') + 'index.html']
    index = entry if isinstance(entry, bytes) else entry.read_bytes()
    if index.count(b'window.GUYU_CHANNEL') != 1 or b"window.GUYU_CHANNEL = 'steam';" not in index:
        raise ValueError('请检查 Steam PC 渠道标识，入口必须唯一')
    print('版本：', build_version())
    print('输出：', output)
    print('编译前文件数：' if args.itch_windows and args.check else '文件数：', len(files))
    if args.check:
        return
    with zipfile.ZipFile(output, 'w' if args.force else 'x', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, file in files.items():
            if isinstance(file, bytes):
                z.writestr(name, file)
            else:
                z.write(file, name)
    problems = verify(output, top, args.bundle_scripts, taptap=args.taptap, expected=files if args.itch_windows else None)
    if problems:
        raise ValueError('\n'.join(problems))
    print('校验结果：全部文件与发行清单一致')
    print('SHA256：', hashlib.sha256(output.read_bytes()).hexdigest())


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, zipfile.BadZipFile) as exc:
        raise SystemExit('打包失败：' + str(exc))
