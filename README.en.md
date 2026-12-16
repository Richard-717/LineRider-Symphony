# LineRider Symphony

[简体中文](README.md) · English

**I worked with AI to choreograph a Line Rider duet to Joe Hisaishi’s *Merry-Go-Round of Life*.**

[Full film · 4:37](https://github.com/Richard-717/LineRider-Symphony/releases/download/film-v1.0/Merry-Go-Round-of-Life.mp4) · [12-second clip with sound](assets/coda.mp4) · [Two-rider track](examples/merry-go-round-of-life/track.json) · [AI walkthrough](docs/tutorial.en.md)

[![The riders follow an arpeggio into a pair of loops](assets/coda-hd.webp)](assets/coda.mp4)

## About the film

This started as an assignment for a Western music appreciation class. Our teacher asked us to use a score to show how sound moves and what patterns it follows. I chose a solo piano arrangement of the theme from *Howl’s Moving Castle*. I wanted to see how much of the waltz you could hear just by watching two sleds take off and land.

I worked with GPT-6.2 Sol and GPT-6.3 Astra to read the score, choreograph the rides, write code and render the film. I chose which notes deserved a jump, watched each run with the music and decided where to redraw the track.

Watch the next two jumps. The riders take off almost together. Teal lands first, then gold. On the next jump, gold lands first.

![The riders take turns landing first at 00:59](assets/duet.webp)

## How we made it

**Reading the score.** I asked AI to gather existing analyses and performers’ interpretations for context. We then compared the score with MIDI from the same arrangement to trace changes in the theme. A sustained B♭ in bar 10 gives way to six descending notes in bar 159. The film overlays the two phrases on one staff so you can see the difference.

**Drawing the track.** I picked landing times from the music. AI wrote code to generate candidate slopes and test them in the [Line Rider](https://www.linerider.com/) physics engine. The first two notes are only 0.22 seconds apart. We split them between the riders, who land on simulation frames 48 and 57.

**Revising the ride.** The first cut of the coda hit the beats, but the ride felt flat against the piano arpeggio. I kept the double loop and asked AI to recalculate the approach. In the clip at the top, the gold rider climbs, dips and climbs higher still.

## Make your own

- [Choreograph your first jump with AI](docs/tutorial.en.md) · Start with two notes, sample prompts and measured landings.
- [Render a two-second preview](docs/preview.md) · The recorded poses are enough for a simple animation. Simulating edits requires a compatible local engine.
- [Explore the flight chart](assets/flights.svg) · See where the riders fly together and where their landings diverge.

## License

The original code in this project, including the code in `src/` and `tests/`, is available under the [MIT License](LICENSE). Keep the copyright and permission notices in all copies or substantial portions of the software.

This MIT license excludes music, recordings, sheet music, the full film, clips, animations and other visual assets, example tracks and motion data. The Line Rider engine and other third-party materials remain the property of their respective rights holders. Check the applicable permissions before reusing these materials.
