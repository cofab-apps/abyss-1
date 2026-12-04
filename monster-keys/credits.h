/* SPDX-License-Identifier: MPL-2.0 */

static void centre_line(int y,const felucca_font_t *font,const char *label,uint16_t color)
{
    cv_text((240-text_w(font,label))/2,y,font,label,color);
}

static void opening_title(int y)
{
    cv_begin(240,28,OCEAN);
    centre_line(0,&FONT_M,"SEAMONSTER CHOIR",FOAM);
    cv_blit(0,y);
}

/* The platform calls this before the audio engine and the first portrait. */
void app_splash(void)
{
    lcd_fill(0,0,240,240,OCEAN);
    opening_title(109);
}

static void cast_card(int beat)
{
    static const uint8_t cast[]={2,5,9};
    int id=cast[beat];
    opening_title(0); unpack_portrait(id);
    lcd_sync(); lcd_blit(36,30,TILE,TILE,portrait); lcd_sync();
    cv_begin(240,41,OCEAN);
    centre_line(1,&FONT_B,creatures[id].name,TIDE);
    for(int i=0;i<4;i++) cv_rect(90+i*16,24,12,3,i<=beat?ink[3]:STONE);
    cv_blit(0,199);
}

struct credit_line { const char *role,*name; };
static const struct credit_line credits[CREDIT_PAGES][3]={
    {{"CREATED BY","Gabor Varga"},{"HOME PORT","Zurich, Switzerland"},{"INSTRUMENT","M-VAVE FM-1"}},
    {{"PORTRAIT INSPIRATION","MetaVine Labs"},{"SOURCE FILM","Legendary Sea Monsters 2025"},{"SCP CHARACTERS","SCP Wiki / CC BY-SA 3.0"}},
    {{"FELUCCA / FM1-BASE","Leo Kuroshita / Charles Vestal"},{"FM-1 SIMULATOR","Joakim Eriksson"},{"BROWSER DX7 SYNTH","Matt Montag"}}
};

static void credit_card(int page,int at_boot)
{
    opening_title(0);
    cv_begin(240,24,OCEAN);
    centre_line(0,&FONT_T,"CREDITS   /   " APP_VERSION,TIDE);
    cv_blit(0,31);
    for(int i=0;i<3;i++) {
        cv_begin(240,48,OCEAN);
        centre_line(2,&FONT_T,credits[page][i].role,TIDE);
        centre_line(16,&FONT_B,credits[page][i].name,FOAM);
        cv_blit(0,59+49*i);
    }
    cv_begin(240,33,OCEAN);
    if(at_boot) centre_line(5,&FONT_S,"PLAY: HEAR THE WHOLE CHOIR",ink[3]);
    else {
        for(int i=0;i<CREDIT_PAGES;i++) cv_rect(98+i*16,0,12,3,i==page?ink[3]:STONE);
        centre_line(10,&FONT_S,"SEL NEXT     HOME BACK",FOAM);
    }
    cv_blit(0,207);
}

/* Never wait in the frame loop. Boot and credits share the native credit card;
 * the regular stage is repainted from its original state on dismissal. */
static int opening_frame(uint32_t now)
{
    if(opening_pending) {
        opening_pending=0; opening_at=now; opening_live=1;
        play_solo_quartet(now,OPENING_QUARTET);
    }
    if(!opening_live && credits_page<0) {
        if(drawn_card>=0) {
            drawn_card=-1; grid_visible=-1; portrait_id=-1; redraw=1;
        }
        return 0;
    }
    int card=opening_live?clamp((int)((now-opening_at)/PORTRAIT_MS),0,3):4+credits_page;
    if(card==drawn_card) return 1;
    if(drawn_card<0 || card>=3) lcd_fill(0,0,240,240,OCEAN);
    if(card<3) cast_card(card);
    else credit_card(card==3?0:credits_page,card==3);
    plat_lights(0,0,0,0,0);
    drawn_card=card; return 1;
}
