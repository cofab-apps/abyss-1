// Measure the settled fundamental on the dry whistle directly from the DAC.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function checkDorian({boot,chip,run,enc,btn,shots,out,movieStart,movieEnd,hash,flashPart,clock}) {
    const white=[0,2,4,6,7,9,11,12,14,16,18,19,21,23,24,26];
    const notes=[62,64,65,67,69,71,72,74,76,77,79,81,83,84,86,88];
    function frequency(signal,midi) {
        const expected=440*2**((midi-69)/12), target=44100/expected;
        function correlation(lag) {
            let xy=0,xx=0,yy=0;
            for(let i=0;i<3072;i++) {
                const x=signal[i],y=signal[i+lag];
                xy+=x*y;xx+=x*x;yy+=y*y;
            }
            return xy/Math.sqrt(xx*yy);
        }
        let best=0,score=-1;
        for(let n=Math.floor(target*.89);n<=Math.ceil(target*1.12);n++) {
            const c=correlation(n);
            if(c>score){score=c;best=n;}
        }
        assert.ok(score>.9,'stable pitched note');
        const a=correlation(best-1),b=correlation(best+1);
        const frequency=44100/(best+.5*(a-b)/(a-2*score+b));
        const cents=1200*Math.log2(frequency/expected);
        assert.ok(Math.abs(cents)<20,`expected MIDI ${midi}, measured ${frequency} Hz`);
        return {midi,hz:+frequency.toFixed(2),cents:+cents.toFixed(1)};
    }
    const press=(index,on)=>chip.fm1_key(14+white[index],Number(on));
    boot();enc(0,3);enc(4,-24);enc(5,-24);run(500);
    movieStart("white-keys");
    const keyboard=notes.map((midi,i)=>{
        press(i,true);run(150);const samples=run(40,true);
        if(i===7)shots('scale');
        press(i,false);run(150);
        if(i===7) movieEnd();
        return frequency(samples,midi);
    });
    movieStart("depth-steps");
    btn(2);press(5,true);let previous=0;
    const depth=[0,3,5,8,10,13,16,19].map((position,i)=>{
        if(position)enc(2,position-previous);
        previous=position;run(150);
        return frequency(run(40,true),[71,69,67,65,64,62,60,59][i]);
    });
    press(5,false);run(140);movieEnd();
    writeFileSync(join(out,'dorian.json'),JSON.stringify({firmwareSha256:hash,flashPart,clock,keyboard,depth},null,2)+'\n');
}
