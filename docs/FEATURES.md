# Seamonster Choir 2.8.2 beta — feature definition

Seamonster Choir turns the M-VAVE FM-1 into an instrument for playing by ear. A child can give each creature a voice, decide who enters a chord, record a musical exchange, and arrange three short songs into a performance. This page defines the behavior of the downloadable beta. The player manual gives the button sequences. [Illustrated 2.8.2 User Manual](MANUAL.md) · [Play or download](../README.md) · [Release measurements](MONSTER-KEYS.md#sampler-save-fix-beta-282)

## Five-second opening and retrievable credits

The power-on screen centers the full name on a single line. The same lettering heads the portraits and credits. The first three native portrait cards show Hydra, Loch Ness and The Bloop. The choir plays the first 32 steps of its own *Midnight Roll Call* score through the four-voice synth. MASTER controls the volume. The creator card invites the player to press PLAY for the whole piece. A piano key dismisses the opening and sounds immediately. After five seconds the solo portrait appears.

From a solo portrait with the keys up and recorder idle, hold GLO and tap SEL to reopen the credits. SEL or the SELECT encoder pages through the creator, artwork sources and music technology. HOME returns to the same monster. A piano key returns and sounds immediately. The view is temporary and does not write flash. [Illustrated controls](MANUAL.md#opening-and-credits) · [LCD timing and DAC results](../evidence/choir/2.8.1/results.json)

## Singing styles, effects order, MIDI duet and DX7 guests

| Feature | Released behavior | What is saved |
|---|---|---|
| Three pictured singing styles | Hold FX and tap EDIT to cycle Original, Whistle, Hollow Bell and Double Growl. The held pitch stays playable. The modes change the oscillator mix, bell attack and lower-octave content. The creature’s portrait and voice character remain recognizable. | Solo SAVE stores the selected monster. Each occupied choir seat has a style, stored in its song shell. |
| Two effects orders | Hold FX and tap LFO to swap Anger and Cavern during play. The LCD shows both names in signal order. With Cavern last the distortion feeds the reflections. With Anger last the reflections are distorted too. The routing transition ramps across 128 samples. | One order per solo pocket or per choir arrangement. |
| MIDI drum duet | Channel 10 notes 36, 38, 42 and 46 trigger velocity-sensitive kick, snare and hats via USB device MIDI or TRS input. Start, Continue, Stop and six pulses per step control the choir. Clock loss for 500 ms returns a running loop to its internal 100 BPM. | Drums are live accompaniment. Saved choir lanes retain the pitched performance. |
| DX7 guest | The local browser loader validates a 32-voice Yamaha bank, displays its names and renders one D at 11,025 Hz. Preview, export a WAV or send its 22,050 samples through the existing sampler protocol. | The exported WAV stays on the computer. Saving the arrangement to a shell preserves the assigned recording. |

[Illustrated controls and example sounds](MANUAL.md#sing-one-note-three-ways) · [Release measurements](../evidence/choir/2.7.0/results.json)

## Portrait field guide and Glow Trail

Each of the twenty solo portraits has its own three-line card. The gold line gives the film’s metric size, including height for Scylla. Two original captions describe visible traits. Playing a key restores the keyboard view. The name and full portrait stay in place. [Film scenes and wording](FIELD-GUIDE.md)

Tap GLO in solo to play a four-step pattern with the current monster’s sound. A bright physical white-key stripe, a gold LCD key and four progress marks guide the player. A fresh press on the target advances one step. Other notes sound freely. The pattern repeats and uses one of six contours shared by related voices. The game adds no automatic note. Tap GLO again to read the card. The setting starts afresh at boot.

Solo SAVE stores one independent patch per creature. Each holds the four voice knobs, the four sea effects, the twelve synth settings, octave and arpeggiator. Browsing preserves working edits for this session. Saving one monster commits only that patch. GLO + SAVE restores the selected creature’s checkpoint. GLO + PLAY auditions the creature without replaying or replacing the solo take. Neither combo writes a song slot. In the choir, quick GLO recalls shell A and a hold opens the shelf. [Every panel button, combo and control light](MANUAL.md#button-map-and-combinations)

## D Dorian keyboard

The 16 long keys play D E F G A B C D E F G A B C D E. Each solo monster starts in an octave of that scale. Arpeggios, strummed triads, multi-head intervals and Space Bloop’s orbit use scale tones. Depth offers the original pitch and seven descending scale degrees. The filter remains continuous, as do pitch gestures such as vibrato and attack scoops. Samples transpose relative to the pitch in the source audio. Stored choir notes retain their original MIDI numbers. [Keyboard example](MANUAL.md#play-d-dorian)

## The twenty voices

Play the same key and hold it for one second. The first sound, the pitches that join it and the sustained rhythm are part of each preset. These are original musical interpretations of the portraits. [Hear five voices in 2.4.0 and 2.5.0](../evidence/choir/2.5.0/listen.mp4) · [Portrait provenance](../LICENSING.md)

| Monster | Listen for | Monster | Listen for |
|---|---|---|---|
| Crab Monster | Two quick claw strikes and a gap | SCP-682 | Low jaw grind with a slow pulse |
| Lernaean Hydra | Root, diatonic third, fifth and octave enter in succession | Bake-Kujira | A struck, slightly inharmonic ring gives way to a hollow whale tone |
| Ningen | A slow breath with an octave halo | Loch Ness Monster | A rounded high whistle with a scooped attack |
| Jacob Leviathan | Modulated, pulsing metallic plates | Scylla | A fifth and octave answer a pulsing attack |
| Terrible Dogfish | Repeated short, raspy bites | The Bloop | A rounded pitch drop above a low fundamental layer |
| The Dark Bloop | A slower, deeper throbbing growl | El Gran Maja | A buzzy jaw with faster pulsing |
| Julia Beast | Bright split cry with a delayed octave | Lyngbakr | A slow horn swell with a high overtone above the low drone |
| Sea Eater | Rapid rough bites with an audible sub | SCP-3000 | A winding reed with a slow pulse |
| Colossal Whale | A low swell with a fifth arriving later | SCP-169 | A hard descending impact that settles into a sub drone |
| World Serpent | Fifth and octave accumulate slowly around the root | Space Bloop | A sustained key cycles root–fifth–octave–fifth beneath the upper layers |

The solo keyboard can play four notes, including four independent Hydra chords. Harmony inside a voice leaves each choir seat available. The solo OCTAVE ARP walks a held chord across two octaves. The solo patch’s LFO modulates pitch, amplitude and low-pass cutoff independently. Each synth note has a four-stage amplitude envelope. Low-pass, high-pass, third-harmonic and sub-octave controls operate before the existing sea effects. The four sea effects retain their fixed routing. [Control mapping, reset positions and exercises](MANUAL.md#design-a-monsters-sound)

## The musical building blocks

| What the player chooses | What the instrument does | How to recognize it |
|---|---|---|
| One of 20 solo monsters | A portrait selects a pitched synth voice with its own timbre and four starting knob settings. Up to four notes sound at once. Raised keys can articulate their paired white note. | The name and portrait change together. The four colored bars reflect the current settings. [Play and shape a voice](MANUAL.md#shape-the-voice) |
| Four choir seats | Each occupied seat owns one singer, four voice settings and one 32-step line. Browsing commits the new singer immediately and loads its voice settings. Recorded pitches and rhythm stay with the seat. | Moving the selection away leaves the chosen portrait in place. A plus marks an empty seat. [Build a choir](MANUAL.md#pick-four-singers) |
| One-key harmony | At rest, one note sounds the occupied seats as root, fifth, third and lower octave. The third changes with the root. During ordinary loop playback, a live key plays the selected seat over the other recorded parts. | The first D can sound D, A, F and low D in seat order. [Hear the four parts](MANUAL.md#strum-the-choir) |
| A singer’s voice or the shared sea | Mouth, Teeth, Wobble and Cave belong to a synth voice. Depth, Anger, Current and Cavern act on the whole mix. Depth darkens the mix and lowers synth pitch. Current and Cavern produce stereo movement and a tail. | Switching knob pages preserves the settings. Release a note to hear its echo. [Sea effects](MANUAL.md#dive-underwater) |
| Two calls and two replies | At the internal 100 BPM or the incoming MIDI tempo, a full top row divides bar one into two calls. The bottom row answers in the same order in bar two, repeating the corresponding pitches, durations and rests with its own voices. A lone singer in a row takes the whole bar. | The gold marker visits the four portraits in reading order. PLAY can loop the completed exchange. [Four-turn example](MANUAL.md#trade-calls) |
| A solo take or a choir loop | Solo captures one performance of keys and control gestures. Choir recording puts one part per seat on a common 32-step clock. A nonempty pass replaces the armed part. Undo restores the most recent recorded change. | Solo playback ends. In the choir the moving step returns to the beginning and the other seats keep their parts. [Recorder controls](MANUAL.md#loop-a-phrase) |
| A sample | Shell Sampler holds a mono clip of up to two seconds at 11,025 Hz. Capture a solo monster or incoming USB audio, or receive a clip from the computer loader. Audition the whole clip pitched forwards, backwards, or play one of four slices. | A waveform shows the available sound. A silent take preserves the previous clip. [Catch a sound](MANUAL.md#catch-a-sound) |

## Guest Singer

**Player goal.** Hear Bloop answer Hydra with a personally chosen sound, while the other seats keep their own voices. The destination is the choir seat selected before opening SEQ. The monster named beneath the waveform is the recording source. The name beside SAVE is the destination. Starting in solo targets the first choir seat.

**Seat replacement.** Turning SELECT or changing a different seat keeps the guest attached. Turning PRESETS or ALGORITHM to put a new monster in the guest seat clears its sample and waveform. The replacement sings the same recorded line. A saved shell keeps its previous version until it is explicitly saved again. [Compare both builds](../evidence/choir/2.8.1/guest-swap.mp4)

**Behavior.** On a fresh sampler visit, the factory chirp is available at the keys. SAVE returns to the originating screen until PLAY explicitly auditions the starter or a capture or import completes. The footer then names the destination and SAVE assigns the clip. A recorded or imported take stays available on later visits in the same session. EDIT on a marked guest removes it from the working song and resets SAVE to RETURN for that visit. PLAY can opt the current clip back in. One seat per arrangement can use the guest. The seat keeps its recorded notes, so a sampled reply can follow the same melody and rests as the original singer. Choir notes play the guest forwards at a speed set by pitch. A higher pitch shortens its duration. A sustained gate cannot extend a finite clip. The sampler’s reverse and slice modes apply to its own keyboard. The guest still feeds the seat’s echo and the shared sea effects.

**Acceptance.** Assign Crab’s captured click to bottom-left Bloop. Compare the reply against the captured waveform and audition all four seats individually. The other three voices should retain their sound. Save three songs with different clips, restart and recall each shell. Each guest should reproduce its own recording, including a two-second clip. A missing or damaged legacy recording leaves that seat silent. Reattach a clip with sampler SAVE, or use sampler EDIT on that guest’s seat to restore its synth voice. [Illustrated walkthrough](MANUAL.md#give-bloop-your-sound) · [Regression test](../scripts/test-ensemble.mjs)

## Strum the Choir

**Player goal.** Decide which singer enters next and how long to wait between entries. In the stopped choir, holding EDIT for 520 ms or more enables strum. Hold one of the first eight white keys as the root. Fresh presses on the last four white keys trigger seats in reading order. A root on its own is silent. An empty seat contributes silence.

**Behavior.** Synth seats sustain after the strum finger lifts while the same root is held. The same pad can be struck again. Changing or releasing the root clears the entries, ready for a new chord. A guest seat plays its clip through once per attack. The child may sweep backwards, skip a singer or tap Bloop last. REC, ARP and PLAY leave strum for their usual choir functions. Strum is a live gesture in this version.

**Acceptance.** Sweep 1–2–3–4 and 4–3–2–1. Each occupied portrait should light only when its pad is struck. The root should release all voices, allowing effect tails to decay. On hardware, try making the same monster enter last twice using the lights alone. [Keyboard map](MANUAL.md#strum-the-choir) · [Native LCD and stereo recording](../evidence/choir/2.4.0/ensemble.mp4)

## Songs in Shells

**Player goal.** Recognize three songs by ear and choose a beginning, middle and end. Hold GLO in the stopped choir to open A (scallop), B (conch) and C (spiral). Turning SELECT highlights a destination. SAVE writes there. SEL explicitly loads it. The three lowest white keys preview saved slots for one pass. A preview restores the working arrangement when it finishes or is stopped.

**Behavior.** Shelf REC starts a three-position order. Three taps on occupied slots set and store the order, including repeats such as A–A–C. Shelf PLAY plays the recorded entries once in order, skipping empty slots and songs with no notes. A single recorded A lasts 4.8 seconds. Three recorded entries last 14.4 seconds. If none contains notes the screen directs the player back to the choir to record.

**Persistence.** Each slot holds the seats, voice settings, recorded lines, four sea settings, twelve synth edits and the guest seat with its original 16-bit mono audio at 11,025 Hz. The order is stored separately. Shell A reuses the earlier favourite. Quick choir SAVE and GLO continue to write and recall A, including after B or C was loaded. Saving on the shelf replaces the highlighted slot. An interrupted or abandoned three-tap order leaves the last completed order available.

**Acceptance.** Save distinctive first notes in A, B and C, enter C–A–B, power-cycle and play. Check the active shell at each boundary and listen for its first note. Previewing and performing should leave both the stored songs and the original working arrangement available. [Shell controls and pictures](MANUAL.md#put-three-songs-in-shells) · [Flash and DAC results](../evidence/choir/2.4.0/results.json)

## Factory performance

With the solo recorder empty, PLAY starts the full quartet from the first step. The four portraits, step grid and stop cue appear. PLAY stops it and a piano key takes over immediately. A solo take takes priority on PLAY. White key 4 on the song shelf always starts **Midnight Roll Call**, a 64-step score for Ningen, Ness, Bloop and Crab. It has two 32-step phrases with independent pitches, rests, attacks and overlaps in the four seats. With the internal clock it finishes in 9.6 seconds. The LCD shows each active singer and progress. Stopping it or reaching the end restores the working song and its guest. Previewing it writes no flash. The four sound knobs are inactive on the shelf. [Controls and native pictures](MANUAL.md#hear-the-factory-choir)

## Verification and hardware scope

The 2.8.2 package is `FM-1_85020802`. The guest-save and factory-performance checks exercise the actual packaged binary through the simulated panel and DAC. Hardware confirmation of the 2.8.2 removal sequence is pending. The preceding 2.7.2 boot screen, credits and installation were tested on a physical Puya FM-1. [Versioned measurements](../evidence/choir/2.8.2/results.json) · [Run the checks](../BUILDING.md)
