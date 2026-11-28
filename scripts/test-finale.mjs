// Play the packaged firmware. The emulator's MIDI input is its emulated TRS jack.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {changedSectors,packSectors} from '../simulator/persistence.js';

export function checkFinale({boot,chip,run,enc,btn,shots,screen,out,movieStart,movieEnd,hash,flashPart,clock}) {
    const key=(id,on)=>chip.fm1_key(id,Number(on));
    const chord=id=>{key(2,true);run(18);btn(id);key(2,false);run(20);};
    const midi=(...bytes)=>bytes.forEach(b=>chip.fm1_midi(b));
    const snapshot=()=>{
        const flash=p=>new Uint8Array(chip.memory.buffer,p,chip.fm1_flash_len()).slice();
        return packSectors(changedSectors(flash(chip.fm1_flash_base()),flash(chip.fm1_flash())));
    };
    const rms=a=>Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length);
    const peak=a=>a.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
    const report={firmwareSha256:hash,flashPart,clock};
    function spectrum(samples) {
        // Loch Ness, second white key (E4); measure eight harmonic amplitudes.
        const size=4096, amps=[];
        for(let h=1;h<=8;h++) {
            let re=0,im=0;
            for(let i=0;i<size;i++) {
                const a=2*Math.PI*329.628*h*i/44100,v=samples[i]*(1-Math.cos(2*Math.PI*i/size));
                re+=v*Math.cos(a);im+=v*Math.sin(a);
            }
            amps.push(Math.hypot(re,im)/size);
        }
        return amps;
    }
    const footer=()=>Buffer.from(screen().subarray(207*240,238*240).slice().buffer);
    boot();enc(0,3);enc(4,-22);enc(5,-22);key(16,true);run(85);
    const before=chip.fm1_starved();movieStart('singing');
    report.voices=[];
    const labels=['original','whistle','bell','growl'],footers=[];
    for(const label of labels){
        if(label!=='original')chord(6);
        shots(label);footers.push(footer());const a=run(60,true);
        report.voices.push({label,rms:rms(a),peak:peak(a),harmonics:spectrum(a)});
    }
    key(16,false);run(70);movieEnd();
    assert.equal(new Set(footers.map(v=>v.toString('base64'))).size,4);
    for(const v of report.voices)assert.ok(v.rms>.002 && v.peak<.98 && v.harmonics[0]>.0005,JSON.stringify(v));
    for(let i=1;i<4;i++)for(let j=0;j<i;j++){
        const a=report.voices[i].harmonics,b=report.voices[j].harmonics;
        assert.ok(a.some((v,k)=>Math.abs(v/a[0]-b[k]/b[0])>.02),'distinct harmonic balance');
    }
    const volumes=report.voices.map(v=>v.rms);report.styleSpreadDb=20*Math.log10(Math.max(...volumes)/Math.min(...volumes));
    assert.ok(report.styleSpreadDb<4);
    report.voiceUnderruns=chip.fm1_starved()-before;assert.equal(report.voiceUnderruns,0);
    // Growl saved on one species. The same next gesture reveals original there, whistle on its neighbour.
    btn(9);run(300);const saved=snapshot();
    boot(saved);enc(0,3);chord(6);const original=footer();shots('saved-cycle');
    enc(0,1);chord(6);const whistle=footer();assert.notDeepEqual(whistle,original);
    // Two identical performances from cold boot differ only by the signal order.
    report.effects=[];
    for(const swapped of [false,true]){
        boot();enc(0,3);btn(2);enc(3,20);enc(5,20);
        if(swapped)chord(5);
        key(16,true);run(120);const steady=run(55,true);
        key(16,false);run(95);const tail=run(44,true);
        report.effects.push({swapped,rms:rms(steady),tail:rms(tail),peak:peak(steady)});
    }
    const [first,second]=report.effects;
    assert.ok(first.tail>.0001 && second.tail>.0001 && Math.abs(first.tail-second.tail)>.0002);
    report.effectOrderDifferenceDb=Math.abs(20*Math.log10(first.rms/second.rms));
    assert.ok(report.effectOrderDifferenceDb<3);
    assert.ok(first.peak<.98 && second.peak<.98 && second.rms/first.rms>.45 && second.rms/first.rms<2);
    boot();btn(8);btn(13);key(16,true);run(100);key(16,false);run(130);btn(12);
    btn(2);enc(3,16);enc(5,16);btn(12);movieStart('order');run(80);
    chord(5);shots('cavern-first');run(240);chord(5);shots('anger-first');run(170);movieEnd();
    boot();report.drums=[];
    for(const note of [36,38,42,46]) {
        const levels=[];
        for(const velocity of [30,110]) {
            midi(0x99,note,velocity);levels.push(run(28));run(130);
        }
        assert.ok(levels[0]>.0001 && levels[1]>levels[0]*2,JSON.stringify({note,levels}));
        report.drums.push({note,levels});
    }
    midi(0x90,36,100);assert.ok(run(45)<.0001,'unmapped channel is quiet');
    btn(8);const lcdStep=i=>screen()[(199+Math.floor(i/16)*11)*240+5+(i%16)*14+Math.floor((i%16)/4)];
    midi(0xfa);run(24);const lit=lcdStep(0),dark=lcdStep(1);assert.notEqual(lit,dark);
    const ticks=n=>{for(let i=0;i<n;i++){midi(0xf8);run(6);}};
    ticks(5);assert.equal(lcdStep(0),lit);ticks(1);run(15);assert.equal(lcdStep(1),lit);
    ticks(6);run(14);assert.equal(lcdStep(2),lit);shots('clock');
    key(16,true);midi(0x99,38,127);report.duetRms=run(55);assert.ok(report.duetRms>.01);key(16,false);
    run(360);assert.notEqual(lcdStep(2),lit,'local clock resumes after timeout');
    midi(0xfc);run(35);assert.ok(Array.from({length:32},(_,i)=>lcdStep(i)).every(x=>x!==lit));
    midi(0xfa);run(18);ticks(12);run(18);midi(0xfc);run(18);
    midi(0xfb);run(18);assert.equal(lcdStep(2),lit,'Continue recalls stopped step');
    ticks(6);run(18);assert.equal(lcdStep(3),lit);
    report.pulsesPerStep=6;
    // Carry real 2.6.1 store sectors forward, including an edited pocket and a recorded shell.
    const old=readFileSync(new URL('../builds/seamonster-choir-2.6.1.fwsc',import.meta.url));
    boot(undefined,old);btn(6);enc(2,16);const filter=()=>screen().subarray(225*240+6,225*240+55).join(',');
    const oldFilter=filter();btn(9);run(280);btn(8);btn(13);key(16,true);run(140);
    key(16,false);run(150);btn(12);btn(9);run(300);
    boot(snapshot());btn(6);assert.equal(filter(),oldFilter);btn(8);
    key(12,true);run(8);key(12,false);assert.ok(run(70)>.004,'2.6.1 shell plays after upgrade');
    btn(12);run(180);btn(3);enc(0,-1);chord(6);enc(0,1);chord(6);chord(6);chord(5);
    btn(9);run(340);const species=snapshot();boot(species);btn(8);
    // Seat 1 was saved on whistle, seat 2 on bell. Their next styles must differ.
    const labelPixels=()=>screen().subarray(221*240,237*240).join(',');
    chord(6);const seatOne=labelPixels();enc(0,1);chord(6);assert.notEqual(labelPixels(),seatOne);
    // Four busy voices, full effects, route transition and a USB-MIDI-format drum stream over TRS.
    btn(3);btn(3);btn(2);for(let k=2;k<6;k++)enc(k,21);
    for(let i=0;i<4;i++){enc(0,1);chord(6);}
    key(16,true);run(45);const initial=chip.fm1_starved();chord(5);
    let maximum=0;for(const note of [36,38,42,46,36,38,42,46]){
        midi(0x99,note,120);maximum=Math.max(maximum,peak(run(18,true)));
    }
    key(16,false);report.stressPeak=maximum;report.stressUnderruns=chip.fm1_starved()-initial;
    assert.ok(maximum>.02 && maximum<1 && !report.stressUnderruns,JSON.stringify({maximum,missed:report.stressUnderruns}));
    report.previousVersionPocketAndSongRestored=true;
    console.log(report);
    writeFileSync(join(out,'finale.json'),JSON.stringify(report,null,2)+'\n');
}
