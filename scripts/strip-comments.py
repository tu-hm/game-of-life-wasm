#!/usr/bin/env python3
"""Strip comments from source files (.rs, .ts, .js, .css, .svelte, .html).

String-aware lexer: comment markers inside strings, template literals, regex
literals, and Rust raw strings are left alone. Lines that held only a comment
are dropped; trailing whitespace left by an end-of-line comment is trimmed.

Usage: strip-comments.py [--check] [paths...]   (default: src wasm/src *.ts *.js index.html)
"""
import re
import sys
from pathlib import Path

MARK = "\x00"
EXTS = {".rs", ".ts", ".js", ".mjs", ".cjs", ".css", ".svelte", ".html"}
SKIP_DIRS = {"node_modules", "target", "pkg", "dist", ".git"}
KEEP = re.compile(r"^(//|/\*)\s*(@ts-|eslint|prettier-ignore|svelte-ignore|#region|#endregion)|^/// <reference|^/\*!")

REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^")
REGEX_KW = {"return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"}


def blank(s):
    """Replace a comment with a marker, keeping its newlines."""
    return "\n".join(MARK if part else "" for part in s.split("\n")) if "\n" in s else MARK


def scan_string(t, i, q):
    j = i + 1
    while j < len(t):
        if t[j] == "\\":
            j += 2
            continue
        if t[j] == q:
            return j + 1
        j += 1
    return j


def strip_c_like(t, lang):
    out, i, n = [], 0, len(t)
    brace_stack = []  # for JS template literal ${ } nesting
    while i < n:
        c = t[i]
        nx = t[i + 1] if i + 1 < n else ""

        if c == "/" and nx == "/":
            j = t.find("\n", i)
            j = n if j == -1 else j
            seg = t[i:j]
            out.append(seg if KEEP.search(seg) else MARK)
            i = j
            continue

        if c == "/" and nx == "*":
            if lang == "rs":
                depth, j = 1, i + 2
                while j < n and depth:
                    if t.startswith("/*", j):
                        depth, j = depth + 1, j + 2
                    elif t.startswith("*/", j):
                        depth, j = depth - 1, j + 2
                    else:
                        j += 1
            else:
                j = t.find("*/", i + 2)
                j = n if j == -1 else j + 2
            seg = t[i:j]
            out.append(seg if KEEP.search(seg) else blank(seg))
            i = j
            continue

        if lang == "rs":
            m = re.match(r'b?r(#*)"', t[i:i + 260])
            if m and (i == 0 or not (t[i - 1].isalnum() or t[i - 1] == "_")):
                end = t.find('"' + m.group(1), i + m.end())
                j = n if end == -1 else end + 1 + len(m.group(1))
                out.append(t[i:j]); i = j
                continue
            if c == "'":
                if nx == "\\":
                    j = scan_string(t, i, "'")
                elif i + 2 < n and t[i + 2] == "'":
                    j = i + 3
                else:
                    j = i + 1  # lifetime
                out.append(t[i:j]); i = j
                continue

        if c in "\"'" or (c == "`" and lang == "rs"):
            j = scan_string(t, i, c)
            out.append(t[i:j]); i = j
            continue

        if lang == "js":
            if c == "`" or (c == "}" and brace_stack and brace_stack[-1] == 0):
                if c == "}":
                    brace_stack.pop()
                j = i + 1
                while j < n:
                    if t[j] == "\\":
                        j += 2; continue
                    if t[j] == "`":
                        j += 1; break
                    if t.startswith("${", j):
                        j += 2; brace_stack.append(0); break
                    j += 1
                out.append(t[i:j]); i = j
                continue
            if c == "{" and brace_stack:
                brace_stack[-1] += 1
            elif c == "}" and brace_stack:
                brace_stack[-1] -= 1
            if c == "/" and is_regex_start(out):
                j, in_class = i + 1, False
                while j < n and t[j] != "\n":
                    if t[j] == "\\":
                        j += 2; continue
                    if t[j] == "[":
                        in_class = True
                    elif t[j] == "]":
                        in_class = False
                    elif t[j] == "/" and not in_class:
                        j += 1; break
                    j += 1
                while j < n and t[j].isalpha():
                    j += 1
                out.append(t[i:j]); i = j
                continue

        out.append(c)
        i += 1
    return "".join(out)


def is_regex_start(out):
    prev = "".join(out[-40:]).replace(MARK, "").rstrip()
    if not prev:
        return True
    if prev[-1] in REGEX_PREV:
        return True
    m = re.search(r"[A-Za-z_$]+$", prev)
    return bool(m and m.group(0) in REGEX_KW)


def strip_html_comments(t):
    return re.sub(r"<!--(?!\s*svelte-ignore).*?-->", lambda m: blank(m.group(0)), t, flags=re.S)


def strip_markup(t):
    parts, pos = [], 0
    for m in re.finditer(r"(<(script|style)\b[^>]*>)(.*?)(</\2>)", t, flags=re.S | re.I):
        parts.append(strip_html_comments(t[pos:m.start()]))
        lang = "css" if m.group(2).lower() == "style" else "js"
        parts.append(m.group(1) + strip_c_like(m.group(3), lang) + m.group(4))
        pos = m.end()
    parts.append(strip_html_comments(t[pos:]))
    return "".join(parts)


def cleanup(t):
    lines = []
    for line in t.split("\n"):
        if MARK in line:
            line = line.replace(MARK, "").rstrip()
            if not line.strip():
                continue
        lines.append(line)
    res = "\n".join(lines)
    res = re.sub(r"\n{3,}", "\n\n", res)
    return res.lstrip("\n")


def process(path):
    src = path.read_text()
    ext = path.suffix
    if ext == ".rs":
        out = strip_c_like(src, "rs")
    elif ext in (".ts", ".js", ".mjs", ".cjs"):
        out = strip_c_like(src, "js")
    elif ext == ".css":
        out = strip_c_like(src, "css")
    else:
        out = strip_markup(src)
    out = cleanup(out)
    return src, out


def iter_files(paths):
    for p in map(Path, paths):
        if p.is_file() and p.suffix in EXTS:
            yield p
        elif p.is_dir():
            for f in sorted(p.rglob("*")):
                if f.is_file() and f.suffix in EXTS and not SKIP_DIRS & set(f.parts):
                    yield f


def main():
    args = sys.argv[1:]
    check = "--check" in args
    args = [a for a in args if a != "--check"] or ["src", "wasm/src", "vite.config.ts", "svelte.config.js", "index.html"]
    changed = 0
    for f in iter_files(args):
        src, out = process(f)
        if src != out:
            changed += 1
            print(f"{'would strip' if check else 'stripped'}: {f}")
            if not check:
                f.write_text(out)
    print(f"{changed} file(s) {'would change' if check else 'changed'}")


if __name__ == "__main__":
    main()
