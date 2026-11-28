/* SPDX-License-Identifier: MPL-2.0 */
struct solo_voice {
    struct sculpture synth;
    uint8_t macros[4], ocean[4];
    int8_t octave;
    uint8_t options;
};
static struct solo_voice working_voices[SPECIES];
static struct {
    uint32_t format, used;
    struct solo_voice voices[SPECIES];
} pockets;
static int solo_id;
#define POCKET_FORMAT 0x31564353u

static void park_voice(void)
{
    struct solo_voice *p=&working_voices[solo_id];
    p->synth=sculpt; p->octave=register_shift; p->options=voice_options();
    for(int k=0;k<4;k++) { p->macros[k]=knob[k]; p->ocean[k]=sea[k]; }
}
static void open_voice(int id)
{
    const struct solo_voice *p=&working_voices[id];
    solo_id=id; animal=id; sculpt=p->synth; register_shift=p->octave; use_options(p->options);
    arp_samples=arp_index=arp_previous=0; arp_octave=0;
    for(int k=0;k<4;k++) { knob[k]=p->macros[k]; sea[k]=p->ocean[k]; }
    redraw=1;
}
static int valid_voice(const struct solo_voice *p)
{
    const uint8_t *s=(const uint8_t *)&p->synth;
    for(unsigned k=0;k<sizeof(p->synth);k++) if(s[k]>127) return 0;
    for(int k=0;k<4;k++) if(p->macros[k]>127 || p->ocean[k]>127) return 0;
    return p->octave>=-1 && p->octave<=1 && p->options<16;
}
static void init_pockets(void)
{
    if(plat_store_load(OBJ_VOICES,&pockets,sizeof(pockets))!=(int)sizeof(pockets) ||
       pockets.format!=POCKET_FORMAT) { pockets.used=0; pockets.format=POCKET_FORMAT; }
    for(int i=0;i<SPECIES;i++) {
        const struct species *s=&creatures[i];
        if((pockets.used&(1u<<i)) && valid_voice(&pockets.voices[i]))
            working_voices[i]=pockets.voices[i];
        else {
            pockets.used&=~(1u<<i);
            working_voices[i]=(struct solo_voice){.macros={s->mouth,s->teeth,s->wobble,s->cave},
                                                  .synth.contour={0,0,64,0}};
        }
    }
    open_voice(2);
}
static int store_voice(void)
{
    park_voice();
    uint32_t old_mask=pockets.used;
    struct solo_voice old=pockets.voices[solo_id];
    if((old_mask&(1u<<solo_id)) && !memcmp(&old,&working_voices[solo_id],sizeof(old))) return 1;
    pockets.used|=1u<<solo_id; pockets.voices[solo_id]=working_voices[solo_id];
    if(!plat_store_save(OBJ_VOICES,&pockets,sizeof(pockets))) return 1;
    pockets.used=old_mask; pockets.voices[solo_id]=old; return 0;
}
