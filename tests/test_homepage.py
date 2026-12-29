import io
from pathlib import Path
import sys
from urllib.parse import urlsplit
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import publish_homepage as home
from publish_shared import shared_names


class HomepageTests(unittest.TestCase):
    def test_all_modules_are_real_links_without_javascript(self):
        root = ROOT / 'www'
        astro = {p.relative_to(root).as_posix() for p in (root / 'astro').rglob('*') if p.is_file()}
        history = {p.relative_to(root).as_posix() for p in (root / 'history').rglob('*') if p.is_file()}
        self.assertEqual(set(home.validate(root)), set(home.FILES) | astro | history)

    def test_validate_every_file_before_upload(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(FileNotFoundError):
                home.publish(Path(tmp), uploader=lambda *_: self.fail('unexpected PUT'))

    def test_put_failure_propagates_and_never_reads_or_publishes_entry(self):
        calls = []
        def denied(path, destination):
            calls.append(destination)
            raise RuntimeError('AccessDenied')
        with self.assertRaisesRegex(RuntimeError, 'AccessDenied'):
            home.publish(ROOT / 'www', uploader=denied, opener=lambda *_: self.fail('unexpected GET'))
        first = shared_names(ROOT / 'www')[0]
        self.assertEqual(calls, ['oss://lucca-www/' + first])

    def test_entry_last_and_all_public_bytes_verified(self):
        calls = []
        def read(request, **kwargs):
            name = urlsplit(request.full_url).path.lstrip('/')
            calls.append('GET ' + name)
            return io.BytesIO((ROOT / 'www' / name).read_bytes())
        home.publish(ROOT / 'www', uploader=lambda path, dest: calls.append('PUT ' + dest.removeprefix('oss://lucca-www/')), opener=read)
        shared = shared_names(ROOT / 'www')
        shared_calls = [item for name in shared for item in ('PUT ' + name, 'GET ' + name)]
        order = list(home.validate(ROOT / 'www'))
        self.assertEqual(order[-2:], ['history/index.html', 'index.html'])
        self.assertLess(order.index('astro/app.js'), order.index('astro/index.html'))
        self.assertLess(order.index('astro/index.html'), order.index('history/app.js'))
        self.assertLess(order.index('history/app.js'), order.index('history/index.html'))
        self.assertEqual(calls, shared_calls + [item for name in order for item in ('PUT ' + name, 'GET ' + name)])

    def test_unverified_dependencies_block_entry_pages(self):
        for failed in (home.FLUENCY_PAGE, 'astro/app.js', 'astro/index.html', 'history/app.js', 'history/index.html'):
            with self.subTest(failed=failed):
                uploaded = []

                def opener(request, **kwargs):
                    name = urlsplit(request.full_url).path.lstrip('/')
                    if name == failed:
                        return io.BytesIO(b'stale')
                    return io.BytesIO((ROOT / 'www' / name).read_bytes())

                with self.assertRaisesRegex(RuntimeError, failed):
                    home.publish(ROOT / 'www', uploader=lambda _, dest: uploaded.append(dest),
                                 opener=opener)
                self.assertEqual(uploaded[-1], 'oss://lucca-www/' + failed)
                self.assertNotIn('oss://lucca-www/index.html', uploaded)
                if failed != 'history/index.html':
                    self.assertNotIn('oss://lucca-www/history/index.html', uploaded)
                if failed in (home.FLUENCY_PAGE, 'astro/app.js'):
                    self.assertNotIn('oss://lucca-www/astro/index.html', uploaded)

    def test_stale_public_bytes_fail(self):
        with self.assertRaisesRegex(RuntimeError, 'public bytes differ'):
            home.publish(ROOT / 'www', uploader=lambda *_: None, opener=lambda *a, **k: io.BytesIO(b'stale'))

    def test_cli_failure_returns_nonzero(self):
        with patch.object(home, 'publish', side_effect=RuntimeError('AccessDenied')):
            self.assertEqual(home.main(), 1)

    def test_both_workflows_use_fail_visible_publisher(self):
        for name in ['publish-www.yml', 'deploy-oss.yml']:
            workflow = (ROOT / '.github/workflows' / name).read_text()
            self.assertIn('run: python3 scripts/publish_homepage.py www', workflow)
            self.assertNotIn('exit 0', workflow)
            self.assertNotIn("grep -q '即将上线'", workflow)


if __name__ == '__main__':
    unittest.main()
