"""Render native shelf captures and the full factory performance for review."""
import subprocess
import sys
from pathlib import Path

from PIL import Image

source, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)

def picture(name):
    return Image.frombytes("RGB", (240, 240), (source / (name + ".rgb")).read_bytes(), "raw", "BGR;16")

strip = Image.new("RGB", (480, 240))
strip.paste(picture("demo-key"), (0, 0))
strip.paste(picture("demo-playing"), (240, 0))
strip.save(destination / "song-shelf.png", optimize=True)
picture("guest-restored").save(destination / "guest-restored.png", optimize=True)
subprocess.run([
    "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgb565le", "-s", "240x240", "-r", "10",
    "-i", str(source / "midnight-roll-call.rgb"),
    "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", str(source / "midnight-roll-call.s16"),
    "-vf", "scale=480:480:flags=neighbor", "-c:v", "libx264", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-movflags", "+faststart", "-shortest", str(destination / "midnight-roll-call.mp4"),
], check=True)
