"""发布校验的隔离测试：只在临时目录创建微型测试包。"""
from pathlib import Path
import sys
import json
import tempfile
import unittest
import warnings
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / '开发工具' / '打包'))
import _release as release


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='guyu-release-test-')
        self.addCleanup(self.temp.cleanup)
        previous = release.SOURCE
        self.addCleanup(setattr, release, 'SOURCE', previous)
        release.SOURCE = Path(self.temp.name) / 'game'
        release.SOURCE.mkdir()
        version = 'v1.08-20260919-232620'
        self.manifest = {'styles':['css/style.css'], 'scripts':['js/game.js'], 'logic':['js/game.js']}
        (release.SOURCE / 'runtime-manifest.json').write_text(json.dumps(self.manifest), encoding='utf-8')
        for name in self.manifest['styles'] + self.manifest['scripts']:
            file=release.SOURCE / name
            file.parent.mkdir(parents=True,exist_ok=True)
            file.write_text('/* fixture */',encoding='utf-8')
        self.html = "window.BUILD_VER = '" + version + "';\n" + '<link rel="stylesheet" href="css/style.css?v='+version+'">\n<script src="js/game.js?v='+version+'"></script>'
        (release.SOURCE / 'index.html').write_text(self.html, encoding='utf-8')
        self.archive = Path(self.temp.name) / 'fixture.zip'

    def write_zip(self, mode='valid'):
        with zipfile.ZipFile(self.archive, 'w') as z:
            for name,file in release.source_files().items():
                if name=='guyuyizhang/index.html' and mode=='missing':continue
                z.writestr(name,b'old build' if name=='guyuyizhang/index.html' and mode=='stale' else file.read_bytes())
            if mode == 'extra':
                z.writestr('unexpected/file.txt', 'extra')
            if mode == 'duplicate':
                with warnings.catch_warnings():
                    warnings.simplefilter('ignore', UserWarning)
                    z.writestr('guyuyizhang/index.html', (release.SOURCE / 'index.html').read_bytes())

    def test_mobile_refuses_desktop_or_missing_adapter(self):
        ads = 'guyuyizhang/js/ads.js'
        files = release.release_files(taptap=True)
        with self.assertRaises(ValueError):
            release.verify_mobile(files)
        files[ads] = b'/* test */'
        files['guyuyizhang/index.html'] += b'<script src="js/ads.js?v=1"></script>'
        release.verify_mobile(files)
        for name in ['css/steam.css','js/ui/steam-controls.js','css/pc-merchant.css']:
            with self.assertRaisesRegex(ValueError, '桌面界面'):
                release.verify_mobile({**files,'guyuyizhang/'+name: b''})

    def test_valid(self):
        self.write_zip()
        self.assertEqual(release.verify(self.archive), [])

    def test_web_bundle_preserves_load_order_and_optional_files(self):
        scripts = ['js/game.js', 'js/ui/input/press.js', 'js/ui.js']
        optional = 'js/i18n.js'
        manifest = dict(self.manifest, scripts=scripts, optional=[optional])
        (release.SOURCE / 'runtime-manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
        for name in [*scripts, optional]:
            file = release.SOURCE / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text('// ' + name, encoding='utf-8')
        version = 'v1.08-20260919-232620'
        html = self.html[:self.html.index('<script src=')]
        html += '\n'.join(f'  <script src="{name}?v={version}"></script>' for name in scripts)
        (release.SOURCE / 'index.html').write_text(html, encoding='utf-8')

        files = release.release_files('', bundle_scripts=True)
        self.assertEqual(files['js/core.bundle.js'], b'// js/game.js')
        self.assertEqual(files['js/ui.bundle.js'], b'// js/ui/input/press.js\n;\n// js/ui.js')
        self.assertIn(optional, files)
        self.assertTrue(all(name not in files for name in scripts))
        index = files['index.html'].decode()
        self.assertLess(index.index('core.bundle.js'), index.index('ui.bundle.js'))
        self.assertNotIn(optional, index)
        self.assertNotIn(scripts[0], index)
        with zipfile.ZipFile(self.archive, 'w') as archive:
            for name, content in files.items():
                archive.writestr(name, content if isinstance(content, bytes) else content.read_bytes())
        self.assertEqual(release.verify(self.archive, '', bundle_scripts=True), [])

    def test_taptap_package_has_explicit_single_player_entries(self):
        files = release.release_files(taptap=True)
        index = files['guyuyizhang/index.html']
        self.assertIn(b"window.GUYU_CHANNEL = 'taptap';", index)
        self.assertIn(b'window.GUYU_PUBLIC_ENTRY_POINTS = false;', index)
        self.assertNotIn('GUYU_CHANNEL', (release.SOURCE / 'index.html').read_text(encoding='utf-8'))
        with zipfile.ZipFile(self.archive, 'w') as archive:
            for name, content in files.items():
                archive.writestr(name, content if isinstance(content, bytes) else content.read_bytes())
        self.assertEqual(release.verify(self.archive, taptap=True), [])
        self.assertTrue(release.verify(self.archive))

    def test_mobile_verifier_default_matches_packer(self):
        from unittest.mock import patch
        import contextlib, io, runpy
        path = Path(__file__).resolve().parents[1] / '开发工具/检查/_verify_zip.py'
        with zipfile.ZipFile(self.archive, 'w') as z:
            for name, file in release.release_files(taptap=True).items():
                z.writestr(name, file if isinstance(file, bytes) else file.read_bytes())
        for flags, result in [([],0),(['--taptap'],0),(['--legacy-source'],1)]:
            with self.subTest(flags=flags), patch.object(release,'default_output',return_value=self.archive), \
                    patch.object(sys,'argv',[str(path),*flags]), contextlib.redirect_stdout(io.StringIO()), \
                    self.assertRaises(SystemExit) as exit_state:
                runpy.run_path(str(path), run_name='__main__')
            self.assertEqual(exit_state.exception.code,result)

    def test_invalid_archives(self):
        for mode in ['missing', 'stale', 'extra', 'duplicate']:
            with self.subTest(mode=mode):
                self.write_zip(mode)
                self.assertTrue(release.verify(self.archive))

    def test_missing_entry_or_wrong_order(self):
        for html in [self.html.replace('<script src="js/game.js', '<script src="js/other.js'),
                     self.html.replace('?v=', '?wrong=', 1),
                     self.html + '<script src="js/game.js?v=v1.08-20260919-232620"></script>']:
            with self.subTest(html=html):
                (release.SOURCE/'index.html').write_text(html,encoding='utf-8')
                with self.assertRaises(ValueError):release.build_version()

    def test_cache_mismatch(self):
        (release.SOURCE / 'index.html').write_text(self.html.replace('?v=v1.08', '?v=v1.07', 1), encoding='utf-8')
        with self.assertRaises(ValueError):
            release.build_version()

    def test_logic_manifest_must_match_runtime(self):
        for logic in [[], ['js/missing.js'], ['js/game.js','js/game.js']]:
            with self.subTest(logic=logic):
                manifest=dict(self.manifest,logic=logic)
                (release.SOURCE/'runtime-manifest.json').write_text(json.dumps(manifest),encoding='utf-8')
                with self.assertRaises(ValueError):release.build_version()


if __name__ == '__main__':
    unittest.main()
