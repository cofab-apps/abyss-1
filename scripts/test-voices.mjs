// Read the lengths of the firmware's own filter meters through the native LCD.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {changedSectors,packSectors} from '../simulator/persistence.js';

export function checkVoices({boot,chip,run,enc,btn,shots,screen,out,hash,flashPart,clock},baseline) {
    const meters=()=>Array.from({length:4},(_,k)=>{
        const x=6+58*k,lcd=screen(),row=225*240;
        let len=0;
        while(len<49 && lcd[row+x+len]===lcd[row+x]) len++;
        return len;
    });
    const snapshot=()=>{
        const copy=p=>new Uint8Array(chip.memory.buffer,p,chip.fm1_flash_len()).slice();
        return packSectors(changedSectors(copy(chip.fm1_flash_base()),copy(chip.fm1_flash())));
    };
    const report={firmwareSha256:hash,flashPart,clock};
    const finish=()=>writeFileSync(join(out,'voices.json'),JSON.stringify(report,null,2)+'\n');
    boot();btn(6);const neutral=meters();assert.deepEqual(neutral,[1,1,1,1]);
    enc(2,22);const hydra=meters();assert.equal(hydra[0],49);
    btn(9);run(500);enc(0,1);run(500);
    report.afterSaveAndSwitch=meters(); shots('after-switch');
    if(baseline) {assert.deepEqual(report.afterSaveAndSwitch,hydra);finish();return;}
    assert.deepEqual(report.afterSaveAndSwitch,neutral);
    enc(3,10);const second=meters();btn(9);run(500);
    enc(0,-1);assert.deepEqual(meters(),hydra);enc(2,-10);
    enc(0,1);assert.deepEqual(meters(),second);enc(4,12);btn(9);run(500);
    const secondSaved=meters();const sectors=snapshot();
    boot(sectors);btn(6);assert.deepEqual(meters(),hydra);shots('hydra-filter');
    enc(0,1);assert.deepEqual(meters(),secondSaved);shots('second-filter');
    for(let i=0;i<18;i++) {enc(0,1);assert.deepEqual(meters(),neutral);}
    enc(0,1);assert.deepEqual(meters(),hydra);
    enc(2,-12);chip.fm1_key(7,1);run(20);btn(9);chip.fm1_key(7,0);run(500);
    assert.deepEqual(meters(),hydra);
    report.savedHydra=hydra;report.savedNeighbour=secondSaved;report.otherNeutralVoices=18;
    chip.fm1_key(21,1);report.hydraRms=run(80);chip.fm1_key(21,0);
    assert.ok(report.hydraRms>.001);
    // Save a complete patch, including all four knobs on each page. A second
    // SAVE commits only the second species even after unsaved edits to Hydra.
    boot();
    const matrix=(i,on)=>chip.fm1_key(i,Number(on));
    const hold=id=>{matrix(id,true);run(220);matrix(id,false);run(100);};
    const bars=(editor)=>{
        if(editor) return meters();
        const lcd=screen();
        return Array.from({length:4},(_,k)=>{
            const p=198*240+21+59*k;
            let n=0;while(n<36 && lcd[p+n]===lcd[p]) n++;return n;
        });
    };
    function patch(edit) {
        const pages=[];
        // Keep a note held on the macro page so the firmware displays its meters.
        matrix(21,true);run(40);
        for(const page of [null,5,4,6,2]) {
            if(page!==null) btn(page);
            if(edit) for(let k=0;k<4;k++) enc(2+k,3+k);
            run(500);pages.push(bars(page!==null && page!==2));
            if(page!==null)btn(page);
        }
        matrix(21,false);run(100);
        return pages;
    }
    const full=patch(true);btn(1);hold(10);btn(9);run(500);
    const bank=snapshot();enc(0,1);const neighbour=patch(false);
    assert.notDeepEqual(neighbour,full);
    enc(0,-1);assert.deepEqual(patch(false),full);
    btn(8);btn(2);enc(3,-24);btn(2);btn(8);
    btn(11);enc(0,3);btn(11);assert.deepEqual(patch(false),full);
    boot(bank);assert.deepEqual(patch(false),full);
    // LED scanner includes both the pitch register and arpeggiator switches.
    const lights=()=>Array.from(new Float32Array(chip.memory.buffer,chip.fm1_leds(),41));
    lights();run(70);let leds=lights();assert.ok(leds[1]>.01 && leds[10]>.01);
    enc(0,1);run(550);lights();run(70);leds=lights();assert.ok(leds[1]<.01 && leds[10]<.01);
    report.fullPatchMeterWidths=full;finish();
}
