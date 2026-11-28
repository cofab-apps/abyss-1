# ABYSS-1 · Seamonster Choir 2.6.0 beta

Seamonster Choir turns the M-VAVE FM-1 into a playable cast of 20 sea monsters. Follow a creature’s melody, shape its voice with four knobs, or give four singers a call to sing back together.

**[Play 2.6.0 in the browser](https://joakimeriksson.github.io/fm1-emu/?package=https%3A%2F%2Fraw.githubusercontent.com%2Fcofab-apps%2Fabyss-1%2Fmain%2Fbuilds%2Fseamonster-choir-2.6.0.fwsc&name=Seamonster%20Choir&embed=1&mhz=60)** · **[Download the 2.6.0 FM-1 firmware](https://raw.githubusercontent.com/cofab-apps/abyss-1/main/builds/seamonster-choir-2.6.0.fwsc)**

**[2.6.0 User Manual](docs/MANUAL.md)** (illustrated) · [Button map and combinations](docs/MANUAL.md#button-map-and-combinations) · [2.6.0 feature definition](docs/FEATURES.md) · [2.6.0 release notes and test results](docs/MONSTER-KEYS.md#field-guide-and-glow-trail-beta-260)

## New in 2.6.0

![On the 2.6.0 simulator LCD, Hydra is 12 m long, Scylla is 103 m tall, and Hydra’s next playable key is lit in gold.](evidence/choir/2.6.0/field-guide.png)

- **Portrait clues.** Each large portrait now shows the creature’s size in the reference film and two details to spot. Play a note to bring back the keyboard. [Meet all 20 monsters and jump to their film scenes](docs/FIELD-GUIDE.md)
- **Glow Trail.** Tap the top-row **GLO** button. Four little bars show your place in the melody. A lit white key shows what to play next. Other keys still sound while the trail waits. [Watch the four lights on the simulator panel](evidence/choir/2.6.0/glow-trail.webp)
- **A pocket for one sound.** Tap **SAVE** on the large portrait to keep your edited voice until power-off. Browse elsewhere, then hold **GLO** and tap **SAVE** to recall it. Hold **GLO** and tap **PLAY** for a short audition while keeping your recorded take. [Gestures and screen feedback](docs/MANUAL.md#button-map-and-combinations)

## Quick start

1. Press **Start** in the browser, or begin at Hydra’s large portrait on the FM-1. Hold one white key to hear four pitches enter in succession.
2. Release the key and tap **GLO**. Counting the white keys from the left, play **4 → 6 → 8 → 9** at your own pace. The light returns to 4. Tap **GLO** again to read Hydra’s clues.
3. For a duet, tap **ARP** from a fresh solo screen. Play two short notes with a gap, then lift your fingers. Bloop answers in the second bar with the same rhythm. [Build a four-singer exchange](docs/MANUAL.md#trade-calls)

## What you can play

| Try this | On the FM-1 |
|---|---|
| Shape a solo voice | Turn **SELECT** to choose a creature. The four voice knobs control Mouth, Teeth, Wobble and Cave. **LFO** adds movement, **ENV** shapes the note, and **EDIT** opens filters and oscillator blends. Hold **ARP** for at least 0.55 s and release to arpeggiate held keys across two octaves. [Sound controls](docs/MANUAL.md#design-a-monsters-sound) |
| Dive underwater | Tap **FX**. K1 lowers and darkens the sound, K2 adds distortion, K3 adds a stereo swirl and K4 adds a cavern tail. [Sea effects](docs/MANUAL.md#dive-underwater) |
| Build or strum a chord | Press **HOME**, then tap **SEL** three times in a fresh choir. Hold one white key to hear the seated singers together. To bring singers in one at a time, hold **EDIT** in the stopped choir, hold a low white key and tap one of the four rightmost white keys. [Strum the choir](docs/MANUAL.md#strum-the-choir) |
| Record a repeating phrase | In the choir, **REC** arms the selected singer. The first note starts a 32-step loop. Choose another seat and arm it to record a second part. **PLAY/STOP** controls the loop and **EDIT** undoes the most recent take. [Loop a phrase](docs/MANUAL.md#loop-a-phrase) |
| Give a monster your own sound | Select a choir seat and press **SEQ**. Capture a sound or load an audio file from a computer. **SAVE** assigns the clip to that singer. Clip audio lasts until power-off. [Shell Sampler](docs/MANUAL.md#catch-a-sound) |
| Keep three songs | With the choir stopped and keys up, hold **GLO** to open the shells. Turn **SELECT** to choose A, B or C and press **SAVE** to store the arrangement. Saved songs and their play order survive power-off. [Songs in Shells](docs/MANUAL.md#put-three-songs-in-shells) |

## Verification and playtesting

**Simulator.** The published 2.6.0 package was tested on the Puya P25Q80 model at 60 MHz and the UC25HQ80 model at 100 MHz. All eight suites passed on both. All 27 note inputs were played, and zero missed audio refills were recorded during the guide test. [Versioned measurements](evidence/choir/2.6.0/results.json)

**Physical FM-1.** A full 2.6.0 hardware playtest is planned. The earlier 2.1.0 installation, portrait display and pitched notes were verified on a Puya FM-1. [Physical test plan and earlier results](docs/MONSTER-KEYS.md#field-guide-and-glow-trail-beta-260)

Played it with a child? Tell us which light they followed first, which sound they liked, and where they needed help. [Report a playtest or bug](https://github.com/cofab-apps/abyss-1/issues/new?template=playtest.yml) · [Suggest a feature](https://github.com/cofab-apps/abyss-1/issues/new?template=feature-idea.yml)

## Earlier releases

- **2.5.0** introduced individual sound designs and synth editors. [Firmware](builds/seamonster-choir-2.5.0.fwsc) · [Hear five voices before and after](evidence/choir/2.5.0/listen.mp4)
- **2.4.0** introduced the guest singer, hand-strummed seats and three song shells. [Watch and hear the three modes](evidence/choir/2.4.0/ensemble.mp4) · [Release history](docs/MONSTER-KEYS.md)

## Credits

Seamonster Choir was created by **Gabor Varga** in Zurich and built on fm1-base. The browser simulator was developed by Joakim Eriksson. The portraits were made for the instrument from visual descriptions inspired by MetaVine Labs’ *Legendary Sea Monsters 2025*. [Portrait atlas](monster-keys/bestiary.png) · [Artwork, film and character credits](LICENSING.md) · [Build guide](BUILDING.md)
