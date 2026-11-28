// Observe the shipped app's first LCD, its natural exit, four DAC notes and credits controls.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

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
    freshOpening();run(2);const title=pixels(0,27);shots('opening-hydra');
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
    // Detect the fundamental in 150 ms of each note by counting positive zero crossings.
    const motif=[293.665,349.228,440,587.33].map((expected,i)=>{
        const s=dac.slice(Math.floor((.12+i*.9)*44100),Math.floor((.27+i*.9)*44100));
        const cross=[];for(let k=1;k<s.length;k++)if(s[k-1]<=0 && s[k]>0)cross.push(k);
        const hz=44100*(cross.length-1)/(cross.at(-1)-cross[0]);
        const peak=Math.max(...s.map(Math.abs));
        assert.ok(Math.abs(hz-expected)<2 && peak>.005 && peak<.3,JSON.stringify({i,hz,peak}));
        return {hz,peak};
    });
    assert.ok(run(50)<.0001,'quiet after the opening');
    const restored=pixels(0,193),initialFlash=flash();
    openCredits();const page1=pixels(31,175);shots('credits-maker');
    assert.equal(pixels(60,143).compare(readFileSync(join(out,'opening-credit.rgb')).subarray(60*480,203*480)),0);
    run(2050);assert.ok(pixels(31,175).equals(page1),'credits stay open for reading');
    btn(3);const page2=pixels(31,175);shots('credits-art');enc(0,1);
    const page3=pixels(31,175);shots('credits-tools');assert.notDeepEqual(page2,page1);assert.notDeepEqual(page3,page2);
    enc(0,1);assert.ok(pixels(31,175).equals(page1),'wrap forward');enc(0,-1);assert.ok(pixels(31,175).equals(page3),'wrap backward');
    btn(8);assert.ok(pixels(0,193).equals(restored),'HOME returns to same portrait');assert.ok(flash().equals(initialFlash),'credits did not write flash');
    enc(0,3);run(680);const ness=pixels(0,193);openCredits();key(16,true);const manualExitRms=run(80);key(16,false);run(500);
    assert.ok(manualExitRms>.005);assert.ok(pixels(0,193).equals(ness),'note exit returns to the chosen monster');
    // Play early at boot. The same key both dismisses the title and sounds.
    freshOpening();run(45);key(16,true);const skipRms=run(110);assert.ok(skipRms>.005);
    assert.notDeepEqual(pixels(0,27),title);key(16,false);run(600);assert.ok(run(50)<.0001);
    writeFileSync(join(out,'opening.json'),JSON.stringify({firmwareSha256:hash,flashPart,clock,
        visibleMs:duration,missedDacRefills:missed,motif,manualExitRms,earlyKeyRms:skipRms,
        creditsPages:3,unchangedFlash:true},null,2)+'\n');
}
