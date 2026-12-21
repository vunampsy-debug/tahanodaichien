"""Decode the current fighter sheets after export. Requires Node and Pillow."""
import hashlib
import json
import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
READ = """
const source = require('fs').readFileSync('src/assets.js', 'utf8');
process.stdout.write(JSON.stringify(require('vm').runInNewContext(source+';ASSETS.fighters')));
"""


def verify(fighter):
    icon = Image.open(ROOT / "public" / fighter["face"]).convert("RGBA")
    bounds = icon.getbbox()
    if (icon.size != (144, 144) or not bounds or bounds[1] > 8 or bounds[3] != 144
            or icon.getchannel("A").getextrema() != (0, 255)):
        raise ValueError(f"icon {icon.size}, alpha bounds {bounds}")

    sheet = Image.open(ROOT / "public" / fighter["body"]["uri"]).convert("RGBA")
    clips = fighter["clips"]
    used = {i for clip in clips.values() for i in clip["frames"]}
    hashes = {}
    for i in used:
        x, y, w, h, *_ = fighter["body"]["cells"][i]
        cell = sheet.crop((x, y, x + w, y + h))
        visible = cell.getbbox()
        if not visible:
            raise ValueError(f"empty body cell {i}")
        # Ignore differences in padding and invisible RGB samples.
        tile = cell.crop(visible).convert("RGBa")
        hashes[i] = (tile.size, hashlib.sha256(tile.tobytes()).digest())

    distinct = len(set(hashes.values()))
    if distinct < 181:
        raise ValueError(f"only {distinct} distinct visible frames")
    for name in {"idle", (fighter.get("forms") or {}).get("idle", "idle")}:
        if len({hashes[i] for i in clips[name]["frames"]}) < 2:
            raise ValueError(f"{name} has no visible pose change")
    return distinct


if __name__ == "__main__":
    roster = json.loads(subprocess.check_output(["node", "-e", READ], cwd=ROOT))
    errors = []
    for key, fighter in roster.items():
        try:
            print(key, verify(fighter))
        except (ValueError, OSError, KeyError, IndexError) as exc:
            errors.append(f"{key}: {exc}")
    if errors:
        raise SystemExit("\n".join(errors))
