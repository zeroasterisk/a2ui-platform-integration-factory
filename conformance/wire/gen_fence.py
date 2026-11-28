"""Generates lexer.fence.json: the lexer.json trust intents in the ```a2ui fence flavour.

For hosts whose wire is a markdown fence (CopilotKit `splitA2UIMarkdown`) instead of the
<a2ui> sentinel. Expectations are delimiter-neutral: segment kind, body text, closed.
Offsets are omitted (fence parsers report fence indexes, not offsets).
Run: python3 conformance/wire/gen_fence.py
"""
import json
import pathlib

F = "```"
MAX = 32000


def md(t):
    return {"kind": "markdown", "text": t}


def ui(t, closed=True):
    return {"kind": "a2ui", "text": t, "closed": closed}


cases = [
    ("plain-text", "wire", "Hello", [md("Hello")]),
    ("closed-block-between-prose", "wire",
     f'Pick one:\n{F}a2ui\nroot = Text("hi")\n{F}\nThanks.',
     [md("Pick one:\n"), ui('root = Text("hi")\n'), md("\nThanks.")]),
    ("streaming-unclosed-block", "trust.streaming",
     f"Pick one:\n{F}a2ui\nroot = Col",
     [md("Pick one:\n"), ui("root = Col", False)]),
    ("streaming-half-closer", "trust.streaming",
     f"{F}a2ui\nroot = Text(\"x\")\n``",
     [ui('root = Text("x")\n', False)]),
    ("a2ui-inside-longer-backtick-fence", "trust.fenced",
     f"````md\n{F}a2ui\nx\n{F}\n````",
     [md(f"````md\n{F}a2ui\nx\n{F}\n````")]),
    ("a2ui-inside-tilde-fence", "trust.fenced",
     f"~~~\n{F}a2ui\nx\n{F}\n~~~",
     [md(f"~~~\n{F}a2ui\nx\n{F}\n~~~")]),
    ("inline-prose-mention", "trust.fenced",
     f"Use a {F}a2ui fence to render.",
     [md(f"Use a {F}a2ui fence to render.")]),
    ("indented-fence-in-list", "trust.fenced",
     f"- item\n  {F}a2ui\n  x\n  {F}",
     [md(f"- item\n  {F}a2ui\n  x\n  {F}")]),
    ("other-language-is-prose", "trust.fenced",
     f"{F}a2ui-express\nx\n{F}",
     [md(f"{F}a2ui-express\nx\n{F}")]),
    ("closer-chars-in-express-string", "wire",
     f'{F}a2ui\nroot = Text("type {F} to end")\n{F}\nDone.',
     [ui(f'root = Text("type {F} to end")\n'), md("\nDone.")]),
    # A bare ``` line inside an Express triple-quoted string. The sentinel lexer is
    # Express-aware (lexer.json close-tag-in-triple-string-and-comment); a pure markdown
    # fence parser closes early. Kept as the factory's intent so the gap is measured.
    ("closer-line-in-triple-string", "wire.express-aware",
     f'{F}a2ui\nroot = Text("""a\n{F}\nb""")\n{F}',
     [ui(f'root = Text("""a\n{F}\nb""")\n')]),
    ("two-surfaces-apart", "wire",
     f"{F}a2ui\na\n{F}\nmid\n{F}a2ui\nb\n{F}",
     [ui("a\n"), md("\nmid\n"), ui("b\n")]),
    ("oversized-block-renders-as-code", "trust.size",
     {"repeat": "x", "count": MAX + 1, "wrap": [f"{F}a2ui\n", f"\n{F}"]},
     ["markdown"]),
]

out = {"flavour": "fence", "maxSourceLength": MAX, "cases": []}
for cid, group, text, expect in cases:
    c = {"id": cid, "group": group, "text": text}
    if expect and isinstance(expect[0], str):
        c["expectKinds"] = expect
    else:
        c["expect"] = expect
    out["cases"].append(c)

path = pathlib.Path(__file__).with_name("lexer.fence.json")
path.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(f"{path.name}: {len(out['cases'])} cases")
