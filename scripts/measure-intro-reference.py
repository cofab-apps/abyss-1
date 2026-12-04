"""Measure the sustained bass and six central bell attacks in the composer's stereo WAV."""
import hashlib
import json
import sys
import wave
from pathlib import Path

import numpy as np

source = Path(sys.argv[1])
with wave.open(str(source)) as wav:
    rate = wav.getframerate()
    assert wav.getsampwidth() == 2
    pcm = np.frombuffer(wav.readframes(wav.getnframes()), "<i2").reshape(-1, wav.getnchannels()).mean(axis=1)

def peak(start, duration, low, high):
    data = pcm[round(start * rate):round((start + duration) * rate)]
    spectrum = abs(np.fft.rfft(data * np.hanning(len(data)), 65536))
    first = round(low * 65536 / rate)
    last = round(high * 65536 / rate)
    index = first + int(spectrum[first:last + 1].argmax())
    return round(index * rate / 65536, 2)

notes = ["A6", "G#6", "A6", "G#6", "E6", "D#6"]
source_times = [2.205, 2.455, 2.705, 2.955, 3.205, 3.455]
target_ms = [1325, 1510, 1695, 1880, 2065, 2250]
print(json.dumps({
    "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
    "sourceSeconds": round(len(pcm) / rate, 3),
    "bass": {"note": "G#1", "referenceHz": peak(.98, .32, 42, 62)},
    "bells": [{"note": note, "referenceWindowStartSeconds": t,
               "referenceHz": peak(t, .11, 1150, 1850), "arrangedOnsetMs": ms}
              for note, t, ms in zip(notes, source_times, target_ms)],
}, indent=2))
