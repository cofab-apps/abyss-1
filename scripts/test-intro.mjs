// Observe the shipped app's first LCD, its natural exit, the transcribed synth cue and credits controls.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Read the first stable title before the DAC starts. Rendering a full audio block
// with the usual instruction budget can jump directly to the first portrait.
export function capturePowerOnTitle({boot, chip, screen, shots}) {
    boot(undefined, undefined, false);
    let lastRevision = -1;
    let settled = 0;
    for (let step = 0; step < 3000; step++) {
        chip.fm1_render(128, 60000);
        assert.equal(chip.fm1_halted(), 0);
        const revision = chip.fm1_lcd_revision();
        settled = revision === lastRevision ? settled + 1 : 0;
        lastRevision = revision;
        if (!revision || settled !== 3) continue;
        const frame = screen();
        const background = frame[0];
        let left = 240, right = -1, top = 240, bottom = -1;
        for (let y = 0; y < 240; y++) {
            for (let x = 0; x < 240; x++) {
                if (frame[y * 240 + x] === background) continue;
                left = Math.min(left, x); right = Math.max(right, x);
                top = Math.min(top, y); bottom = Math.max(bottom, y);
            }
        }
        if (right < left) continue;
        assert.ok(top > 60 && bottom < 175, 'expected the power-on title before any portrait');
        shots('power-on');
        return {leftMargin: left, rightMargin: 239 - right, top, bottom};
    }
    assert.fail('cold boot did not show a title');
}

export function checkOpening({boot,chip,run,enc,btn,shots,screen,out,movieStart,movieEnd,hash,flashPart,clock}) {
    const gold=(31<<11)|(50<<5)|12;
    const pixels=(y,height)=>Buffer.from(screen().subarray(y*240,(y+height)*240).slice().buffer);
    const first=()=>screen()[224*240+92]===gold;
    const freshOpening=()=>{
        boot(undefined,undefined,false);
        for(let j=0;j<1250;j++){run(2,false,true);if(first())return;}
        assert.fail('Opening portrait did not appear');
    };
    const key=(id,on)=>chip.fm1_key(id,Number(on));
    const openCredits=()=>{key(7,true);run(30);btn(3);key(7,false);run(35);};
    const flash=()=>Buffer.from(new Uint8Array(chip.memory.buffer,chip.fm1_flash(),chip.fm1_flash_len()).slice());
    const powerOn = capturePowerOnTitle({boot, chip, screen, shots});
    assert.ok(Math.min(powerOn.leftMargin, powerOn.rightMargin) >= 16,
        'power-on title reaches an LCD edge: ' + JSON.stringify(powerOn));
    const powerOnLine = pixels(109,27);
    freshOpening();run(2);const title=pixels(0,27);shots('opening-hydra');
    // The complete lettering was reviewed on the 2.7.1 Hydra frame.
    const reviewedTitle = 'e1060bdbace1ce57273cf1df6a7dec6e46572b91c73303e7f269da21ea5c8a25';
    assert.equal(createHash('sha256').update(title).digest('hex'), reviewedTitle);
    assert.ok(title.equals(powerOnLine), 'splash must draw the complete reviewed title');
    const start=chip.fm1_ms(),starved=chip.fm1_starved();
    movieStart('opening');const dac=[];let duration=0;
    const cues=[[1000,'opening-ness'],[1950,'opening-bloop'],[2900,'opening-credit']];
    while(chip.fm1_ms()-start<5500){
        const elapsed=chip.fm1_ms()-start;
        dac.push(...run(3,true));
        if(cues.length && elapsed>=cues[0][0])shots(cues.shift()[1]);
        if(elapsed>4500 && !title.equals(pixels(0,27))){duration=elapsed;break;}
    }
    run(65);movieEnd();shots('ready');
    assert.ok(duration>=4920 && duration<=5070,'native LCD opening duration '+duration);
    const missed=chip.fm1_starved()-starved;assert.equal(missed,0);
    const reference=JSON.parse(readFileSync(new URL('../evidence/choir/2.8.0/intro-reference.json',import.meta.url)));
    // A windowed tone detector separates a bell from the bass and ringing tails.
    function amplitude(at,duration,hz) {
        const first=Math.round(at*44100), length=Math.round(duration*44100);
        let x=0,y=0;
        for(let i=0;i<length;i++) {
            const phase=2*Math.PI*hz*i/44100;
            const v=dac[first+i]*(1-Math.cos(2*Math.PI*i/length));
            x+=v*Math.cos(phase); y+=v*Math.sin(phase);
        }
        return 2*Math.hypot(x,y)/length;
    }
    const midi={A6:93,'G#6':92,E6:88,'D#6':87};
    const motif=reference.bells.map(({note,referenceHz,arrangedOnsetMs})=>{
        const t=arrangedOnsetMs/1000, expected=440*2**((midi[note]-69)/12);
        let hz=expected,level=0;
        for(let f=expected-8;f<=expected+8;f+=.5) {
            const a=amplitude(t+.021,.07,f);
            if(a>level) { level=a; hz=f; }
        }
        const prior=amplitude(t-.08,.055,hz);
        assert.ok(Math.abs(hz-referenceHz)<9 && level>.004 && level>prior*1.3,
            JSON.stringify({note,hz,referenceHz,level,prior}));
        return {note,arrangedOnsetMs,hz,referenceHz,level};
    });
    const bass=[.75,2.5,3.9].map(t=>amplitude(t,.22,51.91));
    assert.ok(bass[0]>.01 && bass[2]>bass[0]*1.2 && bass[1]<bass[0]*.08,JSON.stringify({bass}));
    const peak=dac.reduce((a,v)=>Math.max(a,Math.abs(v)),0);
    assert.ok(peak<.8 && peak>.025,'intro DAC peak '+peak);
    assert.ok(run(50)<.0001,'quiet after the opening');
    const restored=pixels(0,193),initialFlash=flash();
    openCredits();const page1=pixels(31,175);shots('credits-maker');
    assert.equal(pixels(60,143).compare(readFileSync(join(out,'opening-credit.rgb')).subarray(60*480,203*480)),0);
    run(2050);assert.ok(pixels(31,175).equals(page1),'credits stay open for reading');
    btn(3);const page2=pixels(31,175);shots('credits-art');enc(0,1);
    const page3=pixels(31,175);shots('credits-tools');assert.notDeepEqual(page2,page1);assert.notDeepEqual(page3,page2);
    for (const card of ['opening-ness','opening-bloop','opening-credit','credits-maker','credits-art','credits-tools']) {
        const nativeHeader = readFileSync(join(out,card+'.rgb')).subarray(0,27*480);
        assert.ok(nativeHeader.equals(title), 'incomplete title on '+card);
    }
    enc(0,1);assert.ok(pixels(31,175).equals(page1),'wrap forward');enc(0,-1);assert.ok(pixels(31,175).equals(page3),'wrap backward');
    btn(8);assert.ok(pixels(0,193).equals(restored),'HOME returns to same portrait');assert.ok(flash().equals(initialFlash),'credits did not write flash');
    enc(0,3);run(680);const ness=pixels(0,193);openCredits();key(16,true);const manualExitRms=run(80);key(16,false);run(500);
    assert.ok(manualExitRms>.005);assert.ok(pixels(0,193).equals(ness),'note exit returns to the chosen monster');
    // Play early at boot. The same key both dismisses the title and sounds.
    freshOpening();run(45);key(16,true);const skipRms=run(110);assert.ok(skipRms>.005);
    assert.notDeepEqual(pixels(0,27),title);key(16,false);run(600);assert.ok(run(50)<.0001);
    writeFileSync(join(out,'opening.json'),JSON.stringify({firmwareSha256:hash,flashPart,clock,
        powerOn,visibleMs:duration,missedDacRefills:missed,motif,bassSwellLevels:bass,peak,manualExitRms,earlyKeyRms:skipRms,
        creditsPages:3,unchangedFlash:true},null,2)+'\n');
}
