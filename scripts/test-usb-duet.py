"""Exercise a virtual USB cable, FM-1 endpoints, stereo DAC and DX7 sampler import."""
import array
import importlib.util
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

exe, package, wav, out = map(lambda p: Path(p).resolve(), sys.argv[1:5])
part = sys.argv[5] if len(sys.argv) > 5 else "p25q80"
mhz = "60" if part == "p25q80" else "100"
out.mkdir(parents=True, exist_ok=True)
(out / "work").mkdir(exist_ok=True)
spec = importlib.util.spec_from_file_location("sender", Path(__file__).with_name("load-sample.py"))
sender = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sender)
events = [(2200, "99241e"), (2600, "99246e"), (3000, "99266e"), (3400, "992a6e"), (3800, "992e6e")]
expected = []
payload = sender.read_clip(wav, 0)
for i, (body, end) in enumerate(sender.packets(payload, 37)):
    events.append((4700 + 85*i, bytes([240, *body, 247]).hex()))
    expected.append(bytes([240, *sender.PREFIX, 4, 37, body[4], 1, *sender.packed(end), 247]))
play = events[-1][0] + 260
script = out / "usb-events.txt"
script.write_text(";".join(f"{t}:{packet}" for t, packet in events))
env = dict(os.environ, FM1_USB_SEND="@"+str(script),
           FM1_BENCH_KEYS=f"1300:C4@90,1380:C4^,4200:SEQ,4300:SEQ^,{play}:PLAY,{play+100}:PLAY^")
with (out / "usb.log").open("w") as log:
    subprocess.run([exe, "--fwsc", package, "--mhz", mhz, "--flash-chip", part, "--usb",
                    "--shot", str(play+2300), "--record", "-", "--lcd-only"],
                   cwd=out, env=env, stdout=subprocess.DEVNULL, stderr=log, check=True)
log = (out / "usb.log").read_text()
assert 'Configured { product: "Seamonster Choir"' in log
packets = [bytes.fromhex(s) for s in re.findall(r'usb in:\s+([0-9a-fA-F ]+)',log)]
acks = [packet for packet in packets if packet.startswith(bytes([240,*sender.PREFIX,4,37]))]
assert acks == expected, (len(acks), len(expected), acks[-1:])
audio = array.array("h", (out / "work/audio.raw").read_bytes())
def rms(ms, duration=75):
    values=audio[round(ms*44.1)*2:round((ms+duration)*44.1)*2]
    assert values
    return math.sqrt(sum(v*v for v in values)/len(values))/32768
levels=[rms(t+10) for t,_ in events[:5]]
assert min(levels) > 0.001 and levels[1] > 2*levels[0]
assert rms(2000) < 0.0002 and rms(4100) < 0.001
assert rms(play+350) > .005 and rms(play+2150) < .001
result=dict(flashPart=part,mhz=int(mhz),enumerated="Seamonster Choir",drumRms=levels,
            transferAcknowledgements=len(acks),samplesAccepted=len(payload)//2,guestPlaybackRms=rms(play+350))
# Give the child a short call, then lift all local keys. A 120 BPM USB clock
# places the answering row two seconds after Start, ahead of the local 100 BPM reply.
clock_dir=out / "clock"
(clock_dir / "work").mkdir(parents=True,exist_ok=True)
events=[(2300,"fa"),*((round(2300+p*60000/(24*120)),"f8") for p in range(1,170)),(5900,"fc")]
env=dict(os.environ, FM1_USB_SEND=";".join(f"{t}:{packet}" for t,packet in events),
         FM1_BENCH_KEYS="1900:ARP,2000:ARP^,2340:C4@105,2800:C4^")
with (clock_dir/"clock.log").open("w") as log:
    subprocess.run([exe,"--fwsc",package,"--mhz",mhz,"--flash-chip",part,"--usb",
                    "--shot","6500","--record","-","--lcd-only"],cwd=clock_dir, env=env,
                   stdout=subprocess.DEVNULL,stderr=log,check=True)
audio=array.array("h",(clock_dir / "work/audio.raw").read_bytes())
result["usbCallRms"]=rms(2475)
result["usbGapRms"]=rms(3950)
result["usbAnswerRms"]=rms(4475)
result["afterStopRms"]=rms(6300)
assert result["usbCallRms"]>.006 and result["usbAnswerRms"]>.006 and result["usbGapRms"]<.001 and result["afterStopRms"]<.001, result
# Give the completed import to a singer without pressing PLAY first.
# Verify the sample written to flash, then boot that flash and play the seat.
guest_dir=out / "guest"
(guest_dir / "work").mkdir(parents=True, exist_ok=True)
guest_flash=guest_dir / "saved.bin"
if guest_flash.exists():
    guest_flash.unlink()
guest_cmd=[exe,"--fwsc",package,"--mhz",mhz,"--flash-chip",part,"--flash",guest_flash,
           "--record","-","--lcd-only"]
def run_guest(label, finish, keys, usb=False):
    env=dict(os.environ,FM1_BENCH_KEYS=keys)
    if usb: env["FM1_USB_SEND"]="@"+str(script)
    with (guest_dir / (label+".log")).open("w") as log:
        subprocess.run([*guest_cmd,*(["--usb"] if usb else []),"--shot",str(finish)],
                       cwd=guest_dir,env=env,stdout=subprocess.DEVNULL,stderr=log,check=True)
    return (guest_dir / "work/audio.raw").read_bytes()
run_guest("store",play+2300,
          f"1300:C4@90,1380:C4^,4200:SEQ,4300:SEQ^,{play}:SAVE,{play+100}:SAVE^,"
          f"{play+600}:SAVE,{play+700}:SAVE^",True)
words=array.array("h",[((lo|(hi<<7))-8192)*4 for lo,hi in zip(payload[::2],payload[1::2])])
if sys.byteorder!="little": words.byteswap()
assert words.tobytes() in guest_flash.read_bytes(),"imported PCM missing from saved song flash"
replay=run_guest("reboot",9050,"5400:HOME,5500:HOME^,6400:C4@90,8800:C4^")
audio=array.array("h",replay)
result["importedGuestAfterRebootRms"]=rms(6750)
result["importedGuestEndRms"]=rms(8650)
assert result["importedGuestAfterRebootRms"]>.004 and result["importedGuestEndRms"]<.002, result

(out / "usb.json").write_text(json.dumps(result,indent=2)+"\n")
print(result)
