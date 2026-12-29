#!/usr/bin/env python3
"""Validate, publish, and verify the homepage; never disguise a failed PUT as success."""
from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote
import hashlib
import sys
import urllib.request
import xml.etree.ElementTree as ET

from put_oss_object import put_object
from publish_shared import publish_shared

FLUENCY_PAGE = 'pinyin-fluency/index.html'
FILES = ('robots.txt', 'sitemap.xml', 'favicon.ico', 'og.png', FLUENCY_PAGE, 'index.html')  # Homepage last.
ORIGIN = 'https://lucca-www.oss-cn-hongkong.aliyuncs.com/'
MODULE_URLS = {'https://guwen.lucca.top/', 'https://en.lucca.top/', 'https://ai.lucca.top/',
               '/astro/index.html', '/history/index.html'}


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.modules = []
        self.hrefs = []
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.hrefs.append(attrs.get('href'))
        if tag == 'a' and 'card' in attrs.get('class', '').split():
            self.modules.append(attrs.get('href'))
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')


def validate(root: Path):
    astro_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'astro').rglob('*')
                          if p.is_file() and p != root / 'astro/index.html')
    history_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'history').rglob('*')
                            if p.is_file() and p != root / 'history/index.html')
    order = (*FILES[:-1], *astro_assets, 'astro/index.html', *history_assets, 'history/index.html', 'index.html')
    bodies = {name: (root / name).read_bytes() for name in order}
    links = Links()
    links.feed(bodies['index.html'].decode('utf-8'))
    if len(links.modules) != len(MODULE_URLS) or set(links.modules) != MODULE_URLS:
        raise ValueError('Homepage must contain real navigation links for all live modules')
    if links.hrefs.count('/astro/index.html') != 1 or links.hrefs.count('/history/index.html') != 1 or any(
            (href or '').startswith('/pinyin') for href in links.hrefs):
        raise ValueError('Homepage must link to astronomy and history once each and omit pinyin')
    if links.canonical != 'https://www.lucca.top/':
        raise ValueError('Homepage canonical URL is incorrect')
    if 'Sitemap: https://www.lucca.top/sitemap.xml' not in bodies['robots.txt'].decode('utf-8').splitlines():
        raise ValueError('Homepage robots.txt must declare its sitemap')
    sitemap = ET.fromstring(bodies['sitemap.xml'])
    locations = [el.text for el in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    if 'https://www.lucca.top/' not in locations:
        raise ValueError('Homepage sitemap is missing the canonical URL')
    page = bodies['index.html'].decode('utf-8')
    for banned in ('busuanzi', '详细统计', '古文访问量', '首页 · 访问量', 'tongji.baidu.com/web5', '电影跟读'):
        if banned in page:
            raise ValueError('Homepage must not publish removed counter or copy: ' + banned)
    if 'hm.baidu.com/hm.js' not in page:
        raise ValueError('Homepage must keep the Baidu analytics script')
    return bodies


def publish(root: Path, uploader=put_object, opener=urllib.request.urlopen):
    bodies = validate(root)  # Validate all files before making any changes.
    # Shared assets (sprites, audio map, Three.js) must be public before the fluency page.
    publish_shared(root, uploader=uploader, opener=opener)
    def verify(name):
        expected = bodies[name]
        digest = hashlib.sha256(expected).hexdigest()
        request = urllib.request.Request(ORIGIN + quote(name) + '?release=' + digest,
                                         headers={'Cache-Control': 'no-cache'})
        with opener(request, timeout=60) as response:
            actual = response.read()
        if actual != expected:
            raise RuntimeError('Homepage public bytes differ from published file: ' + name)
        print('Verified homepage ' + name)

    for name in bodies:
        uploader(root / name, 'oss://lucca-www/' + name)
        verify(name)  # Each dependency must be public before uploading its entry page.


def main():
    try:
        publish(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('www'))
    except (OSError, ValueError, RuntimeError, ET.ParseError) as exc:
        print('Homepage publication failed: ' + str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
