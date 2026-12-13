# 从第一跳到 MP4 · From the first jump to MP4

[中文首页](../README.md) · [English](../README.en.md)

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

如果有权使用自己的录音，把从第一声开始的 music.wav 放在根目录。最后一个参数是延迟秒数，默认 1。画面固定为每秒 40 帧，短音频自动补静音。

For audio you may use, trim the file to the first attack. The last argument delays it in seconds, default 1. The video runs at 40 fps. Short audio is padded.

```sh
node src/render.cjs examples/opening.json with-music.mp4 music.wav 1
```

## 重新模拟 · Simulate changed tracks

改过轨道后需重新采集。若没有下述版本，请在 [Line Rider](https://www.linerider.com/) 手动试跑并录屏。旧姿态和 flights.txt 不会随改轨自动更新。

The adapter requires a trusted local Line Rider 2262.0 main bundle you have permission to use. The engine is not included. Without this build, import the track into [Line Rider](https://www.linerider.com/) and record a manual run. Neither the fixture nor flights.txt updates when lines change.

仅使用有权使用且可信的本地引擎。适配器会执行该文件，Node VM 不提供安全隔离。仅验证过下列 SHA-256，对不上时会停止。请勿把引擎提交到仓库。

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

```sh
node tests/preview.cjs
node src/audit.cjs examples/merry-go-round-of-life/track.json src/adapter.cjs
node src/capture.cjs examples/merry-go-round-of-life/track.json fresh.json 8 80
node src/render.cjs fresh.json fresh.mp4
```

把上面的 track.json 路径换成你的双人轨道。末尾两个数字是起始模拟帧和帧数，每次最多 1200 帧。发生翻车时先缩短范围，逐帧查找问题。生成的 JSON 包含 start、frames、lines。每帧按骑手记录前十个物理点的世界坐标，每条实轨记录两个端点。

Replace the track path with your own compatible JSON. The last two numbers specify the starting simulation frame and frame count, capped at 1200. Capture stops on crashes. The JSON holds start, frames (ten world-space points per rider per frame) and lines (physical endpoints). The renderer accepts one to four riders.

测试在设置 LR_ENGINE 后还会核对原版前 80 帧及三次试跳。审计检查骑手和雪橇状态、编号及无人触碰的独立轨道。尾声搜索需要另一套接口。预览使用匀速模拟，成片尾声的变速只在 timeline.cjs 中换算。

With LR_ENGINE set, the preview test also checks all 80 reference poses and three landing variants. The audit checks rider and sled state, duplicate IDs and untouched physical components. Coda search needs a separate step API. Preview playback is uniform. See timeline.cjs for the film’s eased ending.
