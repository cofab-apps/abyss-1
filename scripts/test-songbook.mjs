// Exercise the native shelf, DAC and power-cycle storage on the packaged firmware.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {changedSectors,packSectors} from '../simulator/persistence.js';

export function checkSongbook({boot,chip,run,btn,enc,shots,out,movieStart,movieEnd,hash,flashPart,clock}) {
    const key=(index,on)=>chip.fm1_key(index+14,Number(on));
    const hold=id=>{chip.fm1_key(id,1);run(220);chip.fm1_key(id,0);run(60);};
    const snap=p=>new Uint8Array(chip.memory.buffer,p,chip.fm1_flash_len()).slice();
    const saved=()=>changedSectors(snap(chip.fm1_flash_base()),snap(chip.fm1_flash()));
    const riff=()=>{key(0,true);const pcm=run(140,true);key(0,false);run(190);return pcm;};
    const rms=a=>Math.sqrt(a.reduce((n,v)=>n+v*v,0)/a.length);
    function audition(pcm) {
        // Panel scanning can start the same note in a different DAC block after
        // restart. Compare the envelope from the first audible sample.
        const start=pcm.findIndex(v=>Math.abs(v)>.0008);
        assert.ok(start>=0 && start+12288<=pcm.length,'audible attack in the capture');
        return Array.from({length:12},(_,i)=>rms(pcm.slice(start+i*1024,start+(i+1)*1024)));
    }
    const distance=(a,b)=>Math.sqrt(a.reduce((n,v,i)=>n+(v-b[i])**2,0)/a.length);
    const result={firmwareSha256:hash,flashPart,clock};
    boot();btn(8);hold(7);shots('demo-key');
    enc(2,9);btn(7);btn(9);
    const savedBefore=Buffer.from(snap(chip.fm1_flash())).subarray(0xd8100,0xd8100+1060);
    hold(7);enc(2,-13);btn(7);btn(9);
    const savedAfter=Buffer.from(snap(chip.fm1_flash())).subarray(0xd9100,0xd9100+1060);
    assert.equal(savedBefore.toString('ascii',0,4),'MCK1');
    assert.deepEqual(savedAfter,savedBefore,'turning shelf knobs cannot edit the working choir');
    boot();btn(8);hold(7);
    const initial=saved(),starved=chip.fm1_starved();
    movieStart('midnight-roll-call');
    key(6,true);run(20);key(6,false);
    shots('demo-playing');
    const levels=[];
    for(let i=0;i<32;i++)levels.push(run(103));
    movieEnd();run(250);
    assert.deepEqual(saved(),initial,'factory performance never writes a user shell');
    assert.ok(levels.filter(v=>v>.002).length>=26,'four bars produce sustained DAC audio');
    const missed=chip.fm1_starved()-starved;
    assert.equal(missed,0,'factory quartet missed a DAC deadline');
    assert.ok(run(100)<.0002,'factory preview stops by itself');
    result.factory={windows:levels,missedDacRefills:missed,flashUnchanged:true};
    btn(7);
    // Each shell receives a different recorded timbre. The third capture runs
    // to the two-second limit. The fourth replaces A with B and C occupied.
    let cursor=0;
    const ref=[], clipHashes=[];
    function storeTake(slot,sourceMove,pitch,longTake=false) {
        btn(11);enc(1,sourceMove);btn(13);key(pitch,true);run(longTake?740:118);
        key(pitch,false);if(!longTake)btn(13);
        run(85);btn(9);run(60);
        const original=audition(riff());assert.ok(Math.max(...original)>.004);
        hold(7);if(cursor!==slot)enc(0,slot-cursor);cursor=slot;
        btn(9);btn(7);
        ref[slot]=original;
        const flash=Buffer.from(snap(chip.fm1_flash()));
        const copies=[0xd8000,0xd9000].map(a=>a+slot*8192)
            .filter(a=>flash.toString('ascii',a+256,a+260)==='MCK1').sort((a,b)=>flash.readUInt32LE(b+8)-flash.readUInt32LE(a+8));
        assert.ok(copies.length,'saved song metadata exists');
        const banks=[];
        for(let at=0xa2000;at<0xce000;at+=0xb000) {
            if(flash.toString('ascii',at,at+4)!=='GST1')continue;
            const count=flash.readUInt32LE(at+4), id=flash.readUInt32LE(at+8);
            // Four 261-byte lanes follow the format word, then sea values and guest seat.
            if(flash.readUInt32LE(copies[0]+256+4+4*261+4+4)!==id)continue;
            let sum=2166136261;
            for(let i=0;i<count;i++)sum=Math.imul(sum^flash.readUInt16LE(at+12+2*i),16777619)>>>0;
            assert.equal(id,sum||1);banks.push({at,count,id});
        }
        assert.equal(banks.length,1,'metadata references exactly one verified full-precision guest');
        if(longTake)assert.equal(banks[0].count,22050);
        clipHashes[slot]=banks[0];
    }
    storeTake(0,-2,0);storeTake(1,3,12);storeTake(2,1,7,true);
    const beforeReplacement=saved(), originalA=ref[0];
    storeTake(0,-1,14);
    const afterReplacement=saved();
    assert.equal(new Set(clipHashes.map(x=>x.id)).size,3);
    const levelsAfter=[];
    function load(slot){hold(7);if(slot!==cursor)enc(0,slot-cursor);cursor=slot;btn(3);}
    boot(packSectors(afterReplacement));btn(8);cursor=0;
    for(let slot=0;slot<3;slot++) {
        load(slot);const actual=audition(riff());
        const errors=ref.map(a=>distance(a,actual));
        assert.equal(errors.indexOf(Math.min(...errors)),slot,'recalled guest '+slot+' matches its own original DAC envelope');
        assert.ok(errors[slot]<.002 && Math.max(...actual)>.004,JSON.stringify({slot,errors,actual,reference:ref[slot]}));
        levelsAfter.push(errors);if(slot===1)shots('guest-restored');
    }
    // Simulate losing power after staging replacement PCM and before the A/B
    // song commit. All old song headers still select their original clips.
    const staged=afterReplacement.filter(s=>s.at>=0xa2000 && s.at<0xce000);
    const priorRecords=beforeReplacement.filter(s=>s.at<0xa2000 || s.at>=0xce000);
    boot(packSectors([...priorRecords,...staged]));btn(8);cursor=0;
    assert.ok(distance(audition(riff()),originalA)<.002,'interrupted replacement preserves the original A audio');
    hold(7);key(6,true);run(70);key(6,false);btn(12);btn(7);run(220);
    assert.ok(distance(audition(riff()),originalA)<.002,'stopping the quartet restores the working guest');
    // A damaged sample must never play a different voice from a different bank.
    const bad=afterReplacement.map(s=>({at:s.at,data:s.data.slice()}));
    bad.find(s=>s.at===clipHashes[0].at).data[210]^=0x40;
    boot(packSectors(bad));btn(8);cursor=0;assert.ok(rms(riff())<.0001);
    load(1);assert.ok(rms(riff())>.004);
    result.guests={banks:clipHashes,recallEnvelopeErrors:levelsAfter,interruptedSave:true,corruptGuestIsolated:true};
    writeFileSync(join(out,'songbook.json'),JSON.stringify(result,null,2)+'\n');
}

// The sampler opens with a bubbling pluck. Attach it to the top-left singer,
// then change the portrait just as a player would on the physical choir page.
export function checkGuestSwap({boot,chip,run,btn,enc,screen,shots,movieStart,movieEnd,out,hash,flashPart,clock},before) {
    const marker=()=>screen()[28*240+99]!==screen()[41*240+99];
    const press=(id,on)=>chip.fm1_key(id,Number(on));
    const snap=p=>new Uint8Array(chip.memory.buffer,p,chip.fm1_flash_len()).slice();
    const saved=()=>changedSectors(snap(chip.fm1_flash_base()),snap(chip.fm1_flash()));
    // The pluck ends in half a second. A held replacement keeps singing.
    function sustain() {
        press(14,true);run(260);const level=run(55);press(14,false);run(350);
        assert.ok(run(50)<.0003,'released choir is quiet');
        return level;
    }
    boot();btn(8);enc(1,1);run(400);const native=sustain();
    boot();btn(8);btn(11);btn(12);btn(9);btn(9);run(350);
    assert.ok(marker(),'guest waveform visible in first seat');
    const pluck=sustain();shots('guest-before');
    // Editing another seat must leave the corner guest attached.
    btn(3);enc(1,1);assert.ok(marker());
    // Reload A so the corner is the only sounding seat in the DAC comparison.
    btn(7);enc(0,-1);run(350);
    const savedGuest=saved();
    enc(1,1);run(350);shots('guest-after');
    const stillMarked=marker();
    movieStart('replacement');
    const replacement=sustain();
    movieEnd();
    assert.ok(native>.005 && pluck<.001,JSON.stringify({native,pluck}));
    assert.equal(stillMarked,before,'waveform follows the assigned singer');
    assert.ok(Math.abs(replacement-(before?pluck:native))<.003,JSON.stringify({native,pluck,replacement}));
    assert.deepEqual(saved(),savedGuest,'browsing does not write flash');
    if(!before) {
        const cleared=()=>assert.equal(marker(),false);
        // Reload without saving: A still has its guest. Replace, save and reboot:
        // the replacement is now the one heard in A.
        boot(packSectors(savedGuest));btn(8);assert.ok(marker());
        enc(1,1);btn(9);const replaced=saved();boot(packSectors(replaced));btn(8);
        cleared();assert.ok(Math.abs(sustain()-native)<.003);
        // EDIT removes the sound from the same monster even without replacing it.
        btn(11);btn(12);btn(9);assert.ok(marker());btn(11);btn(6);btn(11);cleared();
    }
    writeFileSync(join(out,'guest-swap.json'),JSON.stringify({firmwareSha256:hash,flashPart,clock,
        nativeSustainRms:native,guestSustainRms:pluck,afterSwapSustainRms:replacement,markerAfterSwap:stillMarked,
        otherSeatKeptGuest:true,browsingLeftFlashIntact:true,checkedSaveAndReboot:!before},null,2)+'\n');
}
