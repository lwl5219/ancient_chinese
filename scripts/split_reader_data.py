"""Derive reader payloads from the audited originals in a staging directory."""
import json
import re
from pathlib import Path


def payloads(data: Path):
    def read(name):
        return json.loads((data / f"{name}.json").read_text(encoding="utf-8"))

    notes = read("poetry-notes")
    famous = read("famous")
    sources = read("provenance")["pieces"]
    chars = read("dict")["chars"]
    yield "authors", {"authors": notes["authors"], "credit": notes["credit"]}
    yield "famous-index", famous["pieces"]
    for kind, name in (("tang", "tang"), ("ci", "songci"), ("ke", "ke")):
        book = read(name)
        index = []
        seen = set()
        for piece in book["pieces"]:
            key = piece["id"]
            if not re.fullmatch("[a-z0-9-]+", key) or key in seen:
                raise ValueError(f"Invalid or duplicate {kind} id: {key}")
            seen.add(key)
            index.append({k: piece[k] for k in ("id", "title", "author", "form") if k in piece})
            # Preserve fallback pinyin and quote matching without downloading
            # the dictionary or all annotations to display a single poem.
            letters = {ch for line in piece["lines"] for token in line["tokens"] for ch in token["t"]}
            readings = {ch: chars[ch]["py"] for ch in sorted(letters) if chars.get(ch, {}).get("py")}
            lines = [line for line in famous["lines"] if "pieces" not in line or key in line["pieces"]]
            yield f"{kind}/{key}", {"lines": piece["lines"], "readings": readings, "famousLines": lines}
            yield f"{kind}/{key}.notes", {"meta": notes["pieces"].get(key), "source": sources.get(key)}
        yield f"{kind}/index", {"title": book["title"], "pieces": index}


def files(root: Path):
    for name, value in payloads(root / "data"):
        yield f"data/reader/{name}.json", json.dumps(
            value, ensure_ascii=False, separators=(",", ":"), sort_keys=True
        ).encode("utf-8")


def generate(root: Path):
    for relative, content in files(root):
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
