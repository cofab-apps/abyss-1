// Observe the shipped app's first LCD, its natural exit, the native factory quartet and credits controls.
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
    // Record the shelf's existing performance as the musical reference. Compare
    // its rhythm to the new entry points, allowing for LCD and key scanning.
    boot();const baseline=flash();
    const perform=(keyId,film)=>{
        if(film)movieStart('quartet');
        key(keyId,true);const first=run(20,true);key(keyId,false);
        if(film)shots('quartet-playing');
        const rest=run(3370,true);
        if(film)movieEnd();
        return [...first,...rest];
    };
    btn(8);key(7,true);run(220);key(7,false);run(70);
    const reference=perform(20,false); // shelf, white key 4
    boot();
    const home=pixels(0,193);
    const beforeQuartet=chip.fm1_starved();
    const quartet=perform(12,true);
    const fullMissed=chip.fm1_starved()-beforeQuartet;
    assert.equal(fullMissed,0,'direct PLAY must meet every DAC deadline');
    assert.ok(home.equals(pixels(0,193)),'full quartet returns to original portrait');
    assert.ok(run(75)<.0001,'PLAY quartet ends in silence');
    assert.ok(flash().equals(baseline),'neither startup nor PLAY writes user flash');
    function envelopeMatch(a,b,seconds) {
        const hop=441, count=Math.floor(seconds*100);
        const envelope=s=>Array.from({length:Math.floor(s.length/hop)},(_,i)=>{
            let power=0;for(let j=0;j<hop;j++)power+=s[i*hop+j]**2;
            return Math.sqrt(power/hop);
        });
        const aa=envelope(a),bb=envelope(b);
        let best=-1;
        for(let shift=-18;shift<=18;shift++) {
            let x=0,y=0,xx=0,yy=0,xy=0;
            for(let i=0;i<count;i++) {
                const v=aa[20+i],w=bb[20+i+shift];
                x+=v;y+=w;xx+=v*v;yy+=w*w;xy+=v*w;
            }
            const corr=(xy-x*y/count)/Math.sqrt((xx-x*x/count)*(yy-y*y/count));
            best=Math.max(best,corr);
        }
        return best;
    }
    const openingMatch=envelopeMatch(dac,reference,4.3);
    const fullMatch=envelopeMatch(quartet,reference,9.0);
    assert.ok(openingMatch>.90 && fullMatch>.90,'shelf DAC envelope agreement '+[openingMatch,fullMatch]);
    // A second press stops the piece, and the next key belongs to the player.
    enc(0,3);run(700);const selectedPortrait=pixels(0,193);
    btn(12);assert.ok(!pixels(0,193).equals(selectedPortrait));
    btn(12);run(150);assert.ok(pixels(0,193).equals(selectedPortrait));
    assert.ok(run(100)<.0001,'second PLAY stops the quartet');
    btn(12);key(14,true);assert.ok(run(60)>.003);
    key(14,false);run(250);assert.ok(pixels(0,193).equals(selectedPortrait));
    // PLAY during the opening restarts the full piece at its first bar.
    freshOpening();btn(12);run(1900);assert.ok(run(40)>.002,'quartet continues beyond boot excerpt');
    btn(12);assert.ok(flash().equals(baseline));
    // Save a reference copy, leave a different choir on the workbench, and
    // verify that a solo preview preserves its uncommitted edit.
    boot();btn(8);btn(3);enc(3,3);btn(9);
    const savedA=flash().subarray(0xd8100,0xd8100+1060);
    assert.equal(savedA.toString('ascii',0,4),'MCK1');
    enc(3,-2);btn(8);btn(5);enc(3,5);
    const soloSettings=pixels(193,47),beforePreview=flash();
    btn(12);run(180);btn(12);
    assert.ok(flash().equals(beforePreview));
    run(520);assert.ok(pixels(193,47).equals(soloSettings),'solo filter restored');
    btn(8);btn(9);
    const afterPreview=flash().subarray(0xd9100,0xd9100+1060);
    const expected=Buffer.from(savedA);
    // format word + first 261-byte seat + species and K1 in the second seat
    expected[267]-=14;
    assert.deepEqual(afterPreview,expected,'working choir and unsaved knob edit restored');
    writeFileSync(join(out,'opening.json'),JSON.stringify({firmwareSha256:hash,flashPart,clock,
        powerOn,visibleMs:duration,missedDacRefills:missed,openingMatch,fullMatch,fullMissed,unsavedChoirRestored:true,soloFilterRestored:true,peak,manualExitRms,earlyKeyRms:skipRms,
        creditsPages:3,unchangedFlash:true},null,2)+'\n');
}
