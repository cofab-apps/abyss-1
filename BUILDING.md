# Build Seamonster Choir

From the repository root, use Linux x86-64, Git, curl, Python 3.12 with Pillow 13.0.0, and Node 24. The build script fetches the pinned fm1-base, BSP, compiler and SDK inputs. To reuse an existing toolchain, set `JIELI_TOOLCHAIN` and `AC79_SDK`.

```sh
sh scripts/build-monsters.sh
cmp out/monster-keys.fwsc builds/seamonster-choir-2.8.2.fwsc
sha256sum -c evidence/checksums.txt
for mode in monsters choir rows sea sample ensemble sound guide voices dorian first-song finale intro songbook guest-swap pluck; do
    node scripts/test-performance.mjs simulator out/monster-keys.fwsc "out/$mode-60" "--$mode"
    ABYSS_FLASH=uc25hq80 ABYSS_MHZ=100 node scripts/test-performance.mjs simulator out/monster-keys.fwsc "out/$mode-100" "--$mode"
done
python3 scripts/test-sample-io.py
```

To render the three field-guide screens and the four light positions from those runs:

```sh
python3 scripts/render-guide-evidence.py out/monsters-60 out/guide-60 out/guide-pictures
```

## Capture the user manual illustrations

The 2.7.0 manual was illustrated from the released package on the simulated Puya model at 60 MHz. From the repository root:

```sh
package=builds/seamonster-choir-2.8.2.fwsc
for mode in guide monsters rows sea sound sample voices dorian first-song; do
    node scripts/test-performance.mjs simulator "$package" "out/manual/$mode" "--$mode"
done
ABYSS_PANEL_FILM=1 node scripts/test-performance.mjs simulator "$package" out/manual/ensemble --ensemble
python3 scripts/render-manual-pictures.py out/manual out/manual-pictures
```

For direct comparisons with the previous package, use `--before-voices` and `--before-song` on the 2.6.0 package. On 2.7.0 use `--voices`, `--first-song` and `--dorian`. The last suite records the first eight long keys on a dry Loch Ness whistle and a held B at eight Depth positions. Read the Hz and cents measured from the DAC in `dorian.json`.

The panel image is taken at the same instant as the native LCD capture of all four strummed seats. The LCD strips are assembled from the individual frames without redrawing their controls. [2.8.2 User Manual](docs/MANUAL.md)

The guide suite compares all twenty portrait and caption regions against the reviewed pixels, reads the scanned LEDs after actual key presses, tests the sound pocket across a reboot, and plays every note input. [2.7.0 results](evidence/choir/2.7.0/results.json)

The ensemble suite writes native 240 × 240 RGB565 LCD frames at 10 fps and interleaved stereo signed 16-bit DAC samples at 44.1 kHz. The three capture names are `strum`, `guest-reply` and `shell-order`. Each suite also writes its measurements as JSON. [Combined results and review video](evidence/choir/2.4.0/)

From the preserved 2.6.0 guide revision (a5e09fa), to reproduce the 2.4.0 and 2.5.0 comparison, use the default 60 MHz Puya target for both recordings. The script pairs the same key and gate duration for five creatures. Rendering requires Pillow and FFmpeg with libx264 and AAC.

```sh
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.4.0.fwsc out/cast-before --cast
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.5.0.fwsc out/cast-after --sound
python3 scripts/render-sound-evidence.py out/cast-before out/cast-after out/sound-review
```

The sound suite also runs the older package to write a favourite, restores those sectors into the current package and checks the re-saved filter setting after reboot. [2.5.0 measurements](evidence/choir/2.5.0/results.json)

For the touch-panel check, install Python Playwright and a compatible Chromium. Set `CHROMIUM` if using a system executable.

```sh
python3 scripts/test-sample-io.py --browser
python3 scripts/test-simulator-launch.py simulator builds/seamonster-choir-2.8.2.fwsc
```

[Target and measured results](docs/MONSTER-KEYS.md) · [Source pins](docs/sources.lock)

## Reproduce the final USB and browser checks

Run `python3 scripts/test-dx7-loader.py out/dx7` with Playwright and Chromium installed. Set `CHROMIUM` to use a system browser. The test generates a local bank covering all 32 algorithms, auditions it and exports a two-second WAV. To exercise the packaged firmware’s USB endpoints and read its DAC, pass the path to the **fm1-live v0.5.1** executable. The command uses a virtual USB cable.

```sh
for chip in p25q80 uc25hq80; do
    python3 scripts/test-usb-duet.py "$FM1_LIVE" builds/seamonster-choir-2.8.2.fwsc out/dx7/test-voice.wav "out/usb-$chip" "$chip"
done
```

The `--finale` firmware suite also reads the native LCD and DAC, checks the external clock through the simulated MIDI IN jack, and opens a pocket and recorded shell created by 2.6.1. Run `python3 scripts/render-finale.py out/finale-60 out/dx7 out/usb-p25q80 out/finale-review` to assemble the native LCD stills, two listening comparisons and USB recording. Hardware acceptance remains open.


## Capture the opening

Run `node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.2.fwsc out/opening --intro`. The test samples the first stable power-on title before the DAC starts, checks its margins and compares its pixels with the reviewed portrait header. It then times the visible cards from the native LCD, compares the opening and solo PLAY audio envelopes with a separately played shelf performance, interrupts a second boot, pages through the credits, returns to play and compares the emulated flash. Set `ABYSS_FLASH=uc25hq80 ABYSS_MHZ=100` to repeat on the UC model. Other suites wait until the opening has finished.

Capture the original clipped first screen with `node scripts/test-performance.mjs simulator builds/seamonster-choir-2.7.1.fwsc out/before --before-title`. Running the new `--intro` test on 2.7.1 fails on the missing margins.

Run `python3 scripts/render-opening.py out/opening out/opening-review out/before` to turn the RGB565 frames and 44.1 kHz stereo capture into the power-on comparison, illustrated plates and five-second review film. The same command also renders the 9.6-second quartet and its four-portrait LCD frame when the capture is present.

## Reproduce the sampled singers and the factory quartet

Run the songbook suite above for each flash model. It renders the shelf and its stereo DAC output, assigns four captures across three songs, restarts with the saved sectors, compares the recalled sound, and simulates an interrupted replacement and one damaged PCM bank. Run `python3 scripts/render-songbook.py out/candidate/songbook-60 evidence/choir/2.8.0` to make the listening excerpt and manual stills (use the output directory of your own run).

For the historical 2.8.0 opening, with the original reference and NumPy installed, run `python3 scripts/measure-intro-reference.py reference.wav` to reproduce the source pitch windows and file checksum. The original recording is not required to build or run the firmware.

## Reproduce the stuck sampled seat

Run the commands below from the repo root. The test attaches the starter pluck to the top-left singer, changes its portrait, compares the held note with that creature’s native DAC output, and exercises saved and unsaved replacements. The before run deliberately verifies the old behavior.

```sh
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.0.fwsc out/stuck --before-guest-swap
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.1.fwsc out/replaced --guest-swap
python3 scripts/render-guest-swap.py out/stuck out/replaced out/swap-review
```

## Reproduce the sampler SAVE regression

Run both versions from the repository root. Each trial loads a four-singer song written by 2.8.1, removes the first singer’s sample, presses SAVE in the sampler, saves shell A, and reboots. The first 125 ms and first 500 ms of the simulated DAC are compared with the native choir. The old build should reproduce the reattachment.

```sh
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.1.fwsc out/previous --before-pluck
node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.2.fwsc out/review --pluck
ABYSS_FLASH=uc25hq80 ABYSS_MHZ=100 node scripts/test-performance.mjs simulator builds/seamonster-choir-2.8.2.fwsc out/review-uc --pluck
```

## Publish a tested beta

After the firmware, player guides and passing evidence are on main, create the branch `publish/vX.Y.Z-beta` at that exact main commit to request a GitHub prerelease. The publish workflow checks the version, package hash and recorded suite results, takes the release commentary from the first entry in the release notes and attaches the firmware.
