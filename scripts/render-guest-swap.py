"""Compare the same held note after replacing the sampled corner singer, on two builds."""
from pathlib import Path
import subprocess
import sys

from PIL import Image

before, after, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)
strip = Image.new("RGB", (480, 240))
inputs = []
filters = []
for index, (source, label) in enumerate([(before, "2.8.0  Stuck sample"), (after, "2.8.1  Replacement singer")]):
    frame = Image.frombytes("RGB", (240, 240), (source / "guest-after.rgb").read_bytes(), "raw", "BGR;16")
    strip.paste(frame, (240 * index, 0))
    inputs.extend(["-f", "rawvideo", "-pix_fmt", "rgb565le", "-s", "240x240", "-r", "10",
                   "-i", str(source / "replacement.rgb"), "-f", "s16le", "-ar", "44100", "-ac", "2",
                   "-i", str(source / "replacement.s16")])
    filters.append(f"[{2 * index}:v]trim=duration=2,scale=480:480:flags=neighbor,pad=480:520:0:40,"
                   f"drawtext=text='{label}':x=12:y=8:fontsize=21:fontcolor=white[v{index}]")
    filters.append(f"[{2 * index + 1}:a]atrim=duration=2[a{index}]")
strip.save(destination / "guest-swap.png", optimize=True)
filters.append("[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex", ";".join(filters),
                "-map", "[v]", "-map", "[a]", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-c:a", "aac",
                "-movflags", "+faststart", str(destination / "guest-swap.mp4")], check=True)
