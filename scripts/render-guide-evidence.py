"""Render the target LCDs and the simulator panel with the scanned key lights."""
import json
import sys
from pathlib import Path

from PIL import Image

monsters, guide, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)
strip = Image.new("RGB", (3 * 240, 240))
for i, source in enumerate([monsters / "rest-2.rgb", monsters / "rest-7.rgb", guide / "glow-trail.rgb"]):
    lcd = Image.frombytes("RGB", (240, 240), source.read_bytes(), "raw", "BGR;16")
    strip.paste(lcd, (240 * i, 0))
strip.save(destination / "field-guide.png", optimize=True)

size = tuple(json.loads((guide / "results.json").read_text())["panelPixels"])
frames = []
for i in range(1, 5):
    panel = Image.frombytes("RGBA", size, (guide / f"trail-{i}.rgba").read_bytes())
    panel.thumbnail((768, 600), Image.Resampling.LANCZOS)
    frames.append(panel.convert("RGB"))
frames[0].save(destination / "glow-trail.webp", save_all=True, append_images=frames[1:],
               duration=1050, loop=0, quality=88, method=6)
