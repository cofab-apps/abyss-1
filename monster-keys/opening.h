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


/* Transcribed from the maker's reference. The low G# swells twice. The high
 * strikes keep their original register and alternate before falling to D#.
 * The 7.05-second performance is phrased inside the five-second card sequence. */
#define AT_MS(ms) ((ms)*441u/10u)
struct chime_hit { unsigned at; uint8_t note, strength; };
static const struct chime_hit opening_score[]={
    {AT_MS(400),93,43}, {AT_MS(1325),93,82}, {AT_MS(1510),92,72},
    {AT_MS(1695),93,98}, {AT_MS(1880),92,110}, {AT_MS(2065),88,118},
    {AT_MS(2250),87,123}, {AT_MS(2800),87,67}, {AT_MS(2985),93,80},
    {AT_MS(3170),87,80}, {AT_MS(3355),90,88}, {AT_MS(3540),85,44},
    {AT_MS(4465),87,32}
};
struct chime_voice { unsigned phase, step, age; int level; };

static int opening_swell(unsigned position,unsigned length,int strength)
{
    if(position>=length) return 0;
    unsigned attack=AT_MS(370), release=AT_MS(420);
    if(position<attack) return strength*(int)position/(int)attack;
    if(length-position<release) return strength*(int)(length-position)/(int)release;
    return strength;
}

static void opening_audio(int32_t *lr,unsigned n,int master)
{
    static struct chime_voice chimes[4];
    static unsigned elapsed,bass_phase,hit,release;
    int active=opening_live;
    if(active) release=256;
    if(!release || elapsed>=AT_MS(4890)) return;
    for(unsigned i=0;i<n && elapsed<AT_MS(4890);i++,elapsed++) {
        if(hit<sizeof(opening_score)/sizeof(*opening_score) && elapsed==opening_score[hit].at) {
            const struct chime_hit *e=&opening_score[hit];
            chimes[hit%4]=(struct chime_voice){.step=note_step[e->note],.level=e->strength};
            ++hit;
        }
        int swell=opening_swell(elapsed,AT_MS(1800),76);
        if(elapsed>=AT_MS(2720)) swell+=opening_swell(elapsed-AT_MS(2720),AT_MS(2060),112);
        bass_phase+=note_step[32]; /* G#1, 51.91 Hz */
        unsigned p=bass_phase>>24;
        int body=sine_wave[p]+sine_wave[(2*p)&255]/2+sine_wave[(3*p)&255]/3;
        int left=body*swell/5, right=left;
        for(unsigned k=0;k<4;k++) {
            struct chime_voice *v=&chimes[k];
            if(!v->level) continue;
            v->phase+=v->step;
            unsigned q=v->phase>>24;
            int bell=sine_wave[q]+sine_wave[(2*q)&255]/3+sine_wave[(3*q)&255]/7;
            int gain=v->level;
            if(v->age<128) gain=gain*(int)v->age/128;
            int tone=bell*gain/6;
            left+=k%2?tone*3/4:tone;
            right+=k%2?tone:tone*3/4;
            if(!(++v->age%128u)) v->level-=(v->level+31)/32;
        }
        int fade=active?256:(int)release;
        lr[2*i]+=speaker_sample(left*fade/256,master);
        lr[2*i+1]+=speaker_sample(right*fade/256,master);
        if(!active && !--release) break;
    }
}
