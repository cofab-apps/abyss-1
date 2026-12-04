// Run the packaged FM-1 firmware, capture its native screen and stereo DAC.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [site,fw,out] = process.argv.slice(2);
const clock = Number(process.env.ABYSS_MHZ || 60);
const flashPart = process.env.ABYSS_FLASH || 'p25q80';
assert.ok(['p25q80','uc25hq80'].includes(flashPart), 'ABYSS_FLASH must be p25q80 or uc25hq80');
fs.mkdirSync(out, {recursive:true});
const {jitImports} = await import(pathToFileURL(path.resolve(site,'jit.js')));
let chip;
const mod = await WebAssembly.instantiate(fs.readFileSync(path.join(site,'fm1_web.wasm')), {env:jitImports(()=>chip)});
chip=mod.instance.exports;
chip.fm1_jit(1,16); chip.fm1_ahead(1024);
const file=fs.readFileSync(fw);
const hash = data => createHash('sha256').update(data).digest('hex');
console.log('Firmware SHA-256', hash(file), 'flash', flashPart, 'MHz', clock);
const screen=()=>new Uint16Array(chip.memory.buffer,chip.fm1_lcd(),57600);
const rawScreen=()=>Buffer.from(new Uint8Array(screen().buffer,screen().byteOffset,115200));
const shots=name=>fs.writeFileSync(path.join(out,name+'.rgb'),rawScreen());
// Use the same panel renderer as the browser, with the real LCD and scanned LEDs.
function panelFrame(levels) {
    const lcd=Uint16Array.from(screen());
    const ptr=chip.panel_lcd();
    new Uint16Array(chip.memory.buffer,ptr,240*240).set(lcd);
    new Float32Array(chip.memory.buffer,chip.panel_leds(),41).set(levels);
    const pixels=chip.panel_draw();
    return Buffer.from(chip.memory.buffer,pixels,chip.panel_width()*chip.panel_height()*4);
}
let movie=false, count=0, videoFrames=0, video, audio, panelVideo;
function run(blocks, capture=false, booting=false) {
    const samples=capture?new Float32Array(blocks*128):null;
    let power=0;
    for(let i=0;i<blocks;i++) {
        const n=chip.fm1_render(128,50000000);
        if(!booting)assert.equal(n,128,'short DAC block');
        const left=new Float32Array(chip.memory.buffer,chip.fm1_out_l(),128);
        if(capture)samples.set(left,128*i);
        for(const v of left)power+=v*v;
        if(movie) {
            const right=new Float32Array(chip.memory.buffer,chip.fm1_out_r(),128);
            const stereo=new Int16Array(256);
            for(let j=0;j<128;j++) {
                stereo[2*j]=Math.round(Math.max(-1,Math.min(1,left[j]))*32767);
                stereo[2*j+1]=Math.round(Math.max(-1,Math.min(1,right[j]))*32767);
            }
            fs.writeSync(audio,Buffer.from(stereo.buffer)); count+=128;
            if(videoFrames*44100<count*10) {
                fs.writeSync(video,rawScreen());
                if(panelVideo!==undefined) {
                    const levels=Float32Array.from(new Float32Array(chip.memory.buffer,chip.fm1_leds(),41));
                    fs.writeSync(panelVideo,panelFrame(levels));
                }
                videoFrames++;
            }
        }
    }
    assert.equal(chip.fm1_halted(),0);
    return capture?samples:Math.sqrt(power/(128*blocks));
}
function chipInput(bytes) {
    const at = chip.fm1_alloc(bytes.length);
    new Uint8Array(chip.memory.buffer, at, bytes.length).set(bytes);
    return at;
}
function boot(saved, packageBytes=file, settle=true) {
    // Select the flash before each boot, including the saved-favourite restart.
    chip.fm1_flash_part(flashPart === 'uc25hq80' ? 1 : 0);
    const at = chipInput(packageBytes);
    assert.equal(chip.fm1_boot_fwsc(at, packageBytes.length, 0, 0, clock), 0);
    if (saved?.length) assert.equal(chip.fm1_flash_restore(chipInput(saved),saved.length),0);
    if(settle) { run(1300,false,true); run(1200); }
}
function btn(id){chip.fm1_key(id,1);run(50);chip.fm1_key(id,0);run(70);}
function enc(id,d){chip.fm1_enc(id,d);run(105);}

function movieStart(name) {
    count=videoFrames=0;
    audio=fs.openSync(path.join(out,name+'.s16'),'w');
    video=fs.openSync(path.join(out,name+'.rgb'),'w');
    if(process.env.ABYSS_PANEL_FILM) panelVideo=fs.openSync(path.join(out,name+'-panel.rgba'),'w');
    movie=true;
}
function movieEnd() {
    movie=false;
    fs.closeSync(audio);
    fs.closeSync(video);
    if(panelVideo!==undefined) fs.closeSync(panelVideo);
}
if (process.argv.includes('--before-title')) {
    const {capturePowerOnTitle}=await import('./test-intro.mjs');
    const bounds=capturePowerOnTitle({boot,chip,screen,shots});
    assert.equal(bounds.leftMargin,0); assert.equal(bounds.rightMargin,0);
    fs.writeFileSync(path.join(out,'clipped-title.json'),JSON.stringify({firmwareSha256:hash(file),flashPart,clock,...bounds},null,2)+'\n');
} else if (process.argv.includes('--intro')) {
    const {checkOpening}=await import('./test-intro.mjs');
    checkOpening({boot,chip,run,enc,btn,shots,screen,out,movieStart,movieEnd,hash:hash(file),flashPart,clock});
} else if (process.argv.includes('--finale')) {
    const {checkFinale}=await import('./test-finale.mjs');
    checkFinale({boot,chip,run,enc,btn,shots,screen,out,movieStart,movieEnd,hash:hash(file),flashPart,clock});
} else if (process.argv.includes('--first-song') || process.argv.includes('--before-song')) {
    const {checkFirstSong}=await import('./test-first-song.mjs');
    checkFirstSong({boot,chip,run,btn,shots,screen,out,hash:hash(file),flashPart,clock},process.argv.includes('--before-song'));
} else if (process.argv.includes('--dorian')) {
    const {checkDorian}=await import('./test-dorian.mjs');
    checkDorian({boot,chip,run,enc,btn,shots,out,movieStart,movieEnd,hash:hash(file),flashPart,clock});
} else if (process.argv.includes('--voices') || process.argv.includes('--before-voices')) {
    const {checkVoices}=await import('./test-voices.mjs');
    checkVoices({boot,chip,run,enc,btn,shots,screen,out,hash:hash(file),flashPart,clock},process.argv.includes('--before-voices'));
} else if (process.argv.includes('--guide')) {
    const {checkGuide}=await import('./test-guide.mjs');
    checkGuide({boot,chip,run,enc,btn,shots,screen,out,panelFrame,hash:hash(file),flashPart,clock});
} else if (process.argv.includes('--sound') || process.argv.includes('--cast')) {
    const {checkSound}=await import('./test-sound.mjs');
    checkSound({firmwareHash:hash(file),boot,chip,run,enc,btn,shots,out,movieStart,movieEnd},process.argv.includes('--cast'));
} else if (process.argv.includes('--guest-swap') || process.argv.includes('--before-guest-swap')) {
    const {checkGuestSwap}=await import('./test-songbook.mjs');
    checkGuestSwap({boot,chip,run,btn,enc,screen,shots,movieStart,movieEnd,out,hash:hash(file),flashPart,clock},
        process.argv.includes('--before-guest-swap'));
} else if (process.argv.includes('--pluck') || process.argv.includes('--before-pluck')) {
    const {checkPluck}=await import('./test-pluck.mjs');
    checkPluck({boot,chip,run,btn,enc,shots,screen,out,hash:hash(file),flashPart,clock},
               process.argv.includes('--before-pluck'));
} else if (process.argv.includes('--songbook')) {
    const {checkSongbook}=await import('./test-songbook.mjs');
    checkSongbook({boot,chip,run,btn,enc,shots,out,movieStart,movieEnd,hash:hash(file),flashPart,clock});
} else if (process.argv.includes('--ensemble')) {
    const {checkEnsemble} = await import('./test-ensemble.mjs');
    checkEnsemble({boot,chip,run,enc,btn,shots,screen,out,movieStart,movieEnd});
} else if (process.argv.includes('--sample')) {
    const {checkSampler} = await import('./test-sampler.mjs');
    checkSampler({boot, chip, run, btn, shots, out, movieStart, movieEnd});
} else if (process.argv.includes('--sea')) {
    const {checkSea} = await import('./test-sea.mjs');
    checkSea({boot, chip, run, enc, btn, shots, out, movieStart, movieEnd});
} else if (process.argv.includes('--rows')) {
    const {checkRows} = await import('./test-rows.mjs');
    checkRows({boot, chip, run, enc, btn, shots, screen, out, movieStart, movieEnd});
} else if (process.argv.includes('--choir')) {
    const {checkChoir} = await import('./test-choir.mjs');
    await checkChoir({boot, chip, run, enc, btn, shots, screen, out, chipInput, movieStart, movieEnd});
} else {
    const {checkMonsters} = await import('./test-monsters.mjs');
    checkMonsters({boot, chip, run, enc, btn, shots, screen, out, movieStart, movieEnd});
}
