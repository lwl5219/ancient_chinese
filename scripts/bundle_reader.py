"""Expand the reader entry's ordered includes inside its private closure."""
import re
import sys
from pathlib import Path


def bundle(js: Path) -> str:
    entry = (js / "app.js").read_text(encoding="utf-8")

    def include(match):
        name = match[1]
        source = (js / "reader" / name).read_text(encoding="utf-8")
        return f"  // reader/{name}\n" + source.rstrip()

    return re.sub(r"^  // include reader/([a-z-]+\.js)$", include, entry, flags=re.M)


if __name__ == "__main__":
    sys.stdout.write(bundle(Path(__file__).resolve().parents[1] / "js"))
