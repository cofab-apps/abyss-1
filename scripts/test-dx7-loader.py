"""Play 32 generated DX7 voices in the offline helper; verify its exact outbound sample."""
import hashlib
import io
import json
import os
import struct
import sys
import wave
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
payload = bytearray()
for slot in range(32):
    voice = bytearray()
    for op in range(6):
        voice.extend([99, 70, 60, 62, 99, 88, 78, 0, 36, 0, 0, 0, 56, 0,
                      91 - op * 4, 2 * (op + 1), 0])
    voice.extend([99] * 4 + [50] * 4 + [slot, 4, 35, 0, 0, 0, 0, 24])
    voice.extend(f"Test {slot + 1:02}".ljust(10).encode())
    assert len(voice) == 128
    payload.extend(voice)
bank = bytes([240, 67, 0, 9, 32, 0]) + payload + bytes([-sum(payload) % 128, 247])
with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # A simulated port acknowledges packet lengths. The C receiver has its own host test.
    page.add_init_script("""const portIn=new EventTarget();
        Object.assign(portIn,{name:'Seamonster Choir',id:'in',open:async()=>{}});
        let pos=0;window.transferred=[];
        const portOut={name:'Seamonster Choir',id:'out',open:async()=>{},send(p){
            const cmd=p[5]; if(cmd===1){pos=0;transferred.length=0;}
            if(cmd===2){if(pos!==(p[7]+128*p[8]+16384*p[9]))throw Error('offset');
                const bytes=p.slice(10,-1);transferred.push(...bytes);pos+=bytes.length/2;}
            const e=new Event('midimessage');
            e.data=[240,125,83,77,80,4,p[6],cmd,1,pos&127,(pos>>7)&127,(pos>>14)&127,247];
            queueMicrotask(()=>portIn.dispatchEvent(e));}};
        Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>({
            inputs:new Map([['in',portIn]]),outputs:new Map([['out',portOut]])})});""")
    page.goto((root / "tools/sample-loader.html").as_uri())
    page.select_option("#kind", "dx7")
    def upload(data):
        page.locator("#bank").set_input_files({"name": "synthetic.syx", "mimeType": "application/octet-stream", "buffer": data})
    upload(bank)
    page.wait_for_function("document.querySelector('#patch').options.length===32")
    hashes = []
    for i in range(32):
        page.select_option("#patch", str(i))
        wav = bytes(page.evaluate("async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#wav').href)).arrayBuffer()))"))
        with wave.open(io.BytesIO(wav)) as f:
            assert (f.getnframes(), f.getframerate(), f.getnchannels(), f.getsampwidth()) == (22050, 11025, 1, 2)
            pcm = struct.unpack("<22050h", f.readframes(22050))
            assert max(map(abs, pcm)) > 100
        hashes.append(hashlib.sha256(wav).hexdigest())
    (out / "test-voice.wav").write_bytes(wav)
    assert len(set(hashes)) >= 20
    page.evaluate("document.querySelector('#preview').play()")
    page.wait_for_function("document.querySelector('#preview').currentTime>0.12")
    page.click("#connect")
    page.click("#send")
    page.wait_for_function("document.querySelector('#status').value.startsWith('Clip received')")
    sent = page.evaluate("transferred")
    assert len(sent) == len(pcm) * 2
    for i, value in enumerate(pcm):
        assert abs((sent[2*i] + 128*sent[2*i+1] - 8192) * 4 - value) <= 4
    page.screenshot(path=str(out / "dx7.png"), full_page=True)
    upload(bank[:-2] + bytes([(bank[-2] + 1) % 128, 247]))
    page.wait_for_function("document.querySelector('#status').value.includes('checksum')")
    assert page.is_disabled("#send")
    assert not errors, errors
    browser.close()
(out / "browser.json").write_text(json.dumps({"generatedAlgorithmsRendered": len(hashes),
    "distinctWavs": len(set(hashes)), "wavFrames": 22050, "rateHz": 11025,
    "previewPlayed": True, "mockMidiTransferSamplesCompared": len(pcm),
    "corruptBankRejected": True}, indent=2) + "\n")
