/* SPDX-License-Identifier: MPL-2.0 */
enum { GLO_UP, GLO_TAP, GLO_CHORD };
static int trail_on, trail_step, glo_pending;
static const char *pocket_notice;
static uint32_t notice_until;

/* White-key paths, counted from the left. The contour follows the call family. */
static const uint8_t trails[][4]={
    [CLACK]={2,2,5,3}, [GROWL]={5,3,2,0}, [CHOIR]={3,5,7,8},
    [WHALE]={1,3,4,1}, [WHISTLE]={6,8,10,8}, [RADIO]={4,7,5,9}
};
static int trail_key(void) { return trails[creatures[animal].type][trail_step]; }
static int trail_visible(void) { return trail_on && !editor && !sea_page && !tide_arp && tape_mode==TAPE_IDLE; }

static void show_pocket(const char *notice,uint32_t now)
{
    pocket_notice=notice; notice_until=now+1100; redraw=1;
}

/* Delay GLO's tap until release. A chord consumes the tap regardless of the
 * release order and never runs SAVE/PLAY's ordinary action as well. */
static void solo_shortcuts(uint32_t *press,uint32_t held,uint32_t now)
{
    if(*press&(1u<<B_GLO)) glo_pending=GLO_TAP;
    if(glo_pending && (held&(1u<<B_GLO))) {
        if(*press&(1u<<B_SAVE)) {
            if(pockets.used&(1u<<solo_id)) {
                working_voices[solo_id]=pockets.voices[solo_id]; open_voice(solo_id); focus=-1; trail_step=0;
                show_pocket("VOICE RECALLED",now);
            } else show_pocket("SAVE A VOICE FIRST",now);
            *press&=~(1u<<B_SAVE); glo_pending=GLO_CHORD;
        } else if(*press&(1u<<B_PLAY)) {
            ++preview_serial; preview_until=now+450;
            *press&=~(1u<<B_PLAY); glo_pending=GLO_CHORD;
        }
    } else if(glo_pending==GLO_TAP && tape_mode==TAPE_IDLE) {
        trail_on=!trail_visible(); trail_step=0; editor=VOICE; sea_page=0;
        if(trail_on) tide_arp=0;
        focus=-1; pocket_notice=0; redraw=1;
    }
    if(!(held&(1u<<B_GLO))) glo_pending=GLO_UP;
    if(*press&(1u<<B_SAVE)) {
        show_pocket(store_voice()?"VOICE IN POCKET":"SAVE FAILED",now);
    }
    if(pocket_notice && (int32_t)(now-notice_until)>=0) { pocket_notice=0; redraw=1; }
}
