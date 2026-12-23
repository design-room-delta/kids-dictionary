"""data/kanji.json の読み書き。1字が見やすい形で保存する。"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "kanji.json"


def load(path=DATA):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(data, path=DATA):
    def one(value):
        return json.dumps(value, ensure_ascii=False)

    head = {key: value for key, value in data.items() if key != "kanji"}
    text = json.dumps(head, ensure_ascii=False, indent=2)[:-2] + ',\n  "kanji": [\n'
    items = []
    for kanji in data["kanji"]:
        lines = []
        for key, value in kanji.items():
            if key == "paths" and value:
                rows = ",\n".join("        " + one(path) for path in value)
                lines.append(f'      "paths": [\n{rows}\n      ]')
            else:
                lines.append(f"      {one(key)}: {one(value)}")
        items.append("    {\n" + ",\n".join(lines) + "\n    }")
    Path(path).write_text(text + ",\n".join(items) + "\n  ]\n}\n", encoding="utf-8")
