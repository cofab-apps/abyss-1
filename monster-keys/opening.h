/* SPDX-License-Identifier: MPL-2.0 */
enum { INTRO_MS=5000, PORTRAIT_MS=900, CREDIT_PAGES=3 };
static int opening_pending=1, opening_live, credits_page=-1;
static uint32_t opening_at;

/* The solo transport borrows the shelf score and the same four synth voices.
 * Keep the unsaved choir and the current solo patch apart during the audition. */
static void play_solo_quartet(uint32_t now,int mode)
{
    park_voice();
    working_song=song;
    start_factory_song(now);
    update_choir(now,0,1);
    solo_quartet=mode;
}
static void end_solo_quartet(void)
{
    if(!solo_quartet) return;
    shelf_stop();
    solo_quartet=NO_QUARTET;
    open_voice(solo_id);
    app_panic();
}

static void dismiss_opening(void)
{
    if(opening_pending || opening_live) {
        opening_pending=opening_live=0;
        if(solo_quartet==OPENING_QUARTET) end_solo_quartet();
        redraw=1;
    }
}
