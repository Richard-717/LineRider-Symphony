# Turn your recording into a Line Rider duet

[Film and making-of notes](../README.en.md) · [简体中文](tutorial.md) · [Open the worksheet file](duet.html) · [Watch the 8.2-second example](echo.mp4) · [Use the Codex skill](skill.en.md)

Start with four bars. You’ll hear three little climbs, with a different rider taking the lead on the second one. Change two entries and listen for the shift in who answers whom.

Then try your own recording. You’ll have a track you can edit in [Line Rider](https://www.linerider.com/), a cue sheet you can come back to, and a video with sound. For the main exercise you need a desktop browser and a video editor that can put audio under a clip. You can also [try a second arrangement with AI](#try-a-second-arrangement-with-ai).

## Listen to *Echo*

On the [duet.html file page](duet.html), click **Download raw file** at the top right. Open the saved `duet.html` in a browser. If you see source code, [download the project ZIP](https://github.com/Richard-717/LineRider-Symphony/archive/refs/heads/main.zip), extract it and double-click `docs/duet.html`. The worksheet works offline and includes the music.

Press **Play** and count “one, two, three.” Turn on **Hear cues** and drag the slider back to the start to play it again. The higher tap belongs to A, the upper rider. The lower tap belongs to B. Times in the diagram start at the beginning of the recording.

![Four bars of Echo. A and B take the first two beats of each rising figure, leave the third beat open and land together on the final sustained C5.](echo.svg)

The top row shows just the melody. You can still hear a bass note on each downbeat and a chord at the end. The two rows below show who lands. Larger dots mean deeper drops. Both riders share the melody.

*Echo* is in 3/4 at 100 beats per minute. That gives us 0.6 seconds per beat. In the first bar, A lands firmly on C and B answers with a light touch on E. **There’s a G on beat three, but neither rider lands on it.** That beat of gliding makes it easier to hear B take the lead in the next bar.

Replace just lines 3 and 4 of **Landing cues** with these two lines.

```csv
1.800,A,3
2.400,B,1
```

Now A leads and B answers in all three bars. Choose **Reset demo** to hear the original again. The pitches, tempo and landing times are identical. Which version brings out the pulse? Which sounds more like a conversation?

## Make a video with sound

**Click Reset demo first.** Check that line 3 reads `1.800,B,3` again so your run will match the table below.

1. Click **Save CSV**, **Get track JSON** and **Get audio WAV**. Put `cues.csv`, `duet.json` and `duet.wav` together in a fresh folder.
2. At [linerider.com](https://www.linerider.com/), choose **Load Track → Load From File** and open `duet.json`. Press ▶ at the bottom. A rides above B. The run is silent at this point.
3. Stop playback and click the camera on the left for **Video Export**. Start from **Beginning**, choose **720p** for the first pass and click **Render**. Save the MP4 when it finishes. Some browsers download it automatically.
4. Put the MP4 and `duet.wav` in your video editor. **Start both files at zero.** Keep the one second of silence at the front of the WAV and export at normal speed. If the video runs a few frames longer, trim its end to the audio.

| Video time | Watch for |
| --- | --- |
| 1.000 and 1.600 s | A lands on the first note, B on the second |
| 2.800 and 3.400 s | B leads and A answers |
| 4.600 and 5.200 s | The opening figure returns and A leads again |
| 6.400 s | They land together and glide as the last note rings out |

The [reference clip](echo.mp4) uses this project’s split-screen renderer so you can see each contact. The website shows both riders on a white background. Compare the order and timing of the landings.

<details>
<summary>Mix the files with FFmpeg instead</summary>

Rename the silent video to `ride.mp4`. Run this in the folder containing both files. Pick another output name if `review.mp4` already exists.

```sh
ffmpeg -n -i ride.mp4 -i duet.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest review.mp4
```

</details>

## Bring in your own music

Choose a recording you have permission to use. Find one phrase you can hum. If you have the score, circle the entrance, the accents and the end of the phrase. Listen again and pick three or four notes that make you want to nod along.

**Open audio** replaces the demo and clears its cues. The file stays on your device. Use a browser-readable mono or stereo recording up to 10 minutes and 150 MB. For your first pass, use the slider to work on just a few seconds.

1. **Find the first attack.** Click the waveform to seek. Step by `−25 ms` or `+25 ms` and press **Mark A**. You can also tap A and B on the keyboard during playback. If you’ve been typing in the cue sheet, click the waveform first.
2. **Give the other rider an answer.** Press B on the next accent. Each row reads `seconds,rider,size`. New entries use 2. Try 3 for a deeper drop on the downbeat and 1 for a lighter reply. Give A and B separate rows at the same time for a unison landing.
3. **Listen back.** Turn on **Hear cues** and play from a beat earlier. If a tap comes early, increase its time. If it comes late, decrease it. Expand **Check target frames** and click a time to jump back to it. Download fresh files after an edit.
4. **Extend the phrase.** Mark the downbeats first, then fill in the replies. When the theme returns, reuse the same roles and change one landing where the tune changes. Save a CSV at each stopping point. To resume, open the same recording first, then load the CSV.

### Try a second recording

Download [this six-second phrase](phrase.wav). Use **Open audio** to load `phrase.wav`, then paste the eight lines below into the cue sheet. The first note comes after 0.180 seconds of silence. The notes are spaced a little unevenly.

```csv
0.180,A,3
0.780,B,1
1.432,A,2
1.997,B,3
2.712,A,1
3.236,B,2
4.311,A,3
4.311,B,3
```

Enter **0.180** for the first note. The worksheet adds the run-in at export, so you’ll hear that note at 1.180 seconds. The nearest simulation frame is 47, at 1.175 seconds. That small difference comes from rounding to 40 frames per second. Both riders land together on frame 212 at the end of the phrase. Keep any rests and pickups when you switch to your own recording.

**Leave at least 40 simulation frames between landings by the same rider.** The worksheet needs that much room for the sled to settle. The other rider can land much sooner. For a fast arpeggio, try the first note and the turn, then let the sled glide through the rest. Each landing takes the rider a little farther downhill. If the camera struggles to fit both riders, give the other one a few more notes.

### Try a second arrangement with AI

If you have MIDI from the same performance, ask for note onsets and check them against the recording near the start, middle and end. With audio alone, tap by ear and skip the score analysis. Give your assistant two phrases from a score you can share, your measured times and your saved CSV. Here’s a prompt to start with.

> Compare the two phrases I marked. Which notes return? Where do the durations or accents change? Use my recorded times to draft two cue sheets. In one, A always leads on the downbeat. In the other, swap the lead for the second phrase. Keep the same times and end with both riders landing together. Output only seconds,rider,size values inside each CSV block. Use A or B and a size of 1, 2 or 3. Round each time multiplied by 40 to the nearest frame. Leave at least 40 frames between landings for each rider. List any missing times outside the tables. Separate what you read in the score from your choreography suggestions.

Paste each version into the worksheet. Listen to the taps with your eyes closed, then watch who lands first. If the versions sound too similar, try dropping a less important cue. We made choices like this throughout *Merry-Go-Round of Life*.

## Draw a curve of your own

The worksheet gives you flat ledges and timed drops. To make a rider climb with a phrase, dive or loop, take the JSON into Line Rider and shape the approach by hand.

![The two sleds reverse their landing order over two consecutive jumps.](../assets/guide/answer.jpg)

At **00:59** in [our film](https://github.com/Richard-717/LineRider-Symphony/releases/tag/film-v1.0), the riders launch one frame apart. Teal lands 0.3 seconds before gold. On the next jump, gold lands 0.2 seconds ahead. Try keeping a landing time fixed while changing the time spent in the air.

Expand **Check target frames** in the worksheet and find the **Line Rider** column. Pause on the website, drag the bottom slider close and use `←` and `→` to move one frame at a time. Press `N` to bring the rider back into view. The clock reads minutes, seconds and frames. Frame 40 is `0:01:00`. Step back twice to reach `0:00:38`.

1. Save a copy. Start with the last jump in one phrase. Choose the arrow tool at the top and click a rail. When it turns yellow, drag its middle to move it or an endpoint to change its slope.
2. End the launch ramp a little earlier and temporarily move the landing rail out of the way. Pause on the target frame. Look at the base of the sled, then step back two frames to see its approach.
3. Use the straight-line tool to draw a short rail along the approach. For a rider moving right, draw left to right and replay from the start. For an early landing, try moving the rail down slightly. For a late one, move it up. If the rider falls through, check which side of the line is solid. If the sled flips, match the slope more closely to the descent.
4. Check the next two jumps as well. The edit may change the speed out of the curve even if the landing stays on time. Save hand edits separately. Regenerating JSON from the worksheet rebuilds only the cue sheet.

<details>
<summary>Reproduce the film’s first jump and move a landing by one frame</summary>

Extract the repository and use Node.js 18 or later. Create `jump.cjs` at the root, next to `src` and `examples`.

```js
const fs = require('node:fs')
const { track } = require('./src/timeline.cjs')
fs.mkdirSync('practice', { recursive: true })
for (const [name, dy] of [['early', -2], ['base', 0], ['late', 2]]) {
  const t = structuredClone(track)
  t.riders.length = 1
  t.lines.length = 10
  t.duration = 52
  t.label = 'First jump / ' + name
  t.description = ''
  const rail = t.lines.find(line => line.id === 10)
  rail.y1 += dy
  rail.y2 += dy
  fs.writeFileSync('practice/' + name + '.json', JSON.stringify(t), { flag: 'wx' })
}
```

```sh
node jump.cjs
```

Load `base.json`, `early.json` and `late.json` from `practice` in that order. Watch just the first jump. The sled leaves line 9 and touches down on line 10. Rename any previous outputs before rerunning the script.

![The first jump with three positions for the landing rail](../assets/guide/landing.png)

In our local engine, the original rail catches the sled on frame **48**. Moving it up two units gives frame **47**. Moving it down two units gives frame **49**. Those distances are specific to this jump.

The film cuts the first eight simulation frames, so frame 48 appears one second in. *Echo* starts on frame 0. Its first second ends at frame 40. Keep the film’s edit offset out of your own worksheet.

</details>

## Check the opening, middle and end

| What you see or hear | What to check first |
| --- | --- |
| The music is a second late throughout | `duet.wav` already includes the run-in. Check whether you moved it another second to the right. |
| It starts in sync and drifts | Check the recording, export start and playback speed. The website may produce a 60 fps MP4. Align by seconds and keep the original video frame rate. |
| Only one landing feels off | Edit that row and check the next jump. In the demo, changing `0.600,B,1` to `0.625,B,1` moves the target from frame 64 to 65. |
| You still see the old choreography | Check the downloaded JSON filename. Replay and export after every track edit. `opening.json` and `flights.txt` describe the original film only. |

For frame-by-frame checks, see [Local previews and physics checks](preview.md). For the return of the theme and the last arpeggio, see [the making-of notes](../README.en.md).
