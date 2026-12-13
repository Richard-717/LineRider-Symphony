# LineRider Symphony

[简体中文](README.md) · English · [Render your first clip](docs/preview.md)

LineRider Symphony is a two-rider animation set to a piano arrangement of Joe Hisaishi’s *Merry-Go-Round of Life* from *Howl’s Moving Castle*.

The riders take turns jumping and landing to the three-beat pulse of the waltz. In the coda, the gold rider follows the rise and fall of an arpeggio before both riders loop in unison and come to rest at the flags. The score lights up above them as each note sounds.

[Full film · 4:37 · 217 MB](https://github.com/Richard-717/LineRider-Symphony/releases/download/film-v1.0/Merry-Go-Round-of-Life.mp4) · [Two-rider track](examples/merry-go-round-of-life/track.json) · [Line Rider](https://www.linerider.com/)

[![Two riders trace an arpeggio and loop into the final chord](assets/coda-hd.webp)](assets/coda.mp4)

The animation above is silent. [Get the last 12 seconds with piano audio](assets/coda.mp4) (1.3 MB).

## Try the first two seconds

With Node.js 18+ and FFmpeg with libx264, run this from the repository root.

```sh
node src/render.cjs examples/opening.json opening.mp4
```

The resulting split-screen sketch uses 80 recorded frames. [Add your own audio or simulate an edited track](docs/preview.md).

![The riders trade landings at 00:59](assets/duet.webp)

## 1. Hear the handoff

The right hand plays D5, rises a semitone to E♭5 and returns to D5. Both notes belong to one musical line. Giving them to different riders is a choice we made for the choreography.

| Note | From first attack | Film landing | Simulation frame |
| --- | ---: | --- | ---: |
| D5 | 0.000 s | Gold at 1.000 s | 48 |
| E♭5 | 0.221 s | Teal at 1.225 s | 57 |

![The highlighted notes and sled contacts nine frames apart](assets/guide/notes.jpg)

The film starts on simulation frame 8. At 40 fps, one second of runway puts the first landing on frame 48. Rounding 0.221 × 40 gives nine more frames.

For your own piece, choose a recording you may use and a matching score. If you have MIDI from the same performance, check the note onsets against the sound. A pickup or a tempo change can throw off a whole phrase.

> **Try with an AI assistant.** Read the first two bars. List pitch, written duration and measured onset for the first four right-hand notes. Leave anything you cannot verify blank. Use frame 48 for the first attack and round each offset to the nearest frame at 40 fps. Keep the proposed rider assignments in a separate column.

## 2. Move a landing by one frame

Choose a landing frame from the music. Let the sled fly, pause on that frame and draw a short rail under it.

Save this as jump.cjs in the repository root. Run it once in a clean directory with the project files in place.

```js
const fs = require('node:fs')
const {track} = require('./src/timeline.cjs')
for (const shift of [-2, 0, 2]) {
  const demo = structuredClone(track)
  demo.riders.length = 1
  demo.lines.length = 10
  const landing = demo.lines.find(l => l.id === 10)
  landing.y1 += shift
  landing.y2 += shift
  demo.label = 'First jump ' + shift
  fs.writeFileSync('jump-' + shift + '.json', JSON.stringify(demo), {flag:'wx'})
}
```

Run `node jump.cjs` and import each JSON into Line Rider. Start with jump-0.json. Line 9 launches the sled and line 10 catches it. These small tracks end after the first catch.

| File | Shift | Measured contact | Timing |
| --- | --- | ---: | --- |
| jump--2.json | Up 2 units | 47 | 25 ms early |
| jump-0.json | None | 48 | On time |
| jump-2.json | Down 2 units | 49 | 25 ms late |

![The short track and three candidate landing lines](assets/guide/landing.png)

The two-unit adjustment is specific to this trajectory. A different approach speed changes the answer. If the sled tips over, match the slope to the direction of travel before you refine the timing.

> **Try with an AI assistant.** Compare the three files. Confirm that only line 10 moved among the ten lines. Predict the effect of raising it by one unit and leave the observed result blank until I run it.

## 3. Let the other rider answer

At 00:59 the two sleds take off almost together. Teal lands first. Watch the next jump to see the order reverse.

![Two jumps with opposite landing order](assets/guide/answer.jpg)

```sh
node src/timeline.cjs 60
```

| Jump | Gold, seconds | Teal, seconds | First down |
| --- | --- | --- | --- |
| 1 | 58.575 → 59.425 | 58.550 → 59.125 | Teal |
| 2 | 59.600 → 60.125 | 59.800 → 60.325 | Gold |

![Flight intervals for the full duet](assets/flights.svg)

Each row spans 28 seconds. Bars show flights lasting at least five frames. Look for overlaps and compare the ends of the bars.

## 4. Recognize a returning melody

At **03:46**, listen for six descending notes. In bar 10 a single B♭ filled that space. In bar 159 the melody walks down through it.

![Red notes descend against the sustained green reference note](assets/guide/score.jpg)

Align both phrases by beat and use the same pitch scale. Leave the earlier note visible as an outline while the new notes light up. Cover the caption and see if you can still tell what changed.

## 5. Check the cut

Listen to the opening with your eyes closed, then watch where the sled touches the rail. Check another accent halfway through. A constant offset points to the audio start. Growing drift is a reason to check recording speed, frame rate and performance version.

![The sled just before, on and after contact](assets/guide/sync.jpg)

The film changes speed after the double loop. Use [timeline.cjs](src/timeline.cjs) for the final seconds.

```sh
node tests/check.cjs
node src/overview.cjs > overview.svg
```

These commands check the original geometry, 548 recorded flights and edit timing, then redraw the chart. [The flight log](examples/merry-go-round-of-life/flights.txt) describes the original run. After any edit, measure the new contacts again.

The [adapter](src/adapter.cjs) supports auditing and pose capture with a separately supplied local engine. The coda search uses a different step interface. The cinematic renderer, standalone soundtrack and score are outside this repository.
