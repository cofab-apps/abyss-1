// Follow the call game, two-hand strum and one-shell first song on the actual panel.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function checkFirstSong({boot,chip,run,btn,shots,screen,out,hash,flashPart,clock},baseline) {
    const hold=id=>{chip.fm1_key(id,1);run(220);chip.fm1_key(id,0);run(50);};
    const key=(id,on)=>chip.fm1_key(14+id,Number(on));
    const pixels=(first,last)=>Buffer.from(screen().subarray(240*first,240*last).slice().buffer);
    const result={firmwareSha256:hash,flashPart,clock};
    boot();btn(10);shots('start-call');btn(10);shots('stop-game');btn(3);hold(6);
    shots('strum-root');key(0,true);result.rootAlone=run(100);shots('strum-pad');
    key(21,true);result.withFirstSinger=run(70);key(21,false);key(0,false);
    assert.ok(result.rootAlone<.001 && result.withFirstSinger>.003);
    run(300);hold(6);hold(7);btn(12);shots('empty-play');
    const emptyNotice=pixels(135,158);btn(7);
    btn(13);key(0,true);run(125);key(0,false);run(160);btn(12);
    hold(7);btn(9);shots('stored-a');
    chip.fm1_key(12,1);run(12);chip.fm1_key(12,0);result.onlyA=run(60);
    shots('only-a');if(baseline) assert.ok(result.onlyA<.001);
    else {
        assert.ok(result.onlyA>.003);run(1700);shots('finished');
        assert.notDeepEqual(pixels(135,158),emptyNotice);
        btn(3);shots('loaded-a');key(0,true);result.afterLoad=run(70);key(0,false);
        run(250);chip.fm1_key(12,1);run(12);chip.fm1_key(12,0);result.loadedLoop=run(65);
        assert.ok(result.afterLoad>.003 && result.loadedLoop>.003);
    }
    writeFileSync(join(out,'first-song.json'),JSON.stringify(result,null,2)+'\n');
}
