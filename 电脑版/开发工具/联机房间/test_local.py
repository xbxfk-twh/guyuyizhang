"""Exercise the offline PC launcher with ephemeral ports and a private disposable database."""
import contextlib
from http.client import HTTPConnection
from io import StringIO
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

from play_local import choose_host, play, LOCAL
from server import API, WEB


class LocalPcTest(unittest.TestCase):
    def setUp(self):
        out = contextlib.redirect_stdout(StringIO())
        out.__enter__()
        self.addCleanup(out.__exit__, None, None, None)

    def test_default_local_and_explicit_host(self):
        self.assertEqual(choose_host([], lambda _: ''), LOCAL)
        self.assertEqual(choose_host(['192.168.50.2'], lambda _: '1'), '192.168.50.2')
        for bad in ['-1', '2', '0.0.0.0', '10.0.0.1', '1a']:
            with self.assertRaises(ValueError):
                choose_host(['192.168.50.2'], lambda _: bad)
        with self.assertRaises(ValueError):
            play(LOCAL, WEB / 'test.sqlite3', 0)
        with patch('play_local.local_addresses', return_value=[]):
            with self.assertRaises(ValueError):
                play('0.0.0.0', 'unused', 0)

    def test_real_title_and_room_after_host_restart(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'separate' / 'rooms.sqlite3'
            seat = {'token': 'a' * 64}
            for action in ['create', 'resume']:
                ready = threading.Event()
                opened = {}

                def started(url, server):
                    opened.update(url=url, server=server)
                    ready.set()

                worker = threading.Thread(target=play, args=(LOCAL, path, 0, started), daemon=True)
                worker.start()
                self.assertTrue(ready.wait(10))
                try:
                    url = urlsplit(opened['url'])
                    self.assertEqual(url.query, 'coop=1')
                    conn = HTTPConnection(url.netloc, timeout=5)
                    conn.request('GET', '/?coop=1')
                    page = conn.getresponse()
                    self.assertEqual(page.status, 200)
                    self.assertIn(b'steam-controls', page.read())
                    req = json.dumps({'action': action, **seat})
                    conn.request('POST', API, req, {'Origin': 'https://guyuyizhang.top'})
                    self.assertEqual(conn.getresponse().status, 404)
                    conn.request('POST', API, req, {'Origin': 'http://' + url.netloc})
                    ok = conn.getresponse()
                    content = json.loads(ok.read())
                    self.assertEqual(ok.status, 200, content.get('error'))
                    self.assertEqual(content['seat'], 1)
                    self.assertEqual(content['code'], seat.setdefault('code', content['code']))
                    conn.close()
                finally:
                    opened['server'].shutdown()
                    worker.join(10)
                self.assertTrue(path.is_file())
                self.assertFalse(worker.is_alive())
