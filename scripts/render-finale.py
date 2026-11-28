"""Build the 2.7 review from native simulator LCD, stereo DAC and browser captures."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

firmware_run, browser_run, usb_run, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)
for name, frames in {"styles": ["whistle", "bell", "growl"],
                     "orders": ["anger-first", "cavern-first"], "clock": ["clock"]}.items():
    strip = Image.new("RGB", (240 * len(frames), 240))
    for i, frame in enumerate(frames):
        data = (firmware_run / (frame + ".rgb")).read_bytes()
        strip.paste(Image.frombytes("RGB", (240, 240), data, "raw", "BGR;16"), (240*i, 0))
    strip.save(destination / (name + ".png"), optimize=True)
Image.open(browser_run / "dx7.png").save(destination / "dx7.webp", quality=86)

def encode(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str,args)], check=True)

with tempfile.TemporaryDirectory() as scratch:
    tmp = Path(scratch)
    for name in ("singing", "order"):
        encode("-f", "rawvideo", "-pix_fmt", "rgb565le", "-s", "240x240", "-r", "10",
               "-i", firmware_run / (name+".rgb"), "-f", "s16le", "-ar", "44100", "-ac", "2",
               "-i", firmware_run / (name+".s16"), "-vf", "scale=480:480:flags=neighbor",
               "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", tmp / (name+".mp4"))
    (tmp / "list.txt").write_text("file 'singing.mp4'\nfile 'order.mp4'\n")
    encode("-f", "concat", "-safe", "0", "-i", tmp / "list.txt", "-c", "copy", "-movflags", "+faststart",
           destination / "review.mp4")
    # Stereo from emulated USB pad hits, a clocked call and reply, then the transferred voice.
    original = (usb_run / "work/audio.raw").read_bytes()
    clock = (usb_run / "clock/work/audio.raw").read_bytes()
    guest_start = int((usb_run / "usb-events.txt").read_text().split(";")[-1].split(":")[0]) + 260
    def segment(stream, ms, length):
        return stream[round(44.1*ms)*4:round(44.1*(ms+length))*4]
    audio = segment(original, 2100, 2100) + segment(clock, 2270, 3580) + segment(original, guest_start-50, 2150)
    (tmp / "duet.raw").write_bytes(audio)
    encode("-f", "s16le", "-ar", "44100", "-ac", "2", "-i", tmp / "duet.raw",
           "-codec:a", "libmp3lame", "-q:a", "3", destination / "usb-duet.mp3")
