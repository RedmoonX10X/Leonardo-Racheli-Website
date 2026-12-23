#!/usr/bin/env python3
"""Build the Italian site (it/*.html) from the English pages.

The English HTML in the repository root is the only page source. Every piece of
visible text is looked up in i18n/it.json (English -> Italian) and written to it/.

    python3 i18n/build.py            rebuild it/
    python3 i18n/build.py --missing  only list texts that have no translation yet

Inline tags (links, bold...) appear in the keys as <1>...</1>, <2>...</2>, so a
translation can move them around freely. Values may be null: same text in Italian.
"""
import json
import re
import sys
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {'project-template.html'}

TAG = re.compile(r'(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<[^>]+>)', re.S)
INLINE = re.compile(r'<(a class="link[^"]*"|a href="https://www\.linkedin\.com/in/antonio[^"]*"|strong|b|em|span class="gradient-text")(?=[\s>])')
ATTRS = r'(alt|title|aria-label|content|data-desc|data-title|data-caption|data-kicker|data-tip)'
# The language switch is built here, not translated.
KEEP = re.compile(r'<a class="lang-switch".*?</a>', re.S)


def has_text(s):
    return re.search(r'[A-Za-zÀ-ÿ]', unescape(s)) is not None


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


class Translator:
    def __init__(self, table):
        self.table = table
        self.missing = {}
        self.used = set()
        self.page = ''

    def look(self, key):
        self.used.add(key)
        if key not in self.table:
            self.missing.setdefault(key, self.page)
            return key
        return self.table[key] or key

    def run(self, parts):
        """Translate one run of text and inline tags, keeping outer whitespace."""
        raw = ''.join(parts)
        if not has_text(TAG.sub('', raw)):
            return raw
        tags, stack, key, n = {}, [], '', 0
        for p in parts:
            if p.startswith('</'):
                key += '</%d>' % stack.pop()[0]
            elif p.startswith('<'):
                n += 1
                name = re.match(r'<(\w+)', p).group(1)
                tags[str(n)] = (p, '</%s>' % name)
                stack.append((n, name))
                key += '<%d>' % n
            else:
                key += p
        lead = re.match(r'\s*', key).group(0)
        tail = re.search(r'\s*$', key).group(0)
        key = norm(key)
        # A run that is one single tag: translate just its content.
        m = re.fullmatch(r'<1>((?:(?!</?1>).)*)</1>', key)
        if m and n == 1:
            out = '<1>' + self.look(m.group(1)) + '</1>'
        else:
            out = self.look(key)
        out = re.sub(r'<(\d+)>', lambda t: self.attrs(tags[t.group(1)][0]), out)
        out = re.sub(r'</(\d+)>', lambda t: tags[t.group(1)][1], out)
        return lead + out + tail

    def attrs(self, tag):
        if tag.startswith('<meta') and not re.search(r'(name="description"|property="og:(title|description)")', tag):
            return tag

        def sub(m):
            if not has_text(m.group(2)):
                return m.group(0)
            return '%s="%s"' % (m.group(1), self.look(norm(m.group(2))).replace('"', '&quot;'))
        return re.sub(ATTRS + r'="([^"]*)"', sub, tag)

    def html(self, src):
        out, buf, depth = [], [], []

        def flush():
            if buf:
                out.append(self.run(buf))
                buf.clear()

        for p in TAG.split(src):
            if not p:
                continue
            if not p.startswith('<'):
                buf.append(p)
            elif INLINE.match(p):
                buf.append(p)
                depth.append(re.match(r'<(\w+)', p).group(1))
            elif p.startswith('</') and depth and p == '</%s>' % depth[-1]:
                buf.append(p)
                depth.pop()
            else:
                flush()
                out.append(p if p.startswith(('<!--', '<script', '<style', '<svg', '</')) else self.attrs(p))
        flush()
        return ''.join(out)


def localise_paths(html):
    """Pages live one folder down, so shared assets need ../ in front."""
    return re.sub(r'((?:src|href|data-src|data-pdf)=")(css|js|images|cv)/', r'\1../\2/', html)


def build():
    table = json.loads((ROOT / 'i18n/it.json').read_text(encoding='utf-8'))
    tr = Translator(table)
    pages = {}
    for f in sorted(ROOT.glob('*.html')):
        if f.name in SKIP:
            continue
        tr.page = f.name
        src = f.read_text(encoding='utf-8')
        switch = KEEP.search(src)
        html = tr.html(KEEP.sub('<!--lang-->', src))
        if switch:
            html = html.replace('<!--lang-->', switch_it(f.name))
        html = localise_paths(html).replace('<html lang="en">', '<html lang="it">', 1)
        html = re.sub(r'(<script src="\.\./js/main\.js(\?v=\d+)?"></script>)',
                      lambda m: '<script src="../js/it.js%s"></script>\n  %s' % (m.group(2) or '', m.group(1)), html)
        pages[f.name] = html
    return tr, pages, table


def switch_it(name):
    return ('<a class="lang-switch" href="../%s" lang="en" hreflang="en" aria-label="Switch to English" '
            'title="Switch to English"><span>EN</span><span class="on">IT</span></a>' % name)


def main():
    tr, pages, table = build()
    if '--missing' in sys.argv:
        print(json.dumps(tr.missing, ensure_ascii=False, indent=1))
        return
    if tr.missing:
        print('%d texts have no Italian translation (left in English):' % len(tr.missing))
        for k, page in tr.missing.items():
            print('  [%s] %s' % (page, k))
    for k in sorted(set(table) - tr.used):
        print('unused translation: %s' % k)
    out = ROOT / 'it'
    out.mkdir(exist_ok=True)
    for old in out.glob('*.html'):
        if old.name not in pages:
            old.unlink()
    for name, html in pages.items():
        (out / name).write_text(html, encoding='utf-8')
    print('%d pages written to it/' % len(pages))
    sys.exit(1 if tr.missing else 0)


if __name__ == '__main__':
    main()
