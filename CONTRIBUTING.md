# Contributing to Seamonster Choir

The standalone FM-1 application and portrait atlas live in [monster-keys/](monster-keys/). The [build guide](BUILDING.md) gives the target and touch-panel checks. For sound or control changes, include a short phrase that demonstrates the change, the firmware checksum and the measured result. Use the native LCD and stereo DAC capture for changes that affect what a player sees or hears.

For a playback issue, include the firmware version, device or browser, exact gesture and what happened. The [choir design](docs/backlog.md) records the original acceptance criteria.

## Keep the player documentation with the release

Use the package selected by `simulator/firmwares.json` as the release version. Keep the same order on the ABYSS-1 project page for each release:

1. Give the version and release status, followed by the browser player, downloadable firmware, illustrated **X.Y.Z User Manual**, combinations, feature definition and current release notes.
2. Under **New in X.Y.Z**, introduce the changes with a native picture and a gesture a player can try.
3. Give a **Quick start** and a **What you can play** table covering the instrument as it works in this release.
4. Under **Verification and playtesting**, give simulator results and physical-device results separately. Identify the version and hardware for any physical result. Mark a planned playtest as planned.
5. Put earlier versions, recordings and credits after the current release information.

Use the title **Seamonster Choir X.Y.Z User Manual** at the stable **docs/MANUAL.md** path. Update the manual, its button combinations, the feature definition and the current release summary alongside any change to released behavior. For each gesture, include its starting screen, what to press or hold, what is heard or displayed, and what survives a restart. Credit the creator in the README. Describe test outcomes in neutral language and link to the evidence.

Use the packaged simulator to capture changed visual cues. Keep pictures beside the instructions they explain, add descriptive alt text, and label the source version of older recordings. [Reproduce the manual illustrations](BUILDING.md#capture-the-user-manual-illustrations)

Run `python3 scripts/check-player-docs.py` before calling a release live. It checks the project page structure, current player and download, versioned guide titles, button-combination link, illustrations and release notes. The firmware workflow runs the same check.
