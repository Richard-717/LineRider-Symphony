# 本地预览与物理验证 · Local previews and physics checks

[中文教程](tutorial.md) · [English tutorial](tutorial.en.md) · [练习页 / Worksheet](duet.html)

用自己的录音做视频可以直接跟着[中文教程](tutorial.md)在网页导出。以下命令供逐帧检查。第一节使用已有动作，后续章节需要另备本地引擎。

For a video of your own music, follow the [browser walkthrough](tutorial.en.md). Use this page to inspect contacts frame by frame. Only the first section works without a separate local engine.

## 直接渲染 · Render the recorded run

在仓库根目录操作。需要 Node.js 18+、FFmpeg（带 libx264）和 ffprobe。无需 npm 安装。先确认输出文件名空闲，命令会保留已有文件。

Run from the repository root with Node.js 18+, FFmpeg with libx264 and ffprobe. No npm packages are required. Use fresh output names.

```sh
node tests/check.cjs
node tests/preview.cjs
node src/render.cjs examples/opening.json opening.mp4
```

打开 opening.mp4，金色在 1.000 秒落地，青色在 1.225 秒接上。示例只保留模拟第 8–87 帧的姿态和附近轨道。每条滑道独立跟随一名骑手，方便看接触时刻。原片的镜头、星空和乐谱见[成片片段](../assets/coda.mp4)。

Watch gold land at 1.000 s and teal at 1.225 s. The fixture contains simulation frames 8–87 and nearby lines. Each lane follows one rider. The [film excerpt](../assets/coda.mp4) shows the separate cinematic treatment.

想给这段旧动作配一段有权使用的试音，把从第一声开始的 `music.wav` 放在根目录。最后一个参数是延迟秒数，默认 1。画面固定为每秒 40 帧，短音频自动补静音。

To audition a recording against the same poses, put `music.wav` at the root with its first note at time zero. The last argument delays it in seconds, default 1. The video runs at 40 fps. Short audio is padded.

```sh
node src/render.cjs examples/opening.json with-music.mp4 music.wav 1
```

## 核对本地引擎 · Check the engine before continuing

改过轨道后需重新采集。若没有下述版本，请在 [Line Rider](https://www.linerider.com/) 试跑并使用 Video Export 导出。旧姿态和 flights.txt 不会随改轨自动更新。

The adapter requires a trusted local Line Rider 2262.0 main bundle you have permission to use. The engine is not included. Without this build, import the track into [Line Rider](https://www.linerider.com/) and use Video Export. Neither the fixture nor flights.txt updates when lines change.

[适配器](../src/adapter.cjs)仅支持以下 SHA-256 对应的 Line Rider 2262.0 主程序。仅使用有权使用且可信的本地引擎。适配器会执行该文件，Node VM 不提供安全隔离。校验不匹配时会停止。请勿把引擎提交到仓库。

Only the following SHA-256 is supported. Node executes this code and VM does not isolate untrusted scripts. Keep the bundle outside the repo.

```text
bf9838ee6ac2dc96ca56c8872cd0824b3b4b45e5a690f24bfca932a262881bb0
```

macOS / Linux

```sh
export LR_ENGINE="/path/to/your/site-main.js"
```

PowerShell

```powershell
$env:LR_ENGINE = "C:\path\to\site-main.js"
```

## 练习曲《回声》 · The worksheet duet

在[练习页](duet.html)重置例曲，把 `duet.json` 和 `duet.wav` 放到仓库根目录。先检查有无翻车或无人触碰的独立轨道，再绘制整段。

Reset the demo in the [worksheet](duet.html). Put `duet.json` and `duet.wav` in the repository root. Check for crashes and untouched track components, then render the run.

```sh
node src/audit.cjs duet.json src/adapter.cjs
node src/capture.cjs duet.json duet-poses.json 0 328
node src/render.cjs duet-poses.json duet-check.mp4 duet.wav 0
```

期望看到 `frames 329 unused components 0 []`。审计会检查第 0 到 328 帧，包含终点。视频取第 0–327 帧，共 8.2 秒。`duet.wav` 自带一秒助跑，因此音频延迟填 **0**。对照[样片](echo.mp4)，看两人是否在第 256 帧一起落下。

Expect `frames 329 unused components 0 []`. The audit includes the endpoint at frame 328. The video uses frames 0–327, giving 8.2 seconds. The WAV already includes the run-in, so the audio delay is **0**. Compare the [sample](echo.mp4) at frame 256, where the two riders land together.

### 实测每次落地 · Measure the contacts

仅用于练习页直接导出的 JSON。把以下内容保存为根目录的 `contacts.cjs`。每位骑手的第一条线是助跑道，之后每条线对应一次落地。脚本按层列出这些线第一次被碰到的帧号。手动画坡、拆分线条后，这种对应关系就变了。

For an unedited worksheet export, save this as `contacts.cjs` at the root. Each lane begins with a run-in rail. Every later rail represents one landing. The script lists the first frame that touched each of those rails, by layer. Splitting a rail by hand breaks that one-to-one correspondence.

```js
const { load } = require('./src/adapter.cjs')
const track = require('./duet.json')
const engine = load(track)
const first = new Map()
for (let frame = 0; frame <= track.duration; frame++) {
  for (const id of engine.getFrame(frame).involvedLineIds) {
    if (!first.has(id)) first.set(id, frame)
  }
}
for (const [layer, rider] of ['A', 'B'].entries()) {
  const rails = track.lines.filter(l => l.layer === layer).slice(1)
  console.log(rider, rails.map(l => first.get(l.id) ?? 'miss').join(' '))
}
```

```sh
node contacts.cjs
```

《回声》原版的实测结果 · Measured on the unmodified demo

```text
A 40 136 184 256
B 64 112 208 256
```

换曲后，把结果和练习页的目标帧对照。先备份旧文件，用下面的命令读取新轨的时长，把采集命令中的 `328` 换成新帧数。每次最多采集 1200 帧。更长的作品可以先查前 1200 帧，再用网页版导出全程。

For another song, compare the result to the worksheet targets. Keep a copy of previous runs. Read the duration below and replace `328` with the new frame count, up to 1200 frames per capture. For longer pieces you can check the first 1200 frames here and export the whole track on the website.

```sh
node -p "require('./duet.json').duration"
```

## 复跑《人生的旋转木马》 · Rerun the original track

```sh
node tests/preview.cjs
node src/audit.cjs examples/merry-go-round-of-life/track.json src/adapter.cjs
node src/capture.cjs examples/merry-go-round-of-life/track.json fresh.json 8 80
node src/render.cjs fresh.json fresh.mp4
```

这里的第 8 帧是原片的剪辑起点。末尾两个数字是起始模拟帧和帧数，每次最多 1200 帧。发生翻车时先缩短范围，逐帧查找问题。生成的 JSON 包含 start、frames、lines。每帧按骑手记录前十个物理点的世界坐标，每条实轨记录两个端点。

Frame 8 is the start of the original film edit. The last two numbers specify the starting simulation frame and frame count, capped at 1200. Capture stops on crashes. The JSON holds start, frames (ten world-space points per rider per frame) and lines (physical endpoints). The renderer accepts one to four riders.

测试在设置 LR_ENGINE 后还会核对原版前 80 帧及三次试跳。审计检查骑手和雪橇状态、编号及无人触碰的独立轨道。尾声搜索需要另一套接口。预览使用匀速模拟，成片尾声的变速只在 timeline.cjs 中换算。

With LR_ENGINE set, the preview test also checks all 80 reference poses and three landing variants. The audit checks rider and sled state, duplicate IDs and untouched physical components. Coda search needs a separate step API. Preview playback is uniform. See timeline.cjs for the film’s eased ending.
