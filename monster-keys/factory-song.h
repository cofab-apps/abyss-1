/* SPDX-License-Identifier: MPL-2.0
 * Midnight Roll Call. Two 32-step phrases use the same note and articulation
 * format as a child's own take. The shelf lends the sequencer to the piece
 * and restores the working arrangement when it ends. */
enum { FACTORY_SONG=3 };
static int factory_phrase;
struct score_note { uint8_t at, length, pitch, pressure; };
static const struct score_note factory_notes[2][4][9]={
    {
        {{0,5,62,56},{6,2,65,48},{8,6,69,72},{24,3,67,44},{28,3,65,48}},
        {{14,2,69,54},{16,4,72,68},{21,2,71,50},{24,3,67,60},{28,3,64,44}},
        {{0,7,50,52},{8,4,57,44},{16,7,48,58},{24,6,55,52}},
        {{4,1,62,32},{11,1,69,25},{14,1,65,28},{20,1,62,32},{26,1,69,24},{30,1,65,36}}
    },{
        {{0,5,65,54},{6,2,67,48},{8,6,69,70},{16,3,67,58},{20,3,65,48},{24,7,62,60}},
        {{8,4,72,55},{13,2,71,52},{16,3,71,52},{20,3,69,52},{24,7,69,55}},
        {{0,6,53,48},{8,6,57,48},{16,7,55,52},{24,7,50,66}},
        {{3,1,65,30},{6,1,69,24},{12,1,62,30},{18,1,67,30},{22,1,65,28},{24,1,62,42}}
    }
};
static void factory_bar(int phrase)
{
    static const uint8_t cast[]={4,5,9,0}; /* Ningen, Ness, Bloop and Crab */
    static const uint8_t settings[][4]={{62,36,28,36},{58,29,23,46},{44,33,22,24},{48,65,26,19}};
    memset(&song,0,sizeof(song));
    song.format=choir_format; song.patch.contour[2]=64; song.sea[3]=18;
    for(int i=0;i<SEATS;i++) {
        struct singer *seat=&song.seats[i];
        seat->species=cast[i]; memcpy(seat->knobs,settings[i],4);
        for(int j=0;j<9;j++) {
            struct score_note e=factory_notes[phrase][i][j];
            if(!e.length) break;
            for(int k=0;k<e.length;k++) {
                struct syllable *s=&seat->line[e.at+k];
                s->note=e.pitch; s->strike=k==0; s->pressure=e.pressure;
                memcpy(s->knobs,seat->knobs,4);
            }
        }
    }
    sculpt=song.patch; cave_first=0;
    for(int k=0;k<4;k++) sea[k]=song.sea[k];
    select_guest(0); factory_phrase=phrase;
}
