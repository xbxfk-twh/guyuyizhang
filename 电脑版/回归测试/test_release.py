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

    def test_no_mobile_flavor_from_pc(self):
        # TapTap 入口注入与移动清单的正向用例保留在移动端 test_release.py。
        for channel in ['', "window.GUYU_CHANNEL = 'steam';", "window.GUYU_CHANNEL = 'taptap';"]:
            (release.SOURCE / 'index.html').write_text(channel+'\n'+self.html, encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'TapTap'):
                release.release_files(taptap=True)
        self.assertIn('PC_Steam_itch',release.default_output().name)
        self.assertFalse(self.archive.exists())

    def test_no_mobile_code_even_if_unreferenced(self):
        for name, content in [('ads.js', ''), ('extra.js', 'TapAds'), ('another.js','claimAdReward'),
                              ('third.js','createRewardedVideoAd'), ('bad.css','.shop-video {}')]:
            with self.subTest(name=name):
                file=release.SOURCE / 'js' / name
                file.write_text(content, encoding='utf-8')
                with self.assertRaisesRegex(ValueError, '激励'):
                    release.release_files()
                file.unlink()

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
