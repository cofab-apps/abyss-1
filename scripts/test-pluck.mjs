// Compare the first attack and full held chord against a choir with no guest.
import assert from 'node:assert/strict';
import {writeFileSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {changedSectors,packSectors} from '../simulator/persistence.js';

export function checkPluck({boot,chip,run,btn,enc,shots,screen,out,hash,flashPart,clock},baseline) {
    const marker=()=>screen()[28*240+99]!==screen()[41*240+99];
    const snap=p=>new Uint8Array(chip.memory.buffer,p,chip.fm1_flash_len()).slice();
    const saved=()=>packSectors(changedSectors(snap(chip.fm1_flash_base()),snap(chip.fm1_flash())));
    function cast() {
        btn(8);
        for(let i=0;i<3;i++) btn(3);
        enc(0,1);
        for(const change of [2,-4,12,10]) { enc(1,change);enc(0,1); }
        run(500);
    }
    function chord() {
        chip.fm1_key(14,1);
        const pcm=run(230,true);
        chip.fm1_key(14,0);run(480);
        assert.ok(run(50)<.0003,'quiet after release');
        const start=pcm.findIndex(v=>Math.abs(v)>.001);
        assert.ok(start>=0 && start+22050<=pcm.length);
        return pcm.slice(start,start+22050);
    }
    function similarity(a,b,length) {
        let xy=0,xx=0,yy=0;
        for(let i=0;i<length;i++) {xy+=a[i]*b[i];xx+=a[i]*a[i];yy+=b[i]*b[i];}
        return xy/Math.sqrt(xx*yy);
    }
    boot();cast();btn(11);shots('sampler');btn(9);run(500);
    assert.equal(marker(),baseline,'SAVE on a fresh sampler leaves the native singer seated');
    // Load a song written on 2.8.1, keeping the exact earlier guest and cast.
    const old=readFileSync(new URL('../builds/seamonster-choir-2.8.1.fwsc',import.meta.url));
    boot(undefined,old);cast();btn(11);btn(9);btn(9);
    const original=saved();
    boot(original);btn(8);assert.ok(marker(),'old song still recalls its intentional guest');
    const sampled=chord();shots('before');
    btn(11);btn(6);shots('removed');btn(9);run(500);
    assert.equal(marker(),baseline,'SAVE after REMOVE keeps the guest detached');
    const modified=chord();shots('after');
    // Keep the simulated DAC's original levels for the listening comparison.
    writeFileSync(join(out,'sampled.f32'),Buffer.from(sampled.buffer));
    writeFileSync(join(out,'removed.f32'),Buffer.from(modified.buffer));
    assert.deepEqual(saved(),original,'working edit leaves stored song intact');
    btn(9);const committed=saved();
    boot(committed);btn(8);assert.equal(marker(),baseline,'working edit survived explicit save and reboot');
    const recalled=chord();
    boot();cast();const native=chord();
    const correlations={};
    for(const [window,samples] of [['attack125ms',5512],['held500ms',22050]]) {
        const fixed=similarity(modified,native,samples), restored=similarity(recalled,native,samples);
        assert.ok(similarity(sampled,native,samples)<.98,'positive control detects guest in the mix');
        assert.ok(baseline?fixed<.98 && restored<.98:fixed>.997 && restored>.997,
                  JSON.stringify({window,fixed,restored}));
        correlations[window]={afterRemoval:fixed,afterReboot:restored,sampled:similarity(sampled,native,samples)};
    }
    if(!baseline) {
        btn(11);btn(12);shots('assign');btn(9);assert.ok(marker(),'deliberate starter audition can be seated');
    }
    writeFileSync(join(out,'pluck.json'),JSON.stringify({hash,flashPart,clock,baseline,correlations},null,2)+'\n');
}
