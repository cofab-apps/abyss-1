/* SPDX-License-Identifier: MPL-2.0 */
enum { INTRO_MS=5000, PORTRAIT_MS=900, CREDIT_PAGES=3 };
static int opening_pending=1, credits_page=-1;
static volatile int opening_live;
static uint32_t opening_at;

static void dismiss_opening(void)
{
    if(opening_pending || opening_live) {
        opening_pending=opening_live=0;
        redraw=1;
    }
}

/* One four-note D minor arpeggio, outside all editable patches and recorders.
 * Only the audio callback owns the sample cursor, oscillator and skip ramp. */
static void opening_audio(int32_t *lr,unsigned n,int master)
{
    static const uint8_t notes[]={62,65,69,74};
    static unsigned elapsed,phase,release;
    int active=opening_live;
    if(active) release=256;
    if(!release || elapsed>=4u*39690u+22050u) return;
    unsigned note=elapsed/39690u;
    if(note>3) note=3;
    unsigned local=elapsed-note*39690u;
    for(unsigned i=0;i<n;i++,elapsed++,local++) {
        if(local==39690u && note<3) { note++; local=phase=0; }
        unsigned length=note==3?61740u:34000u;
        if(local<length) {
            int attack=local<512u?(int)local:512;
            int tail=(int)((length-local)>>6);
            int envelope=attack*tail/512;
            phase+=note_step[notes[note]];
            unsigned p=phase>>24;
            int tone=sine_wave[p]+sine_wave[(p*2)&255]/4;
            int sample=speaker_sample(tone*envelope/72,master);
            if(!active) sample=sample*(int)release/256;
            lr[2*i]+=sample; lr[2*i+1]+=sample;
        }
        if(!active && !--release) break;
    }
}
