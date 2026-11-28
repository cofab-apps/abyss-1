"""Publish a five-second excerpt of the native LCD and stereo DAC with credits stills."""
import subprocess
import sys
from pathlib import Path

from PIL import Image

source, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)
plates = {
    "opening": ["opening-hydra", "opening-bloop", "opening-credit"],
    "credits": ["credits-maker", "credits-art", "credits-tools"],
}
for name, frames in plates.items():
    strip = Image.new("RGB", (240 * len(frames), 240))
    for i, frame in enumerate(frames):
        pixels = (source / (frame + ".rgb")).read_bytes()
        lcd = Image.frombytes("RGB", (240, 240), pixels, "raw", "BGR;16")
        strip.paste(lcd, (240 * i, 0))
    strip.save(destination / (name + ".png"), optimize=True)

subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-f", "rawvideo", "-pix_fmt", "rgb565le", "-s", "240x240", "-r", "10",
                "-i", str(source / "opening.rgb"), "-f", "s16le", "-ar", "44100", "-ac", "2",
                "-i", str(source / "opening.s16"), "-t", "5", "-vf", "scale=480:480:flags=neighbor",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart",
                str(destination / "opening.mp4")], check=True)
