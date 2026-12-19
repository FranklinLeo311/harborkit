"""One-off rename of the package: Gridwright -> HarborKit, tag/CSS prefix gw- -> hk-, classes Gw* -> Hk*.

Run from the package folder: python scripts/rename-package.py
Skips installed and generated folders. Prints the number of files changed.
"""
import os
import re
import sys

SKIP_DIRS = {'node_modules', 'dist', 'site-dist', 'demo-dist', 'test-results', 'shots', '.git', '.vite', 'playwright-report'}
TEXT = {'.ts', '.tsx', '.mjs', '.js', '.cjs', '.json', '.css', '.html', '.md', '.vue', '.py', '.txt', '.svg', '.yml', '.yaml'}
SELF = os.path.abspath(__file__)

RULES = [
    (re.compile(r'Gridwright'), 'HarborKit'),
    (re.compile(r'gridwright'), 'harborkit'),
    (re.compile(r'GRIDWRIGHT'), 'HARBORKIT'),
    (re.compile(r'gw-'), 'hk-'),                       # tags, CSS variables, CSS classes, storage keys
    (re.compile(r'\bGw(?=[A-Z])'), 'Hk'),             # GwButton -> HkButton
    (re.compile(r'\bGw\b'), 'Hk'),                    # the base class
    (re.compile(r'\bgw(?=[A-Z])'), 'hk'),             # dataset.gwGrid, gwIn
    (re.compile(r'\bgw(html)?\b'), lambda m: 'hk' + (m.group(1) or '')),  # .gw class, bench gw / gwhtml
]


def main(root: str) -> None:
    changed = 0
    for here, dirs, files in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            path = os.path.join(here, name)
            if os.path.abspath(path) == SELF or os.path.splitext(name)[1] not in TEXT or name == 'package-lock.json':
                continue
            with open(path, encoding='utf-8', newline='') as f:
                try:
                    text = f.read()
                except UnicodeDecodeError:
                    continue
            new = text
            for rx, to in RULES:
                new = rx.sub(to, new)
            if new != text:
                with open(path, 'w', encoding='utf-8', newline='') as f:
                    f.write(new)
                changed += 1
        for name in files:
            if re.match(r'gw(html)?\.', name):
                os.rename(os.path.join(here, name), os.path.join(here, 'hk' + name[2:]))
    print('files changed:', changed)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
