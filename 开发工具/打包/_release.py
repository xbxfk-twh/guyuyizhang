"""发布工具共用路径、版本与完整性检查；导入不产生发布包。"""
from pathlib import Path
import re
import json
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / '孤屿遗章-游戏 - 发布'
TOP = 'guyuyizhang'


def build_version():
    html = (SOURCE / 'index.html').read_text(encoding='utf-8')
    match = re.search(r"window\.BUILD_VER\s*=\s*'([^']+)'", html)
    if not match or not re.fullmatch(r'v\d+\.\d+[a-z]?-\d{8}-\d{6}', match[1]):
        raise ValueError('BUILD_VER 缺失或格式不正确')
    manifest = json.loads((SOURCE / 'runtime-manifest.json').read_text(encoding='utf-8'))
    expected = manifest['styles'] + manifest['scripts']
    if not expected or len(set(expected)) != len(expected):
        raise ValueError('运行加载清单为空或包含重复入口')
    logic = manifest['logic']
    if not logic or len(set(logic)) != len(logic) or [name for name in manifest['scripts'] if name in logic] != logic:
        raise ValueError('逻辑清单为空、重复、缺项或顺序错误')
    refs = re.findall(r'(?:src|href)="((?:js|css)/[^"<>]+)"', html)
    if refs != [name + '?v=' + match[1] for name in expected]:
        raise ValueError('资源顺序、清单或缓存构建号不一致')
    optional = manifest.get('optional', [])
    if len(set(expected + optional)) != len(expected) + len(optional):
        raise ValueError('可选加载清单包含重复入口')
    for name in expected + optional:
        if not re.fullmatch(r'(?:js/.+\.js|css/.+\.css)', name) or '..' in Path(name).parts or not (SOURCE / name).is_file():
            raise ValueError('运行加载清单文件缺失或路径非法：' + name)
    return match[1]


def default_output():
    return ROOT / ('孤屿遗章_TapTap_移动端_' + build_version() + '.zip')


def verify_mobile(files):
    """Check what will ship, after channel settings have been inserted."""
    html = files.get(TOP+'/index.html')
    if not isinstance(html,bytes) or html.count(b"window.GUYU_CHANNEL = 'taptap';")!=1 or html.count(b'window.GUYU_PUBLIC_ENTRY_POINTS = false;')!=1:
        raise ValueError('TapTap 入口缺少单机移动渠道标记')
    if TOP+'/js/ads.js' not in files or b'js/ads.js?' not in html:
        raise ValueError('TapTap 缺少激励适配器')
    for path in files:
        if '/pc-' in path or '/steam-' in path or path.endswith('/steam.css'):
            raise ValueError('移动包中包含桌面界面资源 ' + path)


def source_files(top=TOP):
    return {(top + '/' if top else '') + p.relative_to(SOURCE).as_posix(): p
            for p in sorted(SOURCE.rglob('*')) if p.is_file()
            and not any(part in ('.git', '__pycache__') for part in p.relative_to(SOURCE).parts)}


def release_files(top=TOP, bundle_scripts=False, *, taptap=False):
    version = build_version()
    files = source_files(top)
    if taptap:
        if top != TOP or bundle_scripts:
            raise ValueError('TapTap 单机包须保留 guyuyizhang 顶层目录与独立脚本')
        entry = TOP + '/index.html'
        html = files[entry].read_bytes()
        version_line = f"window.BUILD_VER = '{version}';".encode()
        if html.count(version_line) != 1:
            raise ValueError('TapTap 单机包缺少唯一的构建入口')
        if b'window.GUYU_PUBLIC_ENTRY_POINTS ??=' in html:
            start = html.index(version_line) + len(version_line)
            end = html.index(b'</script>',start)
            tail = html[start:end]
            if b"window.GUYU_CHANNEL='web';" not in tail or b"'appassets.androidplatform.net'" not in tail or tail.count(b';') != 3:
                raise ValueError('移动端入口模板已变，请核实各渠道开关')
            html = html[:start] + b'\n  ' + html[end:]
        files[entry] = html.replace(version_line, version_line + (
            b"\n    window.GUYU_CHANNEL = 'taptap';"
            b"\n    window.GUYU_PUBLIC_ENTRY_POINTS = false;"
        ))
    if not bundle_scripts:
        return files
    if top:
        raise ValueError('脚本合并仅用于网页根目录包')

    manifest_path = files.pop('runtime-manifest.json')
    scripts = json.loads(manifest_path.read_text(encoding='utf-8'))['scripts']
    split = scripts.index('js/ui/input/press.js')
    groups = {'js/core.bundle.js': scripts[:split], 'js/ui.bundle.js': scripts[split:]}
    if not all(groups.values()) or files.keys() & groups.keys():
        raise ValueError('网页脚本分组无效')

    html_path = files['index.html']
    html = html_path.read_text(encoding='utf-8')
    entries = {group[0]: name for name, group in groups.items()}
    for name, group in groups.items():
        parts = [files.pop(script).read_text(encoding='utf-8-sig') for script in group]
        files[name] = '\n;\n'.join(parts).encode('utf-8')

    pattern = re.compile(r'(?m)^  <script src="(' + '|'.join(map(re.escape, scripts)) + r')\?v=' + re.escape(version) + r'"></script>\n?')

    def replace_tag(match):
        bundle = entries.get(match[1])
        return f'  <script src="{bundle}?v={version}"></script>\n' if bundle else ''

    html, replaced = pattern.subn(replace_tag, html)
    if replaced != len(scripts):
        raise ValueError('网页脚本入口与清单不一致')
    files['index.html'] = html.encode('utf-8')
    return files


def verify(archive, top=TOP, bundle_scripts=False, *, taptap=False):
    files = release_files(top, bundle_scripts, taptap=taptap)
    problems = []
    with zipfile.ZipFile(archive) as z:
        names = z.namelist()
        if len(names) != len(set(names)):
            problems.append('包内存在重复条目')
        missing = sorted(files.keys() - set(names))
        extra = sorted(set(names) - files.keys())
        if missing:
            problems.append('缺少文件：' + ', '.join(missing))
        if extra:
            problems.append('多余文件或目录：' + ', '.join(extra))
        for name in sorted(files.keys() & set(names)):
            content = files[name]
            if z.read(name) != (content if isinstance(content, bytes) else content.read_bytes()):
                problems.append('内容与当前源码不一致：' + name)
    return problems
