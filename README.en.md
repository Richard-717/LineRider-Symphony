# LineRider Symphony

[简体中文](README.md) · English　|　[Track](examples/merry-go-round-of-life/track.json) · [AI walkthrough](docs/tutorial.en.md)

I worked with AI to choreograph a [Line Rider](https://www.linerider.com/) duet to Joe Hisaishi’s *Merry-Go-Round of Life*.

**[Film · 4:37](https://github.com/Richard-717/LineRider-Symphony/releases/download/film-v1.0/Merry-Go-Round-of-Life.mp4)** · [Watch 12 seconds with sound](assets/coda.mp4)

![Two sleds cross paths over the city, trade landings and glide through separate loops](assets/duet.webp)

*00:59 · Teal lands 0.3 seconds before gold. One jump later, gold is 0.2 seconds ahead.*

This was my project for a Western music appreciation class. Our teacher asked us to use a score to show how sound moves and what patterns it follows. I chose a solo piano arrangement of the theme from *Howl’s Moving Castle*.

I gave the sleds a one-second head start. The piano comes in as the gold sled lands. Nine frames later, teal catches the second note. The pianist plays both notes with the right hand. I wanted the riders to share that line.

## Two phrases, one staff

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

- [Build the first jump with AI](docs/tutorial.en.md) · Move one rail to land a frame earlier or later.
- [Render a two-second preview](docs/preview.md) · Start with 80 recorded frames. Simulating edits requires a compatible local engine.
- [Read the flight chart](assets/flights.svg) · Look for overlapping flights to see when both riders are in the air.

Piano transcription and MIDI by musescore_guyze, via [Ichigo’s Sheet Music](https://ichigos.com/sheets/h). The track search draws on [Bosh by zz85](https://github.com/zz85/midiviz/tree/gh-pages/bosh).

## License

The original code in this project, including the code in `src/` and `tests/`, is available under the [MIT License](LICENSE). Keep the copyright and permission notices in all copies or substantial portions of the software.

This MIT license excludes music, recordings, sheet music, the full film, clips, animations and other visual assets, example tracks and motion data. The Line Rider engine and other third-party materials remain the property of their respective rights holders. Check the applicable permissions before reusing these materials.
