/* SPDX-License-Identifier: MPL-2.0
 * Four raw PCM banks for three song references. Write and verify a spare bank,
 * then commit the existing A/B song object. A power cut cannot replace the
 * sound referenced by a previously committed song. */
enum { CLIP_RATE=11025, CLIP_MAX=2*CLIP_RATE, CLIP_MIN=64,
       GUEST_BASE=0xA2000, GUEST_SPAN=0xB000, GUEST_BANKS=4 };
struct guest_header { uint32_t magic, samples, signature; };
struct guest_view { const int16_t *pcm; unsigned samples; uint32_t signature; };
static const uint32_t guest_magic=0x31545347u; /* GST1 */
_Static_assert(GUEST_BASE>=PLAT_DATA_LO && GUEST_BASE+GUEST_BANKS*GUEST_SPAN==0xCE000,
               "guest banks must fit below panel calibration");
_Static_assert(sizeof(struct guest_header)+2*CLIP_MAX<=GUEST_SPAN,"full-length guest must fit");
static int16_t guest_pcm[CLIP_MAX] __attribute__((section(".pool")));
static struct guest_view captured_guest, banks[GUEST_BANKS];
static const struct guest_view *volatile singing_guest;

static uint32_t pcm_signature(const int16_t *pcm,unsigned length)
{
    uint32_t hash=2166136261u;
    for(unsigned i=0;i<length;i++) hash=(hash^(uint16_t)pcm[i])*16777619u;
    return hash?hash:1;
}
static struct guest_view read_bank(unsigned bank)
{
    const struct guest_header *h=(const void *)plat_data(GUEST_BASE+bank*GUEST_SPAN);
    if(h && h->magic==guest_magic && h->samples>=CLIP_MIN && h->samples<=CLIP_MAX) {
        const int16_t *pcm=(const void *)(h+1);
        if(pcm_signature(pcm,h->samples)==h->signature)
            return (struct guest_view){pcm,h->samples,h->signature};
    }
    return (struct guest_view){0};
}
static void select_guest(uint32_t signature)
{
    const struct guest_view *v=0;
    if(signature) {
        if(captured_guest.signature==signature) v=&captured_guest;
        else for(int i=0;i<GUEST_BANKS;i++)
            if(banks[i].signature==signature) { v=&banks[i]; break; }
    }
    singing_guest=v;
    guest_signature=v?v->signature:0;
}
static int keep_guest(void)
{
    if(!song.guest_seat) return 1;
    const struct guest_view *v=singing_guest;
    if(!v || v->signature!=song.guest_hash) return 0;
    int spare=-1;
    for(int i=0;i<GUEST_BANKS;i++) {
        if(banks[i].signature==v->signature) {
            return banks[i].samples==v->samples && !memcmp(banks[i].pcm,v->pcm,v->samples*2);
        }
        int used=0;
        for(int j=0;j<3;j++)
            if(shell_used[j] && shells[j].guest_seat && shells[j].guest_hash==banks[i].signature) used=1;
        if(!used && (spare<0 || !banks[i].signature)) spare=i;
    }
    if(spare<0) return 0;
    unsigned base=GUEST_BASE+spare*GUEST_SPAN;
    struct guest_header head={guest_magic,v->samples,v->signature};
    unsigned bytes=v->samples*sizeof(int16_t);
    banks[spare]=(struct guest_view){0};
    for(unsigned off=0;off<sizeof(head)+bytes;off+=4096)
        if(plat_data_erase(base+off)) return 0;
    if(plat_data_write(base+sizeof(head),v->pcm,bytes) || plat_data_write(base,&head,sizeof(head))) return 0;
    banks[spare]=read_bank(spare);
    return banks[spare].signature==head.signature;
}
