"""Publish a five-second excerpt of the native LCD and stereo DAC with credits stills."""
import subprocess
import sys
from pathlib import Path

from PIL import Image

source, destination = map(Path, sys.argv[1:3])
destination.mkdir(parents=True, exist_ok=True)
plates = {
    "opening": ["opening-hydra", "opening-bloop", "opening-credit"],
    "credits": ["credits-maker", "credits-art", "credits-tools"],
}
def native_frame(path):
    return Image.frombytes("RGB", (240, 240), path.read_bytes(), "raw", "BGR;16")


if (source / "power-on.rgb").is_file():
    power_on = native_frame(source / "power-on.rgb")
    power_on.save(destination / "power-on.png", optimize=True)
    if len(sys.argv) == 4:
        comparison = Image.new("RGB", (480, 240))
        comparison.paste(native_frame(Path(sys.argv[3]) / "power-on.rgb"), (0, 0))
        comparison.paste(power_on, (240, 0))
        comparison.save(destination / "title-comparison.png", optimize=True)

for name, frames in plates.items():
    strip = Image.new("RGB", (240 * len(frames), 240))
    for i, frame in enumerate(frames):
        lcd = native_frame(source / (frame + ".rgb"))
        strip.paste(lcd, (240 * i, 0))
    strip.save(destination / (name + ".png"), optimize=True)

if (source / "quartet-playing.rgb").is_file():
    native_frame(source / "quartet-playing.rgb").save(destination / "quartet.png", optimize=True)

def film(name, seconds):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-f", "rawvideo", "-pix_fmt", "rgb565le", "-s", "240x240", "-r", "10",
                "-i", str(source / (name + ".rgb")), "-f", "s16le", "-ar", "44100", "-ac", "2",
                "-i", str(source / (name + ".s16")), "-t", seconds, "-vf", "scale=480:480:flags=neighbor",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart",
                str(destination / (name + ".mp4"))], check=True)

film("opening", "5")
if (source / "quartet.rgb").is_file():
    film("quartet", "9.8")
