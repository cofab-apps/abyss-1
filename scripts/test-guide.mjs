// Exercise the physical matrix inputs, then read the firmware LCD, scanned LEDs and DAC.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function checkGuide({boot,chip,run,enc,btn,shots,screen,out,panelFrame,hash,flashPart,clock}) {
    const white=[0,2,4,6,7,9,11,12,14,16,18,19,21,23,24,26];
    const matrix=(id,on)=>chip.fm1_key(id,Number(on));
    const key=(w,on)=>matrix(14+white[w],on);
    const area=(x,y,w,h)=>{
        const digest=createHash('sha256'), pixels=screen();
        for(let r=y;r<y+h;r++) digest.update(Buffer.from(pixels.buffer,pixels.byteOffset+2*(r*240+x),2*w));
        return digest.digest('hex');
    };
    const strip=()=>area(0,193,240,47);
    const title=()=>area(0,0,240,25);
    const combo=(b,modifierFirstOff=false)=>{
        matrix(7,true);run(12);matrix(b,true);run(18);
        matrix(modifierFirstOff?7:b,false);run(16);matrix(modifierFirstOff?b:7,false);run(30);
    };
    const levels=()=>Array.from(new Float32Array(chip.memory.buffer,chip.fm1_leds(),41));
    const target=(capture)=>{
        levels(); run(55); // The scanner reports duty cycles since the previous read.
        const frame=levels();
        assert.ok(frame[7]>.01,'GLO button is lit');
        if(capture) writeFileSync(join(out,capture+'.rgba'),panelFrame(frame));
        return white.reduce((best,k,i)=>frame[14+k]>frame[14+white[best]]?i:best,0);
    };
    const pressWhite=w=>{key(w,true);run(60);key(w,false);run(70);};
    const result={firmwareSha256:hash,flashPart,clock,portraits:[],hydraTrail:[]};
    boot();
    const missed=chip.fm1_starved(), hydra=title(), card=strip();
    const expected=JSON.parse(readFileSync(new URL('../evidence/choir/2.6.0/cards.json',import.meta.url)));
    enc(0,-2);
    for(let i=0;i<20;i++) {
        if(i) enc(0,1);
        run(200);
        const item={portrait:area(36,25,168,168),card:strip()};
        assert.deepEqual(item,expected[i],'original portrait and reviewed field notes '+i);
        result.portraits.push(item);
    }
    enc(0,3);run(200);assert.equal(title(),hydra);assert.equal(strip(),card);
    key(3,true);assert.ok(run(100)>.005);assert.notEqual(strip(),card);
    key(3,false);run(150);assert.equal(strip(),card);
    btn(7);run(150);const trail=strip();assert.notEqual(trail,card);
    shots('glow-trail');
    const follow=(w,capture)=>{assert.equal(target(capture),w);result.hydraTrail.push(w+1);};
    follow(3,"trail-1");pressWhite(0);follow(3);
    key(3,true);run(90);key(3,false);run(70);follow(5,"trail-2");
    for(const [w,next] of [[5,7],[7,8],[8,3]]) {pressWhite(w);follow(next,next===7?"trail-3":next===8?"trail-4":null);}
    btn(7);assert.equal(strip(),card);
    combo(9,true);const empty=strip();assert.notEqual(empty,card);shots('pocket-empty');
    run(430);assert.equal(strip(),card);
    btn(5);enc(3,8);const edited=strip();btn(5);const preStore=chip.fm1_starved();btn(9);result.flashWriteMissed=chip.fm1_starved()-preStore;const saved=strip();shots('pocket-saved');
    enc(0,4);assert.notEqual(title(),hydra);btn(5);enc(3,-20);btn(5);
    combo(9);assert.equal(strip(),empty);assert.notEqual(title(),hydra);
    enc(0,-4);btn(5);enc(3,-20);btn(5);
    combo(9);const recalled=strip();assert.equal(title(),hydra);shots('pocket-recalled');
    assert.equal(new Set([empty,saved,recalled]).size,3);
    run(430);assert.equal(strip(),card);btn(5);assert.equal(strip(),edited);btn(5);
    // A take with a long rest makes an accidental PLAY fall-through audible.
    btn(13);key(1,true);run(35);key(1,false);run(450);key(4,true);run(60);key(4,false);btn(13);
    run(500);matrix(7,true);run(15);matrix(12,true);run(22);matrix(7,false);matrix(12,false);
    result.auditionRms=run(75);assert.ok(result.auditionRms>.004);
    run(420);assert.equal(strip(),card);btn(12);run(50);
    result.takeRestRms=run(50);assert.ok(result.takeRestRms<.003,'original take retains its rest');run(650);
    // The solo replay position and the selected song shell are independent.
    btn(8);matrix(7,true);run(230);matrix(7,false);run(50);
    const shelfAfterTake=area(0,0,240,240);btn(7);btn(8);
    assert.equal(title(),hydra);
    // Count every note input, including all eleven raised expressive keys.
    const noteLevels=[];
    for(let k=0;k<27;k++) {
        matrix(14+k,true);const level=run(90);matrix(14+k,false);run(190);
        assert.ok(level>.001,'audible keyboard input '+k);noteLevels.push(level);
    }
    result.keyboardInputs=noteLevels.length;
    result.panelPixels=[chip.panel_width(),chip.panel_height()];
    result.missed=chip.fm1_starved()-missed;assert.equal(result.missed,0);
    boot();combo(9);assert.equal(strip(),empty,'a fresh flash has no saved voices');
    btn(8);matrix(7,true);run(230);matrix(7,false);run(50);
    assert.equal(area(0,0,240,240),shelfAfterTake,'shelf opens at the same shell after a solo take');
    assert.notEqual(title(),hydra);shots('choir-shells');btn(7);btn(8);assert.equal(title(),hydra);
    writeFileSync(join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
    console.log('PASS all 20 cards, original portraits, scanned trail lights, sound pocket, audition and recorder.', JSON.stringify(result.hydraTrail));
}
