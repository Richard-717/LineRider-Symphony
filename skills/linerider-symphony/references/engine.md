# 实测与出片

## 检查这台电脑

运行 `node "$S/scripts/ride.cjs" doctor`。它只检查工具和文件，实际生成后再看 `audit.json`。Node.js 18.3+ 可做 MIDI 练习轨和离线编辑页。读录音另需 FFmpeg。视频需要 Python 3.9+、Pillow 9.2+ 和带 libx264、AAC 的 FFmpeg。没有视频环境时去掉 `--video`。若需了解哪个依赖缺失，查看返回的版本号及布尔值。

按 `--engine 文件`、环境变量 `LR_ENGINE`、技能内的可选文件 `assets/engine.local` 的顺序找引擎。该文件只放一行本机绝对路径，移动备份后需更新。不要随分享包分发本机路径。传 `--no-engine` 可单次跳过。仅运行已核实来源的构建，校验失败后可用 `--no-engine` 降级。

## 选择本地可用的路线

- **没有引擎**。`demo` 随包提供《归燕》同版的原始轨道、落地记录和姿态，`physics: recorded`。改曲、改表或指定 `--flat` 后这份记录不再适用。新曲可以导出 `track.json`、`soundtrack.wav` 和 `edit.html`，状态为 `not run`。不把目标帧写成已命中。
- **有引擎**。仅使用可信且有权使用的本机 Line Rider 2262.0 构建。适配器执行本地代码，Node VM 不提供安全隔离。加载前核对 SHA-256 为 `bf9838ee6ac2dc96ca56c8872cd0824b3b4b45e5a690f24bfca932a262881bb0`。不匹配则停止加载，不改校验值。不要打包引擎。可设置 `LR_ENGINE`，也可传 `--engine /path/to/site-main.js` 只用一次。以下命令的 `S` 是技能目录。

```sh
export LR_ENGINE="/path/to/site-main.js"
node "$S/scripts/ride.cjs" demo take-01 --video
node "$S/scripts/ride.cjs" make song.mid take-02 --cues cues.csv --video
node "$S/scripts/ride.cjs" audit take-02/track.json --plan take-02/plan.json
```

只想看落点位置时可加 `--flat`。默认有引擎时先给两架雪橇分别拟合弧形上坡。根据间隔、动作大小和可用的音高线索调节发射速度和接落高度，再合轨复跑。同一时刻的高音只提供有限的高度提示。不能把轨道高度当作绝对音高读。无法通过时会尝试经复跑的水平轨，`plan.json` 里记为 `steps` 并写明 `fallback`。

## 检查证据

`plan.json` 给出每个目标的片段秒数、原文件秒数、视频秒数和目标帧。`audit.json` 的 `live` 表示本次从头跑过。核对 `passed`、`hits`、`landings`、`unusedComponents` 和 `untouchedLines`。末帧编号为 N 时，物理检查覆盖 0 到 N，视频用前 N 帧。接落线首次触碰前必须有离轨时段。逐人回放与两人同跑的身体坐标也必须吻合。命中目标帧仍可能有最多 12.5 毫秒的取整误差。

审查别人的轨道时直接用 `node "$S/scripts/ride.cjs" audit path/to/track.json`。不提供配套计划时只报告轨道和物理状态，不推断音乐同步。改了轨道后不要复用旧的计划、姿态或预览证明新轨通过。检查未触碰分支、绿线与拍点用途后再决定去留。局部改动要比较前后接缝和后续落点。

## 预览

`--video` 需要已测或已记录的姿态。重绘同一份已测动作时使用 `python3 "$S/scripts/render.py" take-01 new-preview.mp4`。脚本拒绝与轨道、落点表、姿态、配乐或音乐数据不匹配的旧文件。查看生成的有声 MP4，核对第一跳、一次换人、最后的合奏和全片头尾。上方是实际 MIDI 音符的时间与音高，或纯录音的波形。下方为基于物理姿态的演示镜头。

若只能在网页试跑，用 Line Rider 的 Load Track → Load From File 打开 `track.json`，从开头播放或 Video Export。把导出的视频和 `soundtrack.wav` 的左端对齐，两者都从零开始。WAV 已加助跑和尾部静音。只有 `clip.wav` 没有助跑。导出帧率可能不同，按秒核对。网页不包含本地后期镜头。

```sh
ffmpeg -n -i ride.mp4 -i take-01/soundtrack.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest review.mp4
```

## 检查仓库里的《人生的旋转木马》

若用户同时提供了 LineRider Symphony 仓库，在仓库根目录运行 `node src/timeline.cjs 60`，可定位成片第 60 秒附近的动作。这部片的第 0 帧对应模拟第 8 帧，片头有一秒助跑，结尾有变速。使用仓库自带的 `src/timeline.cjs` 换算时间。

保留 `examples/merry-go-round-of-life/track.json` 原轨，局部修改另存副本。先检查前后接缝和后续落点，再重新采集姿态和渲染。原版 `flights.txt` 只描述原来的飞行。不要用 `make` 覆盖手绘轨道。
