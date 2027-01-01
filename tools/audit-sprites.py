"""Review sprites on the game scale and flag suspicious regions for inspection.

Run python tools/audit-sprites.py PATH [--gallery] [--only ha duong].
Requires the same Python dependencies as verify-art.py --quality.
"""
import argparse
import csv
import json
import runpy
import subprocess
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label

VERIFY = runpy.run_path(str(Path(__file__).with_name("verify-art.py")))
ROOT = VERIFY["ROOT"]
PUBLIC = ROOT / "public"


def tile(sheet, cell):
    x, y, w, h = cell[:4]
    if not (0 <= x < x+w <= sheet.width and 0 <= y < y+h <= sheet.height):
        raise ValueError(f"{cell} outside {sheet.size}")
    image = sheet.crop((x, y, x+w, y+h))
    if not image.getbbox():
        raise ValueError(f"Empty frame {cell}")
    return image


def straight_cut(mask):
    """Longest opaque run along each vertical edge or at the crown."""
    def length(edge):
        steps = np.diff(np.r_[0, edge, 0])
        return max(np.flatnonzero(steps == -1) - np.flatnonzero(steps == 1), default=0)
    return max(length(edge) for edge in (mask[:, 0], mask[:, -1], mask[0]))


def inspect(image):
    alpha = np.asarray(image.getchannel("A"))
    parts, count = label(alpha > 100, np.ones((3, 3)))
    areas = np.bincount(parts.ravel())[1:]
    detached = np.partition(areas, -2)[-2] if count > 1 else 0
    if not count:
        raise ValueError("No solid pixels")
    try:
        detail = VERIFY["frame_quality"](image)
    except ValueError:
        detail = 0
    return int(areas.sum()), int(detached), int(straight_cut(alpha > 180)), float(detail)


def diff(base, hd):
    """Compare the actual silhouettes after HD is mapped into the standard box."""
    a = np.asarray(base.getchannel("A")) > 100
    b = np.asarray(hd.getchannel("A").resize(base.size)) > 100
    return float((a ^ b).sum() / (a | b).sum())


def check_fighter(key, fighter, folder, gallery):
    for field in ("portrait", "face"):
        with Image.open(PUBLIC / fighter[field]) as im:
            if not im.convert("RGBA").getbbox():
                raise ValueError(f"{key}: empty {field}")
    with Image.open(PUBLIC / fighter["fx"]["uri"]) as src:
        fx = src.convert("RGBA")
        for cell in fighter["fx"]["cells"]:
            tile(fx, cell)
        for name, clip in fighter["effects"].items():
            if not clip["frames"] or any(not 0 <= i < len(fighter["fx"]["cells"]) for i in clip["frames"]):
                raise ValueError(f"{key}: bad FX clip {name}")
    body = fighter["body"]
    sheets = {"base": body}
    if "hd" in body:
        sheets["hd"] = body["hd"]
    loaded = {k: Image.open(PUBLIC / v["uri"]).convert("RGBA") for k, v in sheets.items()}
    refs = defaultdict(list)
    for name, clip in fighter["clips"].items():
        for j, i in enumerate(clip["frames"]):
            refs[i].append(f"{name}[{j}]")
    rows = []
    if gallery:
        preview = Image.new("RGB", (12 * 143, 122 * ((len(refs)+11)//12)), "#283850")
        draw = ImageDraw.Draw(preview)
    for index, i in enumerate(sorted(refs)):
        src = {k: tile(loaded[k], v["cells"][i]) for k, v in sheets.items()}
        base = src["base"]
        hd_delta = diff(base, src["hd"]) if "hd" in sheets else 0
        for kind, im in src.items():
            area, part, cut, detail = inspect(im)
            rows.append(dict(id=key, frame=i, layer=kind, width=im.width, height=im.height,
                             area=area, fragment=part, edge=cut, detail=round(detail, 4),
                             hd_diff=round(hd_delta, 4), references=" ".join(refs[i])))
        if gallery:
            x, y = index % 12 * 143, index // 12 * 122
            s = min(.48, 140/base.width, 111/base.height)
            pose = src.get("hd", base).resize((round(base.width*s), round(base.height*s)))
            preview.paste(pose, (x+(143-pose.width)//2, y+109-pose.height), pose)
            draw.text((x+4, y+107), str(i), fill="#a6c8e5")
    for layer in sheets:
        group = [r for r in rows if r["layer"] == layer]
        area = np.median([r["area"] for r in group])
        detail = np.median([r["detail"] for r in group])
        for r in group:
            flags = []
            if r["area"] < area * .62 or r["area"] > area * 1.6:
                flags.append("scale")
            if r["detail"] < detail * .8:
                flags.append("detail")
            if r["fragment"] >= 10:
                flags.append("part")
            if r["edge"] >= 12:
                flags.append("edge")
            if r["hd_diff"] > .04:
                flags.append("HD")
            r["review"] = " ".join(flags)
    if gallery:
        preview.save(folder / (key + ".jpg"), quality=94, subsampling=0)
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--gallery", action="store_true")
    parser.add_argument("--only", nargs="+")
    args = parser.parse_args()
    args.folder.mkdir(exist_ok=True, parents=True)
    roster = json.loads(subprocess.check_output(["node", "-e", VERIFY["READ"]], cwd=ROOT))
    all_rows = []
    for key in args.only or roster:
        rows = check_fighter(key, roster[key], args.folder, args.gallery)
        all_rows.extend(rows)
        print(key, len(rows), "cells", sum(bool(r["review"]) for r in rows), "to review", flush=True)
    with (args.folder / "frames.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(all_rows[0]))
        writer.writeheader()
        writer.writerows(all_rows)
