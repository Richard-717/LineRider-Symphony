# LineRider Symphony

[简体中文](README.md) · [Track file](examples/merry-go-round-of-life/track.json) · [Making a track with AI](docs/tutorial.en.md) · [Codex skill](docs/skill.en.md)

I turned Joe Hisaishi’s *Merry-Go-Round of Life* into two tracks you can ride in [Line Rider](https://www.linerider.com/).

[Download film (4:37)](https://github.com/Richard-717/LineRider-Symphony/releases/download/film-v1.0/Merry-Go-Round-of-Life.mp4) · [Clip with sound (0:12)](assets/coda.mp4)

![The riders take turns landing at 00:59 in Merry-Go-Round of Life](assets/duet.webp)

For my Western music appreciation class, I chose a solo piano arrangement of the theme from *Howl’s Moving Castle*. I wanted one rider to follow the melody and the other to follow the accompaniment.

I listened with the score open and marked the notes where I wanted the riders to jump or land. AI helped me write the code to draw the tracks. After a few tries, I settled on a short hop at the start so the first rider lands just as the piano comes in.

## The return of the waltz theme

The first time through the waltz theme, the right hand holds a B♭ for three beats. When the tune returns at **03:46**, six notes tumble down in the space of those same three beats.

I wanted you to be able to see the phrase you’d heard three and a half minutes earlier. I tried putting a third rider on the old track. There was too much to follow, so I replaced that rider with a small green ring.

![In bar 159 a green ring follows the earlier phrase while the sled descends. A dotted line shows the gap between them.](assets/guide/variation.png)

*Bars 10 and 159, aligned by beat. On the staff, one long note gives way to six short ones. Below, the sled pulls away from the ring.*

## Redrawing 2.25 seconds

After watching one cut all the way through, I wanted to keep the two loops at the end. The trouble was the arpeggio leading up to them. Listen at **04:27**. The piano climbs, dips, then climbs much higher. In the early cut you could barely see the dip.

I kept the teal track and both loops, and asked AI to recalculate the slopes under the gold sled. When I overlaid the runs, **all four contacts lined up to the frame**. Between E5 and F4, the sled dropped more than three times as far.

![Over 2.25 seconds the final run climbs higher and dips farther than the draft. The gold sled touches down at the same four times in both runs.](assets/guide/coda-traces.svg)

*The gold sled’s height relative to its starting point, sampled at 40 fps. Dots mark contact with the track.*

[![The riders crest their loops together and come to rest at the flags](assets/coda-hd.webp)](assets/coda.mp4)

[Hear the last 12 seconds](assets/coda.mp4) · The final chord rolls up from the bass. Both riders reach the tops of their loops on its highest note.

## Making the film

I asked GPT-6.2 Sol and GPT-6.3 Astra to help me find analyses and performers’ interpretations of the piece. Then I listened phrase by phrase with the score and matching MIDI, picking out the notes I wanted to give the riders.

AI helped me write code to generate slopes and test them in Line Rider’s physics engine. After a change, I watched the next few jumps too. A small edit could fix one landing and change the speed coming out of a curve just enough to miss the next beat.

Both riders travel the full length of the piece in one continuous simulation. I used the simulation and the score to render the camera moves, the night sky and the animated notation separately. Import the [track file](examples/merry-go-round-of-life/track.json) into Line Rider to see the choreography on its own.

- [Try the Codex skill](docs/skill.en.md) · I turned the steps I used to read the score, draw the rails and test each jump into a skill. Watch the [13.8-second duet it made for *Swallows*](docs/swallows.mp4).
- [Build the first jump with AI](docs/tutorial.en.md) · Move one rail to land a frame earlier or later.
- [Render a two-second preview](docs/preview.md) · Start with 80 recorded frames. Simulating edits requires a compatible local engine.
- [Read the flight chart](assets/flights.svg) · Look for overlapping flights to see when both riders are in the air.

Piano transcription and MIDI by musescore_guyze, via [Ichigo’s Sheet Music](https://ichigos.com/sheets/h). The track search draws on [Bosh by zz85](https://github.com/zz85/midiviz/tree/gh-pages/bosh).

## License

The original code in this project, including the code in `src/`, `tests/` and `skills/`, is available under the [MIT License](LICENSE). Keep the copyright and permission notices in all copies or substantial portions of the software.

This MIT license excludes music, recordings, sheet music, the full film, clips, animations and other visual assets, example tracks and motion data. The Line Rider engine and other third-party materials remain the property of their respective rights holders. Check the applicable permissions before reusing these materials.
