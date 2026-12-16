#!/usr/bin/env bash
# Astro template conventions (05-Astro-Components / 10-Frontend-Agent-Guide):
# 1) every opening tag with x-show also has x-cloak
# 2) no HTML comments <!-- --> in the template region (after frontmatter)
# 3) no fused `x-cloak:<attr>` (Prettier glues a bare `:class` onto x-cloak)
# 4) no long-form `x-bind:` (D100); inside `{}` use a spread: {...{ ":class": expr }}
# 5) InfoSection always folds: no caller pins it `open` (09-Adding-A-Game)
# 6) the rules card (InfoSection) comes before the settings card (SettingSectionShell)
set -euo pipefail
cd "${CHECK_ROOT:-$(git rev-parse --show-toplevel 2>/dev/null || echo .)}"

# Per-file mode: relpaths as args (relative to the root) scan only those files.
FILE_MODE=0
TARGETS=(app/src)
if [ "$#" -gt 0 ]; then
  FILE_MODE=1
  TARGETS=()
  for a in "$@"; do [ -f "$a" ] && TARGETS+=("$a"); done
  [ "${#TARGETS[@]}" -eq 0 ] && exit 0
fi

python3 - "$FILE_MODE" "${TARGETS[@]}" <<'PY'
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path("app/src")
fail = 0


def template_region(text: str) -> str:
    """Return markup after the closing --- of frontmatter, or full text if none."""
    if not text.startswith("---"):
        return text
    end = text.find("\n---", 3)
    if end == -1:
        return text
    # skip the closing --- line
    after = text.find("\n", end + 1)
    return text if after == -1 else text[after + 1 :]


def opening_tags(template: str) -> list[tuple[int, str]]:
    """Return (line_in_template, full_tag) for each opening/self-closing tag."""
    tags: list[tuple[int, str]] = []
    i = 0
    while True:
        start = template.find("<", i)
        if start == -1:
            break
        # skip closing tags and comments / doctype
        if template.startswith("</", start) or template.startswith("<!--", start) or template.startswith("<!", start):
            i = start + 1
            continue
        # find end of tag, respecting quotes
        j = start + 1
        quote = None
        while j < len(template):
            ch = template[j]
            if quote:
                if ch == quote:
                    quote = None
            elif ch in "\"'":
                quote = ch
            elif ch == ">":
                break
            j += 1
        else:
            break
        tag = template[start : j + 1]
        line = template.count("\n", 0, start) + 1
        tags.append((line, tag))
        i = j + 1
    return tags


def check_file(path: Path) -> None:
    global fail
    text = path.read_text(encoding="utf-8")
    template = template_region(text)
    check_setup_form(path, text, template)
    # HTML comments in template
    for m in re.finditer(r"<!--", template):
        line = template.count("\n", 0, m.start()) + 1
        # map to file line: frontmatter offset
        offset = text.find(template)
        file_line = text.count("\n", 0, offset + m.start()) + 1 if offset >= 0 else line
        print(f"FAIL: {path}:{file_line}: HTML comment <!-- --> forbidden in .astro template; use {{/* */}}", file=sys.stderr)
        fail = 1
    for line, tag in opening_tags(template):
        if re.search(r"\bx-show\b", tag) and not re.search(r"\bx-cloak\b", tag):
            offset = text.find(template)
            file_line = text.count("\n", 0, offset) + line if offset >= 0 else line
            print(f"FAIL: {path}:{file_line}: x-show without x-cloak on the same element", file=sys.stderr)
            fail = 1
        if re.search(r"\bx-cloak:", tag):
            offset = text.find(template)
            file_line = text.count("\n", 0, offset) + line if offset >= 0 else line
            print(f"FAIL: {path}:{file_line}: fused x-cloak:<attr>; split x-cloak from the binding", file=sys.stderr)
            fail = 1
        if re.search(r"\bx-bind:", tag):
            offset = text.find(template)
            file_line = text.count("\n", 0, offset) + line if offset >= 0 else line
            print(f"FAIL: {path}:{file_line}: x-bind: forbidden (D100); use :attr, or {{...{{ \":attr\": expr }}}} inside {{}}", file=sys.stderr)
            fail = 1


def check_setup_form(path: Path, text: str, template: str) -> None:
    global fail
    offset = text.find(template)
    for info in re.finditer(r"<InfoSection\b[^>]*>", template, re.S):
        if re.search(r"\sopen\b", info.group(0)):
            line = text.count("\n", 0, offset + info.start()) + 1 if offset >= 0 else 1
            print(f"FAIL: {path}:{line}: InfoSection `open`; the rules card always folds", file=sys.stderr)
            fail = 1
    rules = re.search(r"<InfoSection\b", template)
    settings = re.search(r"<SettingSectionShell\b", template)
    if rules and settings and settings.start() < rules.start():
        line = text.count("\n", 0, offset + rules.start()) + 1 if offset >= 0 else 1
        print(f"FAIL: {path}:{line}: InfoSection after SettingSectionShell; the rules card goes above the settings", file=sys.stderr)
        fail = 1


def main() -> int:
    global fail
    file_mode = sys.argv[1] == "1"
    if file_mode:
        files = sorted(Path(a) for a in sys.argv[2:] if a.endswith(".astro"))
    else:
        files = sorted(ROOT.rglob("*.astro"))
    if not files and file_mode:
        return 0
    if not files:
        print("FAIL: no .astro files under app/src", file=sys.stderr)
        return 1
    for path in files:
        check_file(path)
    if fail:
        return 1
    if file_mode:
        return 0
    print("OK: Astro x-show/x-cloak pairing, no fused x-cloak:, no x-bind:, no template HTML comments, setup-form InfoSection folds and sits above the settings.")
    return 0


sys.exit(main())
PY
