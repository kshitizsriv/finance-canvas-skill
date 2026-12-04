#!/usr/bin/env python3
"""Build an offline canvas from a JavaScript SPEC and the bundled template."""
import argparse
from pathlib import Path
import re

START = b"/* ============================== SPEC: replace this object ============================== */"
END = b"/* ============================ end of SPEC; engine below ============================ */"
FONT_START = b"<!-- FONT-START -->"
FONT_END = b"<!-- FONT-END -->"
DECLARATION = re.compile(rb"(?m)^\s*const\s+SPEC\s*=")
TEMPLATE = Path(__file__).resolve().parent.parent / "assets" / "template.html"


def bounds(data, start, end):
    if data.count(start) != 1 or data.count(end) != 1:
        raise ValueError("Expected exactly one pair of " + start.decode() + " markers")
    left = data.index(start) + len(start)
    right = data.index(end)
    if left > right:
        raise ValueError("Template markers are out of order")
    return left, right


def build(template, spec, no_font=False):
    left, right = bounds(template, START, END)
    font_left, font_right = bounds(template, FONT_START, FONT_END)
    if font_left < right or template[font_right + len(FONT_END):].strip():
        raise ValueError("The FONT block must follow the SPEC and end the template")
    clean = spec.strip()
    if any(marker in clean for marker in (START, END, FONT_START, FONT_END)):
        raise ValueError("The SPEC file must contain JavaScript without template markers")
    if re.search(rb"</script(?=[\s/>])", clean, re.I):
        raise ValueError("Escape closing script tags inside the SPEC (for example, <\\/script>)")
    result = template[:left] + b"\n" + clean + b"\n" + template[right:]
    if len(DECLARATION.findall(result)) != 1 or len(DECLARATION.findall(clean)) != 1:
        raise ValueError("Expected exactly one const SPEC declaration")
    if no_font:
        left, right = bounds(result, FONT_START, FONT_END)
        result = result[:left - len(FONT_START)].rstrip(b"\r\n") + b"\n"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spec", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--no-font", action="store_true")
    args = parser.parse_args()
    try:
        result = build(TEMPLATE.read_bytes(), args.spec.read_bytes(), args.no_font)
        args.output.write_bytes(result)
    except (OSError, ValueError) as e:
        parser.exit(1, f"build_canvas: {e}\n")
    print(f"{args.output.resolve()} ({len(result):,} bytes)")


if __name__ == "__main__":
    main()
