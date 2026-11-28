"""Arrange native FM-1 simulator captures for the illustrated user manual."""
import json
import sys
from pathlib import Path

from PIL import Image

captures, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)


def lcd(name, frame=0):
    with (captures / (name + ".rgb")).open("rb") as stream:
        stream.seek(frame * 240 * 240 * 2)
        return Image.frombytes("RGB", (240, 240), stream.read(240 * 240 * 2), "raw", "BGR;16")


def plate(name, frames, columns):
    rows = (len(frames) + columns - 1) // columns
    image = Image.new("RGB", (240 * columns, 240 * rows))
    for i, frame in enumerate(frames):
        image.paste(frame, ((i % columns) * 240, (i // columns) * 240))
    image.save(destination / (name + ".png"), optimize=True)


plate("voice-pocket", [lcd("guide/pocket-" + state) for state in ("empty", "saved", "recalled")], 3)
plate("voice-isolation", [lcd("voices/hydra-filter"), lcd("voices/second-filter"), lcd("dorian/scale")], 3)
plate("first-song", [lcd("first-song/start-call"), lcd("first-song/strum-root"), lcd("first-song/loaded-a")], 3)
plate("guest", [lcd("ensemble/guest-seat"), lcd("ensemble/guest-missing")], 2)
plate("shell-order", [lcd("ensemble/shell-order", i) for i in (23, 72, 120)], 3)
plate("four-turns", [lcd(f"rows/turn-{i}") for i in range(4)], 2)
plate("voice-and-sea", [lcd("monsters/monster-calls", 8), lcd("monsters/monster-calls", 43), lcd("sea/depth")], 3)
plate("sound-pages", [lcd("sound/" + page) for page in ("motion", "contour", "filters")], 3)
plate("sampler", [lcd("sample/shell"), lcd("sample/usb-source")], 2)

# The paired movies have one panel frame for every LCD frame. Select the last
# settled frame of a strum with the lower root held and all four seats sounding.
target = (captures / "ensemble/all-strummed.rgb").read_bytes()
with (captures / "ensemble/strum.rgb").open("rb") as stream:
    frame = max(i for i, pixels in enumerate(iter(lambda: stream.read(len(target)), b"")) if pixels == target)
width, height = json.loads((captures / "guide/results.json").read_text())["panelPixels"]
with (captures / "ensemble/strum-panel.rgba").open("rb") as stream:
    stride = width * height * 4
    stream.seek(frame * stride)
    panel = Image.frombytes("RGBA", (width, height), stream.read(stride)).convert("RGB")
panel.thumbnail((768, 600), Image.Resampling.LANCZOS)
panel.save(destination / "strum-panel.webp", quality=92, method=6)
