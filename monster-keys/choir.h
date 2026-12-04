/* SPDX-License-Identifier: MPL-2.0 */
enum { SEATS=4, STEPS=32, STEP_MS=150, EMPTY=255 };
struct syllable { uint8_t note, bend, pressure, strike, knobs[4]; };
struct singer { uint8_t species, knobs[4]; struct syllable line[STEPS]; };
struct arrangement { uint32_t format; struct singer seats[SEATS]; uint8_t sea[4]; uint32_t guest_seat, guest_hash; struct sculpture patch; uint8_t styles[SEATS], cave_first; };
static const uint32_t choir_format=0x314b434d; /* MCK1 */
static struct arrangement song, shells[3], working_song;
static uint8_t shell_used[3], order[3]={0,1,2}, new_order[3];
static int shelf, cursor, building_order=-1, chain_at=-1, shell_playing=-1, shelf_message;
static int strum, strum_root=-1, rung;
static uint32_t guest_signature;
#include "guest-store.h"
static int sample_target;
static uint32_t pad_keys(void)
{
    uint32_t mask=0;
    for(int i=0;i<SEATS;i++) if(song.seats[i].species!=EMPTY) mask|=1u<<white_ids[12+i];
    return mask;
}
static struct syllable draft[STEPS], undo_lines[SEATS][STEPS];
static unsigned undo_mask;
static int selected, step_index, running, armed=-1, recording=-1;
static int echo_game, reply_ready, nonempty, initialized, favourite_status;
static int sync_port=-1, clock_divider, resume_step;
static uint32_t next_step, old_keys, preview_end;
static int recent_key, audition=-1, save_pending;
static volatile uint8_t choir_mode, finger_force[NKEYS];
struct choir_sound { uint8_t note, species, knobs[4], bend, pressure, attack, style; };
static struct choir_sound sound_frames[2][SEATS];
static volatile uint8_t sound_front;
static uint8_t attack_count[SEATS], last_attack[SEATS];
static int wrap_index(int v,int limit) { return ((v%limit)+limit)%limit; }

static void detach_guest(int seat)
{
    if(song.guest_seat!=(unsigned)(seat+1)) return;
    song.guest_seat=0;
    song.guest_hash=0;
    select_guest(0);
}
static void assign_singer(int seat,int id)
{
    const struct species *p=&creatures[id];
    struct singer *s=&song.seats[seat];
    if(s->species!=id) detach_guest(seat);
    s->species=id; song.styles[seat]=(working_voices[id].options>>1)&3;
    s->knobs[0]=p->mouth; s->knobs[1]=p->teeth;
    s->knobs[2]=p->wobble; s->knobs[3]=p->cave;
}
static void invite_singer(void)
{
    static const int favourites[SEATS]={2,9,1,6};
    unsigned present=0;
    for(int i=0;i<SEATS;i++)
        if(song.seats[i].species!=EMPTY) present|=1u<<song.seats[i].species;
    for(int n=0;n<SEATS;n++) {
        int i=(selected+n)%SEATS;
        if(song.seats[i].species!=EMPTY) continue;
        int id=favourites[i];
        while(present&(1u<<id)) id=(id+1)%SPECIES;
        assign_singer(i,id); selected=i;
        return;
    }
}
static int load_shell(int slot)
{
    static struct arrangement saved;
    memset(&saved,0,sizeof(saved));
    int bytes=plat_store_load(OBJ_FAVOURITE+slot,&saved,sizeof(saved));
    if(bytes!=(int)sizeof(saved) && bytes!=(int)__builtin_offsetof(struct arrangement,styles) && bytes!=(int)__builtin_offsetof(struct arrangement,patch) && bytes!=(int)__builtin_offsetof(struct arrangement,guest_seat)
       && bytes!=(int)__builtin_offsetof(struct arrangement,sea)) return 0;
    if(bytes<=(int)__builtin_offsetof(struct arrangement,patch)) saved.patch.contour[2]=64;
    if(saved.cave_first>1) return 0;
    for(int i=0;i<SEATS;i++) if(saved.styles[i]>DOUBLE_GROWL) return 0;
    for(unsigned i=0;i<sizeof(saved.patch);i++) if(((uint8_t *)&saved.patch)[i]>127) return 0;
    if(saved.guest_seat>SEATS || (saved.guest_seat && !saved.guest_hash)) return 0;
    for(int k=0;k<4;k++) if(saved.sea[k]>127) return 0;
    if (saved.format!=choir_format || saved.seats[0].species>=SPECIES) return 0;
    for(int i=0;i<SEATS;i++) {
        const struct singer *s=&saved.seats[i];
        if(s->species!=EMPTY && s->species>=SPECIES) return 0;
        for(int k=0;k<4;k++) if(s->knobs[k]>127) return 0;
        for(int j=0;j<STEPS;j++) {
            const struct syllable *v=&s->line[j];
            if(v->note>=112 || v->pressure>127 || v->bend>1 || v->strike>1) return 0;
            for(int k=0;k<4;k++) if(v->knobs[k]>127) return 0;
        }
    }
    shells[slot]=saved;
    return 1;
}
static void use_song(const struct arrangement *a)
{
    song=*a; select_guest(a->guest_seat?a->guest_hash:0); sculpt=a->patch; cave_first=a->cave_first;
    for(int k=0;k<4;k++) sea[k]=a->sea[k];
}
static int recall_favourite(void)
{
    if(!shell_used[0]) return 0;
    use_song(&shells[0]); return 1;
}
static int store_shell(int slot)
{
    for(int k=0;k<4;k++) song.sea[k]=sea[k];
    song.patch=sculpt; song.cave_first=cave_first;
    if(!keep_guest()) return 0;
    if(plat_store_save(OBJ_FAVOURITE+slot,&song,sizeof(song))!=0) return 0;
    shells[slot]=song; shell_used[slot]=1; return 1;
}
static void init_choir(void)
{
    for(unsigned i=0;i<GUEST_BANKS;i++) banks[i]=read_bank(i);
    for(int i=0;i<3;i++) shell_used[i]=load_shell(i);
    uint8_t saved_order[3];
    if(plat_store_load(OBJ_ORDER,saved_order,3)==3 && saved_order[0]<3 &&
       saved_order[1]<3 && saved_order[2]<3) memcpy(order,saved_order,3);
    if(recall_favourite()) { initialized=1; return; }
    memset(&song,0,sizeof(song)); song.format=choir_format;
    for(int i=0;i<SEATS;i++) song.seats[i].species=EMPTY;
}
static void finish_lane(void)
{
    if(recording>=0 && nonempty) {
        undo_mask=1u<<recording;
        memcpy(undo_lines[recording],song.seats[recording].line,sizeof(draft));
        memcpy(song.seats[recording].line,draft,sizeof(draft));
    }
    armed=recording=-1; nonempty=0;
}
static void answer_turn(void);
static void stop_choir(void)
{
    if(echo_game && recording>=0) answer_turn(); else finish_lane();
    strum=rung=0; strum_root=-1; running=echo_game=0; audition=-1; step_index=0; redraw=1;
}
static void toggle_choir(void)
{
    stop_choir();
    sync_port=-1; resume_step=0;
    static int choir_octave;
    if(choir_mode) {
        choir_octave=register_shift;
        song.patch=sculpt; song.cave_first=cave_first;
        for(int k=0;k<4;k++) song.sea[k]=sea[k];
        open_voice(solo_id);
    } else {
        park_voice();
        if(!initialized) { assign_singer(0,animal); initialized=1; choir_octave=register_shift; }
        else {
            sculpt=song.patch; cave_first=song.cave_first;
            for(int k=0;k<4;k++) sea[k]=song.sea[k];
        }
        register_shift=choir_octave;
    }
    choir_mode=!choir_mode;
    selected=0; old_keys=0;
    musical_keys=0; redraw=1;
}
static void begin_lane(int seat)
{
    memset(draft,0,sizeof(draft)); nonempty=0; recording=seat; armed=-1;
}
/* In each row a lone singer gets the whole bar. With both seats filled
 * each gets two beats, left then right. The lower row echoes the upper. */
static int turn_seat(int step)
{
    int first=step<16?0:2;
    int preferred=first+(step%16>=8);
    return song.seats[preferred].species==EMPTY ? preferred^1 : preferred;
}
static void answer_turn(void)
{
    reply_ready=nonempty;
    if(nonempty) {
        undo_mask=0;
        for(int i=0;i<SEATS;i++) {
            struct singer *s=&song.seats[i];
            if(s->species==EMPTY) continue;
            memcpy(undo_lines[i],s->line,sizeof(draft));
            undo_mask|=1u<<i;
            memset(s->line,0,sizeof(s->line));
        }
        for(int j=0;j<16;j++) {
            struct singer *caller=&song.seats[turn_seat(j)];
            struct singer *reply=&song.seats[turn_seat(j+16)];
            caller->line[j]=reply->line[j+16]=draft[j];
            memcpy(reply->line[j+16].knobs,reply->knobs,4);
        }
    }
    recording=armed=-1; nonempty=0;
}
static void shelf_stop(void)
{
    if(shell_playing>=0) { stop_choir(); use_song(&working_song); }
    shell_playing=chain_at=-1;
}
/* A saved performance can contain just a cast. Only recorded shells sing. */
static int playable_shell(int slot)
{
    if(!shell_used[slot]) return 0;
    for(int i=0;i<SEATS;i++) for(int j=0;j<STEPS;j++)
        if(shells[slot].seats[i].species!=EMPTY && shells[slot].seats[i].line[j].note) return 1;
    return 0;
}
static int next_song(int from)
{
    for(int i=from;i<3;i++) if(playable_shell(order[i])) return i;
    return -1;
}
#include "factory-song.h"
enum { NO_QUARTET, OPENING_QUARTET, FULL_QUARTET };
static volatile int solo_quartet;
static void advance_step(void)
{
    step_index=(step_index+1)%STEPS;
    if(echo_game && step_index==16) answer_turn();
    if(step_index==0) {
        if(shell_playing==FACTORY_SONG) {
            if(factory_phrase || solo_quartet==OPENING_QUARTET) { shelf_stop(); shelf_message=4; return; }
            factory_bar(1);
        } else if(shell_playing>=0) {
            chain_at=chain_at<0?-1:next_song(chain_at+1);
            if(chain_at<0) { shelf_stop(); shelf_message=4; return; }
            shell_playing=order[chain_at]; use_song(&shells[shell_playing]);
            for(int i=0;i<SEATS;i++) ++attack_count[i];
        }
        int waiting=armed;
        finish_lane();
        if(echo_game) begin_lane(turn_seat(0));
        else if(waiting>=0) begin_lane(waiting);
    }
    for(int i=0;i<SEATS;i++) if(song.seats[i].line[step_index].strike) ++attack_count[i];
}
static void start_clock(uint32_t now)
{
    running=1; clock_divider=0; step_index=0; next_step=now+STEP_MS;
    if(armed>=0) begin_lane(armed);
    for(int i=0;i<SEATS;i++) ++attack_count[i];
}
static void start_game(void)
{
    stop_choir();
    if(song.seats[2].species==EMPTY && song.seats[3].species==EMPTY)
        assign_singer(2,song.seats[0].species==9?2:9);
    reply_ready=0;
    echo_game=1; armed=turn_seat(0);
}
#include "shells.h"

static void update_choir(uint32_t now,uint32_t keys,int changed);
static void choir_input(uint32_t now,uint32_t keys,uint32_t buttons)
{
    int move=plat_enc(EN_SELECT), browse=plat_enc(EN_PRESET)+plat_enc(EN_ALGO);
    if(favourite_status==3 && !shelf && (keys || buttons || move || browse)) favourite_status=0;
    int on_shelf=shelf;
    if(on_shelf) {
        shelf_controls(now,keys,buttons,move);
        keys=buttons=0; move=browse=0;
    } else {
        int edit=gesture_button(B_EDIT,buttons,now), glo=gesture_button(B_GLO,buttons,now);
        buttons &= ~((1u<<B_EDIT)|(1u<<B_GLO));
        if(edit==1) buttons|=1u<<B_EDIT;
        if(glo==1) buttons|=1u<<B_GLO;
        if(!running && armed<0 && !echo_game && !keys) {
            if(edit==2) { strum=!strum; strum_root=-1; rung=0; audition=-1; redraw=1; }
            if(glo==2) { enter_shelf(); keys=buttons=0; }
        }
    }
    if(buttons&((1u<<B_REC)|(1u<<B_ARP)|(1u<<B_PLAY))) { strum=rung=0; strum_root=-1; }
    if(move && recording<0 && armed<0 && !echo_game) {
        selected=wrap_index(selected+move,SEATS);
        audition=-1;
    }
    if((buttons&(1u<<B_SEL)) && !running && armed<0 && !echo_game) {
        invite_singer();
        audition=-1;
    }
    struct singer *seat=&song.seats[selected];
    if(!echo_game && browse) {
        int id=seat->species==EMPTY?0:seat->species;
        assign_singer(selected,wrap_index(id+browse,SPECIES));
        audition=seat->species; preview_end=now+280; ++attack_count[selected];
    }
    for(int k=0;k<4;k++) {
        int d=plat_enc(EN_K1+k);
        if(!d || on_shelf) continue;
        if(sea_page) adjust_sea(k,d,now);
        else if(seat->species!=EMPTY) seat->knobs[k]=clamp(seat->knobs[k]+7*d,0,127);
        redraw=1;
    }
    if(buttons&(1u<<B_OCTDN)) register_shift=clamp(register_shift-1,-1,1);
    if(buttons&(1u<<B_OCTUP)) register_shift=clamp(register_shift+1,-1,1);
    if(buttons&(1u<<B_ARP)) { if(echo_game) stop_choir(); else start_game(); }
    if(buttons&(1u<<B_PLAY)) {
        if(running || echo_game) stop_choir(); else start_clock(now);
    }
    if((buttons&(1u<<B_REC)) && !echo_game && seat->species!=EMPTY) {
        if(recording>=0 || armed>=0) finish_lane(); else armed=selected;
    }
    if((buttons&(1u<<B_EDIT)) && !echo_game && recording<0 && undo_mask) {
        for(int i=0;i<SEATS;i++) if(undo_mask&(1u<<i))
            memcpy(song.seats[i].line,undo_lines[i],sizeof(draft));
        undo_mask=0;
    }
    if((buttons&(1u<<B_GLO)) && !running && armed<0 && !keys) {
        if(recall_favourite()) {
            audition=-1; undo_mask=0;
            favourite_status=2;
        } else favourite_status=-1;
    }
    if(buttons&(1u<<B_SAVE)) { save_pending=1; favourite_status=0; }
    if(save_pending && !running && !keys && armed<0) {
        favourite_status=store_shell(0)?1:-1;
        save_pending=0;
    }
    if(armed>=0 && !running && keys) start_clock(now);
    update_choir(now,keys,move || browse || buttons);
}

static void update_choir(uint32_t now,uint32_t keys,int changed)
{
    int boundary=0;
    while(running && sync_port<0 && (int32_t)(now-next_step)>=0) {
        next_step+=STEP_MS; advance_step(); boundary=1;
    }
    uint32_t fresh=keys & ~old_keys;
    if(keys && (fresh || !(keys & (1u<<recent_key)))) {
        uint32_t pick=fresh?fresh:keys;
        for(int k=0;k<NKEYS;k++) if(pick&(1u<<k)) recent_key=k;
    }
    int key=voice_key(recent_key);
    int strike=keys && !(old_keys & voice_keys(key));
    struct syllable live={.note=keys?LIVE_ROOT+key_pitch[key]+12*register_shift:0,
        .bend=!!(keys & raised & voice_keys(key)), .pressure=finger_force[key],
        .strike=strike};
    int turn=echo_game?turn_seat(step_index):selected;
    memcpy(live.knobs,song.seats[turn].knobs,4);
    if(recording>=0 && keys) {
        struct syllable *cell=&draft[step_index];
        live.strike |= !cell->note && (!old_keys || strike);
        int attack=cell->strike || live.strike;
        *cell=live; cell->strike=attack; nonempty=1;
    }
    if(audition>=0 && (int32_t)(now-preview_end)>=0) audition=-1;
    unsigned back=sound_front^1;
    static const int degrees[4]={0,4,2,-7};
    int root=live.note;
    if(strum) {
        int low=-1;
        for(int k=0;k<8;k++) if(keys&voice_keys(white_ids[k])) low=white_ids[k];
        if(low!=strum_root) { rung=0; strum_root=low; }
        if(low>=0) {
            root=LIVE_ROOT+key_pitch[low]+12*register_shift;
            for(int i=0;i<SEATS;i++) if(fresh&(1u<<white_ids[12+i])) {
                rung|=1u<<i; ++attack_count[i];
            }
        }
    }
    for(int i=0;i<SEATS;i++) {
        struct singer *s=&song.seats[i];
        struct syllable val={0};
        int id=s->species;
        memcpy(val.knobs,s->knobs,4);
        if(echo_game) {
            if(running && i==turn) {
                if(step_index<16) val=live;
                else if(reply_ready) val=s->line[step_index];
            }
        } else if(running && id!=EMPTY) {
            val=s->line[step_index];
            if(i==recording || (i==selected && keys)) val=live;
        } else if(keys && id!=EMPTY && (!strum || (rung&(1u<<i)))) {
            val=live; val.note=root+scale_interval[root%12][7+degrees[i]];
            memcpy(val.knobs,s->knobs,4);
        }
        if(!strum && strike && (echo_game ? i==turn && step_index<16 : !running || i==selected)) ++attack_count[i];
        if(!echo_game && i==selected && audition>=0 && !keys) {
            id=audition; val.note=LIVE_ROOT+12;
            const struct species *p=&creatures[id];
            val.knobs[0]=p->mouth; val.knobs[1]=p->teeth; val.knobs[2]=p->wobble; val.knobs[3]=p->cave;
        }
        struct choir_sound *out=&sound_frames[back][i];
        out->note=id==EMPTY?0:val.note; out->species=id==EMPTY?0:id;
        if(id!=EMPTY && song.guest_seat==(unsigned)(i+1)) {
            out->species=SPECIES;
            if(guest_signature!=song.guest_hash) out->note=0;
        }
        out->style=song.styles[i]; out->pressure=val.pressure; out->bend=val.bend; out->attack=attack_count[i];
        memcpy(out->knobs,val.knobs,4);
    }
    __asm__ volatile("" ::: "memory");
    sound_front=back;
    if(boundary || keys!=old_keys || changed) redraw=1;
    old_keys=keys; musical_keys=keys;
}
