/* SPDX-License-Identifier: MPL-2.0
 * Channel 10 percussion is separate from the four pitched voices. Each hit
 * decays even if its sender disconnects without sending a Note Off. */
enum { KICK, SNARE, CLOSED_HAT, OPEN_HAT, DRUMS };
struct drum_hit { unsigned left, length, phase, velocity; };
static struct drum_hit drums[DRUMS];
static unsigned drum_noise=1;
static uint32_t last_clock;
static const uint8_t drum_notes[DRUMS]={36,38,42,46};
static const unsigned drum_lengths[DRUMS]={8400,6400,2450,10300};

static void clear_drums(void) { memset(drums,0,sizeof(drums)); }
static void drum_message(int note,int velocity)
{
    for(int i=0;i<DRUMS;i++) if(note==drum_notes[i]) {
        struct drum_hit *d=&drums[i];
        if(velocity) {
            dismiss_opening();
            if(i==CLOSED_HAT) drums[OPEN_HAT].left=0;
            *d=(struct drum_hit){drum_lengths[i],drum_lengths[i],0,(unsigned)velocity};
        } else if(d->left>512) d->left=512;
    }
}
static void duet_input(uint32_t now)
{
    uint32_t packet;
    int port;
    if(sync_port>=0 && now-last_clock>=500) {
        sync_port=-1; clock_divider=0; next_step=now+STEP_MS; redraw=1;
    }
    while(plat_midi_in(&packet,&port)) {
        if(port!=PORT_USB && port!=PORT_TRS) continue;
        unsigned status=(packet>>8)&255, note=(packet>>16)&127, value=(packet>>24)&127;
        if(status==0xff || (status==0xb9 && (note==120 || note==123))) { clear_drums(); continue; }
        if(status==0x99 || status==0x89) {
            if(!sample_mode && !shelf) drum_message(note,status==0x99?value:0);
            continue;
        }
        if(!choir_mode || shelf || (sync_port>=0 && sync_port!=port)) continue;
        if(status==0xfa || status==0xfb) {
            sync_port=port; last_clock=now;
            if(status==0xfa) { resume_step=0; start_clock(now); }
            else if(!running) { start_clock(now); step_index=resume_step; }
            redraw=1;
        } else if(status==0xfc) {
            if(running) resume_step=step_index;
            stop_choir(); clear_drums(); sync_port=-1; clock_divider=0;
        } else if(status==0xf8) {
            if(sync_port<0) clock_divider=0;
            sync_port=port; last_clock=now;
            if(running && ++clock_divider==6) { clock_divider=0; advance_step(); redraw=1; }
        }
    }
}
static void render_drums(int32_t *lr,unsigned n,unsigned master)
{
    for(int k=0;k<DRUMS;k++) {
        struct drum_hit *d=&drums[k];
        if(!d->left) continue;
        unsigned gain=d->velocity*65536/d->length;
        for(unsigned i=0;i<n && d->left;i++) {
            int sound;
            if(k==KICK) {
                d->phase+=5200000u+d->left*1250u;
                sound=sine_wave[d->phase>>24];
            } else {
                drum_noise=drum_noise*1664525u+1013904223u;
                sound=(int)(drum_noise>>24)-128;
                if(k==SNARE) { d->phase+=18500000u; sound=(sound+sine_wave[d->phase>>24])/2; }
                else sound/=2;
            }
            int level=(int)(gain*d->left>>12);
            int mixed=sound*level*(int)(master>>4)/32;
            for(int ch=0;ch<2;ch++) lr[2*i+ch]=clamp(lr[2*i+ch]+mixed,-8388607,8388607);
            --d->left;
        }
    }
}
