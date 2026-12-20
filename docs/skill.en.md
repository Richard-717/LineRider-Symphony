# Make a Line Rider duet with Codex

[Project](../README.en.md) · [简体中文](skill.md) · [Download the skill](https://github.com/Richard-717/LineRider-Symphony/raw/refs/heads/main/docs/linerider-symphony.zip) · [Source](../skills/linerider-symphony/)

[Watch *Swallows* (13.8 seconds)](swallows.mp4) · [Watch the alternate take](swallows-alt.mp4)

Bars 1, 3 and 5 of *Swallows* begin with the same three notes, D, F♯, A. The bass goes D, G, D. In the first take, gold leads, teal takes over when the bass changes to G, and gold leads again when D returns. In the second take, gold leads all three times.

Watch the three landings starting at **4.125 seconds**. Gold and teal swap their three cues. The music and all twelve landing times stay the same.

## Install and try the example

Send this to Codex.

```text
Use $skill-installer to install https://github.com/Richard-717/LineRider-Symphony/tree/main/skills/linerider-symphony
```

For a manual install, [download the ZIP](linerider-symphony.zip?raw=1) and put the extracted `linerider-symphony` folder in `~/.agents/skills/`. Check that `SKILL.md` is directly inside that folder. Choose one install method. If the skill doesn't appear, restart Codex. See the [Codex skills guide](https://developers.openai.com/codex/skills/).

**Node.js 18.3 or later** is enough for a MIDI practice track. Reading a recording requires FFmpeg. Local video rendering also requires Python 3.9+, Pillow 9.2+ and FFmpeg with libx264 and AAC.

```text
Use $linerider-symphony to run the Swallows demo. Save the video with sound, the two-rider track and the cue editor in a new folder.
```

The skill includes a recorded physics run for the original *Swallows* track. You can render it without a local Line Rider engine. Open the generated `edit.html` and select **Hear cues**. The cue sheet counts seconds from the start of the **music clip**. The video includes a one-second run-in and rounds each landing to the nearest frame at 40 fps.

| Cue time (s) | Video time (s) | Original | Alternate |
| --- | --- | --- | --- |
| 3.120 | 4.125 | B, teal | A, gold |
| 3.900 | 4.900 | A, gold | B, teal |
| 4.680 | 5.675 | B, teal | A, gold |

Change those three rows, save the CSV and ask Codex to make another take with the same audio. The recorded run applies only to the original track.

## Try your own music

Attach a recording or MIDI file. If you have both, check that they come from the same performance. Here's a request to try.

```text
Use $linerider-symphony on the first 12 seconds of this recording. Let gold lead the opening phrase and teal answer. Land together on the last accent. Keep the opening pause and tell me which notes you skipped.
```

With audio alone the script can suggest note attacks. Listen for the lead voice and decide which notes deserve a jump. In `edit.html`, press A or B to add a landing. The page embeds the audio you chose, so check it before sharing.

- **Without a local engine**, new music and edits produce a flat practice track. Open `track.json` in [Line Rider](https://www.linerider.com/) under Load Track → Load From File. Follow the [browser walkthrough](tutorial.en.md) to export the ride and align the start of the video with `soundtrack.wav`.
- **With a compatible engine**, [set LR_ENGINE](preview.md) to fit curved ramps, check contacts and render new takes. The repository does not include the engine. In `audit.json`, `live` means a fresh simulation, `recorded` means a saved run and `not run` means the track still needs testing.

## Run the example without installing the skill

From the repository root, use a fresh output directory. Omit `--video` if you only want to hear the cues.

```sh
node skills/linerider-symphony/scripts/ride.cjs doctor
node skills/linerider-symphony/scripts/ride.cjs demo swallows --video
```

[Command-line source](../skills/linerider-symphony/scripts/ride.cjs) · [Code and media licensing](../README.en.md#license)
