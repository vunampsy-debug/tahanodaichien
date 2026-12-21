"""Decode the current fighter sheets after export. Requires Node and Pillow."""
import argparse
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


def frame_quality(cell):
    import numpy as np
    from scipy.ndimage import label

    mask = np.asarray(cell.getchannel("A")) > 160
    labels, count = label(mask, np.ones((3, 3)))
    if count > 1:
        areas = np.bincount(labels.ravel())[1:]
        for part in np.flatnonzero(areas >= 10):
            if part != areas.argmax() and (labels[int(cell.height * .8):] == part + 1).any():
                raise ValueError(f"detached lower fragment ({areas[part]} pixels)")

    # Compare internal detail only. A sharp alpha edge can hide a blurry face.
    light = np.asarray(cell.convert("L"), dtype=np.float32)
    inside = mask[1:-1, 1:-1] & mask[2:, 1:-1] & mask[:-2, 1:-1] & mask[1:-1, 2:] & mask[1:-1, :-2]
    neighbors = np.stack([light[2:, 1:-1], light[:-2, 1:-1], light[1:-1, 2:], light[1:-1, :-2]])
    diff = neighbors[:, inside] - light[1:-1, 1:-1][inside]
    return np.abs(diff.sum(0)).sum() / max(1, np.abs(diff).sum())


def verify(fighter, quality=False, name_tag=""):
    scores = {}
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
        if quality:
            try:
                scores[i] = frame_quality(cell)
            except ValueError as exc:
                raise ValueError(f"frame {i}: {exc}") from exc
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
    if quality:
        from statistics import median
        threshold = .8 * median(scores.values())
        soft = sorted(i for i, score in scores.items() if score < threshold)
        if soft:
            print(f"{name_tag}: review low-detail frames {soft} (source detail below {threshold:.4f})")
    return distinct


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--quality", action="store_true", help="Check edges and fragments with NumPy and SciPy")
    args = parser.parse_args()
    roster = json.loads(subprocess.check_output(["node", "-e", READ], cwd=ROOT))
    errors = []
    for key, fighter in roster.items():
        try:
            print(key, verify(fighter, args.quality, key))
        except (ValueError, OSError, KeyError, IndexError) as exc:
            errors.append(f"{key}: {exc}")
    if errors:
        raise SystemExit("\n".join(errors))
