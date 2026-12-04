# Seamonster Choir 2.8.1 beta

Seamonster Choir turns the M-VAVE FM-1 into a playable cast of 20 sea monsters. Follow a creature’s melody, shape its voice with four knobs, or give four singers a call to sing back together.

**[Play 2.8.1 in the browser](https://joakimeriksson.github.io/fm1-emu/?package=https%3A%2F%2Fraw.githubusercontent.com%2Fcofab-apps%2Fabyss-1%2Fmain%2Fbuilds%2Fseamonster-choir-2.8.1.fwsc&name=Seamonster%20Choir&embed=1&mhz=60)** · **[Download the 2.8.1 FM-1 firmware](https://raw.githubusercontent.com/cofab-apps/abyss-1/main/builds/seamonster-choir-2.8.1.fwsc)**

**[2.8.1 User Manual](docs/MANUAL.md)** (illustrated) · [Button map and combinations](docs/MANUAL.md#button-map-and-combinations) · [2.8.1 feature definition](docs/FEATURES.md) · [2.8.1 release notes and test results](docs/MONSTER-KEYS.md#quartet-opening-beta-281)

## Why I made Seamonster Choir

My kids were five and six when I made Seamonster Choir. My son loves those YouTube videos that line up sea monsters by size, each with its own weird sound. I wondered what those monsters would sound like if he were the one turning the knobs. So I put them on the FM-1. He can look up from the video, pick his favourite creature and make it sing himself. The best part for me is that he actually likes playing it.

— Gabor

## New in 2.8.1

Switch on the FM-1 to hear the first two bars of *Midnight Roll Call*. Ningen sings the call, Ness answers, Bloop plays bass and Crab keeps time. The four voices play live from the firmware’s score. [Hear the five-second opening](evidence/choir/2.8.1/opening.mp4)

Press **PLAY/STOP** on a fresh solo portrait to hear all four bars. The four singers appear as they perform. Press **PLAY/STOP** again to stop, or touch a piano key to jump straight back in with your own monster. If you have a solo recording, PLAY plays your take. The quartet is always available on **white key 4** on the song shelf. [Hear the full performance](evidence/choir/2.8.1/quartet.mp4)

![Midnight Roll Call playing on the native FM-1 display, with four portraits, a step indicator and a stop cue.](evidence/choir/2.8.1/quartet.png)

**Choir seat fix.** Changing the monster in a sampled seat now brings back the new monster’s own voice. Turn **SELECT** to the seat, then turn **PRESETS** or **ALGORITHM**. The waveform mark clears and the seat keeps its recorded notes. [Hear the same key before and after the fix](evidence/choir/2.8.1/guest-swap.mp4)

## Quick start

1. Press **Start** in the browser or switch on the FM-1. Let the intro finish or press a white key. Hold one white key to hear four pitches enter in succession.
2. Release the key and tap **GLO**. Counting the white keys from the left, play **4 → 6 → 8 → 9** at your own pace. The light returns to 4. Tap **GLO** again to read Hydra’s clues.
3. For a duet, tap **ARP** from a fresh solo screen. Play two short notes with a gap, then lift your fingers. Bloop answers in the second bar with the same rhythm. [Build a four-singer exchange](docs/MANUAL.md#trade-calls)

## What you can play

| Try this | On the FM-1 |
|---|---|
| Shape a solo voice | Turn **SELECT** to choose a creature. The four voice knobs control Mouth, Teeth, Wobble and Cave. **LFO** adds movement, **ENV** shapes the note, and **EDIT** opens filters and oscillator blends. Hold **ARP** for at least 0.55 s and release to arpeggiate held keys across two octaves. [Sound controls](docs/MANUAL.md#design-a-monsters-sound) |
| Dive underwater | Tap **FX**. K1 lowers and darkens the sound, K2 adds distortion, K3 adds a stereo swirl and K4 adds a cavern tail. [Sea effects](docs/MANUAL.md#dive-underwater) |
| Build or strum a chord | Press **HOME**, then tap **SEL** three times in a fresh choir. Hold one white key to hear the seated singers together. To bring singers in one at a time, hold **EDIT** in the stopped choir, hold a low white key and tap one of the four rightmost white keys. [Strum the choir](docs/MANUAL.md#strum-the-choir) |
| Record a repeating phrase | In the choir, **REC** arms the selected singer. The first note starts a 32-step loop. Choose another seat and arm it to record a second part. **PLAY/STOP** controls the loop and **EDIT** undoes the most recent take. [Loop a phrase](docs/MANUAL.md#loop-a-phrase) |
| Give a monster your own sound | Select a choir seat and press **SEQ**. Capture a sound or load an audio file from a computer. **SAVE** assigns the clip to that singer. Save the stopped choir to keep that guest after power-off. [Shell Sampler](docs/MANUAL.md#catch-a-sound) |
| Keep three songs | With the choir stopped and keys up, hold **GLO** to open the shells. Turn **SELECT** to choose A, B or C and press **SAVE** to store the arrangement. Saved songs and their play order survive power-off. [Songs in Shells](docs/MANUAL.md#put-three-songs-in-shells) |

## Verification and playtesting

**Simulator.** The packaged startup, solo PLAY and shelf demo were compared through the stereo DAC on the Puya model at 60 MHz and UC model at 100 MHz. Both completed the opening without a missed refill. Checks also cover early exit, solo-take priority, three saved guest singers and return to the selected portrait. [2.8.1 results](evidence/choir/2.8.1/results.json)

**Physical FM-1.** Physical UAT of 2.8.1 is open. Gabor tested 2.7.2 on a Puya FM-1. The instrument displayed the full Seamonster Choir title and the 2.7.2 creator credits. He installed 2.7.2 from stock V15, then switched from Seamonster Choir to [DABKE 0.22 beta](https://github.com/wissamsader/dabke/releases/tag/v0.22-beta) with the Firmware Hub installer and to [SARDAB](https://github.com/jrdntnnr/sardab) with SARDAB’s installer. He returned from DABKE to 2.7.2 using M-Flasher 0.10.0 in USB download mode. M-Flasher verified the installed package. [Test scope and release notes](docs/MONSTER-KEYS.md#power-on-title-fix-beta-272)

Played it with a child? Tell us which light they followed first, which sound they liked, and where they needed help. [Report a playtest or bug](https://github.com/cofab-apps/abyss-1/issues/new?template=playtest.yml) · [Suggest a feature](https://github.com/cofab-apps/abyss-1/issues/new?template=feature-idea.yml)

## Earlier releases

- **2.8.0 beta** introduced persistent guest singers and the four-bar factory score. [Firmware](builds/seamonster-choir-2.8.0.fwsc) · [2.8.0 User Manual](https://github.com/cofab-apps/abyss-1/blob/v2.8.0-beta/docs/MANUAL.md)

- **2.7.2 beta** fixed the clipped power-on title. [Firmware](builds/seamonster-choir-2.7.2.fwsc) · [2.7.2 User Manual](https://github.com/cofab-apps/abyss-1/blob/dd8cb2691d3475f913f9f42d503ba498cb3fc16e/docs/MANUAL.md)

- **2.7.1** introduced the five-second opening and retrievable credits. [Firmware](builds/seamonster-choir-2.7.1.fwsc) · [2.7.1 illustrated manual](https://github.com/cofab-apps/abyss-1/blob/606699e55cc7c84ba78cebbcbf87208a57c4688b/docs/MANUAL.md)

- **2.7.0** added three singing styles, reversible Anger and Cavern, MIDI drums and the DX7 guest helper. [2.7.0 firmware](builds/seamonster-choir-2.7.0.fwsc) · [2.7.0 illustrated manual](https://github.com/cofab-apps/abyss-1/blob/03b30803d6291f5fc2127c49d1a76b67a85355f3/docs/MANUAL.md)

- **2.6.1** put the live keyboard in D Dorian and separated the twenty saved voices. [Firmware](builds/seamonster-choir-2.6.1.fwsc) · [Illustrated manual](https://github.com/cofab-apps/abyss-1/blob/9d520e70702077ec17e01e55d2b15fc8ab1d627c/docs/MANUAL.md)

- **2.6.0** introduced portrait clues and Glow Trail. [2.6.0 illustrated manual](https://github.com/cofab-apps/abyss-1/blob/a5e09fa5ddcc4d696d3cbf5d9fe4c75f2e140269/docs/MANUAL.md) · [2.6.0 firmware](builds/seamonster-choir-2.6.0.fwsc)

- **2.5.0** introduced individual sound designs and synth editors. [Firmware](builds/seamonster-choir-2.5.0.fwsc) · [Hear five voices before and after](evidence/choir/2.5.0/listen.mp4)
- **2.4.0** introduced the guest singer, hand-strummed seats and three song shells. [Watch and hear the three modes](evidence/choir/2.4.0/ensemble.mp4) · [Release history](docs/MONSTER-KEYS.md)

## Credits

Seamonster Choir was created by **Gabor Varga** in Zurich and built on fm1-base. The browser simulator was developed by Joakim Eriksson. The portraits were made for the instrument from visual descriptions inspired by MetaVine Labs’ *Legendary Sea Monsters 2025*. [Portrait atlas](monster-keys/bestiary.png) · [Artwork, film and character credits](LICENSING.md) · [Build guide](BUILDING.md)
